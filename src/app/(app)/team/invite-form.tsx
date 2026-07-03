"use client";

import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createInvitation, type InviteActionState } from "./actions";

const selectClass =
  "h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

export function InviteForm({
  roles,
}: {
  roles: { value: string; label: string }[];
}) {
  const [state, formAction, pending] = useActionState<InviteActionState, FormData>(
    createInvitation,
    null,
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="flex flex-wrap items-end gap-3"
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          required
          placeholder="pessoa@empresa.com"
          className="w-64"
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="role">Cargo</Label>
        <select id="role" name="role" defaultValue="SALES" className={selectClass}>
          {roles.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Enviando..." : "Convidar"}
      </Button>
      {state?.error && (
        <p className="w-full text-sm text-destructive">{state.error}</p>
      )}
      {state?.ok && (
        <p className="w-full text-sm text-green-600">Convite criado.</p>
      )}
    </form>
  );
}
