"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { InvitationStatus, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";
import { canManageTeam } from "@/lib/roles";
import { inviteSchema } from "@/lib/validation";

export type InviteActionState = { ok?: boolean; error?: string } | null;

const INVITE_TTL_DAYS = 7;

export async function createInvitation(
  _prev: InviteActionState,
  formData: FormData,
): Promise<InviteActionState> {
  const { organizationId, userId, role } = await getTenantContext();
  if (!canManageTeam(role)) return { error: "Sem permissão para convidar" };

  const parsed = inviteSchema.safeParse({
    email: String(formData.get("email") ?? "").trim(),
    role: String(formData.get("role") ?? ""),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }
  const { email, role: invitedRole } = parsed.data;

  // Email is globally unique to a user; if it already belongs to someone, block.
  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (existingUser) {
    return { error: "Já existe um usuário com este email" };
  }

  const [org, userCount, pendingCount, existingInvite] = await Promise.all([
    prisma.organization.findUniqueOrThrow({
      where: { id: organizationId },
      select: { seatLimit: true },
    }),
    prisma.user.count({ where: { organizationId } }),
    prisma.invitation.count({
      where: { organizationId, status: InvitationStatus.PENDING },
    }),
    prisma.invitation.findUnique({
      where: { organizationId_email: { organizationId, email } },
      select: { status: true },
    }),
  ]);

  const alreadyReserved = existingInvite?.status === InvitationStatus.PENDING;
  if (!alreadyReserved && userCount + pendingCount >= org.seatLimit) {
    return { error: "Limite de assentos atingido" };
  }

  const token = randomBytes(24).toString("base64url");
  const expiresAt = new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000);

  // Upsert so a previously revoked/expired invite can be re-sent (unique on org+email).
  await prisma.invitation.upsert({
    where: { organizationId_email: { organizationId, email } },
    create: {
      email,
      role: invitedRole as UserRole,
      token,
      expiresAt,
      organizationId,
      invitedById: userId,
      status: InvitationStatus.PENDING,
    },
    update: {
      role: invitedRole as UserRole,
      token,
      expiresAt,
      invitedById: userId,
      status: InvitationStatus.PENDING,
    },
  });

  revalidatePath("/team");
  return { ok: true };
}

export async function revokeInvitation(formData: FormData): Promise<void> {
  const { organizationId, role } = await getTenantContext();
  if (!canManageTeam(role)) return;

  const id = String(formData.get("id") ?? "");
  await prisma.invitation.updateMany({
    where: { id, organizationId, status: InvitationStatus.PENDING },
    data: { status: InvitationStatus.REVOKED },
  });

  revalidatePath("/team");
}
