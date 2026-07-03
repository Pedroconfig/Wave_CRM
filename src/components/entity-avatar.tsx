import { avatarColor, initials } from "@/lib/ui";
import { cn } from "@/lib/utils";

const sizes = {
  sm: "size-6 text-[10px]",
  md: "size-8 text-xs",
  lg: "size-10 text-sm",
};

export function EntityAvatar({
  name,
  size = "md",
  ringColor,
  className,
}: {
  name: string;
  size?: keyof typeof sizes;
  /** Thin priority ring, e.g. stageAccent(probability) for hot deals. */
  ringColor?: string;
  className?: string;
}) {
  const { bg, fg } = avatarColor(name);
  return (
    <span
      aria-hidden
      style={{
        backgroundColor: bg,
        color: fg,
        boxShadow: ringColor ? `0 0 0 2px ${ringColor}` : undefined,
      }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-medium",
        sizes[size],
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
