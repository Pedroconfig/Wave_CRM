import { cn } from "@/lib/utils";

export type Tone = "open" | "won" | "lost" | "done" | "muted" | "overdue";

const toneClass: Record<Tone, string> = {
  open: "text-primary bg-primary/10 border-primary/20",
  won: "text-won bg-won/10 border-won/25",
  done: "text-won bg-won/10 border-won/25",
  lost: "text-lost bg-lost/10 border-lost/25",
  overdue: "text-overdue bg-overdue/10 border-overdue/25",
  muted: "text-muted-foreground bg-muted border-border",
};

export function StatusBadge({
  tone,
  children,
  className,
}: {
  tone: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] leading-[1.15] font-normal tracking-[0.1px]",
        toneClass[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Deal.status → badge tone + pt-BR label. */
export function dealStatusBadge(status: string): { tone: Tone; label: string } {
  if (status === "WON") return { tone: "won", label: "Ganho" };
  if (status === "LOST") return { tone: "lost", label: "Perdido" };
  return { tone: "open", label: "Aberto" };
}

/** Task.status → badge tone + pt-BR label. */
export function taskStatusBadge(status: string): { tone: Tone; label: string } {
  if (status === "DONE") return { tone: "done", label: "Concluída" };
  if (status === "CANCELLED") return { tone: "muted", label: "Cancelada" };
  return { tone: "open", label: "Pendente" };
}
