import { ActivityType, DealStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const DEFAULT_MIN_CLOSED_SAMPLE = 5;

export type StageProbabilityInput = {
  id: string;
  probability: number | null;
};

type ClosedDealInput = {
  id: string;
  status: DealStatus;
  stageId: string;
};

type StageChangeInput = {
  dealId: string | null;
  metadata: Prisma.JsonValue | null;
};

export type StageProbabilityResult = {
  probability: number;
  fallbackProbability: number;
  closedSample: number;
  wonSample: number;
  isDynamic: boolean;
};

function clampProbability(probability: number | null | undefined): number {
  return Math.max(0, Math.min(100, Math.round(probability ?? 0)));
}

function metadataStageIds(metadata: Prisma.JsonValue | null): string[] {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return [];
  }

  const data = metadata as Record<string, unknown>;
  return [data.fromStageId, data.toStageId].filter(
    (value): value is string => typeof value === "string" && value.length > 0,
  );
}

export function calculateStageProbabilities(
  stages: StageProbabilityInput[],
  closedDeals: ClosedDealInput[],
  stageChanges: StageChangeInput[],
  minClosedSample = DEFAULT_MIN_CLOSED_SAMPLE,
): Record<string, StageProbabilityResult> {
  const stageIds = new Set(stages.map((stage) => stage.id));
  const closedDealIds = new Set(closedDeals.map((deal) => deal.id));
  const visitedByDeal = new Map<string, Set<string>>();

  for (const deal of closedDeals) {
    if (!stageIds.has(deal.stageId)) continue;
    visitedByDeal.set(deal.id, new Set([deal.stageId]));
  }

  for (const change of stageChanges) {
    if (!change.dealId || !closedDealIds.has(change.dealId)) continue;

    let visited = visitedByDeal.get(change.dealId);
    if (!visited) {
      visited = new Set<string>();
      visitedByDeal.set(change.dealId, visited);
    }

    for (const stageId of metadataStageIds(change.metadata)) {
      if (stageIds.has(stageId)) visited.add(stageId);
    }
  }

  const stats = new Map<string, { closedSample: number; wonSample: number }>();
  for (const stage of stages) {
    stats.set(stage.id, { closedSample: 0, wonSample: 0 });
  }

  for (const deal of closedDeals) {
    const visitedStages = visitedByDeal.get(deal.id);
    if (!visitedStages) continue;

    for (const stageId of visitedStages) {
      const stageStats = stats.get(stageId);
      if (!stageStats) continue;

      stageStats.closedSample += 1;
      if (deal.status === DealStatus.WON) stageStats.wonSample += 1;
    }
  }

  return Object.fromEntries(
    stages.map((stage) => {
      const stageStats = stats.get(stage.id) ?? { closedSample: 0, wonSample: 0 };
      const fallbackProbability = clampProbability(stage.probability);
      const isDynamic = stageStats.closedSample >= minClosedSample;
      const probability = isDynamic
        ? Math.round((stageStats.wonSample / stageStats.closedSample) * 100)
        : fallbackProbability;

      return [
        stage.id,
        {
          probability,
          fallbackProbability,
          closedSample: stageStats.closedSample,
          wonSample: stageStats.wonSample,
          isDynamic,
        },
      ];
    }),
  );
}

export async function getDynamicStageProbabilities({
  organizationId,
  pipelineId,
  stages,
  minClosedSample = DEFAULT_MIN_CLOSED_SAMPLE,
}: {
  organizationId: string;
  pipelineId: string;
  stages?: StageProbabilityInput[];
  minClosedSample?: number;
}): Promise<Record<string, StageProbabilityResult>> {
  const stageInputs =
    stages ??
    (await prisma.stage.findMany({
      where: { organizationId, pipelineId },
      select: { id: true, probability: true },
    }));

  const closedDeals = await prisma.deal.findMany({
    where: {
      organizationId,
      pipelineId,
      status: { in: [DealStatus.WON, DealStatus.LOST] },
    },
    select: { id: true, status: true, stageId: true },
  });

  const stageChanges =
    closedDeals.length === 0
      ? []
      : await prisma.activity.findMany({
          where: {
            organizationId,
            type: ActivityType.STAGE_CHANGE,
            dealId: { in: closedDeals.map((deal) => deal.id) },
          },
          select: { dealId: true, metadata: true },
        });

  return calculateStageProbabilities(
    stageInputs,
    closedDeals,
    stageChanges,
    minClosedSample,
  );
}
