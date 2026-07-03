import { UserRole } from "@prisma/client";

// Who can manage the team (send/revoke invitations).
export const MANAGEMENT_ROLES: UserRole[] = [UserRole.OWNER, UserRole.ADMIN];

// Roles that can be handed out via an invitation. OWNER is never invitable —
// it belongs to whoever registered the organization.
export const INVITABLE_ROLES: UserRole[] = [
  UserRole.ADMIN,
  UserRole.MANAGER,
  UserRole.SALES,
];

const LABELS: Record<UserRole, string> = {
  OWNER: "Proprietário",
  ADMIN: "Administrador",
  MANAGER: "Gerente",
  SALES: "Vendedor",
};

export function roleLabel(role: UserRole | string): string {
  return LABELS[role as UserRole] ?? String(role);
}

export function canManageTeam(role: UserRole | string): boolean {
  return role === UserRole.OWNER || role === UserRole.ADMIN;
}
