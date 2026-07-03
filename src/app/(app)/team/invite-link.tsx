"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function InviteLink({ token }: { token: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const url = `${window.location.origin}/invite/${token}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked — fall back to a prompt-free no-op; link is still visible on hover.
    }
  }

  return (
    <Button type="button" variant="ghost" size="sm" onClick={copy}>
      {copied ? "Copiado!" : "Copiar link"}
    </Button>
  );
}
