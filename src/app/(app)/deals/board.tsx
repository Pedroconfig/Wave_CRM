"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Kanban } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/format";
import { stageAccent } from "@/lib/ui";
import { matchesQuery } from "@/lib/search";
import { TagChip } from "@/components/tag-chip";
import { EntityAvatar } from "@/components/entity-avatar";
import { EmptyState } from "@/components/empty-state";
import { ListSearch } from "@/components/list-search";
import { StatusBadge, dealStatusBadge } from "@/components/status-badge";
import { moveDeal } from "./actions";

type DealCard = {
  id: string;
  title: string;
  value: number;
  currency: string;
  status: "OPEN" | "WON" | "LOST";
  subtitle: string | null;
  tags: { id: string; name: string; color: string | null }[];
};
type Column = {
  id: string;
  name: string;
  probability: number;
  deals: DealCard[];
};

export function Board({ columns }: { columns: Column[] }) {
  const router = useRouter();
  const [cols, setCols] = useState(columns);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  // Re-sync with authoritative server data after each refresh, using React's
  // "adjust state during render" pattern (avoids a setState-in-effect).
  const [prevColumns, setPrevColumns] = useState(columns);
  if (columns !== prevColumns) {
    setPrevColumns(columns);
    setCols(columns);
  }

  function columnOf(dealId: string): string | undefined {
    return cols.find((c) => c.deals.some((d) => d.id === dealId))?.id;
  }

  async function handleDrop(targetColId: string) {
    setOverCol(null);
    const id = dragId;
    setDragId(null);
    if (!id) return;
    const from = columnOf(id);
    if (!from || from === targetColId) return;

    setCols((prev) => {
      const deal = prev.flatMap((c) => c.deals).find((d) => d.id === id);
      if (!deal) return prev;
      return prev.map((c) => {
        if (c.id === from) return { ...c, deals: c.deals.filter((d) => d.id !== id) };
        if (c.id === targetColId) return { ...c, deals: [deal, ...c.deals] };
        return c;
      });
    });

    const res = await moveDeal(id, targetColId);
    if (res?.error) setCols(columns); // revert on failure
    router.refresh();
  }

  // Per-column count/total/weighted-forecast, computed over ALL deals (not
  // the filtered view) so these stay stable while search only narrows what's
  // rendered below — and the count badge can show "N de M" while filtered.
  const totals = cols.map((c) => {
    const total = c.deals.reduce((s, d) => s + d.value, 0);
    return { id: c.id, count: c.deals.length, total, w: total * (c.probability / 100) };
  });
  const maxWeighted = Math.max(1, ...totals.map((t) => t.w));
  const totalsById = new Map(totals.map((t) => [t.id, t]));

  const filteredCols = useMemo(() => {
    if (!query.trim()) return cols;
    return cols.map((c) => ({
      ...c,
      deals: c.deals.filter((d) =>
        matchesQuery([d.title, d.subtitle, ...d.tags.map((t) => t.name)], query),
      ),
    }));
  }, [cols, query]);

  return (
    <div className="flex flex-1 flex-col gap-4 overflow-hidden">
      <ListSearch
        value={query}
        onChange={setQuery}
        placeholder="Buscar negócios…"
        className="max-w-xs"
      />
      <div className="flex flex-1 gap-4 overflow-x-auto pb-4">
      {filteredCols.map((col) => {
        const accent = stageAccent(col.probability);
        const { total, w, count } = totalsById.get(col.id)!;
        const filtering = query.trim().length > 0;
        return (
          <section
            key={col.id}
            onDragOver={(e) => {
              e.preventDefault();
              setOverCol(col.id);
            }}
            onDragLeave={() => setOverCol((c) => (c === col.id ? null : c))}
            onDrop={() => handleDrop(col.id)}
            className={cn(
              "flex w-72 shrink-0 flex-col overflow-hidden rounded-xl border bg-muted/40 transition-colors",
              overCol === col.id && "border-ring bg-muted",
            )}
          >
            {/* indigo depth = probability */}
            <div style={{ backgroundColor: accent }} className="h-1" />

            <div className="px-3 pt-2.5 pb-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-normal">{col.name}</span>
                  <span
                    style={{ backgroundColor: accent }}
                    className="rounded-full px-2 py-1 text-[10px] leading-[1.15] font-normal tracking-[0.1px] tabular text-white"
                  >
                    {col.probability}%
                  </span>
                </div>
                <span className="text-xs text-muted-foreground tabular">
                  {filtering ? `${col.deals.length} de ${count}` : count}
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-background">
                <div
                  style={{ width: `${(w / maxWeighted) * 100}%`, backgroundColor: accent }}
                  className="h-full rounded-full"
                />
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground tabular">
                Ponderado {formatCurrency(w)}
              </p>
            </div>

            <div className="flex flex-col gap-2 px-2 pb-2">
              {col.deals.map((deal) => {
                const badge = dealStatusBadge(deal.status);
                return (
                  <Link
                    key={deal.id}
                    href={`/deals/${deal.id}`}
                    draggable
                    onDragStart={() => setDragId(deal.id)}
                    onDragEnd={() => setDragId(null)}
                    style={{ borderLeftColor: accent }}
                    className={cn(
                      "block cursor-grab rounded-lg border border-l-2 bg-card p-3.5 shadow-[0_1px_3px_rgba(0,55,112,0.08)] transition-[opacity,box-shadow] hover:shadow-[0_8px_24px_rgba(0,55,112,0.08),0_2px_6px_rgba(0,55,112,0.04)] active:cursor-grabbing",
                      dragId === deal.id && "opacity-50",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-normal leading-tight">
                        {deal.title}
                      </span>
                      {deal.status !== "OPEN" && (
                        <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
                      )}
                    </div>
                    <div className="mt-1.5 font-display text-sm font-normal tabular tracking-[-0.03em]">
                      {formatCurrency(deal.value, deal.currency)}
                    </div>
                    {deal.subtitle && (
                      <div className="mt-2 flex items-center gap-1.5">
                        <EntityAvatar
                          name={deal.subtitle}
                          size="sm"
                          ringColor={col.probability >= 60 ? accent : undefined}
                        />
                        <span className="truncate text-xs text-muted-foreground">
                          {deal.subtitle}
                        </span>
                      </div>
                    )}
                    {deal.tags.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {deal.tags.map((t) => (
                          <TagChip key={t.id} name={t.name} color={t.color} />
                        ))}
                      </div>
                    )}
                  </Link>
                );
              })}
              {col.deals.length === 0 && (
                <div className="rounded-md border border-dashed">
                  <EmptyState
                    icon={Kanban}
                    tone="neutral"
                    compact
                    title={
                      query.trim()
                        ? `Nenhum resultado para "${query}"`
                        : "Arraste negócios para cá"
                    }
                    className="py-6"
                  />
                </div>
              )}
            </div>

            <div className="mt-auto border-t px-3 py-2 text-xs text-muted-foreground">
              Total <span className="tabular text-foreground">{formatCurrency(total)}</span>
            </div>
          </section>
        );
      })}
      </div>
    </div>
  );
}
