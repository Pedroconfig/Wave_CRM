"use client";

import { useMemo, useState } from "react";
import {
  ArrowsLeftRight,
  ChatCircle,
  CheckCircle,
  Envelope,
  MagnifyingGlass,
  Note,
  Phone,
  Users,
} from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import { matchesQuery } from "@/lib/search";
import { EmptyState } from "@/components/empty-state";
import { ListSearch } from "@/components/list-search";
import { deleteActivity } from "@/app/(app)/activities/actions";

// Keyed by string (not the Prisma enum) so this stays a lean client bundle —
// client components must not import @prisma/client.
const ICON: Record<string, Icon> = {
  NOTE: Note,
  MESSAGE: ChatCircle,
  EMAIL: Envelope,
  CALL: Phone,
  MEETING: Users,
  STAGE_CHANGE: ArrowsLeftRight,
  TASK_DONE: CheckCircle,
};

export type TimelineItem = {
  id: string;
  typeKey: string;
  label: string;
  detail: string;
  system: boolean;
  manual: boolean;
  userName: string;
  timestamp: string;
};

export function TimelineList({
  items,
  dealId,
  contactId,
}: {
  items: TimelineItem[];
  dealId?: string;
  contactId?: string;
}) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(
    () => items.filter((a) => matchesQuery([a.label, a.detail, a.userName], query)),
    [items, query],
  );

  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">Nenhuma atividade ainda.</p>;
  }

  return (
    <>
      <ListSearch
        value={query}
        onChange={setQuery}
        placeholder="Buscar na timeline…"
        className="mb-4 max-w-xs"
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={MagnifyingGlass}
          tone="neutral"
          compact
          title={`Nenhum resultado para "${query}"`}
        />
      ) : (
        <ol className="flex flex-col">
          {filtered.map((a, i) => {
            const ActivityIcon = ICON[a.typeKey] ?? Note;
            const last = i === filtered.length - 1;
            return (
              <li key={a.id} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <span
                    className={
                      a.system
                        ? "icon-chip icon-chip-sm bg-primary/12 text-primary"
                        : "icon-chip icon-chip-sm bg-muted text-muted-foreground"
                    }
                  >
                    <ActivityIcon size={14} weight={a.system ? "duotone" : "regular"} />
                  </span>
                  {!last && <span className="w-px flex-1 bg-border" />}
                </div>
                <div className="flex-1 pb-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-normal">{a.label}</span>
                    <span className="text-xs text-muted-foreground tabular">
                      {a.userName} · {a.timestamp}
                    </span>
                  </div>
                  <div className="mt-0.5 text-sm text-muted-foreground whitespace-pre-wrap">
                    {a.detail}
                  </div>
                  {a.manual && (
                    <form action={deleteActivity} className="mt-1">
                      <input type="hidden" name="id" value={a.id} />
                      {dealId && <input type="hidden" name="dealId" value={dealId} />}
                      {contactId && (
                        <input type="hidden" name="contactId" value={contactId} />
                      )}
                      <button
                        type="submit"
                        className="text-xs text-muted-foreground underline-offset-2 hover:text-destructive hover:underline"
                      >
                        excluir
                      </button>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}
