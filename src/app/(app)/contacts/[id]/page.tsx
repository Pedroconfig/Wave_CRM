import { notFound } from "next/navigation";
import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { ActivityTimeline } from "@/components/activity-timeline";
import { deleteContact, updateContact } from "../actions";
import { ContactForm } from "../contact-form";

export default async function EditContactPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { organizationId } = await getTenantContext();

  // Scope by organizationId — never load another tenant's contact.
  const [contact, companies, allTags, activities] = await Promise.all([
    prisma.contact.findFirst({
      where: { id, organizationId },
      include: { tags: { select: { id: true } } },
    }),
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
    prisma.activity.findMany({
      where: { organizationId, contactId: id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        type: true,
        body: true,
        createdAt: true,
        metadata: true,
        user: { select: { name: true } },
      },
    }),
  ]);
  if (!contact) notFound();

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-8">
      <h1 className="mb-6 font-display text-[32px] leading-[1.1] font-normal tracking-[-0.64px]">Editar contato</h1>

      <ContactForm
        action={updateContact}
        contactId={contact.id}
        companies={companies}
        tags={allTags}
        selectedTagIds={contact.tags.map((t) => t.id)}
        submitLabel="Salvar alterações"
        defaultValues={{
          firstName: contact.firstName,
          lastName: contact.lastName ?? "",
          email: contact.email ?? "",
          phone: contact.phone ?? "",
          source: contact.source ?? "",
          companyId: contact.companyId ?? "",
        }}
      />

      <div className="mt-10 border-t pt-6">
        <h2 className="text-[18px] leading-[1.4] font-light text-destructive">Zona de perigo</h2>
        <p className="mb-3 text-sm text-muted-foreground">
          Excluir este contato remove também suas atividades e tarefas associadas.
        </p>
        <form action={deleteContact}>
          <input type="hidden" name="id" value={contact.id} />
          <Button type="submit" variant="destructive" size="sm">
            Excluir contato
          </Button>
        </form>
      </div>

      <ActivityTimeline activities={activities} contactId={contact.id} />
    </main>
  );
}
