import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { prospects } from "@/db/schema";
import { getSession } from "@/lib/auth-session";
import {
  resolveHighestStage,
  type FunnelStage,
  type ProspectStatus,
} from "@/lib/prospects/constants";
import { quickFollowUpUpdateSchema } from "@/lib/prospects/validation";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { error: "Authentification requise." },
      { status: 401 },
    );
  }

  const { id } = await context.params;
  const db = getDb();
  const [existing] = await db
    .select()
    .from(prospects)
    .where(and(eq(prospects.id, id), eq(prospects.userId, session.user.id)))
    .limit(1);

  if (!existing) {
    return NextResponse.json(
      { error: "Prospect introuvable." },
      { status: 404 },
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

  const parsed = quickFollowUpUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Modification invalide." },
      { status: 400 },
    );
  }

  const nextStatus: ProspectStatus =
    parsed.data.status ?? (existing.status as ProspectStatus);
  const highestStage = resolveHighestStage(
    existing.highestStage as FunnelStage,
    nextStatus,
  );

  const updatePayload: {
    status?: string;
    highestStage: string;
    followUpDate?: string | null;
    updatedAt: Date;
  } = {
    highestStage,
    updatedAt: new Date(),
  };

  if (parsed.data.status !== undefined) {
    updatePayload.status = parsed.data.status;
  }
  if (parsed.data.followUpDate !== undefined) {
    updatePayload.followUpDate = parsed.data.followUpDate;
  }

  const [updated] = await db
    .update(prospects)
    .set(updatePayload)
    .where(and(eq(prospects.id, id), eq(prospects.userId, session.user.id)))
    .returning();

  return NextResponse.json({ prospect: updated });
}
