import type { PushNotificationPayload } from "./web-push";

export function buildFollowUpReminderPayload(
  dueTodayCount: number,
  overdueCount: number,
): PushNotificationPayload | null {
  const total = dueTodayCount + overdueCount;
  if (total <= 0) return null;

  const title =
    total === 1
      ? "1 relance à faire aujourd'hui"
      : `${total} relances à faire aujourd'hui`;

  const body =
    overdueCount > 0
      ? `${overdueCount} en retard et ${dueTodayCount} prévue${dueTodayCount > 1 ? "s" : ""} aujourd'hui. Ouvrez Halden pour contacter vos prospects.`
      : "Ouvrez Halden pour contacter vos prospects sur WhatsApp.";

  return {
    title,
    body,
    url: "/",
    tag: "halden-daily-followups",
  };
}
