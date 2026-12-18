import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { getSession } from "@/lib/auth-session";
import {
  base64UrlDecode,
  getVapidConfig,
  isAllowedPushEndpoint,
} from "@/lib/push/web-push";

export const dynamic = "force-dynamic";

function hasDecodedByteLength(value: string, expectedLength: number): boolean {
  try {
    return base64UrlDecode(value).length === expectedLength;
  } catch {
    return false;
  }
}

const subscribeSchema = z.object({
  endpoint: z
    .string()
    .max(1024, "Endpoint trop long.")
    .url("Endpoint invalide.")
    .refine(
      (url) => isAllowedPushEndpoint(url),
      "Service push non autorisé.",
    ),
  keys: z.object({
    p256dh: z
      .string()
      .min(20, "Clé p256dh invalide.")
      .max(200, "Clé p256dh invalide.")
      .refine(
        (v) => hasDecodedByteLength(v, 65),
        "Clé p256dh P-256 invalide.",
      ),
    auth: z
      .string()
      .min(10, "Clé auth invalide.")
      .max(100, "Clé auth invalide.")
      .refine((v) => hasDecodedByteLength(v, 16), "Clé auth invalide."),
  }),
});

const unsubscribeSchema = z.object({
  endpoint: z.string().max(1024).url("Endpoint invalide."),
});

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { error: "Authentification requise." },
      { status: 401 },
    );
  }

  const vapid = getVapidConfig();
  const db = getDb();
  const subs = await db
    .select({ endpoint: pushSubscriptions.endpoint })
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.userId, session.user.id));

  return NextResponse.json({
    configured: Boolean(vapid),
    publicKey: vapid?.publicKey ?? null,
    count: subs.length,
    endpoints: subs.map((s) => s.endpoint),
  });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { error: "Authentification requise." },
      { status: 401 },
    );
  }

  if (!getVapidConfig()) {
    return NextResponse.json(
      { error: "Notifications push non configurées sur le serveur." },
      { status: 503 },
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

  const parsed = subscribeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Abonnement push invalide." },
      { status: 400 },
    );
  }

  const { endpoint, keys } = parsed.data;
  const userAgent = (request.headers.get("user-agent") ?? "").slice(0, 180);
  const now = new Date();
  const db = getDb();

  await db
    .insert(pushSubscriptions)
    .values({
      id: crypto.randomUUID(),
      userId: session.user.id,
      endpoint,
      p256dh: keys.p256dh,
      auth: keys.auth,
      userAgent,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: {
        userId: session.user.id,
        p256dh: keys.p256dh,
        auth: keys.auth,
        userAgent,
        updatedAt: now,
      },
    });

  return NextResponse.json({ subscribed: true }, { status: 201 });
}

export async function DELETE(request: Request) {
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

  const parsed = unsubscribeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Endpoint invalide." },
      { status: 400 },
    );
  }

  const db = getDb();
  await db
    .delete(pushSubscriptions)
    .where(
      and(
        eq(pushSubscriptions.userId, session.user.id),
        eq(pushSubscriptions.endpoint, parsed.data.endpoint),
      ),
    );

  return NextResponse.json({ subscribed: false });
}
