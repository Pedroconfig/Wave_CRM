"use client";

import { ArrowBendDownLeft } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { simulateInboundMessage } from "./actions";

/**
 * Ferramenta de demonstração (dev): injeta uma resposta recebida sem depender
 * de um número WhatsApp real. Renderizada só quando a entrega está em modo stub.
 */
export function SimulateInbound({ conversationId }: { conversationId: string }) {
  return (
    <form action={simulateInboundMessage}>
      <input type="hidden" name="conversationId" value={conversationId} />
      <Button type="submit" variant="ghost" size="xs" className="gap-1 text-muted-foreground">
        <ArrowBendDownLeft size={13} />
        Simular resposta
      </Button>
    </form>
  );
}
