import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { prospects } from "@/db/schema";
import { getSession } from "@/lib/auth-session";
import { getTodayAbidjan } from "@/lib/dates";
import { CHANNEL_LABELS, STATUS_LABELS } from "@/lib/prospects/constants";
import { serializeProspectsCsv } from "@/lib/prospects/csv";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { error: "Authentification requise." },
      { status: 401 },
    );
  }

  const db = getDb();
  const rows = await db
    .select({
      name: prospects.name,
      phone: prospects.phone,
      businessType: prospects.businessType,
      channel: prospects.channel,
      status: prospects.status,
      highestStage: prospects.highestStage,
      problemNote: prospects.problemNote,
      followUpDate: prospects.followUpDate,
    })
    .from(prospects)
    .where(eq(prospects.userId, session.user.id))
    .orderBy(desc(prospects.updatedAt));

  const csv = serializeProspectsCsv(rows, {
    channels: CHANNEL_LABELS,
    statuses: STATUS_LABELS,
  });

  const filename = `halden-prospects-${getTodayAbidjan()}.csv`;
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
