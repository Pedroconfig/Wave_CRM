import Link from "next/link";
import { Plus } from "@phosphor-icons/react/ssr";
import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { ContactsTable } from "./contacts-table";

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
        <ContactsTable
          contacts={contacts.map((c) => ({
            id: c.id,
            name: `${c.firstName} ${c.lastName ?? ""}`.trim(),
            email: c.email,
            phone: c.phone,
            source: c.source,
            companyName: c.company?.name ?? null,
            tags: c.tags,
          }))}
        />
      )}
    </main>
  );
}
