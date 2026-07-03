import { prisma } from "@/lib/prisma";

/**
 * Prisma `data` for creating an organization's starter pipeline with stages.
 * Shared by registration and the seed so every tenant begins with a usable board.
 */
export function defaultPipelineData(organizationId: string) {
  return {
    name: "Pipeline de Vendas",
    isDefault: true,
    organizationId,
    stages: {
      create: [
        { name: "Novo", order: 0, probability: 10, organizationId },
        { name: "Qualificado", order: 1, probability: 30, organizationId },
        { name: "Proposta", order: 2, probability: 60, organizationId },
        { name: "Negociação", order: 3, probability: 80, organizationId },
      ],
    },
  };
}

/**
 * Return the org's default pipeline id, creating the starter pipeline on first
 * access (covers orgs created before pipelines existed).
 */
export async function getOrCreateDefaultPipelineId(
  organizationId: string,
): Promise<string> {
  const existing = await prisma.pipeline.findFirst({
    where: { organizationId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    select: { id: true },
  });
  if (existing) return existing.id;

  const created = await prisma.pipeline.create({
    data: defaultPipelineData(organizationId),
    select: { id: true },
  });
  return created.id;
}
