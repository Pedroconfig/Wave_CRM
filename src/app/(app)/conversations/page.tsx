import { ChatCircle } from "@phosphor-icons/react/ssr";
import { EmptyState } from "@/components/empty-state";

export default function ConversationsIndexPage() {
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <EmptyState
        icon={ChatCircle}
        tone="primary"
        title="Selecione uma conversa"
        description="Escolha uma conversa à esquerda ou inicie uma nova para falar por WhatsApp."
      />
    </div>
  );
}
