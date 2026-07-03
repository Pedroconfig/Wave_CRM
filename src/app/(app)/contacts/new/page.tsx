import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { createContact } from "../actions";
import { ContactForm } from "../contact-form";

export default async function NewContactPage() {
  const { organizationId } = await getTenantContext();
  const [companies, tags] = await Promise.all([
    prisma.company.findMany({
      where: { organizationId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.tag.findMany({
      where: { organizationId },
      orderBy: { name: "asc" },
      select: { id: true, name: true, color: true },
    }),
  ]);

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-8">
      <h1 className="mb-6 font-display text-[32px] leading-[1.1] font-normal tracking-[-0.64px]">Novo contato</h1>
      <ContactForm
        action={createContact}
        companies={companies}
        tags={tags}
        submitLabel="Criar contato"
      />
    </main>
  );
}
