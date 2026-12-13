import { count, eq } from "drizzle-orm";
import { SettingsClient } from "@/components/settings-client";
import { getDb } from "@/db";
import { prospects } from "@/db/schema";
import { requireSession } from "@/lib/auth-session";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await requireSession();
  const db = getDb();

  const [row] = await db
    .select({ total: count() })
    .from(prospects)
    .where(eq(prospects.userId, session.user.id));

  return (
    <SettingsClient
      userName={session.user.name}
      userEmail={session.user.email}
      prospectCount={row?.total ?? 0}
    />
  );
}
