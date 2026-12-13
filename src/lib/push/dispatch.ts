import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import {
  getVapidConfig,
  sendWebPush,
  type PushNotificationPayload,
} from "./web-push";

export type DispatchPushSummary = {
  sent: number;
  failed: number;
  removed: number;
};

export async function dispatchPushToUser(
  userId: string,
  payload: PushNotificationPayload,
): Promise<DispatchPushSummary> {
  const vapid = getVapidConfig();
  if (!vapid) {
    throw new Error("VAPID keys are not configured.");
  }

  const db = getDb();
  const subs = await db
    .select()
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.userId, userId));

  let sent = 0;
  let failed = 0;
  let removed = 0;

  await Promise.all(
    subs.map(async (sub) => {
      try {
        const result = await sendWebPush(
          {
            endpoint: sub.endpoint,
            p256dh: sub.p256dh,
            auth: sub.auth,
          },
          payload,
          vapid,
        );
        if (result.ok) {
          sent += 1;
        } else if (result.gone) {
          await db
            .delete(pushSubscriptions)
            .where(
              and(
                eq(pushSubscriptions.id, sub.id),
                eq(pushSubscriptions.userId, userId),
              ),
            );
          removed += 1;
        } else {
          failed += 1;
        }
      } catch {
        failed += 1;
      }
    }),
  );

  return { sent, failed, removed };
}
