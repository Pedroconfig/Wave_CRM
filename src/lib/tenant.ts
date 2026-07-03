import "server-only";
import { requireSession } from "@/lib/session";

export type TenantContext = {
  organizationId: string;
  userId: string;
  role: string;
};

/**
 * Tenant isolation boundary.
 *
 * Multi-tenancy in Wave is enforced in the application layer, NOT by the
 * database — the schema has no row-level security. Every query that touches
 * tenant-owned data (Contact, Company, Deal, Pipeline, Stage, Activity, Task,
 * Tag, Invitation, ...) MUST filter by the `organizationId` returned here.
 *
 * Pattern:
 *   const { organizationId } = await getTenantContext();
 *   const deals = await prisma.deal.findMany({ where: { organizationId } });
 */
export async function getTenantContext(): Promise<TenantContext> {
  const { organizationId, userId, role } = await requireSession();
  return { organizationId, userId, role };
}
