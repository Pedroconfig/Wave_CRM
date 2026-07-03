"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ActivityType, Prisma, TaskStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";
import { optionalField, taskSchema } from "@/lib/validation";

export type TaskActionState = { error?: string } | null;

async function relationBelongsToOrg(
  model: "contact" | "deal",
  id: string,
  organizationId: string,
): Promise<boolean> {
  const where = { id, organizationId };
  const select = { id: true };
  return model === "contact"
    ? Boolean(await prisma.contact.findFirst({ where, select }))
    : Boolean(await prisma.deal.findFirst({ where, select }));
}

/** Parse and org-validate the shared task fields for create/update. */
async function buildTaskData(
  formData: FormData,
  organizationId: string,
): Promise<
  | {
      data: {
        title: string;
        description: string | null;
        dueDate: Date | null;
        contactId: string | null;
        dealId: string | null;
      };
    }
  | { error: string }
> {
  const parsed = taskSchema.safeParse({
    title: String(formData.get("title") ?? "").trim(),
    description: optionalField(formData, "description"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }

  let dueDate: Date | null = null;
  const rawDue = optionalField(formData, "dueDate");
  if (rawDue) {
    const d = new Date(rawDue);
    if (Number.isNaN(d.getTime())) return { error: "Data inválida" };
    dueDate = d;
  }

  const contactId = optionalField(formData, "contactId");
  if (contactId && !(await relationBelongsToOrg("contact", contactId, organizationId))) {
    return { error: "Contato inválido" };
  }
  const dealId = optionalField(formData, "dealId");
  if (dealId && !(await relationBelongsToOrg("deal", dealId, organizationId))) {
    return { error: "Negócio inválido" };
  }

  return {
    data: {
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      dueDate,
      contactId: contactId ?? null,
      dealId: dealId ?? null,
    },
  };
}

export async function createTask(
  _prev: TaskActionState,
  formData: FormData,
): Promise<TaskActionState> {
  const { organizationId, userId } = await getTenantContext();
  const built = await buildTaskData(formData, organizationId);
  if ("error" in built) return { error: built.error };

  await prisma.task.create({
    data: { ...built.data, organizationId, ownerId: userId },
  });

  revalidatePath("/tasks");
  redirect("/tasks");
}

export async function updateTask(
  _prev: TaskActionState,
  formData: FormData,
): Promise<TaskActionState> {
  const { organizationId } = await getTenantContext();
  const id = String(formData.get("id") ?? "");
  const built = await buildTaskData(formData, organizationId);
  if ("error" in built) return { error: built.error };

  const result = await prisma.task.updateMany({
    where: { id, organizationId },
    data: built.data,
  });
  if (result.count === 0) return { error: "Tarefa não encontrada" };

  revalidatePath("/tasks");
  redirect("/tasks");
}

/**
 * Change task status. Completing a task (DONE) stamps completedAt and logs a
 * TASK_DONE activity on any linked deal/contact timeline.
 */
export async function setTaskStatus(formData: FormData): Promise<void> {
  const { organizationId, userId } = await getTenantContext();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as TaskStatus;

  const task = await prisma.task.findFirst({
    where: { id, organizationId },
    select: { id: true, title: true, contactId: true, dealId: true },
  });
  if (!task) return;

  const isDone = status === TaskStatus.DONE;

  const ops: Prisma.PrismaPromise<unknown>[] = [
    prisma.task.update({
      where: { id: task.id },
      data: { status, completedAt: isDone ? new Date() : null },
    }),
  ];

  if (isDone && (task.dealId || task.contactId)) {
    ops.push(
      prisma.activity.create({
        data: {
          type: ActivityType.TASK_DONE,
          body: task.title,
          organizationId,
          userId,
          dealId: task.dealId,
          contactId: task.contactId,
          metadata: { taskId: task.id },
        },
      }),
    );
  }

  await prisma.$transaction(ops);

  revalidatePath("/tasks");
  if (task.dealId) revalidatePath(`/deals/${task.dealId}`);
  if (task.contactId) revalidatePath(`/contacts/${task.contactId}`);
  redirect("/tasks");
}

export async function deleteTask(formData: FormData): Promise<void> {
  const { organizationId } = await getTenantContext();
  const id = String(formData.get("id") ?? "");

  await prisma.task.deleteMany({ where: { id, organizationId } });

  revalidatePath("/tasks");
  redirect("/tasks");
}
