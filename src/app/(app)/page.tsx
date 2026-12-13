import { and, asc, eq, lte, notInArray } from "drizzle-orm";
import { FollowUpsList } from "@/components/follow-ups-list";
import { getDb } from "@/db";
import { prospects } from "@/db/schema";
import { requireSession } from "@/lib/auth-session";
import { getTodayAbidjan } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function FollowUpTodayPage() {
  const session = await requireSession();
  const today = getTodayAbidjan();
  const db = getDb();

  const dueProspects = await db
    .select()
    .from(prospects)
    .where(
      and(
        eq(prospects.userId, session.user.id),
        lte(prospects.followUpDate, today),
        notInArray(prospects.status, ["sold", "lost"]),
      ),
    )
    .orderBy(asc(prospects.followUpDate), asc(prospects.name));

  return (
    <FollowUpsList initialProspects={dueProspects} todayAbidjan={today} />
  );
}
