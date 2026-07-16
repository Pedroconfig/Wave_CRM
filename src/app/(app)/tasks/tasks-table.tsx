"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, MagnifyingGlass } from "@phosphor-icons/react";
import { matchesQuery } from "@/lib/search";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { ListSearch } from "@/components/list-search";
import { StatusBadge, taskStatusBadge } from "@/components/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { setTaskStatus } from "./actions";

export type TaskRow = {
  id: string;
  title: string;
  dueDate: Date | null;
  status: "PENDING" | "DONE" | "CANCELLED";
  ownerName: string;
  linkName: string;
};

export function TasksTable({
  tasks,
  todayUTC,
}: {
  tasks: TaskRow[];
  todayUTC: Date;
}) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(
    () =>
      tasks.filter((t) => matchesQuery([t.title, t.ownerName, t.linkName], query)),
    [tasks, query],
  );

  return (
    <>
      <ListSearch
        value={query}
        onChange={setQuery}
        placeholder="Buscar tarefas…"
        className="mb-4 max-w-xs"
      />

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card">
          <EmptyState
            icon={MagnifyingGlass}
            tone="neutral"
            title={`Nenhum resultado para "${query}"`}
            description="Tente buscar por outro título, responsável ou vínculo."
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Título</TableHead>
                <TableHead>Vencimento</TableHead>
                <TableHead>Vínculo</TableHead>
                <TableHead>Responsável</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-0" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((t) => {
                const overdue =
                  t.status === "PENDING" && t.dueDate && t.dueDate < todayUTC;
                const badge = taskStatusBadge(t.status);
                return (
                  <TableRow key={t.id}>
                    <TableCell className="font-normal">
                      <Link href={`/tasks/${t.id}`} className="hover:underline">
                        {t.title}
                      </Link>
                    </TableCell>
                    <TableCell
                      className={cn(
                        "tabular",
                        overdue && "font-normal text-overdue",
                      )}
                    >
                      {t.dueDate ? formatDate(t.dueDate) : "—"}
                    </TableCell>
                    <TableCell>{t.linkName}</TableCell>
                    <TableCell>{t.ownerName}</TableCell>
                    <TableCell>
                      <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
                    </TableCell>
                    <TableCell className="text-right">
                      {t.status === "PENDING" && (
                        <form action={setTaskStatus}>
                          <input type="hidden" name="id" value={t.id} />
                          <input type="hidden" name="status" value="DONE" />
                          <Button type="submit" variant="ghost" size="sm">
                            <Check size={16} /> Concluir
                          </Button>
                        </form>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
