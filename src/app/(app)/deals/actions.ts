"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ActivityType, DealStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";
import { dealSchema, optionalField } from "@/lib/validation";
import { getOrCreateDefaultPipelineId } from "@/lib/pipeline";
import { resolveTagIds } from "@/lib/tags";

export type DealActionState = { error?: string } | null;

async function belongsToOrg(
  model: "stage" | "contact" | "company" | "pipeline",
  id: string,
  organizationId: string,
): Promise<boolean> {
  const where = { id, organizationId };
  const select = { id: true };
  switch (model) {
    case "stage":
      return Boolean(await prisma.stage.findFirst({ where, select }));
    case "contact":
      return Boolean(await prisma.contact.findFirst({ where, select }));
    case "company":
      return Boolean(await prisma.company.findFirst({ where, select }));
    case "pipeline":
      return Boolean(await prisma.pipeline.findFirst({ where, select }));
  }
}

function parseExpectedCloseDate(
  formData: FormData,
): { date: Date | null } | { error: string } {
  const raw = optionalField(formData, "expectedCloseDate");
  if (!raw) return { date: null };
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return { error: "Data inválida" };
  return { date };
}

/** Build the shared, org-validated fields used by create and update. */
async function buildDealData(
  formData: FormData,
  organizationId: string,
): Promise<
  | {
      data: {
        title: string;
        value: number;
        currency: string;
        stageId: string;
        contactId: string | null;
        companyId: string | null;
        expectedCloseDate: Date | null;
      };
    }
  | { error: string }
> {
  const parsed = dealSchema.safeParse({
    title: String(formData.get("title") ?? "").trim(),
    value: String(formData.get("value") ?? "0").trim() || "0",
    currency: String(formData.get("currency") ?? "BRL"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }

  const stageId = optionalField(formData, "stageId");
  if (!stageId || !(await belongsToOrg("stage", stageId, organizationId))) {
    return { error: "Estágio inválido" };
  }

  const contactId = optionalField(formData, "contactId");
  if (contactId && !(await belongsToOrg("contact", contactId, organizationId))) {
    return { error: "Contato inválido" };
  }
  const companyId = optionalField(formData, "companyId");
  if (companyId && !(await belongsToOrg("company", companyId, organizationId))) {
    return { error: "Empresa inválida" };
  }

  const date = parseExpectedCloseDate(formData);
  if ("error" in date) return { error: date.error };

  return {
    data: {
      title: parsed.data.title,
      value: parsed.data.value,
      currency: parsed.data.currency,
      stageId,
      contactId: contactId ?? null,
      companyId: companyId ?? null,
      expectedCloseDate: date.date,
    },
  };
}

export async function createDeal(
  _prev: DealActionState,
  formData: FormData,
): Promise<DealActionState> {
  const { organizationId, userId } = await getTenantContext();

  // Pipeline comes from a hidden field; fall back to the org's default.
  let pipelineId = optionalField(formData, "pipelineId");
  if (!pipelineId || !(await belongsToOrg("pipeline", pipelineId, organizationId))) {
    pipelineId = await getOrCreateDefaultPipelineId(organizationId);
  }

  const built = await buildDealData(formData, organizationId);
  if ("error" in built) return { error: built.error };
  const tagIds = await resolveTagIds(formData, organizationId);

  await prisma.deal.create({
    data: {
      ...built.data,
      value: new Prisma.Decimal(built.data.value),
      organizationId,
      ownerId: userId,
      pipelineId,
      tags: { connect: tagIds.map((id) => ({ id })) },
    },
  });

  revalidatePath("/deals");
  redirect("/deals");
}

export async function updateDeal(
  _prev: DealActionState,
  formData: FormData,
): Promise<DealActionState> {
  const { organizationId } = await getTenantContext();
  const id = String(formData.get("id") ?? "");

  const built = await buildDealData(formData, organizationId);
  if ("error" in built) return { error: built.error };
  const tagIds = await resolveTagIds(formData, organizationId);

  // Verify ownership first (scoped), then update by id so we can write tags.
  const owned = await prisma.deal.findFirst({
    where: { id, organizationId },
    select: { id: true },
  });
  if (!owned) return { error: "Negócio não encontrado" };

  await prisma.deal.update({
    where: { id },
    data: {
      ...built.data,
      value: new Prisma.Decimal(built.data.value),
      tags: { set: tagIds.map((id) => ({ id })) },
    },
  });

  revalidatePath("/deals");
  redirect("/deals");
}

/** Move a deal to another stage and log a STAGE_CHANGE activity. */
export async function moveDeal(
  dealId: string,
  toStageId: string,
): Promise<DealActionState> {
  const { organizationId, userId } = await getTenantContext();

  const deal = await prisma.deal.findFirst({
    where: { id: dealId, organizationId },
    select: { id: true, stageId: true },
  });
  if (!deal) return { error: "Negócio não encontrado" };
  if (!(await belongsToOrg("stage", toStageId, organizationId))) {
    return { error: "Estágio inválido" };
  }
  if (deal.stageId === toStageId) return null;

  await prisma.$transaction([
    prisma.deal.update({ where: { id: deal.id }, data: { stageId: toStageId } }),
    prisma.activity.create({
      data: {
        type: ActivityType.STAGE_CHANGE,
        organizationId,
        userId,
        dealId: deal.id,
        metadata: { fromStageId: deal.stageId, toStageId },
      },
    }),
  ]);

  revalidatePath("/deals");
  return null;
}

export async function setDealStatus(formData: FormData): Promise<void> {
  const { organizationId } = await getTenantContext();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as DealStatus;

  const data: Prisma.DealUpdateManyMutationInput = {
    status,
    wonAt: status === DealStatus.WON ? new Date() : null,
    lostAt: status === DealStatus.LOST ? new Date() : null,
    lostReason:
      status === DealStatus.LOST
        ? (optionalField(formData, "lostReason") ?? null)
        : null,
  };

  await prisma.deal.updateMany({ where: { id, organizationId }, data });

  revalidatePath("/deals");
  redirect("/deals");
}

export async function deleteDeal(formData: FormData): Promise<void> {
  const { organizationId } = await getTenantContext();
  const id = String(formData.get("id") ?? "");

  await prisma.deal.deleteMany({ where: { id, organizationId } });

  revalidatePath("/deals");
  redirect("/deals");
}
