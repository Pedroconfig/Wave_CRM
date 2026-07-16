import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { contactName } from "@/lib/contact";
import { EntityAvatar } from "@/components/entity-avatar";
import { startConversation } from "../actions";
import { NewNumberForm } from "./new-number-form";

export default async function NewConversationPage() {
  const { organizationId } = await getTenantContext();

  const contacts = await prisma.contact.findMany({
    where: { organizationId, phone: { not: null } },
    orderBy: { firstName: "asc" },
    select: { id: true, firstName: true, lastName: true, phone: true },
  });

  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-6 py-8">
      <h1 className="font-display text-[20px] font-normal tracking-tight">
        Nova conversa
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Digite um número novo ou escolha um contato existente para conversar por WhatsApp.
      </p>

      <section className="mt-6">
        <h2 className="mb-2 text-sm font-normal text-muted-foreground">Número novo</h2>
        <div className="rounded-xl border border-border bg-card p-4">
          <NewNumberForm />
        </div>
      </section>

      {contacts.length > 0 && (
        <>
          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-border" />
            <span className="text-xs text-muted-foreground">ou</span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <section>
            <h2 className="mb-2 text-sm font-normal text-muted-foreground">
              Contatos existentes
            </h2>
            <ul className="flex flex-col overflow-hidden rounded-xl border border-border bg-card">
              {contacts.map((c) => (
                <li key={c.id} className="border-b border-border/60 last:border-b-0">
                  <form action={startConversation}>
                    <input type="hidden" name="contactId" value={c.id} />
                    <button
                      type="submit"
                      className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/60 active:translate-y-px"
                    >
                      <EntityAvatar name={contactName(c)} size="md" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-normal">{contactName(c)}</p>
                        <p className="tabular truncate text-[13px] text-muted-foreground">
                          {c.phone}
                        </p>
                      </div>
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
