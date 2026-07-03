"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { CompanyActionState } from "./actions";

export type CompanyFormValues = {
  name: string;
  domain: string;
  phone: string;
  industry: string;
};

type Props = {
  action: (
    prev: CompanyActionState,
    formData: FormData,
  ) => Promise<CompanyActionState>;
  companyId?: string;
  defaultValues?: Partial<CompanyFormValues>;
  submitLabel: string;
};

export function CompanyForm({
  action,
  companyId,
  defaultValues,
  submitLabel,
}: Props) {
  const [state, formAction, pending] = useActionState<
    CompanyActionState,
    FormData
  >(action, null);

  return (
    <form
      action={formAction}
      className="flex max-w-lg flex-col gap-5 rounded-xl border bg-card p-6"
    >
      {companyId && <input type="hidden" name="id" value={companyId} />}

      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Nome *</Label>
        <Input id="name" name="name" required defaultValue={defaultValues?.name} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="domain">Domínio</Label>
        <Input
          id="domain"
          name="domain"
          placeholder="acme.com"
          defaultValue={defaultValues?.domain}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="phone">Telefone</Label>
        <Input id="phone" name="phone" defaultValue={defaultValues?.phone} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="industry">Setor</Label>
        <Input
          id="industry"
          name="industry"
          placeholder="tecnologia, varejo..."
          defaultValue={defaultValues?.industry}
        />
      </div>

      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando..." : submitLabel}
        </Button>
        <Link href="/companies" className={buttonVariants({ variant: "outline" })}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}
