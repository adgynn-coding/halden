import { describe, expect, it } from "vitest";
import {
  buildWhatsAppUrl,
  formatPhoneDisplay,
  normalizeIvoryCoastPhone,
} from "./phone";

describe("normalizeIvoryCoastPhone", () => {
  it("accepts a plain 10-digit local number", () => {
    expect(normalizeIvoryCoastPhone("0701020304")).toBe("0701020304");
    expect(normalizeIvoryCoastPhone("0512345678")).toBe("0512345678");
    expect(normalizeIvoryCoastPhone("0123456789")).toBe("0123456789");
    expect(normalizeIvoryCoastPhone("2722445566")).toBe("2722445566");
  });

  it("strips spaces, dashes, dots, and parentheses", () => {
    expect(normalizeIvoryCoastPhone("07 01 02 03 04")).toBe("0701020304");
    expect(normalizeIvoryCoastPhone("05-12-34-56-78")).toBe("0512345678");
    expect(normalizeIvoryCoastPhone("01.23.45.67.89")).toBe("0123456789");
    expect(normalizeIvoryCoastPhone("(07) 01 02 03 04")).toBe("0701020304");
  });

  it("handles +225, 00225, and 225 country prefixes while keeping the leading 0", () => {
    expect(normalizeIvoryCoastPhone("+225 07 01 02 03 04")).toBe("0701020304");
    expect(normalizeIvoryCoastPhone("+2250701020304")).toBe("0701020304");
    expect(normalizeIvoryCoastPhone("00225 05 12 34 56 78")).toBe("0512345678");
    expect(normalizeIvoryCoastPhone("2250123456789")).toBe("0123456789");
  });

  it("extracts a valid number embedded inside short text", () => {
    expect(
      normalizeIvoryCoastPhone("Boutique Koffi - Tel: +225 07 11 22 33 44"),
    ).toBe("0711223344");
    expect(normalizeIvoryCoastPhone("WhatsApp 05.98.76.54.32 (Marcory)")).toBe(
      "0598765432",
    );
  });

  it("returns null for empty, too short, too long, or invalid inputs", () => {
    expect(normalizeIvoryCoastPhone("")).toBeNull();
    expect(normalizeIvoryCoastPhone("   ")).toBeNull();
    expect(normalizeIvoryCoastPhone("07010203")).toBeNull(); // old 8-digit format
    expect(normalizeIvoryCoastPhone("070102030499")).toBeNull(); // too many digits
    expect(normalizeIvoryCoastPhone("+33 6 12 34 56 78")).toBeNull(); // foreign prefix
    expect(normalizeIvoryCoastPhone("aucun numéro")).toBeNull();
  });
});

describe("phone display & WhatsApp helpers", () => {
  it("formats 10 digits into pairs", () => {
    expect(formatPhoneDisplay("0701020304")).toBe("07 01 02 03 04");
  });

  it("builds a WhatsApp URL preserving the leading 0", () => {
    expect(buildWhatsAppUrl("0701020304")).toBe("https://wa.me/2250701020304");
  });
});
