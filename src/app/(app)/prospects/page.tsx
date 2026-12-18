import { desc, eq } from "drizzle-orm";
import { ProspectsList } from "@/components/prospects-list";
import { getDb } from "@/db";
import { prospects } from "@/db/schema";
import { requireSession } from "@/lib/auth-session";
import { getTodayAbidjan } from "@/lib/dates";
import type { CachedProspect } from "@/lib/offline/types";

export const dynamic = "force-dynamic";

export default async function ProspectsPage({
  searchParams,
}: {
  searchParams: Promise<{ group?: string; status?: string }>;
}) {
  const session = await requireSession();
  const { group, status } = await searchParams;
  const db = getDb();

  const rows = await db
    .select()
    .from(prospects)
    .where(eq(prospects.userId, session.user.id))
    .orderBy(desc(prospects.updatedAt));

  const serialized: CachedProspect[] = rows.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));

  return (
    <ProspectsList
      prospects={serialized}
      todayAbidjan={getTodayAbidjan()}
      initialGroupFilter={group}
      initialStatusFilter={status}
    />
  );
}
