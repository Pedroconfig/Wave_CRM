import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { createTask } from "../actions";
import { TaskForm } from "../task-form";

export default async function NewTaskPage() {
  const { organizationId } = await getTenantContext();
  const [contacts, deals] = await Promise.all([
    prisma.contact.findMany({
      where: { organizationId },
      orderBy: { firstName: "asc" },
      select: { id: true, firstName: true, lastName: true },
    }),
    prisma.deal.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true },
    }),
  ]);

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-8">
      <h1 className="mb-6 font-display text-[32px] leading-[1.1] font-normal tracking-[-0.64px]">Nova tarefa</h1>
      <TaskForm
        action={createTask}
        contacts={contacts.map((c) => ({
          id: c.id,
          name: `${c.firstName} ${c.lastName ?? ""}`.trim(),
        }))}
        deals={deals.map((d) => ({ id: d.id, name: d.title }))}
        submitLabel="Criar tarefa"
      />
    </main>
  );
}
