"use client";

import { useActionState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sendTestMessage, type TestMessageState } from "./actions";

/**
 * Botão de confirmação pós-conexão: manda uma mensagem de teste pra um número
 * informado, pra o cliente saber que o canal funciona sem esperar um contato
 * real escrever primeiro.
 */
export function TestMessage() {
  const [state, formAction, pending] = useActionState<TestMessageState, FormData>(
    sendTestMessage,
    null,
  );
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <div className="rounded-md border border-border bg-muted/40 p-4">
      <p className="text-sm font-normal">Enviar mensagem de teste</p>
      <p className="mt-1 text-xs text-muted-foreground">
        Confirma que o canal está funcionando. Fora do modo demonstração, a Meta só
        entrega texto livre para números que já conversaram com você nas últimas
        24h — passado isso, é preciso um modelo de mensagem aprovado.
      </p>

      <form ref={formRef} action={formAction} className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex flex-1 flex-col gap-2">
          <Label htmlFor="testPhone" className="sr-only">
            Telefone
          </Label>
          <Input
            id="testPhone"
            name="phone"
            placeholder="Ex.: 55 11 99999-9999"
            required
          />
        </div>
        <Button type="submit" variant="outline" disabled={pending}>
          {pending ? "Enviando..." : "Enviar teste"}
        </Button>
      </form>

      {state?.ok && (
        <p className="mt-2 text-sm text-won">Mensagem de teste enviada.</p>
      )}
      {state?.error && <p className="mt-2 text-sm text-destructive">{state.error}</p>}
    </div>
  );
}
