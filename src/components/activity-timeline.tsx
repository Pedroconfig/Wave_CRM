import { ActivityType } from "@prisma/client";
import {
  ArrowsLeftRight,
  ChatCircle,
  CheckCircle,
  Envelope,
  Note,
  Phone,
  Users,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import {
  MANUAL_ACTIVITY_TYPES,
  activityLabel,
  isManualActivity,
  type StageChangeMeta,
} from "@/lib/activity";
import { formatDateTime } from "@/lib/format";
import { deleteActivity } from "@/app/(app)/activities/actions";
import { AddActivity } from "@/components/add-activity";

const ACTIVITY_ICON: Record<ActivityType, Icon> = {
  NOTE: Note,
  MESSAGE: ChatCircle,
  EMAIL: Envelope,
  CALL: Phone,
  MEETING: Users,
  STAGE_CHANGE: ArrowsLeftRight,
  TASK_DONE: CheckCircle,
};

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

function StageChangeLine({
  metadata,
  stageNames,
}: {
  metadata: unknown;
  stageNames: Record<string, string>;
}) {
  const meta = (metadata ?? {}) as StageChangeMeta;
  const from = meta.fromStageId ? (stageNames[meta.fromStageId] ?? "—") : "—";
  const to = meta.toStageId ? (stageNames[meta.toStageId] ?? "—") : "—";
  return (
    <span>
      Moveu de <span className="font-normal">{from}</span> para{" "}
      <span className="font-normal">{to}</span>
    </span>
  );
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

  return (
    <section className="mt-10 border-t pt-6">
      <h2 className="mb-4 font-display text-[18px] leading-[1.4] font-normal">
        Timeline
      </h2>

      <div className="mb-6 rounded-xl border bg-card p-4">
        <AddActivity dealId={dealId} contactId={contactId} types={typeOptions} />
      </div>

      {activities.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhuma atividade ainda.</p>
      ) : (
        <ol className="flex flex-col">
          {activities.map((a, i) => {
            const ActivityIcon = ACTIVITY_ICON[a.type] ?? Note;
            const system = !isManualActivity(a.type);
            const last = i === activities.length - 1;
            return (
              <li key={a.id} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <span
                    className={
                      system
                        ? "icon-chip icon-chip-sm bg-primary/12 text-primary"
                        : "icon-chip icon-chip-sm bg-muted text-muted-foreground"
                    }
                  >
                    <ActivityIcon size={14} weight={system ? "duotone" : "regular"} />
                  </span>
                  {!last && <span className="w-px flex-1 bg-border" />}
                </div>
                <div className="flex-1 pb-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-normal">
                      {activityLabel(a.type)}
                    </span>
                    <span className="text-xs text-muted-foreground tabular">
                      {a.user?.name ?? "Sistema"} · {formatDateTime(a.createdAt)}
                    </span>
                  </div>
                  <div className="mt-0.5 text-sm text-muted-foreground">
                    {a.type === ActivityType.STAGE_CHANGE ? (
                      <StageChangeLine
                        metadata={a.metadata}
                        stageNames={stageNames}
                      />
                    ) : (
                      <span className="whitespace-pre-wrap">{a.body}</span>
                    )}
                  </div>
                  {isManualActivity(a.type) && (
                    <form action={deleteActivity} className="mt-1">
                      <input type="hidden" name="id" value={a.id} />
                      {dealId && <input type="hidden" name="dealId" value={dealId} />}
                      {contactId && (
                        <input type="hidden" name="contactId" value={contactId} />
                      )}
                      <button
                        type="submit"
                        className="text-xs text-muted-foreground underline-offset-2 hover:text-destructive hover:underline"
                      >
                        excluir
                      </button>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
