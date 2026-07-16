"use client";

import { useMemo, useState } from "react";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { matchesQuery } from "@/lib/search";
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
import { MemberRoleSelect } from "./member-role-select";
import { RemoveMember } from "./remove-member";

export type MemberRow = {
  id: string;
  name: string;
  email: string;
  role: string;
  roleLabel: string;
  editable: boolean;
};

export function MembersTable({
  members,
  canManage,
  roleOptions,
}: {
  members: MemberRow[];
  canManage: boolean;
  roleOptions: { value: string; label: string }[];
}) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(
    () => members.filter((m) => matchesQuery([m.name, m.email], query)),
    [members, query],
  );

  return (
    <>
      <ListSearch
        value={query}
        onChange={setQuery}
        placeholder="Buscar membros…"
        className="mb-3 max-w-xs"
      />

      {filtered.length === 0 ? (
        <div className="rounded-xl border bg-card">
          <EmptyState
            icon={MagnifyingGlass}
            tone="neutral"
            compact
            title={`Nenhum resultado para "${query}"`}
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Nome</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Cargo</TableHead>
                {canManage && <TableHead className="w-0" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((m) => (
                <TableRow key={m.id}>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <EntityAvatar name={m.name} />
                      <span className="font-normal">{m.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>{m.email}</TableCell>
                  <TableCell>
                    {m.editable ? (
                      <MemberRoleSelect
                        memberId={m.id}
                        currentRole={m.role}
                        roles={roleOptions}
                      />
                    ) : (
                      m.roleLabel
                    )}
                  </TableCell>
                  {canManage && (
                    <TableCell className="text-right">
                      {m.editable && (
                        <RemoveMember memberId={m.id} memberName={m.name} />
                      )}
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
