"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { matchesQuery } from "@/lib/search";
import { buttonVariants } from "@/components/ui/button";
import { EntityAvatar } from "@/components/entity-avatar";
import { EmptyState } from "@/components/empty-state";
import { ListSearch } from "@/components/list-search";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export type CompanyRow = {
  id: string;
  name: string;
  domain: string | null;
  industry: string | null;
  contactCount: number;
};

export function CompaniesTable({ companies }: { companies: CompanyRow[] }) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(
    () => companies.filter((c) => matchesQuery([c.name, c.domain, c.industry], query)),
    [companies, query],
  );

  return (
    <>
      <ListSearch
        value={query}
        onChange={setQuery}
        placeholder="Buscar empresas…"
        className="mb-4 max-w-xs"
      />

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card">
          <EmptyState
            icon={MagnifyingGlass}
            tone="neutral"
            title={`Nenhum resultado para "${query}"`}
            description="Tente buscar por outro nome, domínio ou setor."
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Nome</TableHead>
                <TableHead>Domínio</TableHead>
                <TableHead>Setor</TableHead>
                <TableHead>Contatos</TableHead>
                <TableHead className="w-0" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <EntityAvatar name={c.name} />
                      <span className="font-normal">{c.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>{c.domain ?? "—"}</TableCell>
                  <TableCell>{c.industry ?? "—"}</TableCell>
                  <TableCell className="tabular">{c.contactCount}</TableCell>
                  <TableCell className="text-right">
                    <Link
                      href={`/companies/${c.id}`}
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
