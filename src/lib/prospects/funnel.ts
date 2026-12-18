import {
  FUNNEL_STAGES,
  STATUS_LABELS,
  type FunnelStage,
  type ProspectStatus,
} from "./constants";

export type FunnelProspectInput = {
  status: string;
  highestStage: string;
};

export type FunnelStageMetric = {
  stage: FunnelStage;
  label: string;
  /** Cumulative count of prospects that reached at least this stage (including lost ones). */
  count: number;
  /** Count of prospects currently sitting at this exact status right now. */
  currentCount: number;
  percentOfTotal: number;
  conversionFromPrevious: number | null;
  droppedFromPrevious: number | null;
};

export type FunnelDropOff = {
  fromStage: FunnelStage;
  toStage: FunnelStage;
  fromLabel: string;
  toLabel: string;
  dropped: number;
};

export type FunnelSummary = {
  totalProspects: number;
  activeCount: number;
  soldCount: number;
  lostCount: number;
  overallConversionRate: number;
  stages: FunnelStageMetric[];
  biggestDropOff: FunnelDropOff | null;
};

const STAGE_INDEX: Record<FunnelStage, number> = {
  contacted: 0,
  replied: 1,
  problem_discussed: 2,
  demo: 3,
  sold: 4,
};

function toStageIndex(value: string): number {
  if (value in STAGE_INDEX) {
    return STAGE_INDEX[value as FunnelStage];
  }
  return 0;
}

/**
 * Computes cumulative conversion funnel counts using each prospect's `highestStage`,
 * alongside current-status counts and step-to-step drop-offs.
 */
export function computeFunnelSummary(
  rows: readonly FunnelProspectInput[],
): FunnelSummary {
  const totalProspects = rows.length;
  let soldCount = 0;
  let lostCount = 0;
  const cumulativeCounts = [0, 0, 0, 0, 0];
  const currentCounts = [0, 0, 0, 0, 0];

  for (const row of rows) {
    const status = row.status as ProspectStatus;
    if (status === "sold") soldCount += 1;
    if (status === "lost") lostCount += 1;

    if (status !== "lost" && status in STAGE_INDEX) {
      currentCounts[STAGE_INDEX[status as FunnelStage]] += 1;
    }

    const reachedIndex = toStageIndex(row.highestStage);
    for (let i = 0; i <= reachedIndex; i += 1) {
      cumulativeCounts[i] += 1;
    }
  }

  const activeCount = totalProspects - soldCount - lostCount;
  const overallConversionRate =
    totalProspects === 0 ? 0 : Math.round((soldCount / totalProspects) * 100);

  const stages: FunnelStageMetric[] = FUNNEL_STAGES.map((stage, index) => {
    const count = cumulativeCounts[index];
    const percentOfTotal =
      totalProspects === 0 ? 0 : Math.round((count / totalProspects) * 100);
    const conversionFromPrevious =
      index === 0
        ? null
        : cumulativeCounts[index - 1] === 0
          ? 0
          : Math.round((count / cumulativeCounts[index - 1]) * 100);
    const droppedFromPrevious =
      index === 0 ? null : cumulativeCounts[index - 1] - count;

    return {
      stage,
      label: STATUS_LABELS[stage],
      count,
      currentCount: currentCounts[index],
      percentOfTotal,
      conversionFromPrevious,
      droppedFromPrevious,
    };
  });

  let biggestDropOff: FunnelDropOff | null = null;
  if (totalProspects > 0) {
    for (let i = 1; i < stages.length; i += 1) {
      const prev = stages[i - 1];
      const curr = stages[i];
      const dropped = prev.count - curr.count;
      if (dropped > 0 && (!biggestDropOff || dropped > biggestDropOff.dropped)) {
        biggestDropOff = {
          fromStage: prev.stage,
          toStage: curr.stage,
          fromLabel: prev.label,
          toLabel: curr.label,
          dropped,
        };
      }
    }
  }

  return {
    totalProspects,
    activeCount,
    soldCount,
    lostCount,
    overallConversionRate,
    stages,
    biggestDropOff,
  };
}
