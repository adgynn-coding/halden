import {
  FUNNEL_STAGES,
  isLostStatus,
  STATUS_LABELS,
  STATUS_TO_FUNNEL_STAGE,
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
  /** Count of prospects currently sitting at this stage (including sub-statuses mapped to it, excluding lost). */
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
  toContactCount: number;
  contactedCount: number;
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
  proposal_sent: 4,
  sold: 5,
};

function toStageIndex(value: string): number {
  if (value === "to_contact") {
    return -1;
  }
  if (value in STAGE_INDEX) {
    return STAGE_INDEX[value as FunnelStage];
  }
  return 0;
}

/**
 * Computes cumulative conversion funnel counts using each prospect's `highestStage`,
 * alongside current-status counts and step-to-step drop-offs.
 * Pre-contact prospects (`highestStage === "to_contact"`) are tracked separately so
 * they do not distort contacted conversion rates.
 */
export function computeFunnelSummary(
  rows: readonly FunnelProspectInput[],
): FunnelSummary {
  const totalProspects = rows.length;
  let toContactCount = 0;
  let soldCount = 0;
  let lostCount = 0;
  const cumulativeCounts = FUNNEL_STAGES.map(() => 0);
  const currentCounts = FUNNEL_STAGES.map(() => 0);

  for (const row of rows) {
    const status = row.status as ProspectStatus;
    const lost = isLostStatus(status);
    if (status === "sold") soldCount += 1;
    if (lost) lostCount += 1;

    const reachedIndex = toStageIndex(row.highestStage);
    if (reachedIndex < 0) {
      if (!lost && status !== "sold") {
        toContactCount += 1;
      }
      continue;
    }

    for (let i = 0; i <= reachedIndex; i += 1) {
      cumulativeCounts[i] += 1;
    }

    if (!lost) {
      const mappedCurrentStage = STATUS_TO_FUNNEL_STAGE[status];
      if (mappedCurrentStage) {
        currentCounts[STAGE_INDEX[mappedCurrentStage]] += 1;
      }
    }
  }

  const contactedCount = cumulativeCounts[0];
  const activeCount = totalProspects - soldCount - lostCount;
  const overallConversionRate =
    contactedCount === 0 ? 0 : Math.round((soldCount / contactedCount) * 100);

  const stages: FunnelStageMetric[] = FUNNEL_STAGES.map((stage, index) => {
    const count = cumulativeCounts[index];
    const percentOfTotal =
      contactedCount === 0 ? 0 : Math.round((count / contactedCount) * 100);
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
  if (contactedCount > 0) {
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
    toContactCount,
    contactedCount,
    activeCount,
    soldCount,
    lostCount,
    overallConversionRate,
    stages,
    biggestDropOff,
  };
}
