import { ChartLineUp, CurrencyDollar, Kanban, Target, Trophy } from "@phosphor-icons/react/ssr";
import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { getOrCreateDefaultPipelineId } from "@/lib/pipeline";
import { getDynamicStageProbabilities } from "@/lib/forecast";
import { formatCurrency } from "@/lib/format";
import { stageAccent } from "@/lib/ui";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Reveal } from "@/components/reveal";

const MONTH_LABEL = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" });

export default async function ReportsPage() {
  const { organizationId } = await getTenantContext();
  const pipelineId = await getOrCreateDefaultPipelineId(organizationId);

  const sixMonthsAgo = new Date();
  sixMonthsAgo.setUTCDate(1);
  sixMonthsAgo.setUTCHours(0, 0, 0, 0);
  sixMonthsAgo.setUTCMonth(sixMonthsAgo.getUTCMonth() - 5);

  const [stages, wonAgg, lostAgg, wonDeals] = await Promise.all([
    prisma.stage.findMany({
      where: { organizationId, pipelineId },
      orderBy: { order: "asc" },
      select: {
        id: true,
        name: true,
        probability: true,
        deals: {
          where: { organizationId, status: "OPEN" },
          select: { value: true },
        },
      },
    }),
    prisma.deal.aggregate({
      where: { organizationId, status: "WON" },
      _count: true,
      _sum: { value: true },
    }),
    prisma.deal.aggregate({
      where: { organizationId, status: "LOST" },
      _count: true,
      _sum: { value: true },
    }),
    prisma.deal.findMany({
      where: { organizationId, status: "WON", wonAt: { gte: sixMonthsAgo } },
      select: { value: true, wonAt: true },
    }),
  ]);

  // Last 6 calendar months (oldest → newest), won revenue bucketed per month.
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(sixMonthsAgo);
    d.setUTCMonth(d.getUTCMonth() + i);
    return { key: `${d.getUTCFullYear()}-${d.getUTCMonth()}`, date: d, total: 0 };
  });
  for (const deal of wonDeals) {
    if (!deal.wonAt) continue;
    const key = `${deal.wonAt.getUTCFullYear()}-${deal.wonAt.getUTCMonth()}`;
    const bucket = months.find((m) => m.key === key);
    if (bucket) bucket.total += Number(deal.value);
  }
  const maxMonthly = Math.max(1, ...months.map((m) => m.total));

  const probabilities = await getDynamicStageProbabilities({
    organizationId,
    pipelineId,
    stages: stages.map((stage) => ({
      id: stage.id,
      probability: stage.probability,
    })),
  });

  const rows = stages.map((s) => {
    const total = s.deals.reduce((sum, d) => sum + Number(d.value), 0);
    const prob = probabilities[s.id]?.probability ?? s.probability ?? 0;
    return {
      id: s.id,
      name: s.name,
      count: s.deals.length,
      total,
      prob,
      weighted: (total * prob) / 100,
    };
  });

  const openCount = rows.reduce((s, r) => s + r.count, 0);
  const openTotal = rows.reduce((s, r) => s + r.total, 0);
  const forecast = rows.reduce((s, r) => s + r.weighted, 0);
  const maxWeighted = Math.max(1, ...rows.map((r) => r.weighted));

  const wonCount = wonAgg._count;
  const wonTotal = Number(wonAgg._sum.value ?? 0);
  const lostCount = lostAgg._count;
  const lostTotal = Number(lostAgg._sum.value ?? 0);
  const closed = wonCount + lostCount;
  const winRate = closed > 0 ? Math.round((wonCount / closed) * 100) : 0;

  const statusRows = [
    { label: "Aberto", count: openCount, total: openTotal, color: "var(--primary)" },
    { label: "Ganho", count: wonCount, total: wonTotal, color: "var(--won)" },
    { label: "Perdido", count: lostCount, total: lostTotal, color: "var(--lost)" },
  ];
  const maxStatusTotal = Math.max(1, ...statusRows.map((r) => r.total));

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-8">
      <PageHeader
        title="Relatórios"
        subtitle="Forecast do pipeline · valores somados em BRL"
      />

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Reveal index={0}>
          <StatCard
            label="Forecast ponderado"
            value={formatCurrency(forecast)}
            hint="valor × probabilidade"
            icon={CurrencyDollar}
            tone="primary"
            accent
          />
        </Reveal>
        <Reveal index={1}>
          <StatCard
            label="Negócios abertos"
            value={String(openCount)}
            hint={formatCurrency(openTotal)}
            icon={Kanban}
            tone="primary"
          />
        </Reveal>
        <Reveal index={2}>
          <StatCard
            label="Ganhos"
            value={formatCurrency(wonTotal)}
            hint={`${wonCount} negócio${wonCount === 1 ? "" : "s"}`}
            icon={Trophy}
            tone="won"
            sparkline={months.map((m) => m.total)}
          />
        </Reveal>
        <Reveal index={3}>
          <StatCard
            label="Taxa de conversão"
            value={`${winRate}%`}
            hint={`${wonCount} ganhos / ${lostCount} perdidos`}
            icon={Target}
            tone={winRate >= 50 ? "won" : "overdue"}
          />
        </Reveal>
      </div>

      <Reveal index={4}>
        <section>
          <h2 className="mb-3 font-display text-[18px] leading-[1.4] font-normal">
            Forecast por estágio
          </h2>
          <div className="flex flex-col gap-4 rounded-xl border bg-card p-6 shadow-[0_1px_3px_rgba(0,55,112,0.08)]">
            {rows.map((r) => {
              const accent = stageAccent(r.prob);
              return (
                <div key={r.id} className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="flex items-center gap-2 font-normal">
                      {r.name}
                      <span
                        style={{ backgroundColor: accent }}
                        className="rounded-full px-2 py-1 text-[10px] leading-[1.15] font-normal tracking-[0.1px] tabular text-white"
                      >
                        {r.prob}%
                      </span>
                      <span className="text-xs font-normal text-muted-foreground tabular">
                        {r.count} aberto{r.count === 1 ? "" : "s"}
                      </span>
                    </span>
                    <span className="font-display font-normal tabular tracking-[-0.03em]">
                      {formatCurrency(r.weighted)}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${(r.weighted / maxWeighted) * 100}%`,
                        background: `linear-gradient(90deg, color-mix(in srgb, ${accent} 70%, white), ${accent})`,
                      }}
                    />
                  </div>
                  <span className="text-xs text-muted-foreground tabular">
                    Total em aberto: {formatCurrency(r.total)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </Reveal>

      {/* composited dashboard panels — revenue trend + status mix, side by
          side per the brand's multi-panel dashboard-mockup signature */}
      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <Reveal index={5}>
          <section className="rounded-xl border bg-card p-6 shadow-[0_8px_24px_rgba(0,55,112,0.08),0_2px_6px_rgba(0,55,112,0.04)]">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-[18px] leading-[1.4] font-normal">
                Receita ganha por mês
              </h2>
              <span className="flex items-center gap-1 text-[13px] leading-[1.4] font-normal tracking-[-0.39px] text-muted-foreground">
                <ChartLineUp size={14} /> {formatCurrency(maxMonthly)} pico
              </span>
            </div>
            <div className="flex h-40 items-end gap-3">
              {months.map((m) => (
                <div key={m.key} className="group/bar relative flex flex-1 flex-col items-center gap-2">
                  {m.total > 0 && (
                    <span className="pointer-events-none absolute -top-1 left-1/2 z-10 -translate-x-1/2 -translate-y-full rounded-md bg-foreground px-2 py-1 text-[11px] font-normal whitespace-nowrap text-background opacity-0 shadow-sm transition-opacity group-hover/bar:opacity-100">
                      {formatCurrency(m.total)}
                    </span>
                  )}
                  <div className="flex h-24 w-full items-end overflow-hidden rounded-md bg-muted">
                    <div
                      className="w-full rounded-md transition-[height]"
                      style={{
                        height: `${Math.max(4, (m.total / maxMonthly) * 100)}%`,
                        background:
                          "linear-gradient(180deg, color-mix(in srgb, var(--primary) 60%, white), var(--primary))",
                      }}
                    />
                  </div>
                  <span className="text-[10px] leading-[1.15] font-normal uppercase tracking-[0.1px] text-muted-foreground">
                    {MONTH_LABEL.format(m.date).replace(".", "")}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </Reveal>

        <Reveal index={6}>
          <section className="rounded-xl border bg-card p-6 shadow-[0_8px_24px_rgba(0,55,112,0.08),0_2px_6px_rgba(0,55,112,0.04)]">
            <h2 className="mb-4 font-display text-[18px] leading-[1.4] font-normal">
              Negócios por status
            </h2>
            <div className="flex flex-col gap-4">
              {statusRows.map((r) => (
                <div key={r.label} className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="flex items-center gap-2 font-normal">
                      {r.label}
                      <span className="text-xs font-normal text-muted-foreground tabular">
                        {r.count} negócio{r.count === 1 ? "" : "s"}
                      </span>
                    </span>
                    <span className="font-display font-normal tabular tracking-[-0.03em]">
                      {formatCurrency(r.total)}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${(r.total / maxStatusTotal) * 100}%`,
                        background: `linear-gradient(90deg, color-mix(in srgb, ${r.color} 70%, white), ${r.color})`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </Reveal>
      </div>
    </main>
  );
}
