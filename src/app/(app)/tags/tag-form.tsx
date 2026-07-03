"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { TagActionState } from "./actions";

export type TagFormValues = { name: string; color: string };

type Props = {
  action: (prev: TagActionState, formData: FormData) => Promise<TagActionState>;
  tagId?: string;
  defaultValues?: Partial<TagFormValues>;
  submitLabel: string;
};

export function TagForm({ action, tagId, defaultValues, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState<TagActionState, FormData>(
    action,
    null,
  );

  return (
    <form
      action={formAction}
      className="flex max-w-lg flex-col gap-5 rounded-xl border bg-card p-6"
    >
      {tagId && <input type="hidden" name="id" value={tagId} />}

      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Nome *</Label>
        <Input id="name" name="name" required defaultValue={defaultValues?.name} />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="color">Cor</Label>
        <input
          id="color"
          name="color"
          type="color"
          defaultValue={defaultValues?.color ?? "#533afd"}
          className="h-9 w-16 cursor-pointer rounded-md border border-input bg-transparent p-1"
        />
      </div>

      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando..." : submitLabel}
        </Button>
        <Link href="/tags" className={buttonVariants({ variant: "outline" })}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}
