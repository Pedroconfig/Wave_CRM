"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { matchesQuery } from "@/lib/search";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { ListSearch } from "@/components/list-search";
import { TagChip } from "@/components/tag-chip";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export type TagRow = {
  id: string;
  name: string;
  color: string | null;
  contactCount: number;
  dealCount: number;
};

export function TagsTable({ tags }: { tags: TagRow[] }) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(
    () => tags.filter((t) => matchesQuery([t.name], query)),
    [tags, query],
  );

  return (
    <>
      <ListSearch
        value={query}
        onChange={setQuery}
        placeholder="Buscar tags…"
        className="mb-4 max-w-xs"
      />

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card">
          <EmptyState
            icon={MagnifyingGlass}
            tone="neutral"
            title={`Nenhum resultado para "${query}"`}
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tag</TableHead>
                <TableHead>Contatos</TableHead>
                <TableHead>Negócios</TableHead>
                <TableHead className="w-0" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>
                    <TagChip name={t.name} color={t.color} />
                  </TableCell>
                  <TableCell>{t.contactCount}</TableCell>
                  <TableCell>{t.dealCount}</TableCell>
                  <TableCell className="text-right">
                    <Link
                      href={`/tags/${t.id}`}
                      className={buttonVariants({ variant: "ghost", size: "sm" })}
                    >
                      Editar
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
