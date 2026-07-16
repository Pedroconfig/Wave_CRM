"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { removeMember } from "./actions";

export function RemoveMember({
  memberId,
  memberName,
}: {
  memberId: string;
  memberName: string;
}) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setConfirming(true)}
      >
        Remover
      </Button>
    );
  }

  return (
    <form action={removeMember} className="inline-flex items-center gap-1">
      <input type="hidden" name="id" value={memberId} />
      <span className="text-xs text-muted-foreground">
        Remover {memberName}?
      </span>
      <Button type="submit" variant="ghost" size="sm" className="text-destructive">
        Confirmar
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setConfirming(false)}
      >
        Cancelar
      </Button>
    </form>
  );
}
