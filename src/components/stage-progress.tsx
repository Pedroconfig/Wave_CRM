import { stageAccent } from "@/lib/ui";

/**
 * Horizontal stage-advancement indicator — extends the board's
 * probability-as-indigo-depth signature to the deal detail view.
 */
export function StageProgress({
  stages,
  currentStageId,
  probability,
}: {
  stages: { id: string; name: string }[];
  currentStageId: string;
  probability: number;
}) {
  const currentIndex = stages.findIndex((s) => s.id === currentStageId);
  const accent = stageAccent(probability);

  return (
    <div>
      <div className="flex gap-1">
        {stages.map((stage, i) => (
          <div
            key={stage.id}
            style={{ backgroundColor: i <= currentIndex ? accent : undefined }}
            className="h-1.5 flex-1 rounded-full bg-muted"
          />
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-muted-foreground">
        <span>{stages[currentIndex]?.name ?? "—"}</span>
        <span className="tabular">{probability}%</span>
      </div>
    </div>
  );
}
