"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChatCircle, Plus } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { matchesQuery } from "@/lib/search";
import { EntityAvatar } from "@/components/entity-avatar";
import { EmptyState } from "@/components/empty-state";
import { ListSearch } from "@/components/list-search";
import { buttonVariants } from "@/components/ui/button";

export type RailItem = {
  id: string;
  name: string;
  snippet: string;
  time: string;
  outbound: boolean;
};

export function ConversationRail({ items }: { items: RailItem[] }) {
  const pathname = usePathname();
  const [query, setQuery] = useState("");

  const filtered = useMemo(
    () => items.filter((c) => matchesQuery([c.name, c.snippet], query)),
    [items, query],
  );

  return (
    <aside className="flex w-full shrink-0 flex-col border-r border-border md:w-80">
      <div className="flex h-14 items-center justify-between border-b border-border px-4">
        <h1 className="font-display text-[17px] font-normal tracking-tight">Conversas</h1>
        <Link
          href="/conversations/new"
          className={cn(buttonVariants({ size: "sm" }), "gap-1")}
        >
          <Plus size={15} weight="bold" />
          Nova
        </Link>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={ChatCircle}
          tone="primary"
          title="Nenhuma conversa ainda"
          description="Inicie uma conversa com um contato para falar por WhatsApp."
        />
      ) : (
        <>
          <div className="border-b border-border p-3">
            <ListSearch value={query} onChange={setQuery} placeholder="Buscar conversas…" />
          </div>
          {filtered.length === 0 ? (
            <EmptyState
              icon={ChatCircle}
              tone="neutral"
              compact
              title={`Nenhum resultado para "${query}"`}
              className="px-4"
            />
          ) : (
            <nav className="flex flex-1 flex-col overflow-y-auto">
              {filtered.map((c) => {
                const active = pathname === `/conversations/${c.id}`;
                return (
                  <Link
                    key={c.id}
                    href={`/conversations/${c.id}`}
                    className={cn(
                      "flex items-center gap-3 border-b border-border/60 px-4 py-3 transition-colors",
                      active ? "bg-primary/8" : "hover:bg-muted/60",
                    )}
                  >
                    <EntityAvatar name={c.name} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm font-normal">{c.name}</span>
                        <span className="tabular shrink-0 text-[11px] text-muted-foreground">
                          {c.time}
                        </span>
                      </div>
                      <p className="truncate text-[13px] text-muted-foreground">
                        {c.outbound && <span className="text-foreground/50">Você: </span>}
                        {c.snippet}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </nav>
          )}
        </>
      )}
    </aside>
  );
}
