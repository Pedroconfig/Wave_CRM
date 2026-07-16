"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { createInvitation, type InviteActionState } from "./actions";

export function ResendInvite({
  email,
  role,
}: {
  email: string;
  role: string;
}) {
  const [state, formAction, pending] = useActionState<InviteActionState, FormData>(
    createInvitation,
    null,
  );

  return (
    <form action={formAction} className="inline-flex items-center gap-1">
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="role" value={role} />
      <Button type="submit" variant="ghost" size="sm" disabled={pending}>
        {pending ? "Reenviando..." : state?.ok ? "Reenviado!" : "Reenviar"}
      </Button>
    </form>
  );
}
