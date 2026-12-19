/**
 * Cafe UPI details for pre-order UPI intent buttons & dynamic QR code.
 * Set in .env (a UPI ID is public, so it's safe in the browser):
 *   CAFE_UPI_ID=yourcafe@upi
 *   CAFE_UPI_NAME=CafeQ
 * vite.config.ts exposes these names to the browser. Nothing is hard-coded here.
 */

const readEnv = (key: string): string => {
  try {
    const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> })?.env;
    if (metaEnv && typeof metaEnv[key] === "string" && metaEnv[key]!.trim() !== "") {
      return metaEnv[key]!.trim();
    }
  } catch {
    // Ignore outside Vite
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

export const CAFE_UPI_ID: string = readEnv("CAFE_UPI_ID") || readEnv("VITE_CAFE_UPI_ID");
export const CAFE_UPI_NAME: string =
  readEnv("CAFE_UPI_NAME") || readEnv("VITE_CAFE_UPI_NAME") || readEnv("CAFE_PAYEE_NAME") || "CafeQ";
/** Kept for backwards compatibility with existing imports */
export const CAFE_PAYEE_NAME: string = CAFE_UPI_NAME;

/** Static PhonePe QR (no amount in it — the customer types the amount). */
export const CAFE_STATIC_QR_URL = "/images/cafeq-phonepe-qr.jpeg";

/**
 * upi://pay?pa=<id>&pn=<name>&am=<amount>&cu=INR&tn=<orderId>
 * Values are URL-encoded (spaces as %20). Amount is always 2 decimal places.
 */
export function buildUpiQueryString({
  amount,
  reference,
  upiId = CAFE_UPI_ID,
  payeeName = CAFE_UPI_NAME,
}: {
  amount: number;
  reference: string;
  upiId?: string;
  payeeName?: string;
}): string {
  const enc = (v: string) => encodeURIComponent(v);
  const am = (Math.round(Math.max(amount, 0) * 100) / 100).toFixed(2);
  return `pa=${enc(upiId)}&pn=${enc(payeeName)}&am=${am}&cu=INR&tn=${enc(reference)}`;
}

export function buildUpiPaymentLink(params: {
  amount: number;
  reference: string;
  upiId?: string;
  payeeName?: string;
}): string {
  return `upi://pay?${buildUpiQueryString(params)}`;
}

/** App-specific deep links for mobile UPI buttons (GPay, PhonePe, Paytm). */
export function buildUpiAppLinks(params: {
  amount: number;
  reference: string;
  upiId?: string;
  payeeName?: string;
}) {
  const query = buildUpiQueryString(params);
  return {
    upi: `upi://pay?${query}`,
    gpay: `tez://upi/pay?${query}`,
    phonepe: `phonepe://pay?${query}`,
    paytm: `paytmmp://pay?${query}`,
  };
}

/** Normalize a UPI reference ID / UTR (strip whitespace). */
export const normalizeUtr = (utr: string) => utr.replace(/\s+/g, "");
/** Optional check: when entered, a standard UPI UTR is 12 digits. */
export const isValidUtr = (utr: string) => /^\d{12}$/.test(normalizeUtr(utr));
