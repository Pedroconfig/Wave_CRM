import Link from "next/link";
import { Plus } from "@phosphor-icons/react/ssr";
import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { TasksTable } from "./tasks-table";

export default async function TasksPage() {
  const { organizationId } = await getTenantContext();

  const tasks = await prisma.task.findMany({
    where: { organizationId },
    orderBy: [{ status: "asc" }, { dueDate: { sort: "asc", nulls: "last" } }],
    select: {
      id: true,
      title: true,
      dueDate: true,
      status: true,
      owner: { select: { name: true } },
      deal: { select: { title: true } },
      contact: { select: { firstName: true, lastName: true } },
    },
  });

  const todayUTC = new Date(new Date().toISOString().slice(0, 10));

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-8">
      <PageHeader
        title="Tarefas"
        subtitle={`${tasks.length} tarefa${tasks.length === 1 ? "" : "s"}`}
        action={
          <Link href="/tasks/new" className={buttonVariants()}>
            <Plus size={16} /> Nova tarefa
          </Link>
        }
      />

      {tasks.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card p-12 text-center">
          <p className="text-sm text-muted-foreground">Nenhuma tarefa ainda.</p>
          <Link
            href="/tasks/new"
            className={`mt-4 ${buttonVariants({ variant: "outline", size: "sm" })}`}
          >
            Criar a primeira
          </Link>
        </div>
      ) : (
        <TasksTable
          todayUTC={todayUTC}
          tasks={tasks.map((t) => ({
            id: t.id,
            title: t.title,
            dueDate: t.dueDate,
            status: t.status,
            ownerName: t.owner.name,
            linkName: t.deal
              ? t.deal.title
              : t.contact
                ? `${t.contact.firstName} ${t.contact.lastName ?? ""}`.trim()
                : "—",
          }))}
        />
      )}
    </main>
  );
}
