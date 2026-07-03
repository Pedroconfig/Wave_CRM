"use client";

import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { createActivity, type ActivityActionState } from "@/app/(app)/activities/actions";

const selectClass =
  "h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

type Props = {
  dealId?: string;
  contactId?: string;
  types: { value: string; label: string }[];
};

export function AddActivity({ dealId, contactId, types }: Props) {
  const [state, formAction, pending] = useActionState<ActivityActionState, FormData>(
    createActivity,
    null,
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-3">
      {dealId && <input type="hidden" name="dealId" value={dealId} />}
      {contactId && <input type="hidden" name="contactId" value={contactId} />}

      <div className="flex items-center gap-3">
        <Label htmlFor="type" className="sr-only">
          Tipo
        </Label>
        <select id="type" name="type" defaultValue="NOTE" className={selectClass}>
          {types.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        <span className="text-xs text-muted-foreground">
          registrado por você agora
        </span>
      </div>

      <Textarea
        name="body"
        rows={3}
        placeholder="Escreva uma nota, registre uma ligação, e-mail, reunião..."
        required
      />

      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}

      <div>
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Adicionando..." : "Adicionar à timeline"}
        </Button>
      </div>
    </form>
  );
}
