"use client";

import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { connectWhatsAppManual, type IntegrationActionState } from "./actions";
import { ConnectProgress } from "./connect-progress";

/**
 * Conecta com credenciais reais que o cliente já tem no Meta Business Manager
 * (WhatsApp → Configuração da API) — caminho prático pra quem tem um número
 * real e não depende de Embedded Signup aprovado.
 */
export function ManualConnectForm() {
  const [state, formAction, pending] = useActionState<IntegrationActionState, FormData>(
    connectWhatsAppManual,
    null,
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        <Label htmlFor="wabaId">WhatsApp Business Account ID</Label>
        <Input id="wabaId" name="wabaId" required placeholder="Ex.: 102938475600000" />
        <p className="text-xs text-muted-foreground">
          Meta Business Manager → WhatsApp → Configuração da API → ID da conta do WhatsApp Business.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="phoneNumberId">Phone Number ID</Label>
        <Input id="phoneNumberId" name="phoneNumberId" required placeholder="Ex.: 109876543210000" />
        <p className="text-xs text-muted-foreground">
          Mesma tela, na seção do número conectado — ID do número de telefone.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="accessToken">Access Token</Label>
        <Input
          id="accessToken"
          name="accessToken"
          type="password"
          required
          placeholder="Token de acesso permanente"
        />
        <p className="text-xs text-muted-foreground">
          Token de sistema (permanente) gerado pro seu app — nunca é exibido de novo depois de salvo.
        </p>
      </div>

      <div>
        <Button type="submit" disabled={pending}>
          Conectar
        </Button>
      </div>

      {pending && <ConnectProgress />}
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
    </form>
  );
}
