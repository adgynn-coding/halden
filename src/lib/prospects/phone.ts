const PHONE_CANDIDATE_REGEX =
  /(?:\+|00)?(?:\(\d+\)|\d)[\d\s().-]{6,20}\d/g;

// Côte d'Ivoire 10-digit numbering plan (mobile: 01, 05, 07; landline: 21, 25, 27)
const VALID_CI_TEN_DIGITS_REGEX = /^(01|05|07|21|25|27)\d{8}$/;

/**
 * Extracts and normalizes a Côte d'Ivoire phone number into 10 local digits
 * (always keeping the leading "0", e.g. "0701020304").
 * Returns null if no valid Côte d'Ivoire 10-digit number is found.
 */
export function normalizeIvoryCoastPhone(raw: string): string | null {
  const input = raw.trim();
  if (!input) return null;

  const matches = input.match(PHONE_CANDIDATE_REGEX);
  if (!matches) return null;

  for (const candidate of matches) {
    const trimmed = candidate.trim();

    // Reject foreign international prefixes such as +33 or 0033
    if (
      trimmed.startsWith("+") &&
      !trimmed.replace(/\s+/g, "").startsWith("+225")
    ) {
      continue;
    }
    if (
      trimmed.startsWith("00") &&
      !trimmed.replace(/\D/g, "").startsWith("00225")
    ) {
      continue;
    }

    const digits = trimmed.replace(/\D/g, "");
    let localTenDigits: string | null = null;

    if (digits.startsWith("00225") && digits.length === 15) {
      localTenDigits = digits.slice(5);
    } else if (digits.startsWith("225") && digits.length === 13) {
      localTenDigits = digits.slice(3);
    } else if (digits.length === 10) {
      localTenDigits = digits;
    }

    if (localTenDigits && VALID_CI_TEN_DIGITS_REGEX.test(localTenDigits)) {
      return localTenDigits;
    }
  }

  return null;
}

/**
 * Formats a normalized 10-digit number for readable display: "07 01 02 03 04".
 */
export function formatPhoneDisplay(tenDigits: string): string {
  if (!/^\d{10}$/.test(tenDigits)) {
    return tenDigits;
  }
  return tenDigits.replace(/(\d{2})(?=\d)/g, "$1 ").trim();
}

/**
 * Builds a direct WhatsApp click-to-chat URL for a normalized 10-digit Côte d'Ivoire number.
 * Keeps the leading 0 as required by Côte d'Ivoire's 10-digit numbering plan:
 * https://wa.me/225XXXXXXXXXX
 */
export function buildWhatsAppUrl(tenDigits: string): string {
  return `https://wa.me/225${tenDigits}`;
}
