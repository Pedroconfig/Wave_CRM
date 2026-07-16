"use server";

import { revalidatePath } from "next/cache";
import { IntegrationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";
import { canManageTeam } from "@/lib/roles";
import { connectWhatsAppSchema, manualWhatsAppSchema } from "@/lib/validation";
import {
  exchangeCodeForToken,
  getPhoneNumberDetails,
  registerPhoneNumber,
  subscribeWabaWebhook,
} from "@/lib/whatsapp";

export type IntegrationActionState = { ok?: boolean; error?: string } | null;

/**
 * Conclui o onboarding guiado do WhatsApp:
 *   Integrações → Conectar → Embedded Signup (Meta autentica o admin) →
 *   frontend devolve { code, wabaId, phoneNumberId } → aqui trocamos o code
 *   por token, confirmamos o webhook na WABA e salvamos a integração da org.
 *
 * Sem `code` (app Meta não configurado ou botão "demonstração"), conecta em
 * modo demo — útil para testar o fluxo completo (incl. a aba Conversas) sem
 * um número WhatsApp real.
 */
export async function connectWhatsApp(input: {
  code?: string;
  wabaId?: string;
  phoneNumberId?: string;
}): Promise<IntegrationActionState> {
  const { organizationId, userId, role } = await getTenantContext();
  if (!canManageTeam(role)) {
    return { error: "Sem permissão para conectar integrações" };
  }

  const parsed = connectWhatsAppSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }
  const { code, wabaId, phoneNumberId } = parsed.data;

  if (!code || !wabaId || !phoneNumberId) {
    // Modo demonstração: sem app Meta configurado, simula uma conexão
    // funcional (mesma UI, mesmo roteamento de conversas) sem token real.
    await prisma.whatsAppIntegration.upsert({
      where: { organizationId },
      create: {
        organizationId,
        status: IntegrationStatus.CONNECTED,
        wabaId: `demo_${organizationId}`,
        phoneNumberId: `demo_${organizationId}`,
        displayPhoneNumber: "+55 11 90000-0000",
        verifiedName: "WhatsApp (demonstração)",
        webhookSubscribed: false,
        error: null,
        connectedById: userId,
        connectedAt: new Date(),
      },
      update: {
        status: IntegrationStatus.CONNECTED,
        wabaId: `demo_${organizationId}`,
        phoneNumberId: `demo_${organizationId}`,
        displayPhoneNumber: "+55 11 90000-0000",
        verifiedName: "WhatsApp (demonstração)",
        accessToken: null,
        tokenExpiresAt: null,
        webhookSubscribed: false,
        error: null,
        connectedById: userId,
        connectedAt: new Date(),
      },
    });
    revalidatePath("/integrations");
    return { ok: true };
  }

  try {
    const { accessToken, expiresAt } = await exchangeCodeForToken(code);
    const details = await getPhoneNumberDetails(phoneNumberId, accessToken);
    await subscribeWabaWebhook(wabaId, accessToken);
    // Best-effort: números já registrados retornam erro da Meta — não é fatal.
    await registerPhoneNumber(phoneNumberId, accessToken).catch(() => {});

    await prisma.whatsAppIntegration.upsert({
      where: { organizationId },
      create: {
        organizationId,
        status: IntegrationStatus.CONNECTED,
        wabaId,
        phoneNumberId,
        displayPhoneNumber: details.displayPhoneNumber,
        verifiedName: details.verifiedName,
        accessToken,
        tokenExpiresAt: expiresAt,
        webhookSubscribed: true,
        error: null,
        connectedById: userId,
        connectedAt: new Date(),
      },
      update: {
        status: IntegrationStatus.CONNECTED,
        wabaId,
        phoneNumberId,
        displayPhoneNumber: details.displayPhoneNumber,
        verifiedName: details.verifiedName,
        accessToken,
        tokenExpiresAt: expiresAt,
        webhookSubscribed: true,
        error: null,
        connectedById: userId,
        connectedAt: new Date(),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Falha desconhecida";
    await prisma.whatsAppIntegration.upsert({
      where: { organizationId },
      create: { organizationId, status: IntegrationStatus.ERROR, error: message },
      update: { status: IntegrationStatus.ERROR, error: message },
    });
    revalidatePath("/integrations");
    return { error: "Não foi possível concluir a conexão com a Meta — tente novamente" };
  }

  revalidatePath("/integrations");
  return { ok: true };
}

/**
 * Conecta o WhatsApp com credenciais que o próprio cliente insere (WABA ID,
 * Phone Number ID, Access Token — obtidos no Meta Business Manager). É o
 * caminho prático pra quem já tem um número WhatsApp Business real, sem
 * depender de um app Meta com Embedded Signup aprovado.
 *
 * Os três campos são exatamente o que a Graph API exige (ver src/lib/whatsapp.ts):
 * o token vai no header Authorization de toda chamada; phoneNumberId e wabaId
 * vão no path das chamadas que seguem, na ordem em que a Meta as espera.
 */
export async function connectWhatsAppManual(
  _prev: IntegrationActionState,
  formData: FormData,
): Promise<IntegrationActionState> {
  const { organizationId, userId, role } = await getTenantContext();
  if (!canManageTeam(role)) {
    return { error: "Sem permissão para conectar integrações" };
  }

  const parsed = manualWhatsAppSchema.safeParse({
    wabaId: String(formData.get("wabaId") ?? ""),
    phoneNumberId: String(formData.get("phoneNumberId") ?? ""),
    accessToken: String(formData.get("accessToken") ?? ""),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }
  const { wabaId, phoneNumberId, accessToken } = parsed.data;

  try {
    // 1) Valida token + phoneNumberId e busca nome/número exibidos.
    const details = await getPhoneNumberDetails(phoneNumberId, accessToken);
    // 2) Inscreve o app pra receber webhooks desta WABA — essencial pro inbound.
    await subscribeWabaWebhook(wabaId, accessToken);
    // 3) Best-effort: número já registrado retorna erro da Meta, não é fatal.
    await registerPhoneNumber(phoneNumberId, accessToken).catch(() => {});

    await prisma.whatsAppIntegration.upsert({
      where: { organizationId },
      create: {
        organizationId,
        status: IntegrationStatus.CONNECTED,
        wabaId,
        phoneNumberId,
        displayPhoneNumber: details.displayPhoneNumber,
        verifiedName: details.verifiedName,
        accessToken,
        tokenExpiresAt: null,
        webhookSubscribed: true,
        error: null,
        connectedById: userId,
        connectedAt: new Date(),
      },
      update: {
        status: IntegrationStatus.CONNECTED,
        wabaId,
        phoneNumberId,
        displayPhoneNumber: details.displayPhoneNumber,
        verifiedName: details.verifiedName,
        accessToken,
        tokenExpiresAt: null,
        webhookSubscribed: true,
        error: null,
        connectedById: userId,
        connectedAt: new Date(),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Falha desconhecida";
    await prisma.whatsAppIntegration.upsert({
      where: { organizationId },
      create: { organizationId, status: IntegrationStatus.ERROR, error: message },
      update: { status: IntegrationStatus.ERROR, error: message },
    });
    revalidatePath("/integrations");
    return { error: `Não foi possível validar as credenciais: ${message}` };
  }

  revalidatePath("/integrations");
  return { ok: true };
}

/** Desconecta o WhatsApp da org — os dados sensíveis (token) são apagados. */
export async function disconnectWhatsApp(): Promise<IntegrationActionState> {
  const { organizationId, role } = await getTenantContext();
  if (!canManageTeam(role)) {
    return { error: "Sem permissão para desconectar integrações" };
  }

  await prisma.whatsAppIntegration.updateMany({
    where: { organizationId },
    data: {
      status: IntegrationStatus.DISCONNECTED,
      accessToken: null,
      tokenExpiresAt: null,
      webhookSubscribed: false,
      error: null,
    },
  });

  revalidatePath("/integrations");
  return { ok: true };
}
