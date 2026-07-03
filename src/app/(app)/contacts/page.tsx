import Link from "next/link";
import { Plus } from "@phosphor-icons/react/ssr";
import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { EntityAvatar } from "@/components/entity-avatar";
import { TagChip } from "@/components/tag-chip";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function ContactsPage() {
  const { organizationId } = await getTenantContext();

  const contacts = await prisma.contact.findMany({
    where: { organizationId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      source: true,
      company: { select: { name: true } },
      tags: { select: { id: true, name: true, color: true } },
    },
  });

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-8">
      <PageHeader
        title="Contatos"
        subtitle={`${contacts.length} contato${contacts.length === 1 ? "" : "s"}`}
        action={
          <Link href="/contacts/new" className={buttonVariants()}>
            <Plus size={16} /> Novo contato
          </Link>
        }
      />

      {contacts.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card p-12 text-center">
          <p className="text-sm text-muted-foreground">
            Nenhum contato ainda.
          </p>
          <Link
            href="/contacts/new"
            className={`mt-4 ${buttonVariants({ variant: "outline", size: "sm" })}`}
          >
            Cadastrar o primeiro
          </Link>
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
              {contacts.map((c) => {
                const name = `${c.firstName} ${c.lastName ?? ""}`.trim();
                return (
                  <TableRow key={c.id} className="group">
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <EntityAvatar name={name} />
                        <div className="flex flex-col gap-1">
                          <span className="font-normal">{name}</span>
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
                    <TableCell>{c.company?.name ?? "—"}</TableCell>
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
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </main>
  );
}
