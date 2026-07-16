"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { startConversationWithNumber, type StartConversationState } from "../actions";

/**
 * Inicia uma conversa com um número que ainda não é contato — digita nome +
 * telefone e a Server Action já abre a thread (cria o contato se precisar).
 */
export function NewNumberForm() {
  const [state, formAction, pending] = useActionState<StartConversationState, FormData>(
    startConversationWithNumber,
    null,
  );

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Nome</Label>
        <Input id="name" name="name" required placeholder="Como quer chamar esse contato" />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="phone">Telefone (com DDI)</Label>
        <Input id="phone" name="phone" required placeholder="+55 11 99999-9999" />
      </div>

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Iniciando..." : "Iniciar conversa"}
        </Button>
      </div>

      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
    </form>
  );
}
