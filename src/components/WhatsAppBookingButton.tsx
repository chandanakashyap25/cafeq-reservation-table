import { MessageCircle } from "lucide-react";
import { buildBookingWhatsAppUrl, CAFE_WHATSAPP_NUMBER, type WhatsAppBookingDetails } from "@/config/whatsapp";

const BLOCKED_STATUSES = new Set(["cancelled", "canceled", "no_show", "expired", "failed"]);

/**
 * Green WhatsApp "click to chat" button for confirmed bookings.
 * Opens https://wa.me/<CAFE_WHATSAPP_NUMBER>?text=... in a new tab.
 * Renders nothing for cancelled orders or failed/expired payments.
 */
export function WhatsAppBookingButton({
  id,
  name,
  date,
  time,
  guests,
  status,
  paymentStatus,
  className = "",
}: WhatsAppBookingDetails & {
  status?: string;
  paymentStatus?: string;
  className?: string;
}) {
  const normalizedStatus = (status || "").toLowerCase();
  const normalizedPayStatus = (paymentStatus || "").toLowerCase();

  if (!id || !CAFE_WHATSAPP_NUMBER) return null;
  if (BLOCKED_STATUSES.has(normalizedStatus) || BLOCKED_STATUSES.has(normalizedPayStatus)) {
    return null;
  }

  const href = buildBookingWhatsAppUrl({ id, name, date, time, guests });

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-testid="whatsapp-booking-button"
      className={`inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] active:bg-[#199e4e] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2 ${className}`}
    >
      <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
      <span>Send confirmation on WhatsApp</span>
    </a>
  );
}
