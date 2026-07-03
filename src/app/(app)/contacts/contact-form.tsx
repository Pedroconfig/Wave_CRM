"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TagPicker } from "@/components/tag-picker";
import type { ContactActionState } from "./actions";

export type ContactFormValues = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  source: string;
  companyId: string;
};

type Props = {
  action: (
    prev: ContactActionState,
    formData: FormData,
  ) => Promise<ContactActionState>;
  contactId?: string;
  defaultValues?: Partial<ContactFormValues>;
  companies: { id: string; name: string }[];
  tags: { id: string; name: string; color?: string | null }[];
  selectedTagIds?: string[];
  submitLabel: string;
};

export function ContactForm({
  action,
  contactId,
  defaultValues,
  companies,
  tags,
  selectedTagIds,
  submitLabel,
}: Props) {
  const [state, formAction, pending] = useActionState<
    ContactActionState,
    FormData
  >(action, null);

  return (
    <form
      action={formAction}
      className="flex max-w-lg flex-col gap-5 rounded-xl border bg-card p-6"
    >
      {contactId && <input type="hidden" name="id" value={contactId} />}

      <div className="flex flex-col gap-2">
        <Label htmlFor="firstName">Nome *</Label>
        <Input
          id="firstName"
          name="firstName"
          required
          defaultValue={defaultValues?.firstName}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="lastName">Sobrenome</Label>
        <Input id="lastName" name="lastName" defaultValue={defaultValues?.lastName} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          defaultValue={defaultValues?.email}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="phone">Telefone</Label>
        <Input id="phone" name="phone" defaultValue={defaultValues?.phone} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="source">Origem</Label>
        <Input
          id="source"
          name="source"
          placeholder="site, indicação, whatsapp..."
          defaultValue={defaultValues?.source}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="companyId">Empresa</Label>
        <select
          id="companyId"
          name="companyId"
          defaultValue={defaultValues?.companyId ?? ""}
          className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <option value="">— Nenhuma —</option>
          {companies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <TagPicker tags={tags} selectedIds={selectedTagIds} />

      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando..." : submitLabel}
        </Button>
        <Link href="/contacts" className={buttonVariants({ variant: "outline" })}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}
