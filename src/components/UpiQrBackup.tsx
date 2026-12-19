import { useState } from "react";
import QRCode from "react-qr-code";
import { Check, CheckCircle2, ChevronDown, Clock, Copy, Loader2, QrCode, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  buildUpiAppLinks,
  CAFE_STATIC_QR_URL,
  CAFE_UPI_ID,
  CAFE_UPI_NAME,
  normalizeUtr,
} from "@/lib/upi";

/**
 * Direct UPI payment card (mobile intent buttons + dynamic QR code + copyable UPI ID).
 * Amount always matches the exact order total (incl. CGST 2.5% + SGST 2.5% and parcel charge).
 * Tapping "I have paid" (with an optional UPI reference ID / UTR) sets status to
 * "Paid (awaiting verification)" — orders are never marked verified automatically.
 */
export function UpiQrBackup({
  amount,
  reference,
  onPaid,
  busy = false,
  submitted = false,
  compact = false,
  parcelCharge = 0,
}: {
  /** Order total in rupees (incl. GST & any parcel charge) */
  amount: number;
  /** Reservation / order ID, shown in the payer's UPI app */
  reference: string;
  /** Called with the optional UPI reference ID ("" if omitted) */
  onPaid: (utr: string) => void | Promise<void>;
  busy?: boolean;
  /** "I have paid" already recorded → show pending verification state */
  submitted?: boolean;
  /** Smaller QR for the checkout sidebar */
  compact?: boolean;
  /** Takeaway parcel charge included in the amount (₹) */
  parcelCharge?: number;
}) {
  const [utr, setUtr] = useState("");
  const [copiedId, setCopiedId] = useState(false);
  const [showStatic, setShowStatic] = useState(false);
  const [staticMissing, setStaticMissing] = useState(false);

  const links = buildUpiAppLinks({ amount, reference });
  const amountFormatted = (Math.round(Math.max(amount, 0) * 100) / 100).toFixed(2);
  const amountText = `₹${Number(amountFormatted).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const copyUpiId = async () => {
    try {
      await navigator.clipboard.writeText(CAFE_UPI_ID);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = CAFE_UPI_ID;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopiedId(true);
    toast.success("UPI ID copied!");
    setTimeout(() => setCopiedId(false), 2000);
  };

  if (!CAFE_UPI_ID) {
    return (
      <p role="status" className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 text-left text-xs text-muted-foreground">
        UPI details are currently unavailable. Please choose <strong>Pay at cafe</strong> (cash/card) so your order goes through smoothly.
      </p>
    );
  }

  return (
    <section
      aria-label="Pay with UPI"
      className="w-full overflow-hidden rounded-xl border border-accent/30 bg-accent/5 p-3.5 text-left"
    >
      <div className="flex items-center gap-1.5">
        <QrCode className="size-4 text-accent shrink-0" aria-hidden="true" />
        <h4 className="text-xs font-semibold text-foreground">Pay with UPI</h4>
      </div>

      {/* Mobile UPI app deep links */}
      <div className="mt-3 space-y-2 sm:hidden">
        <Button asChild size="sm" className="w-full min-h-11 bg-accent hover:bg-accent/90 text-accent-foreground font-semibold">
          <a href={links.upi}>
            <Smartphone className="size-4 mr-1.5" aria-hidden="true" />
            Pay with UPI ({amountText})
          </a>
        </Button>
        <div className="grid grid-cols-3 gap-1.5">
          <Button asChild size="sm" variant="outline" className="h-9 text-[11px] font-medium px-2">
            <a href={links.gpay}>GPay</a>
          </Button>
          <Button asChild size="sm" variant="outline" className="h-9 text-[11px] font-medium px-2">
            <a href={links.phonepe}>PhonePe</a>
          </Button>
          <Button asChild size="sm" variant="outline" className="h-9 text-[11px] font-medium px-2">
            <a href={links.paytm}>Paytm</a>
          </Button>
        </div>
        <p className="text-[10px] text-center text-muted-foreground">
          Or scan the QR code / copy the UPI ID below
        </p>
      </div>

      {/* Dynamic QR code (desktop primary + mobile fallback) */}
      <div className="mt-3 flex flex-col items-center gap-2">
        <div className="rounded-xl bg-white p-2.5 shadow-sm border border-border/60">
          <QRCode value={links.upi} size={compact ? 148 : 176} aria-label={`UPI QR code to pay ${amountText}`} />
        </div>
        <p className="text-lg font-bold text-accent leading-none">{amountText}</p>
        {parcelCharge > 0 && (
          <p className="text-[11px] text-muted-foreground">Includes ₹{parcelCharge} parcel charge</p>
        )}

        <div className="w-full max-w-full rounded-lg border border-border/60 bg-background/80 px-2.5 py-2 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">UPI ID</p>
            <p className="font-mono text-xs font-medium text-foreground break-all select-all">{CAFE_UPI_ID}</p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={copyUpiId} className="h-8 px-2.5 text-[11px] shrink-0">
            {copiedId ? <Check className="size-3.5 mr-1" /> : <Copy className="size-3.5 mr-1" />}
            {copiedId ? "Copied" : "Copy"}
          </Button>
        </div>

        <div className="text-center text-[11px] text-muted-foreground space-y-0.5">
          <p>
            Payee: <span className="font-medium text-foreground">{CAFE_UPI_NAME}</span>
          </p>
          <p className="font-mono">Order Ref: {reference}</p>
          <p className="hidden sm:block">Scan with any UPI app (GPay, PhonePe, Paytm)</p>
        </div>
      </div>

      {/* Static PhonePe QR fallback */}
      <div className="mt-3 border-t border-border/60 pt-2.5">
        <button
          type="button"
          onClick={() => setShowStatic((v) => !v)}
          aria-expanded={showStatic}
          className="flex w-full items-center justify-between text-[11px] font-medium text-accent hover:underline underline-offset-2"
        >
          Having trouble scanning? Use static QR
          <ChevronDown className={`size-3.5 transition-transform ${showStatic ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
        {showStatic && (
          <div className="mt-2 flex flex-col items-center gap-1.5">
            {staticMissing ? (
              <p className="text-[11px] text-muted-foreground text-center">
                Static QR image unavailable. Pay to UPI ID <span className="font-mono text-foreground">{CAFE_UPI_ID}</span>.
              </p>
            ) : (
              <img
                src={CAFE_STATIC_QR_URL}
                alt={`Static QR code for ${CAFE_UPI_NAME}`}
                onError={() => setStaticMissing(true)}
                className="w-40 max-w-full rounded-lg border border-border/60 bg-white"
                loading="lazy"
              />
            )}
            <p className="text-[11px] text-center text-amber-800 dark:text-amber-300">
              Enter <strong>{amountText}</strong> manually and add <strong>{reference}</strong> in the payment note.
            </p>
          </div>
        )}
      </div>

      {submitted ? (
        <div
          role="status"
          className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-800 dark:text-amber-300"
        >
          <Clock className="size-3.5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong>Paid (awaiting verification).</strong> Our staff will verify your UPI payment shortly — no need to pay again.
          </span>
        </div>
      ) : (
        <div className="mt-3 space-y-2 border-t border-border/60 pt-3">
          <label htmlFor={`utr-${reference}`} className="block text-[11px] font-medium text-foreground">
            UPI reference ID / UTR <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <Input
            id={`utr-${reference}`}
            value={utr}
            onChange={(e) => setUtr(e.target.value.replace(/[^\w\s-]/g, ""))}
            placeholder="e.g. 412345678901"
            autoComplete="off"
            maxLength={40}
            className="h-8 text-xs bg-background font-mono"
          />
          <p className="text-[10px] text-muted-foreground">
            After paying in your UPI app, tap &ldquo;I have paid&rdquo;. Your order stays pending until our staff verifies the payment.
          </p>
          <Button
            type="button"
            onClick={() => onPaid(normalizeUtr(utr))}
            disabled={busy}
            size="sm"
            className="w-full"
          >
            {busy ? <Loader2 className="size-4 mr-1.5 animate-spin" /> : <CheckCircle2 className="size-4 mr-1.5" />}
            I have paid
          </Button>
        </div>
      )}
    </section>
  );
}
