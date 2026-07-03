import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { getOrCreateDefaultPipelineId } from "@/lib/pipeline";
import { createDeal } from "../actions";
import { DealForm } from "../deal-form";

export default async function NewDealPage() {
  const { organizationId } = await getTenantContext();
  const pipelineId = await getOrCreateDefaultPipelineId(organizationId);

  const [stages, contacts, companies, tags] = await Promise.all([
    prisma.stage.findMany({
      where: { organizationId, pipelineId },
      orderBy: { order: "asc" },
      select: { id: true, name: true },
    }),
    prisma.contact.findMany({
      where: { organizationId },
      orderBy: { firstName: "asc" },
      select: { id: true, firstName: true, lastName: true },
    }),
    prisma.company.findMany({
      where: { organizationId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.tag.findMany({
      where: { organizationId },
      orderBy: { name: "asc" },
      select: { id: true, name: true, color: true },
    }),
  ]);

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-8">
      <h1 className="mb-6 font-display text-[32px] leading-[1.1] font-normal tracking-[-0.64px]">Novo negócio</h1>
      <DealForm
        action={createDeal}
        pipelineId={pipelineId}
        stages={stages}
        contacts={contacts.map((c) => ({
          id: c.id,
          name: `${c.firstName} ${c.lastName ?? ""}`.trim(),
        }))}
        companies={companies}
        tags={tags}
        submitLabel="Criar negócio"
      />
    </main>
  );
}
