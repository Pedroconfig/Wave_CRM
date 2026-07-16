"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  IntegrationStatus,
  MessageChannel,
  MessageDirection,
  MessageStatus,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";
import {
  newConversationContactSchema,
  sendMessageSchema,
  startConversationSchema,
} from "@/lib/validation";
import { isWhatsAppConfigured, normalizeMsisdn, sendWhatsAppMessage } from "@/lib/whatsapp";

export type MessageActionState = { ok?: boolean; error?: string } | null;

/**
 * Abre (ou reabre) a conversa de WhatsApp de um contato e navega até ela.
 * O contato precisa ter telefone — é o endereço de entrega.
 */
export async function startConversation(formData: FormData): Promise<void> {
  const { organizationId } = await getTenantContext();

  const parsed = startConversationSchema.safeParse({
    contactId: String(formData.get("contactId") ?? ""),
  });
  if (!parsed.success) return;

  const contact = await prisma.contact.findFirst({
    where: { id: parsed.data.contactId, organizationId },
    select: { id: true, phone: true },
  });
  if (!contact || !normalizeMsisdn(contact.phone)) return;

  const conversation = await prisma.conversation.upsert({
    where: {
      organizationId_contactId_channel: {
        organizationId,
        contactId: contact.id,
        channel: MessageChannel.WHATSAPP,
      },
    },
    create: {
      organizationId,
      contactId: contact.id,
      channel: MessageChannel.WHATSAPP,
    },
    update: {},
    select: { id: true },
  });

  redirect(`/conversations/${conversation.id}`);
}

export type StartConversationState = { error?: string } | null;

/**
 * Inicia uma conversa com um número que ainda não é contato — digita nome +
 * telefone e já abre a thread, sem precisar cadastrar o contato antes.
 * Reaproveita um contato existente se o número já pertencer a alguém (o
 * telefone é texto livre, sem coluna normalizada — por isso o casamento é
 * feito por `normalizeMsisdn`, mesmo padrão do webhook e da thread).
 */
export async function startConversationWithNumber(
  _prev: StartConversationState,
  formData: FormData,
): Promise<StartConversationState> {
  const { organizationId, userId } = await getTenantContext();

  const parsed = newConversationContactSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    phone: String(formData.get("phone") ?? ""),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }
  const { name, phone } = parsed.data;

  const normalized = normalizeMsisdn(phone);
  if (!normalized) {
    return { error: "Telefone inválido — inclua o DDI (ex.: 55 11 99999-9999)" };
  }

  const existingContacts = await prisma.contact.findMany({
    where: { organizationId, phone: { not: null } },
    select: { id: true, phone: true },
  });
  const matched = existingContacts.find((c) => normalizeMsisdn(c.phone) === normalized);

  const contact =
    matched ??
    (await prisma.contact.create({
      data: {
        organizationId,
        ownerId: userId,
        firstName: name,
        phone,
        source: "whatsapp",
      },
      select: { id: true },
    }));

  const conversation = await prisma.conversation.upsert({
    where: {
      organizationId_contactId_channel: {
        organizationId,
        contactId: contact.id,
        channel: MessageChannel.WHATSAPP,
      },
    },
    create: {
      organizationId,
      contactId: contact.id,
      channel: MessageChannel.WHATSAPP,
    },
    update: {},
    select: { id: true },
  });

  redirect(`/conversations/${conversation.id}`);
}

/** Apaga a conversa e todo o histórico de mensagens (cascade via schema). */
export async function deleteConversation(formData: FormData): Promise<void> {
  const { organizationId } = await getTenantContext();
  const id = String(formData.get("id") ?? "");

  await prisma.conversation.deleteMany({ where: { id, organizationId } });

  revalidatePath("/conversations", "layout");
  redirect("/conversations");
}

/**
 * Envia uma mensagem (outbound) via WhatsApp e a registra na thread.
 *
 * O destinatário (`to`) sempre vem de `conversation.contact.phone` — é o
 * mesmo campo, seja o contato um registro pré-existente escolhido em "Nova
 * conversa" (`startConversation`), seja um contato criado na hora a partir de
 * um número digitado (`startConversationWithNumber`). As duas origens
 * convergem pro mesmo `Contact`/`Conversation` antes de chegar aqui, então o
 * envio pra Meta não precisa (e não deve) diferenciar de onde o destinatário veio.
 */
export async function sendMessage(
  _prev: MessageActionState,
  formData: FormData,
): Promise<MessageActionState> {
  const { organizationId, userId } = await getTenantContext();

  const conversationId = String(formData.get("conversationId") ?? "");
  const parsed = sendMessageSchema.safeParse({
    body: String(formData.get("body") ?? ""),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Mensagem inválida" };
  }

  const [conversation, integration] = await Promise.all([
    prisma.conversation.findFirst({
      where: { id: conversationId, organizationId },
      select: { id: true, contact: { select: { phone: true } } },
    }),
    prisma.whatsAppIntegration.findFirst({
      where: { organizationId, status: IntegrationStatus.CONNECTED },
      select: { phoneNumberId: true, accessToken: true },
    }),
  ]);
  if (!conversation) return { error: "Conversa não encontrada" };

  const to = normalizeMsisdn(conversation.contact.phone);
  if (!to) {
    return { error: "O contato não tem um telefone válido para WhatsApp" };
  }

  const { body } = parsed.data;

  try {
    const result = await sendWhatsAppMessage({
      to,
      body,
      phoneNumberId: integration?.phoneNumberId,
      token: integration?.accessToken,
    });
    await prisma.$transaction([
      prisma.message.create({
        data: {
          organizationId,
          conversationId: conversation.id,
          direction: MessageDirection.OUTBOUND,
          body,
          status: result.status,
          externalId: result.externalId,
          userId,
        },
      }),
      prisma.conversation.updateMany({
        where: { id: conversation.id, organizationId },
        data: { lastMessageAt: new Date() },
      }),
    ]);
  } catch (err) {
    // Persiste a falha para dar visibilidade na thread.
    await prisma.message.create({
      data: {
        organizationId,
        conversationId: conversation.id,
        direction: MessageDirection.OUTBOUND,
        body,
        status: MessageStatus.FAILED,
        error: err instanceof Error ? err.message : "Falha desconhecida",
        userId,
      },
    });
    revalidatePath("/conversations", "layout");
    return { error: "Não foi possível entregar — a mensagem ficou marcada como falha" };
  }

  revalidatePath("/conversations", "layout");
  return { ok: true };
}

/**
 * Ferramenta de demonstração: injeta uma mensagem recebida sem depender de um
 * número real. Só disponível fora de produção, ou em produção enquanto nem o
 * WhatsApp global (env) nem a integração desta org estiverem de fato
 * conectados (em produção com credenciais reais, o inbound vem pelo webhook).
 *
 * "De fato conectada" = tem accessToken real — tanto o Embedded Signup quanto
 * o connect manual gravam um token real; só o modo demonstração deixa
 * accessToken null. Checar isso (em vez de só a presença de credenciais Meta
 * globais) evita simular inbound numa conversa real de uma org conectada via
 * connect manual mesmo sem META_APP_ID/SECRET configurados globalmente.
 */
export async function simulateInboundMessage(formData: FormData): Promise<void> {
  const { organizationId } = await getTenantContext();

  if (process.env.NODE_ENV === "production") {
    if (isWhatsAppConfigured()) return;
    const integration = await prisma.whatsAppIntegration.findFirst({
      where: { organizationId, status: IntegrationStatus.CONNECTED },
      select: { accessToken: true },
    });
    if (integration?.accessToken) return;
  }

  const conversationId = String(formData.get("conversationId") ?? "");
  const body =
    String(formData.get("body") ?? "").trim() || "Recebi sua mensagem, obrigado!";

  const conversation = await prisma.conversation.findFirst({
    where: { id: conversationId, organizationId },
    select: { id: true },
  });
  if (!conversation) return;

  await prisma.$transaction([
    prisma.message.create({
      data: {
        organizationId,
        conversationId: conversation.id,
        direction: MessageDirection.INBOUND,
        body,
        status: MessageStatus.DELIVERED,
      },
    }),
    prisma.conversation.update({
      where: { id: conversation.id },
      data: { lastMessageAt: new Date() },
    }),
  ]);

  revalidatePath("/conversations", "layout");
}
