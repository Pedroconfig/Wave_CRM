"use server";

import { revalidatePath } from "next/cache";
import { ActivityType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";
import { optionalField } from "@/lib/validation";
import { MANUAL_ACTIVITY_TYPES } from "@/lib/activity";

export type ActivityActionState = { ok?: boolean; error?: string } | null;

/** Resolve the timeline target (a deal or a contact) and confirm tenant ownership. */
async function resolveTarget(
  formData: FormData,
  organizationId: string,
): Promise<
  | { dealId: string; contactId: null; path: string }
  | { dealId: null; contactId: string; path: string }
  | { error: string }
> {
  const dealId = optionalField(formData, "dealId");
  const contactId = optionalField(formData, "contactId");

  if (dealId && !contactId) {
    const deal = await prisma.deal.findFirst({
      where: { id: dealId, organizationId },
      select: { id: true },
    });
    if (!deal) return { error: "Negócio inválido" };
    return { dealId, contactId: null, path: `/deals/${dealId}` };
  }
  if (contactId && !dealId) {
    const contact = await prisma.contact.findFirst({
      where: { id: contactId, organizationId },
      select: { id: true },
    });
    if (!contact) return { error: "Contato inválido" };
    return { dealId: null, contactId, path: `/contacts/${contactId}` };
  }
  return { error: "Alvo inválido" };
}

export async function createActivity(
  _prev: ActivityActionState,
  formData: FormData,
): Promise<ActivityActionState> {
  const { organizationId, userId } = await getTenantContext();

  const type = String(formData.get("type") ?? "") as ActivityType;
  if (!MANUAL_ACTIVITY_TYPES.includes(type)) {
    return { error: "Tipo inválido" };
  }

  const body = optionalField(formData, "body");
  if (!body) return { error: "Escreva algo antes de adicionar" };

  const target = await resolveTarget(formData, organizationId);
  if ("error" in target) return { error: target.error };

  await prisma.activity.create({
    data: {
      type,
      body,
      organizationId,
      userId,
      dealId: target.dealId,
      contactId: target.contactId,
    },
  });

  revalidatePath(target.path);
  return { ok: true };
}

export async function deleteActivity(formData: FormData): Promise<void> {
  const { organizationId } = await getTenantContext();
  const id = String(formData.get("id") ?? "");

  const target = await resolveTarget(formData, organizationId);
  if ("error" in target) return;

  // Only manual activities can be deleted; system logs (STAGE_CHANGE, TASK_DONE) stay.
  await prisma.activity.deleteMany({
    where: { id, organizationId, type: { in: MANUAL_ACTIVITY_TYPES } },
  });

  revalidatePath(target.path);
}
