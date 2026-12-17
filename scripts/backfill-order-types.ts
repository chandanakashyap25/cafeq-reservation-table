// Backfill script for missing or non-canonical order_type values.
// Run with: `npx tsx scripts/backfill-order-types.ts`
import { getPublicClient } from "@/lib/bookings.functions";
import { ORDER_TYPE_VALUES, normalizeOrderType } from "@/lib/order-types";

async function backfill() {
  const supabase = getPublicClient();
  if (!supabase) {
    console.error("Supabase client not configured.");
    process.exit(1);
  }

  const { data, error } = await supabase
    .from("bookings")
    .select("code, order_type");

  if (error) {
    console.error("Failed to fetch bookings:", error);
    process.exit(1);
  }

  if (!data || data.length === 0) {
    console.log("No bookings found.");
    return;
  }

  let updatedCount = 0;
  for (const row of data) {
    const isCanonical =
      typeof row.order_type === "string" &&
      (ORDER_TYPE_VALUES as readonly string[]).includes(row.order_type);
    if (isCanonical) continue;

    const normalized = normalizeOrderType(row.order_type);
    const { error: updateErr } = await supabase
      .from("bookings")
      .update({ order_type: normalized })
      .eq("code", row.code);

    if (updateErr) {
      console.error(`Failed to update booking ${row.code}:`, updateErr);
      process.exit(1);
    }
    updatedCount++;
  }

  if (updatedCount === 0) {
    console.log("All order_type values are already valid.");
    return;
  }

  console.log(`Backfilled ${updatedCount} bookings.`);
}

backfill().catch((e) => {
  console.error(e);
  process.exit(1);
});
