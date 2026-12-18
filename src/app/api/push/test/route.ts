import { and, eq, lte, notInArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { prospects } from "@/db/schema";
import { getSession } from "@/lib/auth-session";
import { getTodayAbidjan, isFollowUpOverdue } from "@/lib/dates";
import { CLOSED_STATUSES } from "@/lib/prospects/constants";
import { dispatchPushToUser } from "@/lib/push/dispatch";
import { buildFollowUpReminderPayload } from "@/lib/push/messages";
import { getVapidConfig } from "@/lib/push/web-push";

export const dynamic = "force-dynamic";

export async function POST() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { error: "Authentification requise." },
      { status: 401 },
    );
  }

  if (!getVapidConfig()) {
    return NextResponse.json(
      { error: "Notifications push non configurées sur le serveur." },
      { status: 503 },
    );
  }

  const db = getDb();
  const today = getTodayAbidjan();
  const due = await db
    .select({ followUpDate: prospects.followUpDate })
    .from(prospects)
    .where(
      and(
        eq(prospects.userId, session.user.id),
        lte(prospects.followUpDate, today),
        notInArray(prospects.status, [...CLOSED_STATUSES]),
      ),
    );

  const overdueCount = due.filter((r) =>
    isFollowUpOverdue(r.followUpDate, today),
  ).length;
  const dueTodayCount = due.length - overdueCount;

  const payload = buildFollowUpReminderPayload(dueTodayCount, overdueCount) ?? {
    title: "Rappels Halden activés",
    body: "Aucune relance en attente aujourd'hui. Vous serez prévenu à 8h et 14h dès qu'une relance arrive.",
    url: "/",
    tag: "halden-push-test",
  };

  const summary = await dispatchPushToUser(session.user.id, payload);
  return NextResponse.json(summary);
}
