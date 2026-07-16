import { NextRequest, NextResponse } from "next/server";
import {
  IntegrationStatus,
  MessageChannel,
  MessageDirection,
  MessageStatus,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { normalizeMsisdn, parseWebhookEntries, verifyWebhookSignature } from "@/lib/whatsapp";

// Deploy legado (sem Embedded Signup, um único número via env global) só tem
// como rotear pelo telefone — o que exigiria casar contatos de QUALQUER org.
// Pra não vazar mensagens entre tenants, esse fallback só roda se o operador
// apontar explicitamente qual org é dona do número global.
const FALLBACK_ORGANIZATION_ID = process.env.WHATSAPP_FALLBACK_ORGANIZATION_ID || null;

// Webhook público (fora do (app) layout e do matcher do proxy).
// GET: verificação de assinatura da Meta. POST: inbound + status.

// Status só avança — evita que um callback fora de ordem regrida a mensagem
// (ex.: "delivered" atrasado chegando depois de "read"). Mapeia cada status ao
// conjunto de estados atuais a partir dos quais a transição é permitida.
const STATUS_PREDECESSORS: Record<MessageStatus, MessageStatus[]> = {
  [MessageStatus.QUEUED]: [],
  [MessageStatus.SENT]: [MessageStatus.QUEUED],
  [MessageStatus.DELIVERED]: [MessageStatus.QUEUED, MessageStatus.SENT],
  [MessageStatus.READ]: [
    MessageStatus.QUEUED,
    MessageStatus.SENT,
    MessageStatus.DELIVERED,
  ],
  [MessageStatus.FAILED]: [MessageStatus.QUEUED, MessageStatus.SENT],
};

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const mode = params.get("hub.mode");
  const token = params.get("hub.verify_token");
  const challenge = params.get("hub.challenge");

  if (
    mode === "subscribe" &&
    token &&
    token === process.env.WHATSAPP_VERIFY_TOKEN &&
    challenge
  ) {
    return new NextResponse(challenge, { status: 200 });
  }
  return new NextResponse("Forbidden", { status: 403 });
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  if (!verifyWebhookSignature(rawBody, request.headers.get("x-hub-signature-256"))) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const entries = parseWebhookEntries(payload);
  if (entries.length === 0) return NextResponse.json({ received: true });

  // Roteia cada entry pela WABA conectada (entry.id == WhatsAppIntegration.wabaId)
  // → define o tenant sem depender do telefone. Entries sem integração conhecida
  // caem no fallback global (deploys legados só com WHATSAPP_TOKEN/env, sem
  // Embedded Signup), escopado a uma única org via WHATSAPP_FALLBACK_ORGANIZATION_ID.
  const wabaIds = entries.map((e) => e.wabaId).filter((id): id is string => Boolean(id));
  const integrations = wabaIds.length
    ? await prisma.whatsAppIntegration.findMany({
        where: { wabaId: { in: wabaIds }, status: IntegrationStatus.CONNECTED },
        select: { wabaId: true, organizationId: true },
      })
    : [];
  const orgByWaba = new Map(integrations.map((i) => [i.wabaId as string, i.organizationId]));

  const routedEntries = entries.filter((e) => e.wabaId && orgByWaba.has(e.wabaId));
  const fallbackEntries = entries.filter((e) => !e.wabaId || !orgByWaba.has(e.wabaId));

  // ---- Entries roteadas por WABA (fluxo normal, integração conectada) ----
  for (const entry of routedEntries) {
    const organizationId = orgByWaba.get(entry.wabaId as string) as string;

    if (entry.messages.length > 0) {
      // Índice normalizado dos contatos da org (telefone é texto livre, sem
      // coluna normalizada) — montado uma vez por entry, não por mensagem.
      const contacts = await prisma.contact.findMany({
        where: { organizationId, phone: { not: null } },
        select: { id: true, phone: true },
      });
      const contactByPhone = new Map<string, string>();
      for (const c of contacts) {
        const n = normalizeMsisdn(c.phone);
        if (n && !contactByPhone.has(n)) contactByPhone.set(n, c.id);
      }

      for (const msg of entry.messages) {
        const from = normalizeMsisdn(msg.from);
        const contactId = from ? contactByPhone.get(from) : undefined;
        if (!contactId) continue;
        await upsertInboundMessage(organizationId, contactId, msg);
      }
    }

    for (const st of entry.statuses) {
      await applyStatusUpdate(organizationId, st);
    }
  }

  // ---- Fallback global (deploy legado, sem WABA roteável por integração) ----
  // Sem uma org explicitamente designada dona do número global, não há como
  // saber a quem essas entries pertencem — descarta em vez de casar o
  // telefone entre TODOS os tenants (o que vazaria mensagens entre orgs).
  if (FALLBACK_ORGANIZATION_ID) {
    const fallbackInbound = fallbackEntries.flatMap((e) => e.messages);
    const fallbackStatuses = fallbackEntries.flatMap((e) => e.statuses);

    const contactByPhone = new Map<string, string>();
    if (fallbackInbound.length > 0) {
      const rows = await prisma.contact.findMany({
        where: { organizationId: FALLBACK_ORGANIZATION_ID, phone: { not: null } },
        select: { id: true, phone: true },
      });
      for (const c of rows) {
        const n = normalizeMsisdn(c.phone);
        if (n && !contactByPhone.has(n)) contactByPhone.set(n, c.id);
      }
    }

    for (const msg of fallbackInbound) {
      const from = normalizeMsisdn(msg.from);
      const contactId = from ? contactByPhone.get(from) : undefined;
      if (!contactId) continue;
      await upsertInboundMessage(FALLBACK_ORGANIZATION_ID, contactId, msg);
    }

    for (const st of fallbackStatuses) {
      await applyStatusUpdate(FALLBACK_ORGANIZATION_ID, st);
    }
  }

  return NextResponse.json({ received: true });
}

async function upsertInboundMessage(
  organizationId: string,
  contactId: string,
  msg: { body: string; externalId?: string },
): Promise<void> {
  const conversation = await prisma.conversation.upsert({
    where: {
      organizationId_contactId_channel: {
        organizationId,
        contactId,
        channel: MessageChannel.WHATSAPP,
      },
    },
    create: { organizationId, contactId, channel: MessageChannel.WHATSAPP },
    update: {},
    select: { id: true },
  });

  await prisma.$transaction([
    prisma.message.create({
      data: {
        organizationId,
        conversationId: conversation.id,
        direction: MessageDirection.INBOUND,
        body: msg.body,
        status: MessageStatus.DELIVERED,
        externalId: msg.externalId,
      },
    }),
    prisma.conversation.updateMany({
      where: { id: conversation.id, organizationId },
      data: { lastMessageAt: new Date() },
    }),
  ]);
}

async function applyStatusUpdate(
  organizationId: string,
  st: { externalId: string; status: MessageStatus },
): Promise<void> {
  // Só aplica a transição a partir de um estado anterior — nunca regride.
  const from = STATUS_PREDECESSORS[st.status];
  if (from.length === 0) return;
  await prisma.message.updateMany({
    where: { externalId: st.externalId, status: { in: from }, organizationId },
    data: { status: st.status },
  });
}
