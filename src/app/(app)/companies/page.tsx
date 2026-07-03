import Link from "next/link";
import { Plus } from "@phosphor-icons/react/ssr";
import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { buttonVariants } from "@/components/ui/button";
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

export default async function CompaniesPage() {
  const { organizationId } = await getTenantContext();

  const companies = await prisma.company.findMany({
    where: { organizationId },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      domain: true,
      phone: true,
      industry: true,
      _count: { select: { contacts: true } },
    },
  });

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-8">
      <PageHeader
        title="Empresas"
        subtitle={`${companies.length} empresa${companies.length === 1 ? "" : "s"}`}
        action={
          <Link href="/companies/new" className={buttonVariants()}>
            <Plus size={16} /> Nova empresa
          </Link>
        }
      />

      {companies.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card p-12 text-center">
          <p className="text-sm text-muted-foreground">Nenhuma empresa ainda.</p>
          <Link
            href="/companies/new"
            className={`mt-4 ${buttonVariants({ variant: "outline", size: "sm" })}`}
          >
            Cadastrar a primeira
          </Link>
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
              {companies.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <EntityAvatar name={c.name} />
                      <span className="font-normal">{c.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>{c.domain ?? "—"}</TableCell>
                  <TableCell>{c.industry ?? "—"}</TableCell>
                  <TableCell className="tabular">{c._count.contacts}</TableCell>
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
    </main>
  );
}
