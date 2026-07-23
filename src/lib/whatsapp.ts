import "server-only";

import { randomUUID, createHmac, timingSafeEqual } from "node:crypto";
import { MessageStatus } from "@prisma/client";

// ============================================================
// Camada de entrega WhatsApp — abstraída e plugável.
//
// Sem env configurado, roda em modo STUB: marca a mensagem como
// enviada e loga. Ao setar WHATSAPP_TOKEN + WHATSAPP_PHONE_NUMBER_ID,
// a MESMA função passa a falar com a Meta Cloud API, sem outras mudanças.
// server-only: nunca importar em client components.
// ============================================================

const API_VERSION = process.env.WHATSAPP_API_VERSION ?? "v21.0";
const GRAPH_BASE = `https://graph.facebook.com/${API_VERSION}`;

export function isWhatsAppConfigured(): boolean {
  return Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
}

/** Se o app Meta (Embedded Signup) está configurado — sem isso, a conexão roda em modo demonstração. */
export function isMetaAppConfigured(): boolean {
  return Boolean(process.env.META_APP_ID && process.env.META_APP_SECRET);
}

/**
 * Normaliza um telefone para o formato que a Cloud API espera: só dígitos,
 * com código de país. Retorna null quando não há dígitos suficientes — ou
 * quando o número parece um BR local (10-11 dígitos, DDD + número) digitado
 * sem o DDI e sem "+"/"00" explícito: sem o código de país ele nunca vai
 * bater com o "from" completo que a Cloud API envia, então tratamos como
 * inválido em vez de "normalizar" pra algo que nunca vai casar.
 */
export function normalizeMsisdn(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, "");
  // E.164 sem o "+": 8 a 15 dígitos. Um número BR completo tem 12-13.
  if (digits.length < 8 || digits.length > 15) return null;

  const hasExplicitIntlPrefix = /^(\+|00)/.test(trimmed);
  const looksLikeBareBrazilianNumber =
    !hasExplicitIntlPrefix && (digits.length === 10 || digits.length === 11) && !digits.startsWith("55");
  if (looksLikeBareBrazilianNumber) return null;

  return digits;
}

/**
 * Verifica a assinatura HMAC-SHA256 (`X-Hub-Signature-256`) que a Meta
 * assina no corpo bruto do webhook com o App Secret. Sem segredo configurado
 * (modo stub/dev, mesmo padrão do resto deste módulo), pula a verificação —
 * mas quando há um segredo configurado, uma assinatura ausente ou incorreta
 * é sempre rejeitada.
 */
export function verifyWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
  const secret = process.env.WHATSAPP_APP_SECRET || process.env.META_APP_SECRET;
  if (!secret) return true;
  if (!signatureHeader) return false;

  const expected = `sha256=${createHmac("sha256", secret).update(rawBody, "utf8").digest("hex")}`;
  const expectedBuf = Buffer.from(expected);
  const receivedBuf = Buffer.from(signatureHeader);
  if (expectedBuf.length !== receivedBuf.length) return false;
  return timingSafeEqual(expectedBuf, receivedBuf);
}

/**
 * Traduz o corpo de erro da Graph API (`{ error: { code, error_subcode, message } }`)
 * pra uma frase pt-BR acionável — em vez de expor o JSON técnico da Meta direto
 * pro usuário. Cai no texto cru (truncado) só quando o corpo não é o formato
 * esperado, pra nunca esconder um erro totalmente novo/inesperado.
 */
export function translateGraphError(status: number, rawBody: string): string {
  let code: number | undefined;
  let subcode: number | undefined;
  try {
    const parsed = JSON.parse(rawBody) as {
      error?: { code?: number; error_subcode?: number; message?: string };
    };
    code = parsed.error?.code;
    subcode = parsed.error?.error_subcode;
  } catch {
    // Corpo não é JSON — segue pro fallback genérico abaixo.
  }

  if (code === 190) {
    return "Token expirado ou inválido — gere um novo no Meta Business Manager.";
  }
  if (code === 100 || code === 33) {
    return "Não encontramos esse número ou conta — confira o Phone Number ID e o WABA ID.";
  }
  if (code === 200 || code === 10 || subcode === 2018001) {
    return "O token não tem as permissões de WhatsApp necessárias.";
  }
  if (code === 368 || code === 4 || code === 80007 || status === 429) {
    return "Muitas tentativas — aguarde alguns minutos e tente de novo.";
  }
  return "Não foi possível validar as credenciais — confira os dados e tente novamente.";
}

export type SendResult = { externalId: string; status: MessageStatus };

/**
 * Envia uma mensagem de texto. Em modo stub, "entrega" localmente.
 * Lança em caso de falha do provedor real — o chamador persiste FAILED.
 *
 * `phoneNumberId`/`token` (quando presentes) vêm da integração WhatsApp
 * conectada pela org (Embedded Signup) e têm prioridade sobre o env global —
 * isso é o que torna o envio multi-tenant. Sem nenhum dos dois, cai no stub.
 */
export async function sendWhatsAppMessage({
  to,
  body,
  phoneNumberId,
  token,
}: {
  to: string;
  body: string;
  phoneNumberId?: string | null;
  token?: string | null;
}): Promise<SendResult> {
  const phoneId = phoneNumberId || process.env.WHATSAPP_PHONE_NUMBER_ID;
  const authToken = token || process.env.WHATSAPP_TOKEN;

  if (!phoneId || !authToken) {
    // Modo stub: entrega simulada, mas rastreável.
    console.info(`[whatsapp:stub] → ${to}: ${body}`);
    return { externalId: `stub_${randomUUID()}`, status: MessageStatus.SENT };
  }

  const res = await fetch(`${GRAPH_BASE}/${phoneId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${authToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "text",
      text: { body },
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(translateGraphError(res.status, detail));
  }

  const data = (await res.json()) as { messages?: { id?: string }[] };
  const externalId = data.messages?.[0]?.id ?? `wa_${randomUUID()}`;
  return { externalId, status: MessageStatus.SENT };
}

// ============================================================
// Onboarding — Meta Embedded Signup (por organização)
// ============================================================

export type ExchangedToken = { accessToken: string; expiresAt: Date | null };

/** Troca o `code` do Embedded Signup por um token de acesso de negócio. */
export async function exchangeCodeForToken(code: string): Promise<ExchangedToken> {
  const appId = process.env.META_APP_ID as string;
  const appSecret = process.env.META_APP_SECRET as string;

  const url = new URL(`${GRAPH_BASE}/oauth/access_token`);
  url.searchParams.set("client_id", appId);
  url.searchParams.set("client_secret", appSecret);
  url.searchParams.set("code", code);

  const res = await fetch(url);
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(translateGraphError(res.status, detail));
  }

  const data = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!data.access_token) throw new Error("Resposta da Meta sem access_token");

  return {
    accessToken: data.access_token,
    expiresAt: data.expires_in ? new Date(Date.now() + data.expires_in * 1000) : null,
  };
}

export type PhoneNumberDetails = { displayPhoneNumber: string | null; verifiedName: string | null };

/** Busca o número de exibição + nome verificado do phone number conectado. */
export async function getPhoneNumberDetails(
  phoneNumberId: string,
  token: string,
): Promise<PhoneNumberDetails> {
  const url = new URL(`${GRAPH_BASE}/${phoneNumberId}`);
  url.searchParams.set("fields", "display_phone_number,verified_name");

  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(translateGraphError(res.status, detail));
  }

  const data = (await res.json()) as { display_phone_number?: string; verified_name?: string };
  return {
    displayPhoneNumber: data.display_phone_number ?? null,
    verifiedName: data.verified_name ?? null,
  };
}

/** Inscreve o app da Wave para receber webhooks desta WABA. */
export async function subscribeWabaWebhook(wabaId: string, token: string): Promise<void> {
  const res = await fetch(`${GRAPH_BASE}/${wabaId}/subscribed_apps`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(translateGraphError(res.status, detail));
  }
}

/**
 * Registra o número na Cloud API (necessário antes do primeiro envio).
 * Best-effort: números já registrados retornam erro da Meta — não é fatal
 * para o onboarding, então o chamador deve tolerar falha aqui.
 */
export async function registerPhoneNumber(phoneNumberId: string, token: string): Promise<void> {
  const res = await fetch(`${GRAPH_BASE}/${phoneNumberId}/register`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ messaging_product: "whatsapp" }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(translateGraphError(res.status, detail));
  }
}

// ---- Parsers do webhook (formato Meta Cloud API) ----

export type InboundMessage = { from: string; body: string; externalId?: string };
export type StatusUpdate = { externalId: string; status: MessageStatus };

const STATUS_MAP: Record<string, MessageStatus> = {
  sent: MessageStatus.SENT,
  delivered: MessageStatus.DELIVERED,
  read: MessageStatus.READ,
  failed: MessageStatus.FAILED,
};

type WebhookBody = {
  entry?: {
    id?: string; // WABA id — chave de roteamento multi-tenant
    changes?: {
      value?: {
        messages?: { from?: string; id?: string; text?: { body?: string }; type?: string }[];
        statuses?: { id?: string; status?: string }[];
      };
    }[];
  }[];
};

export type WebhookEntry = {
  wabaId: string | null;
  messages: InboundMessage[];
  statuses: StatusUpdate[];
};

/**
 * Agrupa o payload por WABA (`entry.id`) — é assim que o webhook roteia
 * cada evento ao tenant certo (`WhatsAppIntegration.wabaId`).
 */
export function parseWebhookEntries(payload: unknown): WebhookEntry[] {
  const body = payload as WebhookBody;
  return (body.entry ?? []).map((entry) => {
    const messages: InboundMessage[] = [];
    const statuses: StatusUpdate[] = [];
    for (const change of entry.changes ?? []) {
      for (const msg of change.value?.messages ?? []) {
        const text = msg.text?.body;
        if (msg.from && text) messages.push({ from: msg.from, body: text, externalId: msg.id });
      }
      for (const st of change.value?.statuses ?? []) {
        const mapped = st.status ? STATUS_MAP[st.status] : undefined;
        if (st.id && mapped) statuses.push({ externalId: st.id, status: mapped });
      }
    }
    return { wabaId: entry.id ?? null, messages, statuses };
  });
}
