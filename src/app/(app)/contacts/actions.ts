"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";
import { contactSchema, optionalField } from "@/lib/validation";
import { resolveTagIds } from "@/lib/tags";

export type ContactActionState = { error?: string } | null;

function parseContactForm(formData: FormData) {
  return contactSchema.safeParse({
    firstName: String(formData.get("firstName") ?? "").trim(),
    lastName: optionalField(formData, "lastName"),
    email: optionalField(formData, "email"),
    phone: optionalField(formData, "phone"),
    source: optionalField(formData, "source"),
  });
}

/**
 * Resolve the optional company selection, ensuring it belongs to this tenant.
 * Returns the company id, `null` (no company / cleared), or an error.
 */
async function resolveCompanyId(
  formData: FormData,
  organizationId: string,
): Promise<{ companyId: string | null } | { error: string }> {
  const companyId = optionalField(formData, "companyId");
  if (!companyId) return { companyId: null };
  const company = await prisma.company.findFirst({
    where: { id: companyId, organizationId },
    select: { id: true },
  });
  if (!company) return { error: "Empresa inválida" };
  return { companyId: company.id };
}

export async function createContact(
  _prev: ContactActionState,
  formData: FormData,
): Promise<ContactActionState> {
  const { organizationId, userId } = await getTenantContext();
  const parsed = parseContactForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }
  const company = await resolveCompanyId(formData, organizationId);
  if ("error" in company) return { error: company.error };
  const tagIds = await resolveTagIds(formData, organizationId);

  await prisma.contact.create({
    data: {
      ...parsed.data,
      organizationId,
      ownerId: userId,
      companyId: company.companyId,
      tags: { connect: tagIds.map((id) => ({ id })) },
    },
  });

  revalidatePath("/contacts");
  redirect("/contacts");
}

export async function updateContact(
  _prev: ContactActionState,
  formData: FormData,
): Promise<ContactActionState> {
  const { organizationId } = await getTenantContext();
  const id = String(formData.get("id") ?? "");
  const parsed = parseContactForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }
  const company = await resolveCompanyId(formData, organizationId);
  if ("error" in company) return { error: company.error };
  const tagIds = await resolveTagIds(formData, organizationId);

  // Verify ownership first (scoped), then update by id so we can write the
  // tags relation (`set` isn't available on updateMany).
  const owned = await prisma.contact.findFirst({
    where: { id, organizationId },
    select: { id: true },
  });
  if (!owned) return { error: "Contato não encontrado" };

  await prisma.contact.update({
    where: { id },
    data: {
      ...parsed.data,
      companyId: company.companyId,
      tags: { set: tagIds.map((id) => ({ id })) },
    },
  });

  revalidatePath("/contacts");
  redirect("/contacts");
}

export async function deleteContact(formData: FormData): Promise<void> {
  const { organizationId } = await getTenantContext();
  const id = String(formData.get("id") ?? "");

  await prisma.contact.deleteMany({ where: { id, organizationId } });

  revalidatePath("/contacts");
  redirect("/contacts");
}
