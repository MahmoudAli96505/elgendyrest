import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

// keep only digits, so "+971 50 123 4567", "00971501234567" and "0501234567" can all match
const digitsOnly = (s: string) => String(s || "").replace(/\D/g, "");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });

  try {
    if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

    const supabase = createClient(Deno.env.get("SUPABASE_URL") || "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "");
    const { order_number, phone } = await req.json();

    const orderNumber = String(order_number || "").trim().toUpperCase();
    const phoneDigits = digitsOnly(String(phone || ""));

    if (!orderNumber || phoneDigits.length < 7) {
      return json({ error: "invalid_input" }, 400);
    }

    const { data: order, error } = await supabase
      .from("orders")
      .select(
        "order_number, status, order_type, emirate, area, payment_method, subtotal, delivery_fee, total, items, created_at, customer_phone"
      )
      .eq("order_number", orderNumber)
      .maybeSingle();

    if (error) return json({ error: "lookup_failed" }, 500);

    if (!order) return json({ error: "not_found" }, 404);

    const storedDigits = digitsOnly(order.customer_phone);
    const matches =
      storedDigits.length >= 7 &&
      phoneDigits.length >= 7 &&
      (storedDigits.endsWith(phoneDigits) || phoneDigits.endsWith(storedDigits));

    if (!matches) return json({ error: "not_found" }, 404);

    // don't leak the full phone number back to the client
    const { customer_phone: _drop, ...safeOrder } = order;
    return json({ data: safeOrder });
  } catch (err) {
    return json({ error: err?.message || "server_error" }, 500);
  }
});
