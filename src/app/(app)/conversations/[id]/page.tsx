import { notFound } from "next/navigation";
import { IntegrationStatus } from "@prisma/client";
import { WhatsappLogo, WarningCircle } from "@phosphor-icons/react/ssr";
import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { contactName } from "@/lib/contact";
import { formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { EntityAvatar } from "@/components/entity-avatar";
import { isWhatsAppConfigured, normalizeMsisdn } from "@/lib/whatsapp";
import { MessageComposer } from "../message-composer";
import { SimulateInbound } from "../simulate-inbound";
import { DeleteConversation } from "../delete-conversation";

const STATUS_LABEL: Record<string, string> = {
  QUEUED: "Enviando…",
  SENT: "Enviada",
  DELIVERED: "Entregue",
  READ: "Lida",
  FAILED: "Falhou",
};

export default async function ConversationThreadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { organizationId } = await getTenantContext();

  const conversation = await prisma.conversation.findFirst({
    where: { id, organizationId },
    select: {
      id: true,
      contact: { select: { firstName: true, lastName: true, phone: true } },
      messages: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          direction: true,
          body: true,
          status: true,
          error: true,
          createdAt: true,
        },
      },
    },
  });
  if (!conversation) notFound();

  const name = contactName(conversation.contact);
  const phoneValid = Boolean(normalizeMsisdn(conversation.contact.phone));

  // Espelha o gate de simulateInboundMessage (conversations/actions.ts): em
  // produção, esconde o botão quando o env global OU a integração real desta
  // org (accessToken presente — não o modo demonstração) já está conectada.
  let canSimulate = process.env.NODE_ENV !== "production";
  if (!canSimulate && !isWhatsAppConfigured()) {
    const integration = await prisma.whatsAppIntegration.findFirst({
      where: { organizationId, status: IntegrationStatus.CONNECTED },
      select: { accessToken: true },
    });
    canSimulate = !integration?.accessToken;
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Header da conversa */}
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border px-4">
        <EntityAvatar name={name} size="md" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-normal">{name}</p>
          <p className="tabular flex items-center gap-1 text-xs text-muted-foreground">
            <WhatsappLogo size={12} weight="fill" className="text-won" />
            {conversation.contact.phone ?? "Sem telefone"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {canSimulate && <SimulateInbound conversationId={conversation.id} />}
          <DeleteConversation conversationId={conversation.id} />
        </div>
      </header>

      {/* Mensagens */}
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 py-5">
        {conversation.messages.length === 0 ? (
          <p className="m-auto text-sm text-muted-foreground">
            Nenhuma mensagem ainda — envie a primeira abaixo.
          </p>
        ) : (
          conversation.messages.map((m) => {
            const outbound = m.direction === "OUTBOUND";
            return (
              <div
                key={m.id}
                className={cn("flex flex-col", outbound ? "items-end" : "items-start")}
              >
                <div
                  className={cn(
                    "max-w-[75%] rounded-xl px-3 py-2 text-[15px] whitespace-pre-wrap",
                    outbound
                      ? "bg-primary/10 text-foreground"
                      : "border border-border bg-card text-foreground",
                  )}
                >
                  {m.body}
                </div>
                <div className="tabular mt-1 flex items-center gap-1.5 px-1 text-[11px] text-muted-foreground">
                  <span>{formatTime(m.createdAt)}</span>
                  {outbound && (
                    <span
                      className={cn(
                        m.status === "FAILED" && "text-destructive",
                        m.status === "READ" && "text-primary",
                      )}
                    >
                      · {STATUS_LABEL[m.status] ?? m.status}
                    </span>
                  )}
                  {m.status === "FAILED" && m.error && (
                    <WarningCircle size={12} weight="fill" className="text-destructive" />
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Composer */}
      {phoneValid ? (
        <MessageComposer conversationId={conversation.id} />
      ) : (
        <div className="border-t border-border bg-card px-4 py-3 text-sm text-muted-foreground">
          O contato não tem um telefone válido para WhatsApp. Edite o contato para
          adicionar um número.
        </div>
      )}
    </div>
  );
}
