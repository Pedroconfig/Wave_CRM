import "server-only";
import { prisma } from "@/lib/prisma";

/**
 * Read the submitted `tagIds` and keep only those that belong to this tenant.
 * Prevents attaching another org's tag via a forged form value.
 */
export async function resolveTagIds(
  formData: FormData,
  organizationId: string,
): Promise<string[]> {
  const ids = formData
    .getAll("tagIds")
    .map((v) => String(v))
    .filter(Boolean);
  if (ids.length === 0) return [];

  const owned = await prisma.tag.findMany({
    where: { organizationId, id: { in: ids } },
    select: { id: true },
  });
  return owned.map((t) => t.id);
}
