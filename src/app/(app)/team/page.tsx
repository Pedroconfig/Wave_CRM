import { EnvelopeSimple } from "@phosphor-icons/react/ssr";
import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { INVITABLE_ROLES, canManageTeam, roleLabel } from "@/lib/roles";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { StatusBadge } from "@/components/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { InviteForm } from "./invite-form";
import { InviteLink } from "./invite-link";
import { ResendInvite } from "./resend-invite";
import { MembersTable } from "./members-table";
import { revokeInvitation } from "./actions";

const DAY_MS = 24 * 60 * 60 * 1000;

export default async function TeamPage() {
  const { organizationId, userId, role } = await getTenantContext();
  const canManage = canManageTeam(role);

  const [org, members, invitations] = await Promise.all([
    prisma.organization.findUniqueOrThrow({
      where: { id: organizationId },
      select: { name: true, seatLimit: true },
    }),
    prisma.user.findMany({
      where: { organizationId },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, email: true, role: true },
    }),
    canManage
      ? prisma.invitation.findMany({
          where: { organizationId, status: "PENDING" },
          orderBy: { createdAt: "desc" },
          select: { id: true, email: true, role: true, token: true, expiresAt: true },
        })
      : Promise.resolve([]),
  ]);

  const roleOptions = INVITABLE_ROLES.map((r) => ({ value: r, label: roleLabel(r) }));

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-8">
      <PageHeader
        title="Equipe"
        subtitle={`${org.name} · ${members.length} de ${org.seatLimit} assentos`}
      />

      {canManage && (
        <section className="mb-8 rounded-xl border bg-card p-5">
          <h2 className="mb-3 font-display text-[18px] leading-[1.4] font-normal">Convidar membro</h2>
          <InviteForm roles={roleOptions} />
          <p className="mt-2 text-xs text-muted-foreground">
            O cargo é definido aqui — quem aceita não escolhe o próprio cargo.
          </p>
        </section>
      )}

      <section className="mb-8">
        <h2 className="mb-3 font-display text-[18px] leading-[1.4] font-normal">Membros</h2>
        <MembersTable
          canManage={canManage}
          roleOptions={roleOptions}
          members={members.map((m) => ({
            id: m.id,
            name: m.name,
            email: m.email,
            role: m.role,
            roleLabel: roleLabel(m.role),
            // OWNER é intocável; ninguém edita o próprio cadastro por aqui.
            editable: canManage && m.role !== "OWNER" && m.id !== userId,
          }))}
        />
      </section>

      {canManage && (
        <section>
          <h2 className="mb-3 font-display text-[18px] leading-[1.4] font-normal">
            Convites pendentes
          </h2>
          {invitations.length === 0 ? (
            <div className="rounded-xl border bg-card">
              <EmptyState
                icon={EnvelopeSimple}
                tone="primary"
                title="Nenhum convite pendente"
                description="Convide o primeiro membro do time no formulário acima."
              />
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border bg-card">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Email</TableHead>
                    <TableHead>Cargo</TableHead>
                    <TableHead>Expira</TableHead>
                    <TableHead className="w-0" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invitations.map((inv) => {
                    const msLeft = inv.expiresAt.getTime() - Date.now();
                    const expired = msLeft <= 0;
                    const soon = !expired && msLeft < 2 * DAY_MS;
                    return (
                      <TableRow key={inv.id}>
                        <TableCell className="font-normal">{inv.email}</TableCell>
                        <TableCell>{roleLabel(inv.role)}</TableCell>
                        <TableCell>
                          {expired ? (
                            <StatusBadge tone="lost">Expirado</StatusBadge>
                          ) : soon ? (
                            <StatusBadge tone="overdue">
                              {formatDate(inv.expiresAt)}
                            </StatusBadge>
                          ) : (
                            formatDate(inv.expiresAt)
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <InviteLink token={inv.token} />
                            <ResendInvite email={inv.email} role={inv.role} />
                            <form action={revokeInvitation}>
                              <input type="hidden" name="id" value={inv.id} />
                              <Button type="submit" variant="ghost" size="sm">
                                Revogar
                              </Button>
                            </form>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
