import { useState } from "react";
import QRCode from "react-qr-code";
import { Check, Copy, Eye, EyeOff, Wifi } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CAFE_WIFI } from "@/config/wifi";
import { buildWifiQrValue } from "@/lib/wifi";

const BLOCKED_STATUSES = new Set(["cancelled", "canceled", "no_show", "expired", "failed"]);

/**
 * "Connect to CafeQ WiFi" card shown ONLY after an order is successfully placed
 * (confirmation screen and My Orders). Renders nothing for cancelled orders or failed payments.
 */
export function WifiCard({
  code,
  status,
  paymentStatus,
  className = "",
}: {
  code?: string;
  refreshKey?: unknown;
  status?: string;
  paymentStatus?: string;
  className?: string;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);

  const normalizedStatus = (status || "").toLowerCase();
  const normalizedPayStatus = (paymentStatus || "").toLowerCase();

  // Never show WiFi details for cancelled orders or failed/expired payments.
  if (BLOCKED_STATUSES.has(normalizedStatus) || BLOCKED_STATUSES.has(normalizedPayStatus)) {
    return null;
  }

  const { ssid, password } = CAFE_WIFI;
  if (!ssid || !password) return null;

  const copyPassword = async () => {
    try {
      await navigator.clipboard.writeText(password);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = password;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    toast.success("WiFi password copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section
      aria-label="Connect to CafeQ WiFi"
      data-wifi-card={code || "confirmed"}
      className={`w-full overflow-hidden rounded-2xl border border-accent/30 bg-card p-4 sm:p-5 text-left shadow-warm ${className}`}
    >
      <div className="flex items-center gap-2.5">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
          <Wifi className="size-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h3 className="font-semibold text-base text-foreground leading-tight">
            Connect to CafeQ WiFi
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Complimentary guest WiFi for your order{code ? ` (${code})` : ""}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-col sm:flex-row gap-4 sm:gap-5 sm:items-center">
        <div className="flex-1 min-w-0 space-y-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              WiFi Name
            </p>
            <p className="mt-0.5 font-semibold text-sm sm:text-base text-foreground break-all select-all">
              {ssid}
            </p>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Password
            </p>
            <div className="mt-1 flex items-center gap-2 rounded-xl border border-border bg-secondary/40 px-3 py-2">
              <span
                className="flex-1 min-w-0 font-mono text-sm text-foreground break-all select-all"
                data-testid="wifi-password-value"
              >
                {showPassword ? password : "•".repeat(Math.min(password.length, 12))}
              </span>
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="shrink-0 rounded-lg px-2 py-1 text-xs font-medium text-muted-foreground hover:text-accent hover:bg-accent/10 transition-colors inline-flex items-center gap-1"
              >
                {showPassword ? (
                  <>
                    <EyeOff className="size-3.5" aria-hidden="true" />
                    <span>Hide</span>
                  </>
                ) : (
                  <>
                    <Eye className="size-3.5" aria-hidden="true" />
                    <span>Show</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <Button type="button" onClick={copyPassword} className="w-full sm:w-auto">
            {copied ? <Check className="size-4 mr-1.5" /> : <Copy className="size-4 mr-1.5" />}
            {copied ? "Copied!" : "Copy password"}
          </Button>
        </div>

        <div className="flex flex-col items-center gap-1.5 shrink-0 pt-1 sm:pt-0">
          <div className="rounded-xl bg-white p-2.5 shadow-sm">
            <QRCode value={buildWifiQrValue(ssid, password)} size={120} aria-label="WiFi QR code" />
          </div>
          <span className="text-[11px] text-muted-foreground text-center">
            Scan with your phone camera
          </span>
        </div>
      </div>
    </section>
  );
}
