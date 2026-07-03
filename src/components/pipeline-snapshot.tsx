import { stageAccent } from "@/lib/ui";

const COLUMNS = [
  {
    name: "Qualificação",
    probability: 25,
    deals: [{ title: "Aurora Tech - licenças", value: "R$ 18.400" }],
  },
  {
    name: "Proposta",
    probability: 55,
    deals: [
      { title: "Norte Log - expansão", value: "R$ 42.000" },
      { title: "Vetor SA", value: "R$ 9.200" },
    ],
  },
  {
    name: "Fechamento",
    probability: 85,
    deals: [{ title: "Cedro Corp - renovação", value: "R$ 61.500" }],
  },
];

/**
 * Static, non-interactive echo of the pipeline board — the auth brand
 * panel's "quiet" alternative to a decorative gradient mesh. Mirrors the
 * probability-as-indigo-depth signature from `deals/board.tsx`.
 */
export function PipelineSnapshot() {
  return (
    <div aria-hidden className="flex gap-3 saturate-75 opacity-90">
      {COLUMNS.map((col) => {
        const accent = stageAccent(col.probability);
        return (
          <div
            key={col.name}
            className="flex w-40 shrink-0 flex-col overflow-hidden rounded-xl border border-white/10 bg-white/5"
          >
            <div style={{ backgroundColor: accent }} className="h-1" />
            <div className="flex items-center justify-between gap-2 px-2.5 pt-2 pb-1.5">
              <span className="truncate text-[11px] font-normal text-sidebar-foreground/80">
                {col.name}
              </span>
              <span
                style={{ backgroundColor: accent }}
                className="rounded-full px-1.5 py-0.5 text-[9px] font-normal text-white tabular"
              >
                {col.probability}%
              </span>
            </div>
            <div className="flex flex-col gap-1.5 px-2 pb-2">
              {col.deals.map((deal) => (
                <div
                  key={deal.title}
                  style={{ borderLeftColor: accent }}
                  className="rounded-md border border-l-2 border-white/10 bg-white/5 p-2"
                >
                  <p className="truncate text-[10px] leading-tight text-sidebar-foreground/90">
                    {deal.title}
                  </p>
                  <p className="mt-1 text-[10px] tabular text-sidebar-foreground/60">
                    {deal.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
