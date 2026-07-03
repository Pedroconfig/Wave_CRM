import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { setSession } from "@/lib/session";
import { registerSchema, slugify } from "@/lib/validation";
import { defaultPipelineData } from "@/lib/pipeline";

export async function POST(request: Request) {
  const parsed = registerSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Dados inválidos" },
      { status: 400 },
    );
  }
  const { orgName, name, email, password } = parsed.data;

  // Email is globally unique in the schema.
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { error: "Já existe uma conta com este email" },
      { status: 409 },
    );
  }

  // Ensure a unique slug for the organization.
  const base = slugify(orgName);
  let slug = base;
  if (await prisma.organization.findUnique({ where: { slug } })) {
    slug = `${base}-${Math.random().toString(36).slice(2, 6)}`;
  }

  const passwordHash = await hashPassword(password);

  // The first user of a new organization is its OWNER.
  const user = await prisma.$transaction(async (tx) => {
    const org = await tx.organization.create({
      data: { name: orgName, slug },
    });
    // Every new org starts with a usable pipeline + stages.
    await tx.pipeline.create({ data: defaultPipelineData(org.id) });
    return tx.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: UserRole.OWNER,
        organizationId: org.id,
      },
    });
  });

  await setSession({
    userId: user.id,
    organizationId: user.organizationId,
    role: user.role,
    email: user.email,
    name: user.name,
  });

  return NextResponse.json({ ok: true });
}
