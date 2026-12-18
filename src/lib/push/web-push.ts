const UTF8 = new TextEncoder();

const ALLOWED_PUSH_EXACT_HOSTS = new Set([
  "fcm.googleapis.com",
  "android.googleapis.com",
  "web.push.apple.com",
  "updates.push.services.mozilla.com",
  "push.services.mozilla.com",
]);

const ALLOWED_PUSH_HOST_SUFFIXES = [
  ".push.apple.com",
  ".push.services.mozilla.com",
  ".notify.windows.com",
];

/**
 * Prevents SSRF by restricting Web Push endpoints to HTTPS URLs on official
 * browser push services (FCM, Apple APNs, Mozilla Autopush, Windows WNS)
 * with no embedded credentials or non-standard ports.
 */
export function isAllowedPushEndpoint(rawUrl: string): boolean {
  if (rawUrl.length > 1024) return false;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }

  if (parsed.protocol !== "https:") return false;
  if (parsed.username || parsed.password) return false;
  if (parsed.port && parsed.port !== "443") return false;

  const host = parsed.hostname.toLowerCase();
  if (ALLOWED_PUSH_EXACT_HOSTS.has(host)) return true;

  return ALLOWED_PUSH_HOST_SUFFIXES.some(
    (suffix) => host.endsWith(suffix) && host.length > suffix.length,
  );
}

export type PushSubscriptionKeys = {
  endpoint: string;
  p256dh: string;
  auth: string;
};

export type PushNotificationPayload = {
  title: string;
  body: string;
  url?: string;
  tag?: string;
};

export type VapidConfig = {
  publicKey: string;
  privateKey: string;
  subject: string;
};

export type SendPushResult = {
  ok: boolean;
  status: number;
  gone: boolean;
};

export function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export function base64UrlDecode(input: string): Uint8Array {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padding = "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(normalized + padding);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function concatBytes(...arrays: Uint8Array[]): Uint8Array {
  const total = arrays.reduce((sum, a) => sum + a.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

async function hmacSha256(
  keyBytes: Uint8Array,
  data: Uint8Array,
): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    keyBytes as BufferSource,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, data as BufferSource);
  return new Uint8Array(sig);
}

/**
 * Generates an RFC 8292 VAPID ES256 JWT Authorization header using Web Crypto.
 */
export async function createVapidAuthorization(
  endpoint: string,
  vapid: VapidConfig,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): Promise<string> {
  const origin = new URL(endpoint).origin;
  const headerB64 = base64UrlEncode(
    UTF8.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })),
  );
  const payloadB64 = base64UrlEncode(
    UTF8.encode(
      JSON.stringify({
        aud: origin,
        exp: nowSeconds + 12 * 3600,
        sub: vapid.subject,
      }),
    ),
  );
  const unsigned = `${headerB64}.${payloadB64}`;

  const pubRaw = base64UrlDecode(vapid.publicKey);
  if (pubRaw.length !== 65 || pubRaw[0] !== 0x04) {
    throw new Error("Invalid VAPID_PUBLIC_KEY (expected 65-byte uncompressed P-256 key).");
  }

  const jwk: JsonWebKey = {
    kty: "EC",
    crv: "P-256",
    x: base64UrlEncode(pubRaw.slice(1, 33)),
    y: base64UrlEncode(pubRaw.slice(33, 65)),
    d: vapid.privateKey,
    ext: true,
  };

  const privateKey = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );

  const signature = new Uint8Array(
    await crypto.subtle.sign(
      { name: "ECDSA", hash: "SHA-256" },
      privateKey,
      UTF8.encode(unsigned),
    ),
  );

  const jwt = `${unsigned}.${base64UrlEncode(signature)}`;
  return `vapid t=${jwt}, k=${vapid.publicKey}`;
}

/**
 * Encrypts a push message body according to RFC 8291 (`aes128gcm` content coding)
 * using pure Web Crypto (zero Node.js polyfills).
 */
export async function encryptPushPayload(
  plaintext: Uint8Array,
  uaPublicBytes: Uint8Array,
  authSecretBytes: Uint8Array,
  deterministic?: {
    asPrivateKey: CryptoKey;
    asPublicBytes: Uint8Array;
    salt: Uint8Array;
  },
): Promise<Uint8Array> {
  let asPrivateKey: CryptoKey;
  let asPublicBytes: Uint8Array;
  let salt: Uint8Array;

  if (deterministic) {
    asPrivateKey = deterministic.asPrivateKey;
    asPublicBytes = deterministic.asPublicBytes;
    salt = deterministic.salt;
  } else {
    const ephemeral = await crypto.subtle.generateKey(
      { name: "ECDH", namedCurve: "P-256" },
      true,
      ["deriveBits"],
    );
    asPrivateKey = ephemeral.privateKey;
    asPublicBytes = new Uint8Array(
      await crypto.subtle.exportKey("raw", ephemeral.publicKey),
    );
    salt = crypto.getRandomValues(new Uint8Array(16));
  }

  const uaPublicKey = await crypto.subtle.importKey(
    "raw",
    uaPublicBytes as BufferSource,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    [],
  );

  const ecdhSecret = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: "ECDH", public: uaPublicKey },
      asPrivateKey,
      256,
    ),
  );

  // RFC 8291 Section 3.3: IKM derivation
  const prkKey = await hmacSha256(authSecretBytes, ecdhSecret);
  const keyInfo = concatBytes(
    UTF8.encode("WebPush: info\0"),
    uaPublicBytes,
    asPublicBytes,
    new Uint8Array([0x01]),
  );
  const ikm = await hmacSha256(prkKey, keyInfo);

  // RFC 8291 Section 3.4: CEK and NONCE derivation
  const prk = await hmacSha256(salt, ikm);
  const cek = (
    await hmacSha256(
      prk,
      concatBytes(UTF8.encode("Content-Encoding: aes128gcm\0"), new Uint8Array([0x01])),
    )
  ).slice(0, 16);
  const nonce = (
    await hmacSha256(
      prk,
      concatBytes(UTF8.encode("Content-Encoding: nonce\0"), new Uint8Array([0x01])),
    )
  ).slice(0, 12);

  // RFC 8188: append final-record delimiter 0x02
  const padded = concatBytes(plaintext, new Uint8Array([0x02]));

  const aesKey = await crypto.subtle.importKey(
    "raw",
    cek as BufferSource,
    { name: "AES-GCM" },
    false,
    ["encrypt"],
  );
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: nonce as BufferSource, tagLength: 128 },
      aesKey,
      padded as BufferSource,
    ),
  );

  // RFC 8188 coding header: salt (16) || rs (4, BE) || idlen (1) || keyid (65)
  const recordHeader = new Uint8Array(16 + 4 + 1 + asPublicBytes.length);
  recordHeader.set(salt, 0);
  const view = new DataView(recordHeader.buffer);
  view.setUint32(16, 4096, false);
  recordHeader[20] = asPublicBytes.length;
  recordHeader.set(asPublicBytes, 21);

  return concatBytes(recordHeader, ciphertext);
}

export function getVapidConfig(): VapidConfig | null {
  const publicKey = process.env.VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject =
    process.env.VAPID_SUBJECT?.trim() ||
    process.env.BETTER_AUTH_URL?.trim() ||
    "https://halden.example.com";

  if (!publicKey || !privateKey) return null;
  return { publicKey, privateKey, subject };
}

export async function sendWebPush(
  subscription: PushSubscriptionKeys,
  payload: PushNotificationPayload,
  vapid: VapidConfig,
): Promise<SendPushResult> {
  if (!isAllowedPushEndpoint(subscription.endpoint)) {
    throw new Error("Disallowed Web Push endpoint host.");
  }

  const encryptedBody = await encryptPushPayload(
    UTF8.encode(JSON.stringify(payload)),
    base64UrlDecode(subscription.p256dh),
    base64UrlDecode(subscription.auth),
  );

  const authorization = await createVapidAuthorization(
    subscription.endpoint,
    vapid,
  );

  const response = await fetch(subscription.endpoint, {
    method: "POST",
    headers: {
      Authorization: authorization,
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: "86400",
      Urgency: "normal",
    },
    body: encryptedBody as BodyInit,
  });

  return {
    ok: response.ok,
    status: response.status,
    gone: response.status === 404 || response.status === 410,
  };
}
