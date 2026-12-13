import { desc, eq } from "drizzle-orm";
import { ProspectsList } from "@/components/prospects-list";
import { getDb } from "@/db";
import { prospects } from "@/db/schema";
import { requireSession } from "@/lib/auth-session";
import { getTodayAbidjan } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function ProspectsPage() {
  const session = await requireSession();
  const db = getDb();

  const rows = await db
    .select()
    .from(prospects)
    .where(eq(prospects.userId, session.user.id))
    .orderBy(desc(prospects.updatedAt));

  return <ProspectsList prospects={rows} todayAbidjan={getTodayAbidjan()} />;
}
