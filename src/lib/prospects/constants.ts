export const CHANNELS = ["visit", "call", "whatsapp"] as const;
export type Channel = (typeof CHANNELS)[number];

export const FUNNEL_STAGES = [
  "contacted",
  "replied",
  "problem_discussed",
  "demo",
  "proposal_sent",
  "sold",
] as const;
export type FunnelStage = (typeof FUNNEL_STAGES)[number];

export type HighestStage = "to_contact" | FunnelStage;

export const LOST_STATUSES = [
  "lost_not_interested",
  "lost_budget",
  "lost_no_response",
  "lost",
] as const;
export type LostStatus = (typeof LOST_STATUSES)[number];

export const CLOSED_STATUSES = ["sold", ...LOST_STATUSES] as const;
export type ClosedStatus = (typeof CLOSED_STATUSES)[number];

export const STATUS_GROUPS = [
  {
    id: "contact",
    label: "Prise de contact",
    statuses: [
      "to_contact",
      "contacted",
      "no_answer",
      "decision_maker_absent",
    ],
  },
  {
    id: "discussion",
    label: "Discussion & Démo",
    statuses: ["replied", "problem_discussed", "demo_scheduled", "demo"],
  },
  {
    id: "offer",
    label: "Offre & Décision",
    statuses: ["proposal_sent", "callback_later"],
  },
  {
    id: "closed",
    label: "Clôture",
    statuses: [
      "sold",
      "lost_not_interested",
      "lost_budget",
      "lost_no_response",
      "lost",
    ],
  },
] as const;

export type StatusGroup = (typeof STATUS_GROUPS)[number];
export type StatusGroupId = StatusGroup["id"];

export const STATUS_GROUP_IDS: readonly StatusGroupId[] = STATUS_GROUPS.map(
  (g) => g.id,
);

export const STATUSES = [
  "to_contact",
  "contacted",
  "no_answer",
  "decision_maker_absent",
  "replied",
  "problem_discussed",
  "demo_scheduled",
  "demo",
  "proposal_sent",
  "callback_later",
  "sold",
  "lost_not_interested",
  "lost_budget",
  "lost_no_response",
  "lost",
] as const;
export type ProspectStatus = (typeof STATUSES)[number];

export const STATUS_GROUP_DEFAULT_STATUS: Record<StatusGroupId, ProspectStatus> =
  {
    contact: "contacted",
    discussion: "replied",
    offer: "proposal_sent",
    closed: "sold",
  };

export const CHANNEL_LABELS: Record<Channel, string> = {
  visit: "Visite",
  call: "Appel",
  whatsapp: "WhatsApp",
};

export const STATUS_LABELS: Record<ProspectStatus, string> = {
  to_contact: "À contacter",
  contacted: "Contacté",
  no_answer: "Injoignable / Sans réponse",
  decision_maker_absent: "Décideur absent",
  replied: "A répondu",
  problem_discussed: "Problème discuté",
  demo_scheduled: "Démo prévue",
  demo: "Démo faite",
  proposal_sent: "Devis envoyé",
  callback_later: "À recontacter plus tard",
  sold: "Vendu",
  lost_not_interested: "Perdu — Pas intéressé",
  lost_budget: "Perdu — Budget",
  lost_no_response: "Perdu — Sans suite",
  lost: "Perdu — Autre",
};

const LOST_STATUS_SET = new Set<string>(LOST_STATUSES);
const CLOSED_STATUS_SET = new Set<string>(CLOSED_STATUSES);

const STATUS_TO_GROUP_MAP = new Map<string, StatusGroup>();
for (const group of STATUS_GROUPS) {
  for (const status of group.statuses) {
    STATUS_TO_GROUP_MAP.set(status, group);
  }
}

export function isStatusGroupId(value: string): value is StatusGroupId {
  return STATUS_GROUPS.some((g) => g.id === value);
}

export function getStatusGroupById(
  groupId: string,
): StatusGroup | undefined {
  return STATUS_GROUPS.find((g) => g.id === groupId);
}

export function getStatusGroup(status: string): StatusGroup {
  return STATUS_TO_GROUP_MAP.get(status) ?? STATUS_GROUPS[0];
}

export function getStatusGroupId(status: string): StatusGroupId {
  return getStatusGroup(status).id;
}

export function isLostStatus(status: string): status is LostStatus {
  return LOST_STATUS_SET.has(status);
}

export function isClosedStatus(status: string): status is ClosedStatus {
  return CLOSED_STATUS_SET.has(status);
}

const STAGE_ORDER: Record<HighestStage, number> = {
  to_contact: -1,
  contacted: 0,
  replied: 1,
  problem_discussed: 2,
  demo: 3,
  proposal_sent: 4,
  sold: 5,
};

/**
 * Maps operational statuses to the analytical funnel stage they prove has been reached.
 * `to_contact` and `lost*` statuses do not advance the funnel stage.
 */
export const STATUS_TO_FUNNEL_STAGE: Partial<
  Record<ProspectStatus, FunnelStage>
> = {
  contacted: "contacted",
  no_answer: "contacted",
  decision_maker_absent: "contacted",
  callback_later: "contacted",
  replied: "replied",
  problem_discussed: "problem_discussed",
  demo_scheduled: "problem_discussed",
  demo: "demo",
  proposal_sent: "proposal_sent",
  sold: "sold",
};

function isHighestStage(value: string): value is HighestStage {
  return value in STAGE_ORDER;
}

/**
 * Computes the new highest_stage when a prospect's status changes.
 * Marking a prospect as any "lost*" or lateral status never lowers their highest_stage,
 * keeping the funnel accurate. Prospects created as "to_contact" stay pre-funnel until contacted.
 */
export function resolveHighestStage(
  currentHighest: string | null | undefined,
  nextStatus: ProspectStatus,
): HighestStage {
  const baseline: HighestStage =
    currentHighest && isHighestStage(currentHighest)
      ? currentHighest
      : nextStatus === "to_contact"
        ? "to_contact"
        : "contacted";

  if (nextStatus === "to_contact" || isLostStatus(nextStatus)) {
    return baseline;
  }

  const mapped = STATUS_TO_FUNNEL_STAGE[nextStatus];
  if (!mapped) {
    return baseline;
  }

  return STAGE_ORDER[mapped] >= STAGE_ORDER[baseline] ? mapped : baseline;
}
