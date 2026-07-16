"use client";

import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { createInvitation, type InviteActionState } from "./actions";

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
        <NativeSelect id="role" name="role" defaultValue="SALES" className="w-auto">
          {roles.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </NativeSelect>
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
