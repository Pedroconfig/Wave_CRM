export function TagChip({
  name,
  color,
}: {
  name: string;
  color?: string | null;
}) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/10 px-2 py-1 text-[10px] leading-[1.15] font-normal tracking-[0.1px] text-secondary-foreground">
      <span
        className="size-1.5 rounded-full"
        style={{ backgroundColor: color ?? "var(--muted-foreground)" }}
      />
      {name}
    </span>
  );
}
