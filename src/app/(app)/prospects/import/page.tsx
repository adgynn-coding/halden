import { eq } from "drizzle-orm";
import { CsvImportForm } from "@/components/csv-import-form";
import { getDb } from "@/db";
import { prospects } from "@/db/schema";
import { requireSession } from "@/lib/auth-session";

export const dynamic = "force-dynamic";

export default async function ImportProspectsPage() {
  const session = await requireSession();
  const db = getDb();

  const existing = await db
    .select({ phone: prospects.phone })
    .from(prospects)
    .where(eq(prospects.userId, session.user.id));

  return (
    <CsvImportForm existingPhones={existing.map((row) => row.phone)} />
  );
}
