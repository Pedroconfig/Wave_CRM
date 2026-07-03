import { notFound } from "next/navigation";
import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { deleteCompany, updateCompany } from "../actions";
import { CompanyForm } from "../company-form";

export default async function EditCompanyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { organizationId } = await getTenantContext();

  // Scope by organizationId — never load another tenant's company.
  const company = await prisma.company.findFirst({
    where: { id, organizationId },
  });
  if (!company) notFound();

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-8">
      <h1 className="mb-6 font-display text-[32px] leading-[1.1] font-normal tracking-[-0.64px]">Editar empresa</h1>

      <CompanyForm
        action={updateCompany}
        companyId={company.id}
        submitLabel="Salvar alterações"
        defaultValues={{
          name: company.name,
          domain: company.domain ?? "",
          phone: company.phone ?? "",
          industry: company.industry ?? "",
        }}
      />

      <div className="mt-10 border-t pt-6">
        <h2 className="text-[18px] leading-[1.4] font-light text-destructive">Zona de perigo</h2>
        <p className="mb-3 text-sm text-muted-foreground">
          Excluir a empresa desvincula (não exclui) os contatos e negócios associados.
        </p>
        <form action={deleteCompany}>
          <input type="hidden" name="id" value={company.id} />
          <Button type="submit" variant="destructive" size="sm">
            Excluir empresa
          </Button>
        </form>
      </div>
    </main>
  );
}
