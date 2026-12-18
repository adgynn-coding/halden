import { and, asc, eq, lte, notInArray } from "drizzle-orm";
import { AppShell } from "@/components/app-shell";
import { FollowUpsList } from "@/components/follow-ups-list";
import { LandingPage } from "@/components/landing-page";
import { getDb } from "@/db";
import { prospects } from "@/db/schema";
import { getSession } from "@/lib/auth-session";
import { getTodayAbidjan } from "@/lib/dates";
import type { CachedProspect } from "@/lib/offline/types";
import { CLOSED_STATUSES } from "@/lib/prospects/constants";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getSession();

  if (!session) {
    return <LandingPage isSignedIn={false} />;
  }

  const today = getTodayAbidjan();
  const db = getDb();

  const dueProspects = await db
    .select()
    .from(prospects)
    .where(
      and(
        eq(prospects.userId, session.user.id),
        lte(prospects.followUpDate, today),
        notInArray(prospects.status, [...CLOSED_STATUSES]),
      ),
    )
    .orderBy(asc(prospects.followUpDate), asc(prospects.name));

  const serialized: CachedProspect[] = dueProspects.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));

  return (
    <AppShell userName={session.user.name}>
      <FollowUpsList initialProspects={serialized} todayAbidjan={today} />
    </AppShell>
  );
}
