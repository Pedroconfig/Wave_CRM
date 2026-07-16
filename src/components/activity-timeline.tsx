import { ActivityType } from "@prisma/client";
import {
  MANUAL_ACTIVITY_TYPES,
  activityLabel,
  isManualActivity,
  type StageChangeMeta,
} from "@/lib/activity";
import { formatDateTime } from "@/lib/format";
import { AddActivity } from "@/components/add-activity";
import { TimelineList } from "@/components/timeline-list";

export type TimelineActivity = {
  id: string;
  type: ActivityType;
  body: string | null;
  createdAt: Date;
  user: { name: string } | null;
  metadata: unknown;
};

type Props = {
  activities: TimelineActivity[];
  stageNames?: Record<string, string>;
  dealId?: string;
  contactId?: string;
};

/** Plain-text "Moveu de X para Y" line for a STAGE_CHANGE activity. */
function stageChangeDetail(
  metadata: unknown,
  stageNames: Record<string, string>,
): string {
  const meta = (metadata ?? {}) as StageChangeMeta;
  const from = meta.fromStageId ? (stageNames[meta.fromStageId] ?? "—") : "—";
  const to = meta.toStageId ? (stageNames[meta.toStageId] ?? "—") : "—";
  return `Moveu de ${from} para ${to}`;
}

export function ActivityTimeline({
  activities,
  stageNames = {},
  dealId,
  contactId,
}: Props) {
  const typeOptions = MANUAL_ACTIVITY_TYPES.map((t) => ({
    value: t,
    label: activityLabel(t),
  }));

  // Flatten to plain data for the client list — no @prisma/client enum
  // crossing the server/client boundary, and search can be a client-only
  // useMemo over already-serialized strings.
  const items = activities.map((a) => ({
    id: a.id,
    typeKey: a.type,
    label: activityLabel(a.type),
    detail:
      a.type === ActivityType.STAGE_CHANGE
        ? stageChangeDetail(a.metadata, stageNames)
        : (a.body ?? ""),
    system: !isManualActivity(a.type),
    manual: isManualActivity(a.type),
    userName: a.user?.name ?? "Sistema",
    timestamp: formatDateTime(a.createdAt),
  }));

  return (
    <section className="mt-10 border-t pt-6">
      <h2 className="mb-4 font-display text-[18px] leading-[1.4] font-normal">
        Timeline
      </h2>

      <div className="mb-6 rounded-xl border bg-card p-4">
        <AddActivity dealId={dealId} contactId={contactId} types={typeOptions} />
      </div>

      <TimelineList items={items} dealId={dealId} contactId={contactId} />
    </section>
  );
}
