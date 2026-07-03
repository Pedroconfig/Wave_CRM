"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";
import { optionalField, tagSchema } from "@/lib/validation";

export type TagActionState = { error?: string } | null;

function isUniqueViolation(e: unknown): boolean {
  return (
    e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002"
  );
}

function parseTagForm(formData: FormData) {
  return tagSchema.safeParse({
    name: String(formData.get("name") ?? "").trim(),
    color: optionalField(formData, "color"),
  });
}

export async function createTag(
  _prev: TagActionState,
  formData: FormData,
): Promise<TagActionState> {
  const { organizationId } = await getTenantContext();
  const parsed = parseTagForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }

  try {
    await prisma.tag.create({
      data: { name: parsed.data.name, color: parsed.data.color, organizationId },
    });
  } catch (e) {
    if (isUniqueViolation(e)) return { error: "Já existe uma tag com esse nome" };
    throw e;
  }

  revalidatePath("/tags");
  redirect("/tags");
}

export async function updateTag(
  _prev: TagActionState,
  formData: FormData,
): Promise<TagActionState> {
  const { organizationId } = await getTenantContext();
  const id = String(formData.get("id") ?? "");
  const parsed = parseTagForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }

  const owned = await prisma.tag.findFirst({
    where: { id, organizationId },
    select: { id: true },
  });
  if (!owned) return { error: "Tag não encontrada" };

  try {
    await prisma.tag.update({
      where: { id },
      data: { name: parsed.data.name, color: parsed.data.color ?? null },
    });
  } catch (e) {
    if (isUniqueViolation(e)) return { error: "Já existe uma tag com esse nome" };
    throw e;
  }

  revalidatePath("/tags");
  redirect("/tags");
}

export async function deleteTag(formData: FormData): Promise<void> {
  const { organizationId } = await getTenantContext();
  const id = String(formData.get("id") ?? "");

  // Deleting a tag also removes its join rows (implicit m2m) — contacts/deals stay.
  await prisma.tag.deleteMany({ where: { id, organizationId } });

  revalidatePath("/tags");
  redirect("/tags");
}
