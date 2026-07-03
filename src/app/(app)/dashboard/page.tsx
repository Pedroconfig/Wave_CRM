import Link from "next/link";
import {
  ArrowRight,
  CurrencyDollar,
  Kanban,
  ListChecks,
  Users,
} from "@phosphor-icons/react/ssr";
import { requireSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { getOrCreateDefaultPipelineId } from "@/lib/pipeline";
import { getDynamicStageProbabilities } from "@/lib/forecast";
import { formatCurrency, formatDate } from "@/lib/format";
import { stageAccent } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { StatCard } from "@/components/stat-card";
import { StatusBadge, dealStatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import { Reveal } from "@/components/reveal";
import { buttonVariants } from "@/components/ui/button";

export default async function DashboardPage() {
  const session = await requireSession();
  const orgId = session.organizationId;
  const pipelineId = await getOrCreateDefaultPipelineId(orgId);

  const [org, stages, openCount, contactCount, pendingTasks, recentDeals, upcomingTasks] =
    await Promise.all([
      prisma.organization.findUnique({
        where: { id: orgId },
        select: { name: true },
      }),
      prisma.stage.findMany({
        where: { organizationId: orgId, pipelineId },
        select: {
          id: true,
          probability: true,
          deals: { where: { organizationId: orgId, status: "OPEN" }, select: { value: true } },
        },
      }),
      prisma.deal.count({ where: { organizationId: orgId, status: "OPEN" } }),
      prisma.contact.count({ where: { organizationId: orgId } }),
      prisma.task.count({ where: { organizationId: orgId, status: "PENDING" } }),
      prisma.deal.findMany({
        where: { organizationId: orgId },
        orderBy: { createdAt: "desc" },
        take: 6,
        select: {
          id: true,
          title: true,
          value: true,
          currency: true,
          status: true,
          stage: { select: { id: true, name: true, probability: true } },
        },
      }),
      prisma.task.findMany({
        where: { organizationId: orgId, status: "PENDING" },
        orderBy: { dueDate: { sort: "asc", nulls: "last" } },
        take: 6,
        select: {
          id: true,
          title: true,
          dueDate: true,
          deal: { select: { title: true } },
          contact: { select: { firstName: true, lastName: true } },
        },
      }),
    ]);

  const probabilities = await getDynamicStageProbabilities({
    organizationId: orgId,
    pipelineId,
    stages: stages.map((stage) => ({
      id: stage.id,
      probability: stage.probability,
    })),
  });

  const forecast = stages.reduce(
    (sum, s) =>
      sum +
      s.deals.reduce((a, d) => a + Number(d.value), 0) *
        ((probabilities[s.id]?.probability ?? s.probability ?? 0) / 100),
    0,
  );

  const todayUTC = new Date(new Date().toISOString().slice(0, 10));

  return (
    <main className="w-full">
      {/* gradient mesh — the in-app hero equivalent, contained to the top band */}
      <div className="relative overflow-hidden border-b bg-card">
        <div className="bg-mesh" />
        <div className="relative mx-auto w-full max-w-5xl px-6 pt-10 pb-8">
          <p className="text-[10px] leading-[1.15] font-normal uppercase tracking-[0.1px] text-muted-foreground">
            {org?.name}
          </p>
          <h1 className="mt-1 font-display text-[48px] leading-[1.1] font-normal tracking-[-1.1px] text-balance">
            Olá, {session.name.split(" ")[0]}
          </h1>
          <p className="mt-1.5 text-[15px] font-light text-muted-foreground">
            Sua visão geral de hoje
          </p>
        </div>
      </div>

      <div className="mx-auto w-full max-w-5xl px-6 py-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Reveal index={0}>
            <StatCard
              label="Forecast ponderado"
              value={formatCurrency(forecast)}
              hint="pipeline em aberto"
              icon={CurrencyDollar}
              tone="primary"
              accent
            />
          </Reveal>
          <Reveal index={1}>
            <StatCard
              label="Negócios abertos"
              value={String(openCount)}
              icon={Kanban}
              tone="primary"
            />
          </Reveal>
          <Reveal index={2}>
            <StatCard label="Contatos" value={String(contactCount)} icon={Users} tone="neutral" />
          </Reveal>
          <Reveal index={3}>
            <StatCard
              label="Tarefas pendentes"
              value={String(pendingTasks)}
              icon={ListChecks}
              tone={pendingTasks > 0 ? "overdue" : "neutral"}
            />
          </Reveal>
        </div>

        <div className="mt-8">
          <h2 className="mb-3 font-display text-[18px] leading-[1.4] font-normal">
            Atalhos
          </h2>
          <div className="flex flex-wrap gap-2">
            <Link href="/deals/new" className={buttonVariants()}>
              Novo negócio
            </Link>
            <Link href="/contacts/new" className={buttonVariants({ variant: "outline" })}>
              Novo contato
            </Link>
            <Link href="/tasks/new" className={buttonVariants({ variant: "outline" })}>
              Nova tarefa
            </Link>
            <Link href="/reports" className={buttonVariants({ variant: "outline" })}>
              Ver relatórios
            </Link>
          </div>
        </div>

        {/* composited dashboard panels — recent pipeline activity + follow-ups,
            side by side per the brand's multi-panel dashboard-mockup signature */}
        <div className="mt-10 grid gap-4 lg:grid-cols-2">
          <Reveal index={4}>
            <section className="rounded-xl border bg-card p-6 shadow-[0_8px_24px_rgba(0,55,112,0.08),0_2px_6px_rgba(0,55,112,0.04)]">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-[18px] leading-[1.4] font-normal">
                  Negócios recentes
                </h2>
                <Link
                  href="/deals"
                  className="flex items-center gap-1 text-[13px] leading-[1.4] font-normal tracking-[-0.39px] text-primary hover:underline"
                >
                  Ver todos <ArrowRight size={14} />
                </Link>
              </div>
              {recentDeals.length === 0 ? (
                <EmptyState
                  icon={Kanban}
                  tone="primary"
                  compact
                  title="Nenhum negócio ainda"
                  description="Crie o primeiro negócio para começar a acompanhar seu pipeline."
                  action={
                    <Link href="/deals/new" className={buttonVariants({ variant: "outline", size: "sm" })}>
                      Criar negócio
                    </Link>
                  }
                />
              ) : (
                <ul className="flex flex-col divide-y divide-border">
                  {recentDeals.map((deal) => {
                    const probability =
                      probabilities[deal.stage.id]?.probability ?? deal.stage.probability;
                    const accent = stageAccent(probability);
                    const badge = dealStatusBadge(deal.status);
                    return (
                      <li key={deal.id}>
                        <Link
                          href={`/deals/${deal.id}`}
                          className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              style={{ backgroundColor: accent }}
                              className="size-2 shrink-0 rounded-full"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-normal">{deal.title}</p>
                              <p className="text-[13px] leading-[1.4] font-normal tracking-[-0.39px] text-muted-foreground">
                                {deal.stage.name}
                              </p>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            {deal.status !== "OPEN" && (
                              <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
                            )}
                            <span className="font-display text-sm font-normal tabular tracking-[-0.03em]">
                              {formatCurrency(Number(deal.value), deal.currency)}
                            </span>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </Reveal>

          <Reveal index={5}>
            <section className="rounded-xl border bg-card p-6 shadow-[0_8px_24px_rgba(0,55,112,0.08),0_2px_6px_rgba(0,55,112,0.04)]">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-[18px] leading-[1.4] font-normal">
                  Próximas tarefas
                </h2>
                <Link
                  href="/tasks"
                  className="flex items-center gap-1 text-[13px] leading-[1.4] font-normal tracking-[-0.39px] text-primary hover:underline"
                >
                  Ver todas <ArrowRight size={14} />
                </Link>
              </div>
              {upcomingTasks.length === 0 ? (
                <EmptyState
                  icon={ListChecks}
                  tone="neutral"
                  compact
                  title="Nenhuma tarefa pendente"
                  description="Você está em dia — crie uma tarefa para um próximo follow-up."
                  action={
                    <Link href="/tasks/new" className={buttonVariants({ variant: "outline", size: "sm" })}>
                      Criar tarefa
                    </Link>
                  }
                />
              ) : (
                <ul className="flex flex-col divide-y divide-border">
                  {upcomingTasks.map((task) => {
                    const overdue = task.dueDate ? task.dueDate < todayUTC : false;
                    const link = task.deal
                      ? task.deal.title
                      : task.contact
                        ? `${task.contact.firstName} ${task.contact.lastName ?? ""}`.trim()
                        : null;
                    return (
                      <li key={task.id}>
                        <Link
                          href={`/tasks/${task.id}`}
                          className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-normal">{task.title}</p>
                            <p
                              className={cn(
                                "text-[13px] leading-[1.4] font-normal tracking-[-0.39px] tabular text-muted-foreground",
                                overdue && "text-overdue",
                              )}
                            >
                              {task.dueDate ? formatDate(task.dueDate) : "Sem prazo"}
                              {link && ` · ${link}`}
                            </p>
                          </div>
                          {overdue && <StatusBadge tone="overdue">Atrasada</StatusBadge>}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </Reveal>
        </div>
      </div>
    </main>
  );
}
