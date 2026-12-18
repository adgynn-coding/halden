import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { count } from "drizzle-orm";
import { getDb } from "@/db";
import * as schema from "@/db/schema";

const PBKDF2_ITERATIONS = 100_000;
const HASH_PREFIX = "pbkdf2_sha256";

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(hex: string): Uint8Array | null {
  if (hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) return null;
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

/**
 * Uses hardware-accelerated Web Crypto PBKDF2-SHA-256 so password hashing stays
 * well within Cloudflare Workers' 10 ms CPU budget.
 */
async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password.normalize("NFKC")),
    { name: "PBKDF2" },
    false,
    ["deriveBits"],
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    256,
  );
  return `${HASH_PREFIX}:${PBKDF2_ITERATIONS}:${bytesToHex(salt)}:${bytesToHex(new Uint8Array(derived))}`;
}

async function verifyPassword({
  hash,
  password,
}: {
  hash: string;
  password: string;
}): Promise<boolean> {
  const parts = hash.split(":");
  if (parts.length !== 4 || parts[0] !== HASH_PREFIX) return false;
  const iterations = Number(parts[1]);
  if (
    !Number.isInteger(iterations) ||
    iterations < 10_000 ||
    iterations > 1_000_000
  ) {
    return false;
  }

  const salt = hexToBytes(parts[2]);
  const expected = hexToBytes(parts[3]);
  if (!salt || !expected) return false;

  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password.normalize("NFKC")),
    { name: "PBKDF2" },
    false,
    ["deriveBits"],
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: salt as BufferSource,
      iterations,
      hash: "SHA-256",
    },
    keyMaterial,
    expected.length * 8,
  );
  return timingSafeEqualBytes(new Uint8Array(derived), expected);
}

let cachedAuth: ReturnType<typeof createAuth> | null = null;

function createAuth() {
  const db = getDb();
  const signupOpen = process.env.ALLOW_SIGNUP === "true";

  const secret = process.env.BETTER_AUTH_SECRET?.trim();
  if (process.env.NODE_ENV === "production" && (!secret || secret.length < 32)) {
    throw new Error(
      "BETTER_AUTH_SECRET must be set to at least 32 characters in production.",
    );
  }

  const baseURL = process.env.BETTER_AUTH_URL ?? process.env.NEXT_PUBLIC_APP_URL;
  const isHttps = Boolean(baseURL?.startsWith("https://"));
  const trustedOrigins = [
    ...(baseURL ? [baseURL] : []),
    ...(process.env.NODE_ENV === "development"
      ? ["http://localhost:3000", "http://127.0.0.1:3000"]
      : []),
  ];

  return betterAuth({
    appName: "Halden",
    baseURL,
    trustedOrigins,
    secret,
    advanced: {
      useSecureCookies: isHttps,
    },
    database: drizzleAdapter(db, {
      provider: "pg",
      schema,
    }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: !signupOpen,
      minPasswordLength: 10,
      password: {
        hash: hashPassword,
        verify: verifyPassword,
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async () => {
            if (process.env.ALLOW_SIGNUP !== "true") {
              return false;
            }
            // Enforce single-account self-hosted workspace even if ALLOW_SIGNUP was left true
            const [result] = await db.select({ total: count() }).from(schema.user);
            if ((result?.total ?? 0) >= 1) {
              return false;
            }
          },
        },
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30, // 30 days
      updateAge: 60 * 60 * 24, // refresh daily
    },
    plugins: [nextCookies()],
  });
}

export function getAuth() {
  if (!cachedAuth) {
    cachedAuth = createAuth();
  }
  return cachedAuth;
}
