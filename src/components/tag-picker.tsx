import { Label } from "@/components/ui/label";

type Tag = { id: string; name: string; color?: string | null };

export function TagPicker({
  tags,
  selectedIds = [],
}: {
  tags: Tag[];
  selectedIds?: string[];
}) {
  if (tags.length === 0) {
    return (
      <div className="flex flex-col gap-2">
        <Label>Tags</Label>
        <p className="text-sm text-muted-foreground">
          Nenhuma tag criada ainda.
        </p>
      </div>
    );
  }

  const selected = new Set(selectedIds);

  return (
    <div className="flex flex-col gap-2">
      <Label>Tags</Label>
      <div className="flex flex-wrap gap-2">
        {tags.map((t) => (
          <label key={t.id} className="cursor-pointer">
            <input
              type="checkbox"
              name="tagIds"
              value={t.id}
              defaultChecked={selected.has(t.id)}
              className="peer sr-only"
            />
            <span className="inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] leading-[1.15] font-normal tracking-[0.1px] transition-colors peer-checked:border-primary/30 peer-checked:bg-primary/10 peer-checked:text-secondary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring/50">
              <span
                className="size-1.5 rounded-full"
                style={{ backgroundColor: t.color ?? "var(--muted-foreground)" }}
              />
              {t.name}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
