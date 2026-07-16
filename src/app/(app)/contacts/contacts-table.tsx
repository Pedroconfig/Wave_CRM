"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { matchesQuery } from "@/lib/search";
import { buttonVariants } from "@/components/ui/button";
import { EntityAvatar } from "@/components/entity-avatar";
import { EmptyState } from "@/components/empty-state";
import { ListSearch } from "@/components/list-search";
import { TagChip } from "@/components/tag-chip";
import { MagnifyingGlass } from "@phosphor-icons/react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export type ContactRow = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  source: string | null;
  companyName: string | null;
  tags: { id: string; name: string; color: string | null }[];
};

export function ContactsTable({ contacts }: { contacts: ContactRow[] }) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(
    () =>
      contacts.filter((c) =>
        matchesQuery(
          [c.name, c.email, c.phone, c.companyName, ...c.tags.map((t) => t.name)],
          query,
        ),
      ),
    [contacts, query],
  );

  return (
    <>
      <ListSearch
        value={query}
        onChange={setQuery}
        placeholder="Buscar contatos…"
        className="mb-4 max-w-xs"
      />

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card">
          <EmptyState
            icon={MagnifyingGlass}
            tone="neutral"
            title={`Nenhum resultado para "${query}"`}
            description="Tente buscar por outro nome, email ou empresa."
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Nome</TableHead>
                <TableHead>Empresa</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Telefone</TableHead>
                <TableHead>Origem</TableHead>
                <TableHead className="w-0" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((c) => (
                <TableRow key={c.id} className="group">
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <EntityAvatar name={c.name} />
                      <div className="flex flex-col gap-1">
                        <span className="font-normal">{c.name}</span>
                        {c.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {c.tags.map((t) => (
                              <TagChip key={t.id} name={t.name} color={t.color} />
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{c.companyName ?? "—"}</TableCell>
                  <TableCell>{c.email ?? "—"}</TableCell>
                  <TableCell className="tabular">{c.phone ?? "—"}</TableCell>
                  <TableCell>{c.source ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    <Link
                      href={`/contacts/${c.id}`}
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
