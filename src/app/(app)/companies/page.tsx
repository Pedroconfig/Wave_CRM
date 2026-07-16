import Link from "next/link";
import { Plus } from "@phosphor-icons/react/ssr";
import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { CompaniesTable } from "./companies-table";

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
        <CompaniesTable
          companies={companies.map((c) => ({
            id: c.id,
            name: c.name,
            domain: c.domain,
            industry: c.industry,
            contactCount: c._count.contacts,
          }))}
        />
      )}
    </main>
  );
}
