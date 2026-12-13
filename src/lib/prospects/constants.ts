export const CHANNELS = ["visit", "call", "whatsapp"] as const;
export type Channel = (typeof CHANNELS)[number];

export const FUNNEL_STAGES = [
  "contacted",
  "replied",
  "problem_discussed",
  "demo",
  "sold",
] as const;
export type FunnelStage = (typeof FUNNEL_STAGES)[number];

export const STATUSES = [...FUNNEL_STAGES, "lost"] as const;
export type ProspectStatus = (typeof STATUSES)[number];

export const CHANNEL_LABELS: Record<Channel, string> = {
  visit: "Visite terrain",
  call: "Appel",
  whatsapp: "WhatsApp",
};

export const STATUS_LABELS: Record<ProspectStatus, string> = {
  contacted: "Contacté",
  replied: "A répondu",
  problem_discussed: "Problème discuté",
  demo: "Démo",
  sold: "Vendu",
  lost: "Perdu",
};

const STAGE_ORDER: Record<FunnelStage, number> = {
  contacted: 0,
  replied: 1,
  problem_discussed: 2,
  demo: 3,
  sold: 4,
};

/**
 * Computes the new highest_stage when a prospect's status changes.
 * Marking a prospect as "lost" never lowers their highest_stage, keeping the funnel accurate.
 */
export function resolveHighestStage(
  currentHighest: FunnelStage | null | undefined,
  nextStatus: ProspectStatus,
): FunnelStage {
  const baseline: FunnelStage = currentHighest ?? "contacted";
  if (nextStatus === "lost") {
    return baseline;
  }
  return STAGE_ORDER[nextStatus] >= STAGE_ORDER[baseline]
    ? nextStatus
    : baseline;
}
