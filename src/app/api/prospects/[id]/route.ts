import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { prospects } from "@/db/schema";
import { getSession } from "@/lib/auth-session";
import {
  resolveHighestStage,
  type FunnelStage,
} from "@/lib/prospects/constants";
import { prospectInputSchema } from "@/lib/prospects/validation";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();
  const [row] = await db
    .select()
    .from(prospects)
    .where(and(eq(prospects.id, id), eq(prospects.userId, session.user.id)))
    .limit(1);

  if (!row) {
    return NextResponse.json({ error: "Prospect introuvable." }, { status: 404 });
  }

  return NextResponse.json({ prospect: row });
}

export async function PATCH(request: Request, context: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();
  const [existing] = await db
    .select()
    .from(prospects)
    .where(and(eq(prospects.id, id), eq(prospects.userId, session.user.id)))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Prospect introuvable." }, { status: 404 });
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
  const highestStage = resolveHighestStage(
    existing.highestStage as FunnelStage,
    data.status,
  );

  const [updated] = await db
    .update(prospects)
    .set({
      name: data.name,
      phone: data.phone,
      businessType: data.businessType,
      channel: data.channel,
      status: data.status,
      highestStage,
      problemNote: data.problemNote,
      followUpDate: data.followUpDate,
      updatedAt: new Date(),
    })
    .where(and(eq(prospects.id, id), eq(prospects.userId, session.user.id)))
    .returning();

  return NextResponse.json({ prospect: updated });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();
  const deleted = await db
    .delete(prospects)
    .where(and(eq(prospects.id, id), eq(prospects.userId, session.user.id)))
    .returning({ id: prospects.id });

  if (deleted.length === 0) {
    return NextResponse.json({ error: "Prospect introuvable." }, { status: 404 });
  }

  return NextResponse.json({ deletedId: id });
}
