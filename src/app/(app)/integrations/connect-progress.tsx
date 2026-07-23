import { CircleNotch } from "@phosphor-icons/react";

/**
 * Checklist de fases mostrado enquanto uma conexão WhatsApp está em
 * andamento (live, manual ou demonstração) — a Server Action por trás
 * (`connectWhatsApp`/`connectWhatsAppManual`) não streama progresso real, então
 * isto é só um rótulo honesto do que está acontecendo por baixo, não uma barra
 * de progresso com etapas concluídas de verdade.
 */
export function ConnectProgress() {
  return (
    <div className="flex flex-col gap-1.5 rounded-md border border-border bg-muted/40 px-4 py-3 text-sm">
      <div className="flex items-center gap-2 font-normal">
        <CircleNotch size={16} className="animate-spin text-primary" />
        Conectando…
      </div>
      <ul className="ml-6 list-disc text-xs text-muted-foreground">
        <li>Autenticando com a Meta</li>
        <li>Validando o número</li>
        <li>Ativando o recebimento de mensagens</li>
      </ul>
    </div>
  );
}
