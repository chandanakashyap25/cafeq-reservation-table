/**
 * Single source of truth for CafeQ guest WiFi credentials.
 * Reads WIFI_SSID / WIFI_PASSWORD from environment when exposed (see vite.config.ts),
 * with safe defaults so the cafe can update them in one place.
 *
 * IMPORTANT: Only import/render these credentials after an order is successfully placed
 * (confirmation screen, My Orders for active orders, and confirmation notifications).
 * Never show them on public pages (menu, reserve form before submit, etc.).
 */

const readEnv = (key: string): string => {
  try {
    const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> })?.env;
    if (metaEnv && typeof metaEnv[key] === "string" && metaEnv[key]!.trim() !== "") {
      return metaEnv[key]!;
    }
  } catch {
    // Ignore when running outside Vite (e.g. Node test scripts)
  }
  try {
    const procEnv = (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } })?.process?.env;
    if (procEnv && typeof procEnv[key] === "string" && procEnv[key]!.trim() !== "") {
      return procEnv[key]!;
    }
  } catch {
    // Ignore in browser
  }
  return "";
};

export const CAFE_WIFI = {
  ssid: readEnv("WIFI_SSID") || "CafeQ28",
  password: readEnv("WIFI_PASSWORD") || "WCL.@2028",
} as const;
