import type { Icon } from "@phosphor-icons/react";
import { buildSparklinePoints } from "@/lib/sparkline";
import { cn } from "@/lib/utils";

const TONE_CLASSES = {
  primary: "bg-primary/12 text-primary",
  won: "bg-won/12 text-won",
  lost: "bg-lost/12 text-lost",
  overdue: "bg-overdue/12 text-overdue",
  neutral: "bg-muted text-muted-foreground",
} as const;

export function StatCard({
  label,
  value,
  hint,
  accent,
  icon: IconComponent,
  tone = "neutral",
  sparkline,
  className,
}: {
  label: string;
  value: string;
  hint?: string;
  accent?: boolean;
  icon?: Icon;
  tone?: keyof typeof TONE_CLASSES;
  sparkline?: number[];
  className?: string;
}) {
  const points = sparkline && sparkline.length > 1 ? buildSparklinePoints(sparkline, 72, 24) : null;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border bg-card p-6 shadow-[0_1px_3px_rgba(0,55,112,0.08)] transition-colors",
        accent && "border-primary/30",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[10px] leading-[1.15] font-normal uppercase tracking-[0.1px] text-muted-foreground">
          {label}
        </p>
        {IconComponent && (
          <span className={cn("icon-chip icon-chip-sm", TONE_CLASSES[tone])}>
            <IconComponent size={16} weight="duotone" />
          </span>
        )}
      </div>
      <p
        className={cn(
          "mt-2 text-[32px] leading-[1.1] font-medium tabular tracking-[-0.64px]",
          accent && "text-primary",
        )}
      >
        {value}
      </p>
      <div className="mt-1.5 flex items-end justify-between gap-3">
        {hint && (
          <p className="text-[13px] leading-[1.4] font-normal tracking-[-0.39px] text-muted-foreground">
            {hint}
          </p>
        )}
        {points && (
          <svg viewBox="0 0 72 24" width="72" height="24" className={cn("shrink-0 opacity-70", TONE_CLASSES[tone].split(" ")[1])}>
            <polyline
              points={points}
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
    </div>
  );
}
