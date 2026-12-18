import { describe, expect, it } from "vitest";
import {
  base64UrlDecode,
  base64UrlEncode,
  createVapidAuthorization,
  encryptPushPayload,
  isAllowedPushEndpoint,
} from "./web-push";

describe("Web Push RFC 8291 & RFC 8292 (Web Crypto)", () => {
  it("matches the official RFC 8291 Section 5 encryption test vector byte-for-byte", async () => {
    // Official RFC 8291 Appendix / Section 5 test inputs
    const uaPublic = base64UrlDecode(
      "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4",
    );
    const asPublic = base64UrlDecode(
      "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8",
    );
    const asPrivateD = "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw";
    const authSecret = base64UrlDecode("BTBZMqHH6r4Tts7J_aSIgg");
    const salt = base64UrlDecode("DGv6ra1nlYgDCS1FRnbzlw");
    const plaintext = new TextEncoder().encode(
      "When I grow up, I want to be a watermelon",
    );

    const asPrivateKey = await crypto.subtle.importKey(
      "jwk",
      {
        kty: "EC",
        crv: "P-256",
        x: base64UrlEncode(asPublic.slice(1, 33)),
        y: base64UrlEncode(asPublic.slice(33, 65)),
        d: asPrivateD,
        ext: true,
      },
      { name: "ECDH", namedCurve: "P-256" },
      false,
      ["deriveBits"],
    );

    const encrypted = await encryptPushPayload(plaintext, uaPublic, authSecret, {
      asPrivateKey,
      asPublicBytes: asPublic,
      salt,
    });

    // Expected RFC 8291 Section 5 full aes128gcm content-coded message (144 bytes)
    const expectedB64 =
      "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN";
    expect(base64UrlEncode(encrypted)).toBe(expectedB64);
  });

  it("produces a cryptographically valid ES256 VAPID Authorization header", async () => {
    const keyPair = await crypto.subtle.generateKey(
      { name: "ECDSA", namedCurve: "P-256" },
      true,
      ["sign", "verify"],
    );
    const jwk = await crypto.subtle.exportKey("jwk", keyPair.privateKey);
    const pubRaw = new Uint8Array(
      await crypto.subtle.exportKey("raw", keyPair.publicKey),
    );
    const publicKey = base64UrlEncode(pubRaw);
    const privateKey = jwk.d!;

    const header = await createVapidAuthorization(
      "https://fcm.googleapis.com/fcm/send/sample-token",
      {
        publicKey,
        privateKey,
        subject: "https://halden.example.com",
      },
      1797193200,
    );

    expect(header.startsWith("vapid t=")).toBe(true);
    expect(header.endsWith(`, k=${publicKey}`)).toBe(true);

    const jwt = header.slice("vapid t=".length, header.indexOf(", k="));
    const [hB64, pB64, sigB64] = jwt.split(".");
    const payload = JSON.parse(
      new TextDecoder().decode(base64UrlDecode(pB64)),
    ) as { aud: string; sub: string; exp: number };

    expect(payload.aud).toBe("https://fcm.googleapis.com");
    expect(payload.sub).toBe("https://halden.example.com");
    expect(payload.exp).toBe(1797193200 + 12 * 3600);

    const verified = await crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" },
      keyPair.publicKey,
      base64UrlDecode(sigB64) as BufferSource,
      new TextEncoder().encode(`${hB64}.${pB64}`),
    );
    expect(verified).toBe(true);
  });

  it("allows official browser push endpoints and blocks SSRF targets", () => {
    expect(
      isAllowedPushEndpoint("https://fcm.googleapis.com/fcm/send/abc123"),
    ).toBe(true);
    expect(
      isAllowedPushEndpoint("https://web.push.apple.com/QAA123"),
    ).toBe(true);
    expect(
      isAllowedPushEndpoint(
        "https://updates.push.services.mozilla.com/wpush/v2/xyz",
      ),
    ).toBe(true);
    expect(
      isAllowedPushEndpoint("https://wns2-par02p.notify.windows.com/w/?token=1"),
    ).toBe(true);

    expect(
      isAllowedPushEndpoint("http://fcm.googleapis.com/fcm/send/abc123"),
    ).toBe(false);
    expect(isAllowedPushEndpoint("https://127.0.0.1/internal")).toBe(false);
    expect(isAllowedPushEndpoint("https://169.254.169.254/latest/meta-data")).toBe(
      false,
    );
    expect(isAllowedPushEndpoint("https://evil.example.com/hook")).toBe(false);
    expect(
      isAllowedPushEndpoint("https://user:pass@fcm.googleapis.com/fcm/send/1"),
    ).toBe(false);
    expect(
      isAllowedPushEndpoint("https://fcm.googleapis.com:8443/fcm/send/1"),
    ).toBe(false);
    expect(
      isAllowedPushEndpoint("https://fcm.googleapis.com.evil.com/fcm/send/1"),
    ).toBe(false);
  });
});
