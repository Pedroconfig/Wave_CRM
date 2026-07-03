import Link from "next/link";
import { Plus, Check } from "@phosphor-icons/react/ssr";
import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { StatusBadge, taskStatusBadge } from "@/components/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { setTaskStatus } from "./actions";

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
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Título</TableHead>
                <TableHead>Vencimento</TableHead>
                <TableHead>Vínculo</TableHead>
                <TableHead>Responsável</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-0" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {tasks.map((t) => {
                const overdue =
                  t.status === "PENDING" && t.dueDate && t.dueDate < todayUTC;
                const link = t.deal
                  ? t.deal.title
                  : t.contact
                    ? `${t.contact.firstName} ${t.contact.lastName ?? ""}`.trim()
                    : "—";
                const badge = taskStatusBadge(t.status);
                return (
                  <TableRow key={t.id}>
                    <TableCell className="font-normal">
                      <Link href={`/tasks/${t.id}`} className="hover:underline">
                        {t.title}
                      </Link>
                    </TableCell>
                    <TableCell
                      className={cn(
                        "tabular",
                        overdue && "font-normal text-overdue",
                      )}
                    >
                      {t.dueDate ? formatDate(t.dueDate) : "—"}
                    </TableCell>
                    <TableCell>{link}</TableCell>
                    <TableCell>{t.owner.name}</TableCell>
                    <TableCell>
                      <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
                    </TableCell>
                    <TableCell className="text-right">
                      {t.status === "PENDING" && (
                        <form action={setTaskStatus}>
                          <input type="hidden" name="id" value={t.id} />
                          <input type="hidden" name="status" value="DONE" />
                          <Button type="submit" variant="ghost" size="sm">
                            <Check size={16} /> Concluir
                          </Button>
                        </form>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </main>
  );
}
