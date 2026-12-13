import { NextResponse } from "next/server";
import { and, desc, eq, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { prospects } from "@/db/schema";
import { getSession } from "@/lib/auth-session";
import { resolveHighestStage } from "@/lib/prospects/constants";
import { normalizeIvoryCoastPhone } from "@/lib/prospects/phone";
import { prospectInputSchema } from "@/lib/prospects/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }

  const db = getDb();
  const { searchParams } = new URL(request.url);
  const checkPhone = searchParams.get("checkPhone");
  const excludeId = searchParams.get("excludeId");

  // Fast duplicate-phone lookup used by the prospect form
  if (checkPhone !== null) {
    const normalized = normalizeIvoryCoastPhone(checkPhone);
    if (!normalized) {
      return NextResponse.json({ normalized: null, matches: [] });
    }
    const conditions = [
      eq(prospects.userId, session.user.id),
      eq(prospects.phone, normalized),
    ];
    if (excludeId) {
      conditions.push(ne(prospects.id, excludeId));
    }
    const matches = await db
      .select({
        id: prospects.id,
        name: prospects.name,
        businessType: prospects.businessType,
        status: prospects.status,
      })
      .from(prospects)
      .where(and(...conditions))
      .limit(5);

    return NextResponse.json({ normalized, matches });
  }

  const rows = await db
    .select()
    .from(prospects)
    .where(eq(prospects.userId, session.user.id))
    .orderBy(desc(prospects.updatedAt));

  return NextResponse.json({ prospects: rows });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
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

  const parsed = prospectInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Certains champs sont invalides.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const db = getDb();
  const id = crypto.randomUUID();
  const highestStage = resolveHighestStage("contacted", data.status);
  const now = new Date();

  const [created] = await db
    .insert(prospects)
    .values({
      id,
      userId: session.user.id,
      name: data.name,
      phone: data.phone,
      businessType: data.businessType,
      channel: data.channel,
      status: data.status,
      highestStage,
      problemNote: data.problemNote,
      followUpDate: data.followUpDate,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return NextResponse.json({ prospect: created }, { status: 201 });
}
