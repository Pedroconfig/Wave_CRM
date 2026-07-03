"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { TaskActionState } from "./actions";

const selectClass =
  "h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

export type TaskFormValues = {
  title: string;
  description: string;
  dueDate: string;
  contactId: string;
  dealId: string;
};

type Option = { id: string; name: string };

type Props = {
  action: (prev: TaskActionState, formData: FormData) => Promise<TaskActionState>;
  taskId?: string;
  defaultValues?: Partial<TaskFormValues>;
  contacts: Option[];
  deals: Option[];
  submitLabel: string;
};

export function TaskForm({
  action,
  taskId,
  defaultValues,
  contacts,
  deals,
  submitLabel,
}: Props) {
  const [state, formAction, pending] = useActionState<TaskActionState, FormData>(
    action,
    null,
  );

  return (
    <form
      action={formAction}
      className="flex max-w-lg flex-col gap-5 rounded-xl border bg-card p-6"
    >
      {taskId && <input type="hidden" name="id" value={taskId} />}

      <div className="flex flex-col gap-2">
        <Label htmlFor="title">Título *</Label>
        <Input id="title" name="title" required defaultValue={defaultValues?.title} />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="description">Descrição</Label>
        <Textarea
          id="description"
          name="description"
          rows={3}
          defaultValue={defaultValues?.description}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="dueDate">Vencimento</Label>
        <Input
          id="dueDate"
          name="dueDate"
          type="date"
          defaultValue={defaultValues?.dueDate}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="dealId">Negócio</Label>
        <select
          id="dealId"
          name="dealId"
          defaultValue={defaultValues?.dealId ?? ""}
          className={selectClass}
        >
          <option value="">— Nenhum —</option>
          {deals.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="contactId">Contato</Label>
        <select
          id="contactId"
          name="contactId"
          defaultValue={defaultValues?.contactId ?? ""}
          className={selectClass}
        >
          <option value="">— Nenhum —</option>
          {contacts.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando..." : submitLabel}
        </Button>
        <Link href="/tasks" className={buttonVariants({ variant: "outline" })}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}
