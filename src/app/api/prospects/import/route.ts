import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { prospects } from "@/db/schema";
import { getSession } from "@/lib/auth-session";
import { resolveHighestStage } from "@/lib/prospects/constants";
import { prospectInputSchema } from "@/lib/prospects/validation";

export const dynamic = "force-dynamic";

const importPayloadSchema = z.object({
  skipDuplicates: z.boolean().optional().default(true),
  rows: z
    .array(prospectInputSchema)
    .min(1, "Aucun prospect valide à importer.")
    .max(500, "500 prospects maximum par import."),
});

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { error: "Authentification requise." },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Corps de requête JSON invalide." },
      { status: 400 },
    );
  }

  const parsed = importPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Certaines lignes du CSV sont invalides." },
      { status: 400 },
    );
  }

  const { rows, skipDuplicates } = parsed.data;
  const db = getDb();

  const existingPhones = new Set<string>();
  if (skipDuplicates) {
    const existing = await db
      .select({ phone: prospects.phone })
      .from(prospects)
      .where(eq(prospects.userId, session.user.id));
    for (const row of existing) {
      existingPhones.add(row.phone);
    }
  }

  const now = new Date();
  const toInsert: (typeof prospects.$inferInsert)[] = [];
  let skippedDuplicates = 0;

  for (const row of rows) {
    if (skipDuplicates && existingPhones.has(row.phone)) {
      skippedDuplicates += 1;
      continue;
    }
    existingPhones.add(row.phone);
    toInsert.push({
      id: crypto.randomUUID(),
      userId: session.user.id,
      name: row.name,
      phone: row.phone,
      businessType: row.businessType,
      channel: row.channel,
      status: row.status,
      highestStage: resolveHighestStage("contacted", row.status),
      problemNote: row.problemNote,
      followUpDate: row.followUpDate,
      createdAt: now,
      updatedAt: now,
    });
  }

  if (toInsert.length > 0) {
    await db.insert(prospects).values(toInsert);
  }

  return NextResponse.json(
    {
      importedCount: toInsert.length,
      skippedDuplicates,
    },
    { status: 201 },
  );
}
