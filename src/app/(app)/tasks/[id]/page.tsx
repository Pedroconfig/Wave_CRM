import { notFound } from "next/navigation";
import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { deleteTask, setTaskStatus, updateTask } from "../actions";
import { TaskForm } from "../task-form";

const STATUS_LABEL: Record<string, string> = {
  PENDING: "Pendente",
  DONE: "Concluída",
  CANCELLED: "Cancelada",
};

export default async function EditTaskPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { organizationId } = await getTenantContext();

  const [task, contacts, deals] = await Promise.all([
    prisma.task.findFirst({ where: { id, organizationId } }),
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
  if (!task) notFound();

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-8">
      <div className="mb-6 flex items-center gap-3">
        <h1 className="font-display text-[32px] leading-[1.1] font-normal tracking-[-0.64px]">Editar tarefa</h1>
        <span className="text-sm text-muted-foreground">
          {STATUS_LABEL[task.status]}
        </span>
      </div>

      <TaskForm
        action={updateTask}
        taskId={task.id}
        contacts={contacts.map((c) => ({
          id: c.id,
          name: `${c.firstName} ${c.lastName ?? ""}`.trim(),
        }))}
        deals={deals.map((d) => ({ id: d.id, name: d.title }))}
        submitLabel="Salvar alterações"
        defaultValues={{
          title: task.title,
          description: task.description ?? "",
          dueDate: task.dueDate ? task.dueDate.toISOString().slice(0, 10) : "",
          contactId: task.contactId ?? "",
          dealId: task.dealId ?? "",
        }}
      />

      <div className="mt-10 border-t pt-6">
        <h2 className="mb-2 text-[18px] leading-[1.4] font-light">Situação</h2>
        <div className="flex flex-wrap gap-3">
          {task.status !== "DONE" && (
            <form action={setTaskStatus}>
              <input type="hidden" name="id" value={task.id} />
              <input type="hidden" name="status" value="DONE" />
              <Button type="submit" size="sm">
                Concluir
              </Button>
            </form>
          )}
          {task.status !== "PENDING" && (
            <form action={setTaskStatus}>
              <input type="hidden" name="id" value={task.id} />
              <input type="hidden" name="status" value="PENDING" />
              <Button type="submit" size="sm" variant="outline">
                Reabrir
              </Button>
            </form>
          )}
          {task.status !== "CANCELLED" && (
            <form action={setTaskStatus}>
              <input type="hidden" name="id" value={task.id} />
              <input type="hidden" name="status" value="CANCELLED" />
              <Button type="submit" size="sm" variant="outline">
                Cancelar tarefa
              </Button>
            </form>
          )}
        </div>
      </div>

      <div className="mt-8 border-t pt-6">
        <h2 className="text-[18px] leading-[1.4] font-light text-destructive">Zona de perigo</h2>
        <p className="mb-3 text-sm text-muted-foreground">
          Excluir remove a tarefa permanentemente.
        </p>
        <form action={deleteTask}>
          <input type="hidden" name="id" value={task.id} />
          <Button type="submit" variant="destructive" size="sm">
            Excluir tarefa
          </Button>
        </form>
      </div>
    </main>
  );
}
