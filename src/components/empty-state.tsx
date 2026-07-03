import type { Icon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

const TONE_CLASSES = {
  primary: "bg-primary/12 text-primary",
  won: "bg-won/12 text-won",
  lost: "bg-lost/12 text-lost",
  overdue: "bg-overdue/12 text-overdue",
  neutral: "bg-muted text-muted-foreground",
} as const;

export function EmptyState({
  icon: IconComponent,
  title,
  description,
  action,
  tone = "neutral",
  compact = false,
  className,
}: {
  icon: Icon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  tone?: keyof typeof TONE_CLASSES;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        compact ? "gap-2 py-8" : "gap-3 py-12",
        className,
      )}
    >
      <span className={cn("icon-chip", compact ? "icon-chip-sm" : "icon-chip-md", TONE_CLASSES[tone])}>
        <IconComponent size={compact ? 16 : 22} weight="duotone" />
      </span>
      <div>
        <p className={cn("font-normal", compact ? "text-sm" : "text-[15px]")}>{title}</p>
        {description && (
          <p className="mt-0.5 text-[13px] leading-[1.4] font-normal tracking-[-0.39px] text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}
