/**
 * Single source of truth for the CafeQ WhatsApp click-to-chat number and URLs.
 * Reads CAFE_WHATSAPP_NUMBER from the environment (exposed via vite.config.ts).
 * Format: country code first, digits only (no +, spaces, or dashes), e.g. 917349540534.
 */

const readEnv = (key: string): string => {
  try {
    const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> })?.env;
    if (metaEnv && typeof metaEnv[key] === "string" && metaEnv[key]!.trim() !== "") {
      return metaEnv[key]!.trim();
    }
  } catch {
    // Ignore when running outside Vite (e.g. Node test scripts)
  }
  try {
    const procEnv = (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } })?.process?.env;
    if (procEnv && typeof procEnv[key] === "string" && procEnv[key]!.trim() !== "") {
      return procEnv[key]!.trim();
    }
  } catch {
    // Ignore in browser
  }
  return "";
};

const normalizeDigits = (raw: string): string => raw.replace(/\D/g, "");

export const CAFE_WHATSAPP_NUMBER = normalizeDigits(readEnv("CAFE_WHATSAPP_NUMBER") || "917349540534");

/** Display format, e.g. "917349540534" -> "+91 73495 40534". */
export function formatWhatsAppNumber(digits: string = CAFE_WHATSAPP_NUMBER): string {
  if (digits.length === 12 && digits.startsWith("91")) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return digits ? `+${digits}` : "";
}

export const CAFE_WHATSAPP_DISPLAY = formatWhatsAppNumber(CAFE_WHATSAPP_NUMBER);

export const CAFE_WHATSAPP_URL = `https://wa.me/${CAFE_WHATSAPP_NUMBER}`;

export type WhatsAppBookingDetails = {
  id: string;
  name?: string;
  date?: string;
  time?: string;
  guests?: number | string;
};

/** Build the pre-filled WhatsApp click-to-chat URL for a confirmed booking. */
export function buildBookingWhatsAppUrl({ id, name, date, time, guests }: WhatsAppBookingDetails): string {
  const message =
    `Hi CafeQ! My table booking is confirmed. ` +
    `Booking ID: ${id}, ` +
    `Name: ${name || "Guest"}, ` +
    `Date: ${date || "N/A"}, ` +
    `Time: ${time || "N/A"}, ` +
    `Guests: ${guests ?? "N/A"}.`;
  return `${CAFE_WHATSAPP_URL}?text=${encodeURIComponent(message)}`;
}
