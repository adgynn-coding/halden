const ABIDJAN_TIMEZONE = "Africa/Abidjan";

/**
 * Returns today's date as YYYY-MM-DD in the Africa/Abidjan timezone.
 */
export function getTodayAbidjan(reference: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: ABIDJAN_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(reference);
}

/**
 * Formats a YYYY-MM-DD date string in concise French (e.g. "13 déc. 2026").
 */
export function formatFrenchDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "Non planifiée";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12),
  );
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: ABIDJAN_TIMEZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

/**
 * Returns whether a YYYY-MM-DD follow-up date is due today or overdue in Africa/Abidjan.
 */
export function isFollowUpDue(
  followUpDate: string | null | undefined,
  today: string = getTodayAbidjan(),
): boolean {
  if (!followUpDate) return false;
  return followUpDate <= today;
}

export function isFollowUpOverdue(
  followUpDate: string | null | undefined,
  today: string = getTodayAbidjan(),
): boolean {
  if (!followUpDate) return false;
  return followUpDate < today;
}

/**
 * Adds a number of calendar days to a YYYY-MM-DD date string without timezone drift.
 */
export function addDaysToIsoDate(isoDate: string, days: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + days),
  );
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
