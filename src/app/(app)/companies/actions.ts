"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";
import { companySchema, optionalField } from "@/lib/validation";

export type CompanyActionState = { error?: string } | null;

function parseCompanyForm(formData: FormData) {
  return companySchema.safeParse({
    name: String(formData.get("name") ?? "").trim(),
    domain: optionalField(formData, "domain"),
    phone: optionalField(formData, "phone"),
    industry: optionalField(formData, "industry"),
  });
}

export async function createCompany(
  _prev: CompanyActionState,
  formData: FormData,
): Promise<CompanyActionState> {
  const { organizationId } = await getTenantContext();
  const parsed = parseCompanyForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }

  await prisma.company.create({
    data: { ...parsed.data, organizationId },
  });

  revalidatePath("/companies");
  redirect("/companies");
}

export async function updateCompany(
  _prev: CompanyActionState,
  formData: FormData,
): Promise<CompanyActionState> {
  const { organizationId } = await getTenantContext();
  const id = String(formData.get("id") ?? "");
  const parsed = parseCompanyForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }

  // Scope by organizationId so one tenant can never edit another's company.
  const result = await prisma.company.updateMany({
    where: { id, organizationId },
    data: parsed.data,
  });
  if (result.count === 0) {
    return { error: "Empresa não encontrada" };
  }

  revalidatePath("/companies");
  redirect("/companies");
}

export async function deleteCompany(formData: FormData): Promise<void> {
  const { organizationId } = await getTenantContext();
  const id = String(formData.get("id") ?? "");

  // Contacts/deals referencing this company have companyId set to null
  // (optional relation → SetNull), they are not deleted.
  await prisma.company.deleteMany({ where: { id, organizationId } });

  revalidatePath("/companies");
  revalidatePath("/contacts");
  redirect("/companies");
}
