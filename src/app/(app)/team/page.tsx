import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { INVITABLE_ROLES, canManageTeam, roleLabel } from "@/lib/roles";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { EntityAvatar } from "@/components/entity-avatar";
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
import { revokeInvitation } from "./actions";

export default async function TeamPage() {
  const { organizationId, role } = await getTenantContext();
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
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Nome</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Cargo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((m) => (
                <TableRow key={m.id}>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <EntityAvatar name={m.name} />
                      <span className="font-normal">{m.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>{m.email}</TableCell>
                  <TableCell>{roleLabel(m.role)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>

      {canManage && (
        <section>
          <h2 className="mb-3 font-display text-[18px] leading-[1.4] font-normal">
            Convites pendentes
          </h2>
          {invitations.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum convite pendente.</p>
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
                  {invitations.map((inv) => (
                    <TableRow key={inv.id}>
                      <TableCell className="font-normal">{inv.email}</TableCell>
                      <TableCell>{roleLabel(inv.role)}</TableCell>
                      <TableCell>{formatDate(inv.expiresAt)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <InviteLink token={inv.token} />
                          <form action={revokeInvitation}>
                            <input type="hidden" name="id" value={inv.id} />
                            <Button type="submit" variant="ghost" size="sm">
                              Revogar
                            </Button>
                          </form>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
