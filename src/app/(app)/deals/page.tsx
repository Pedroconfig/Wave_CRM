import Link from "next/link";
import { Plus } from "@phosphor-icons/react/ssr";
import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { getOrCreateDefaultPipelineId } from "@/lib/pipeline";
import { getDynamicStageProbabilities } from "@/lib/forecast";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { Board } from "./board";

export default async function DealsPage() {
  const { organizationId } = await getTenantContext();
  const pipelineId = await getOrCreateDefaultPipelineId(organizationId);

  const pipeline = await prisma.pipeline.findFirstOrThrow({
    where: { id: pipelineId, organizationId },
    select: {
      id: true,
      name: true,
      stages: {
        orderBy: { order: "asc" },
        select: {
          id: true,
          name: true,
          probability: true,
          deals: {
            where: { organizationId },
            orderBy: { createdAt: "desc" },
            select: {
              id: true,
              title: true,
              value: true,
              currency: true,
              status: true,
              contact: { select: { firstName: true, lastName: true } },
              company: { select: { name: true } },
              tags: { select: { id: true, name: true, color: true } },
            },
          },
        },
      },
    },
  });

  const probabilities = await getDynamicStageProbabilities({
    organizationId,
    pipelineId,
    stages: pipeline.stages.map((stage) => ({
      id: stage.id,
      probability: stage.probability,
    })),
  });

  // Map to plain, serializable data for the client board (Decimal -> number).
  const columns = pipeline.stages.map((stage) => ({
    id: stage.id,
    name: stage.name,
    probability: probabilities[stage.id]?.probability ?? stage.probability ?? 0,
    deals: stage.deals.map((d) => ({
      id: d.id,
      title: d.title,
      value: Number(d.value),
      currency: d.currency,
      status: d.status,
      subtitle:
        d.company?.name ??
        (d.contact
          ? `${d.contact.firstName} ${d.contact.lastName ?? ""}`.trim()
          : null),
      tags: d.tags,
    })),
  }));

  return (
    <main className="flex flex-1 flex-col px-6 py-8">
      <PageHeader
        title="Negócios"
        subtitle={pipeline.name}
        action={
          <Link href="/deals/new" className={buttonVariants()}>
            <Plus size={16} /> Novo negócio
          </Link>
        }
      />
      <Board columns={columns} />
    </main>
  );
}
