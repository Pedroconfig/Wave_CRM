"use server";

import { redirect } from "next/navigation";
import { InvitationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { setSession } from "@/lib/session";
import { acceptInviteSchema } from "@/lib/validation";

export type AcceptActionState = { error?: string } | null;

export async function acceptInvitation(
  _prev: AcceptActionState,
  formData: FormData,
): Promise<AcceptActionState> {
  const token = String(formData.get("token") ?? "");
  const parsed = acceptInviteSchema.safeParse({
    name: String(formData.get("name") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }

  const invitation = await prisma.invitation.findUnique({ where: { token } });
  if (!invitation) return { error: "Convite inválido" };
  if (invitation.status !== InvitationStatus.PENDING) {
    return { error: "Este convite não está mais disponível" };
  }
  if (invitation.expiresAt < new Date()) {
    await prisma.invitation.update({
      where: { id: invitation.id },
      data: { status: InvitationStatus.EXPIRED },
    });
    return { error: "Este convite expirou" };
  }

  // Email is globally unique; the invited address must not already have an account.
  const existingUser = await prisma.user.findUnique({
    where: { email: invitation.email },
    select: { id: true },
  });
  if (existingUser) {
    return { error: "Já existe uma conta com este email" };
  }

  const org = await prisma.organization.findUniqueOrThrow({
    where: { id: invitation.organizationId },
    select: { seatLimit: true },
  });
  const userCount = await prisma.user.count({
    where: { organizationId: invitation.organizationId },
  });
  if (userCount >= org.seatLimit) {
    return { error: "A organização atingiu o limite de assentos" };
  }

  const passwordHash = await hashPassword(parsed.data.password);

  // Role comes from the invitation — never from this form.
  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        name: parsed.data.name,
        email: invitation.email,
        passwordHash,
        role: invitation.role,
        organizationId: invitation.organizationId,
      },
    });
    await tx.invitation.update({
      where: { id: invitation.id },
      data: { status: InvitationStatus.ACCEPTED },
    });
    return created;
  });

  await setSession({
    userId: user.id,
    organizationId: user.organizationId,
    role: user.role,
    email: user.email,
    name: user.name,
  });

  redirect("/dashboard");
}
