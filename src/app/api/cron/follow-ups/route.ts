import { and, eq, lte, notInArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { prospects, pushSubscriptions } from "@/db/schema";
import { getTodayAbidjan, isFollowUpOverdue } from "@/lib/dates";
import { CLOSED_STATUSES } from "@/lib/prospects/constants";
import { dispatchPushToUser } from "@/lib/push/dispatch";
import { buildFollowUpReminderPayload } from "@/lib/push/messages";
import { getVapidConfig } from "@/lib/push/web-push";

export const dynamic = "force-dynamic";

async function timingSafeEqualString(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const ab = new Uint8Array(hashA);
  const bb = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < ab.length; i += 1) {
    diff |= ab[i] ^ bb[i];
  }
  return diff === 0;
}

export async function POST(request: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization") ?? "";
  const expected = cronSecret ? `Bearer ${cronSecret}` : "";

  if (!cronSecret || !(await timingSafeEqualString(authHeader, expected))) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  if (!getVapidConfig()) {
    return NextResponse.json(
      { error: "Notifications push non configurées." },
      { status: 503 },
    );
  }

  const db = getDb();
  const today = getTodayAbidjan();
  const subscribedUsers = await db
    .selectDistinct({ userId: pushSubscriptions.userId })
    .from(pushSubscriptions);

  let totalSent = 0;
  let totalRemoved = 0;

  for (const { userId } of subscribedUsers) {
    const due = await db
      .select({ followUpDate: prospects.followUpDate })
      .from(prospects)
      .where(
        and(
          eq(prospects.userId, userId),
          lte(prospects.followUpDate, today),
          notInArray(prospects.status, [...CLOSED_STATUSES]),
        ),
      );

    const overdueCount = due.filter((r) =>
      isFollowUpOverdue(r.followUpDate, today),
    ).length;
    const dueTodayCount = due.length - overdueCount;

    const payload = buildFollowUpReminderPayload(dueTodayCount, overdueCount);
    if (!payload) continue;

    const result = await dispatchPushToUser(userId, payload);
    totalSent += result.sent;
    totalRemoved += result.removed;
  }

  return NextResponse.json({
    date: today,
    usersChecked: subscribedUsers.length,
    totalSent,
    totalRemoved,
  });
}
