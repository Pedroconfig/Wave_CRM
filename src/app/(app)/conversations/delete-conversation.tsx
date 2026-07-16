"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { deleteConversation } from "./actions";

export function DeleteConversation({ conversationId }: { conversationId: string }) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="text-muted-foreground hover:text-destructive"
        onClick={() => setConfirming(true)}
      >
        Apagar conversa
      </Button>
    );
  }

  return (
    <form action={deleteConversation} className="flex items-center gap-1">
      <input type="hidden" name="id" value={conversationId} />
      <span className="text-xs text-muted-foreground">Apagar esta conversa?</span>
      <Button type="submit" variant="ghost" size="sm" className="text-destructive">
        Confirmar
      </Button>
      <Button type="button" variant="ghost" size="sm" onClick={() => setConfirming(false)}>
        Cancelar
      </Button>
    </form>
  );
}
