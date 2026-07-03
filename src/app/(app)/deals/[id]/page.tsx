import { notFound } from "next/navigation";
import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { getDynamicStageProbabilities } from "@/lib/forecast";
import { formatCurrency, formatCurrencyInput } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ActivityTimeline } from "@/components/activity-timeline";
import { StageProgress } from "@/components/stage-progress";
import { deleteDeal, setDealStatus, updateDeal } from "../actions";
import { DealForm } from "../deal-form";

export default async function EditDealPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { organizationId } = await getTenantContext();

  const deal = await prisma.deal.findFirst({
    where: { id, organizationId },
    include: { tags: { select: { id: true } } },
  });
  if (!deal) notFound();

  const [stages, contacts, companies, allTags, activities] = await Promise.all([
    prisma.stage.findMany({
      where: { organizationId, pipelineId: deal.pipelineId },
      orderBy: { order: "asc" },
      select: { id: true, name: true, probability: true },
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
    prisma.activity.findMany({
      where: { organizationId, dealId: deal.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        type: true,
        body: true,
        createdAt: true,
        metadata: true,
        user: { select: { name: true } },
      },
    }),
  ]);

  const probabilities = await getDynamicStageProbabilities({
    organizationId,
    pipelineId: deal.pipelineId,
    stages: stages.map((stage) => ({
      id: stage.id,
      probability: stage.probability,
    })),
  });

  const stageNames = Object.fromEntries(stages.map((s) => [s.id, s.name]));
  const currentStageProbability =
    probabilities[deal.stageId]?.probability ??
    stages.find((s) => s.id === deal.stageId)?.probability ??
    0;

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-8">
      <div className="mb-6 flex items-center gap-3">
        <h1 className="font-display text-[32px] leading-[1.1] font-normal tracking-[-0.64px]">Editar negócio</h1>
        <span className="text-sm text-muted-foreground">
          {formatCurrency(Number(deal.value), deal.currency)} · {deal.status}
        </span>
      </div>

      <DealForm
        action={updateDeal}
        dealId={deal.id}
        stages={stages}
        contacts={contacts.map((c) => ({
          id: c.id,
          name: `${c.firstName} ${c.lastName ?? ""}`.trim(),
        }))}
        companies={companies}
        tags={allTags}
        selectedTagIds={deal.tags.map((t) => t.id)}
        submitLabel="Salvar alterações"
        defaultValues={{
          title: deal.title,
          value: formatCurrencyInput(Number(deal.value)),
          currency: deal.currency,
          stageId: deal.stageId,
          contactId: deal.contactId ?? "",
          companyId: deal.companyId ?? "",
          expectedCloseDate: deal.expectedCloseDate
            ? deal.expectedCloseDate.toISOString().slice(0, 10)
            : "",
        }}
      />

      <div className="mt-10 flex flex-wrap items-end gap-6 border-t pt-6">
        <div className="w-full">
          <h2 className="mb-2 text-[18px] leading-[1.4] font-light">Situação</h2>
          <StageProgress
            stages={stages}
            currentStageId={deal.stageId}
            probability={currentStageProbability}
          />
          <div className="mt-4 flex flex-wrap items-end gap-3">
            {deal.status !== "WON" && (
              <form action={setDealStatus}>
                <input type="hidden" name="id" value={deal.id} />
                <input type="hidden" name="status" value="WON" />
                <Button type="submit" size="sm">
                  Marcar como ganho
                </Button>
              </form>
            )}
            {deal.status !== "LOST" && (
              <form action={setDealStatus} className="flex items-end gap-2">
                <input type="hidden" name="id" value={deal.id} />
                <input type="hidden" name="status" value="LOST" />
                <div className="flex flex-col gap-1">
                  <label htmlFor="lostReason" className="text-xs text-muted-foreground">
                    Motivo da perda
                  </label>
                  <Input
                    id="lostReason"
                    name="lostReason"
                    className="h-8 w-48"
                    placeholder="opcional"
                  />
                </div>
                <Button type="submit" size="sm" variant="outline">
                  Marcar como perdido
                </Button>
              </form>
            )}
            {deal.status !== "OPEN" && (
              <form action={setDealStatus}>
                <input type="hidden" name="id" value={deal.id} />
                <input type="hidden" name="status" value="OPEN" />
                <Button type="submit" size="sm" variant="outline">
                  Reabrir
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>

      <div className="mt-8 border-t pt-6">
        <h2 className="text-[18px] leading-[1.4] font-light text-destructive">Zona de perigo</h2>
        <p className="mb-3 text-sm text-muted-foreground">
          Excluir remove o negócio e seu histórico de atividades.
        </p>
        <form action={deleteDeal}>
          <input type="hidden" name="id" value={deal.id} />
          <Button type="submit" variant="destructive" size="sm">
            Excluir negócio
          </Button>
        </form>
      </div>

      <ActivityTimeline
        activities={activities}
        stageNames={stageNames}
        dealId={deal.id}
      />
    </main>
  );
}
