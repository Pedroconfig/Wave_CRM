"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TagPicker } from "@/components/tag-picker";
import type { DealActionState } from "./actions";

const selectClass =
  "h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

export type DealFormValues = {
  title: string;
  value: string;
  currency: string;
  stageId: string;
  contactId: string;
  companyId: string;
  expectedCloseDate: string;
};

type Option = { id: string; name: string };

type Props = {
  action: (prev: DealActionState, formData: FormData) => Promise<DealActionState>;
  dealId?: string;
  pipelineId?: string;
  defaultValues?: Partial<DealFormValues>;
  stages: Option[];
  contacts: Option[];
  companies: Option[];
  tags: { id: string; name: string; color?: string | null }[];
  selectedTagIds?: string[];
  submitLabel: string;
};

export function DealForm({
  action,
  dealId,
  pipelineId,
  defaultValues,
  stages,
  contacts,
  companies,
  tags,
  selectedTagIds,
  submitLabel,
}: Props) {
  const [state, formAction, pending] = useActionState<DealActionState, FormData>(
    action,
    null,
  );

  return (
    <form
      action={formAction}
      className="flex max-w-lg flex-col gap-5 rounded-xl border bg-card p-6"
    >
      {dealId && <input type="hidden" name="id" value={dealId} />}
      {pipelineId && <input type="hidden" name="pipelineId" value={pipelineId} />}

      <div className="flex flex-col gap-2">
        <Label htmlFor="title">Título *</Label>
        <Input id="title" name="title" required defaultValue={defaultValues?.title} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="value">Valor</Label>
          <Input
            id="value"
            name="value"
            type="text"
            inputMode="decimal"
            placeholder="10.000,00"
            defaultValue={defaultValues?.value ?? "0,00"}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="currency">Moeda</Label>
          <select
            id="currency"
            name="currency"
            defaultValue={defaultValues?.currency ?? "BRL"}
            className={selectClass}
          >
            <option value="BRL">BRL</option>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
          </select>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="stageId">Estágio *</Label>
        <select
          id="stageId"
          name="stageId"
          required
          defaultValue={defaultValues?.stageId ?? stages[0]?.id}
          className={selectClass}
        >
          {stages.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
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

      <div className="flex flex-col gap-2">
        <Label htmlFor="companyId">Empresa</Label>
        <select
          id="companyId"
          name="companyId"
          defaultValue={defaultValues?.companyId ?? ""}
          className={selectClass}
        >
          <option value="">— Nenhuma —</option>
          {companies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="expectedCloseDate">Previsão de fechamento</Label>
        <Input
          id="expectedCloseDate"
          name="expectedCloseDate"
          type="date"
          defaultValue={defaultValues?.expectedCloseDate}
        />
      </div>

      <TagPicker tags={tags} selectedIds={selectedTagIds} />

      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando..." : submitLabel}
        </Button>
        <Link href="/deals" className={buttonVariants({ variant: "outline" })}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}
