"use client";

import { useActionState, useEffect, useRef } from "react";
import { PaperPlaneRight } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { sendMessage, type MessageActionState } from "./actions";

export function MessageComposer({ conversationId }: { conversationId: string }) {
  const [state, formAction, pending] = useActionState<MessageActionState, FormData>(
    sendMessage,
    null,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (state?.ok) {
      formRef.current?.reset();
      textareaRef.current?.focus();
    }
  }, [state]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="border-t border-border bg-card px-4 py-3"
    >
      <input type="hidden" name="conversationId" value={conversationId} />
      {state?.error && (
        <p className="mb-2 text-sm text-destructive">{state.error}</p>
      )}
      <div className="flex items-end gap-2">
        <Textarea
          ref={textareaRef}
          name="body"
          rows={1}
          required
          placeholder="Escreva uma mensagem..."
          className="max-h-40 min-h-10 flex-1 resize-none"
          onKeyDown={(e) => {
            // Enter envia; Shift+Enter quebra linha.
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              formRef.current?.requestSubmit();
            }
          }}
        />
        <Button type="submit" size="icon" disabled={pending} aria-label="Enviar">
          <PaperPlaneRight size={16} weight="fill" />
        </Button>
      </div>
    </form>
  );
}
