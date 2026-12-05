import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

interface IncomingItem {
  product_id?: string;
  quantity: number;
  size_index?: number | null;
  size_label_ar?: string;
  size_label_en?: string;
  customization_ar?: string;
  customization_en?: string;
  item_note?: string;
}

interface NotifyOrderItem {
  name_ar: string;
  quantity: number;
  size_label_ar?: string;
}

interface NotifyPayload {
  items: NotifyOrderItem[];
  customer_name: string;
  customer_phone: string;
  order_type: "pickup" | "delivery";
  emirate: string | null;
  area: string | null;
  address: string | null;
  building: unknown;
  apartment: unknown;
  latitude: unknown;
  longitude: unknown;
  location_address: unknown;
  payment_method: "cash" | "card";
}

// Sends an email alert through Resend. Missing credentials never block order submission.
async function notifyRestaurantEmail(order: NotifyPayload & { order_number: string; subtotal: number; delivery_fee: number; total: number }) {
  const apiKey = (Deno.env.get("RESEND_API_KEY") || "").trim();
  const from = (Deno.env.get("RESEND_FROM_EMAIL") || "").trim();
  const to = (Deno.env.get("ORDER_NOTIFICATION_EMAIL") || "elgendyrest2@gmail.com").trim();
  if (!apiKey || !from || !to) return;

  const itemLines = order.items.map((item) => {
    const size = item.size_label_ar ? ` (${item.size_label_ar})` : "";
    return `- ${item.name_ar}${size} × ${item.quantity}`;
  });
  const address = order.order_type === "delivery"
    ? [order.emirate, order.area, order.address, order.building ? `بناية ${order.building}` : "", order.apartment ? `شقة ${order.apartment}` : ""].filter(Boolean).join(" - ")
    : "استلام من المطعم";
  const text = [
    "طلب جديد - مطعم الجندي",
    `رقم الطلب: ${order.order_number}`,
    "",
    "الأصناف:",
    ...itemLines,
    "",
    `اسم العميل: ${order.customer_name}`,
    `رقم العميل: ${order.customer_phone}`,
    `نوع الطلب: ${order.order_type === "delivery" ? "توصيل" : "استلام"}`,
    `العنوان: ${address}`,
    `طريقة الدفع: ${order.payment_method === "cash" ? "كاش" : "بطاقة"}`,
    `المجموع الفرعي: ${order.subtotal} AED`,
    `رسوم التوصيل: ${order.delivery_fee} AED`,
    `الإجمالي: ${order.total} AED`,
  ].join("\n");

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], subject: `طلب جديد ${order.order_number}`, text }),
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`resend_${response.status}: ${detail.slice(0, 300)}`);
  }
}

// Sends a free WhatsApp alert to the restaurant's own number via CallMeBot
// (https://www.callmebot.com/blog/free-api-whatsapp-messages/). No official API fees.
// Silently does nothing if the restaurant hasn't configured whatsapp + API key yet.
async function notifyRestaurantWhatsApp(
  // deno-lint-ignore no-explicit-any
  supabase: any,
  order: NotifyPayload
) {
  const { data: settingsRow } = await supabase.from("settings").select("value").eq("key", "restaurant").maybeSingle();
  const restaurant = (settingsRow?.value || {}) as Record<string, string>;
  const notifyPhone = (restaurant.whatsapp || "").replace(/\D/g, "");
  const apiKey = (restaurant.whatsapp_notify_apikey || "").trim();
  if (!notifyPhone || !apiKey) return; // not configured yet - skip quietly

  const lines: string[] = ["*طلب جديد*"];
  for (const item of order.items) {
    const size = item.size_label_ar ? ` (${item.size_label_ar})` : "";
    lines.push(`* ${item.name_ar}${size} - الكمية (${item.quantity})`);
  }

  lines.push("");
  lines.push(`اسم العميل: ${order.customer_name}`);
  lines.push(`رقم العميل: ${order.customer_phone}`);

  if (order.order_type === "delivery") {
    const parts = [order.area, order.address, order.building ? `بناية ${order.building}` : "", order.apartment ? `شقة ${order.apartment}` : ""]
      .filter(Boolean)
      .join(" - ");
    lines.push(`عنوان العميل: ${parts}`);
  } else {
    lines.push("عنوان العميل: استلام من الفرع");
  }

  const lat = Number(order.latitude);
  const lng = Number(order.longitude);
  if (Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)) {
    lines.push(`الموقع: https://maps.google.com/?q=${lat},${lng}`);
  }

  lines.push(`طريقة الدفع: *${order.payment_method === "cash" ? "كاش" : "كارد"}*`);

  const text = lines.join("\n");
  const url = `https://api.callmebot.com/whatsapp.php?phone=${notifyPhone}&text=${encodeURIComponent(text)}&apikey=${apiKey}`;
  await fetch(url);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });

  try {
    if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

    const supabase = createClient(Deno.env.get("SUPABASE_URL") || "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "");
    const payload = await req.json();

    const {
      order_type, customer_name, customer_phone, payment_method,
      emirate, area, address, building, apartment, location_instructions,
      latitude, longitude, location_address, general_notes, items,
    } = payload;

    // ---- validation ----
    if (!["pickup", "delivery"].includes(order_type)) return json({ error: "invalid_order_type" }, 400);
    if (!customer_name || String(customer_name).trim().length < 2) return json({ error: "invalid_name" }, 400);
    if (!customer_phone || !/^[+\d][\d\s-]{6,19}$/.test(String(customer_phone).trim())) return json({ error: "invalid_phone" }, 400);
    if (!["cash", "card"].includes(payment_method)) return json({ error: "invalid_payment" }, 400);
    if (!Array.isArray(items) || items.length === 0) return json({ error: "empty_order" }, 400);
    if (items.length > 100) return json({ error: "too_many_items" }, 400);

    let deliveryFee = 0;
    if (order_type === "delivery") {
      if (!["ajman", "sharjah"].includes(emirate)) return json({ error: "unsupported_emirate" }, 400);
      if (!area || !address || String(address).trim().length < 5) return json({ error: "invalid_address" }, 400);

      const { data: areaRow, error: areaErr } = await supabase
        .from("delivery_areas")
        .select("fee, is_active, emirate")
        .eq("emirate", emirate)
        .eq("name_ar", area)
        .maybeSingle();
      if (areaErr) return json({ error: "area_lookup_failed" }, 500);
      if (!areaRow || !areaRow.is_active) return json({ error: "unsupported_emirate" }, 400);
      deliveryFee = Number(areaRow.fee);
    }

    // ---- server-side pricing: recompute from product table ----
    const productIds = [...new Set(items.map((i: IncomingItem) => i.product_id).filter(Boolean))] as string[];
    const { data: products, error: prodErr } = await supabase
      .from("products")
      .select("id, name_ar, name_en, base_price, size_options, is_available, is_note")
      .in("id", productIds);
    if (prodErr) return json({ error: "pricing_failed" }, 500);
    const prodMap = new Map((products || []).map((p) => [p.id, p]));

    let subtotal = 0;
    const orderItems = [];
    for (const item of items as IncomingItem[]) {
      const product = prodMap.get(item.product_id || "");
      if (!product || product.is_note || !product.is_available) return json({ error: "unavailable_item" }, 400);

      const qty = Math.floor(Number(item.quantity));
      if (!Number.isFinite(qty) || qty < 1 || qty > 99) return json({ error: "invalid_quantity" }, 400);

      let unitPrice = Number(product.base_price);
      let sizeLabelAr = "";
      let sizeLabelEn = "";
      if (Array.isArray(product.size_options) && product.size_options.length > 0) {
        const idx = Number(item.size_index);
        if (!Number.isInteger(idx) || idx < 0 || idx >= product.size_options.length) {
          return json({ error: "invalid_size" }, 400);
        }
        const opt = product.size_options[idx];
        unitPrice = Number(opt.price);
        sizeLabelAr = opt.label_ar || "";
        sizeLabelEn = opt.label_en || "";
      }

      subtotal += unitPrice * qty;
      orderItems.push({
        product_id: product.id,
        name_ar: product.name_ar,
        name_en: product.name_en,
        quantity: qty,
        unit_price: unitPrice,
        size_label_ar: sizeLabelAr || item.size_label_ar || "",
        size_label_en: sizeLabelEn || item.size_label_en || "",
        customization_ar: String(item.customization_ar || "").slice(0, 100),
        customization_en: String(item.customization_en || "").slice(0, 100),
        item_note: String(item.item_note || "").slice(0, 300),
      });
    }

    // free delivery threshold from settings
    const { data: deliverySettings } = await supabase.from("settings").select("value").eq("key", "delivery").maybeSingle();
    const ds = (deliverySettings?.value || {}) as Record<string, unknown>;
    const minOrder = Number(ds.min_order || 0);
    if (minOrder > 0 && order_type === "delivery" && subtotal < minOrder) {
      return json({ error: "below_minimum", min_order: minOrder }, 400);
    }
    if (order_type === "delivery") {
      const threshold = Number(ds.free_delivery_threshold || 0);
      if (threshold > 0 && subtotal >= threshold) deliveryFee = 0;
    }

    const total = subtotal + deliveryFee;

    // unique order number
    const now = new Date();
    const datePart = now.toISOString().slice(0, 10).replace(/-/g, "");
    let orderNumber = "";
    for (let attempt = 0; attempt < 10; attempt++) {
      const rand = Math.floor(1000 + Math.random() * 9000);
      orderNumber = `EG-${datePart}-${rand}`;
      const { data: existing } = await supabase.from("orders").select("id").eq("order_number", orderNumber).maybeSingle();
      if (!existing) break;
    }

    const { data: order, error: insertErr } = await supabase
      .from("orders")
      .insert({
        order_number: orderNumber,
        order_type,
        status: "new",
        customer_name: String(customer_name).trim().slice(0, 120),
        customer_phone: String(customer_phone).trim().slice(0, 25),
        emirate: order_type === "delivery" ? emirate : null,
        area: order_type === "delivery" ? String(area).slice(0, 120) : null,
        address: order_type === "delivery" ? String(address).trim().slice(0, 500) : null,
        building: String(building || "").slice(0, 120) || null,
        apartment: String(apartment || "").slice(0, 120) || null,
        location_instructions: String(location_instructions || "").slice(0, 300) || null,
        latitude: Number.isFinite(Number(latitude)) ? Number(latitude) : null,
        longitude: Number.isFinite(Number(longitude)) ? Number(longitude) : null,
        location_address: String(location_address || "").slice(0, 500) || null,
        payment_method,
        delivery_fee: deliveryFee,
        subtotal,
        total,
        general_notes: String(general_notes || "").slice(0, 500),
        items: orderItems,
      })
      .select("order_number, total, delivery_fee, subtotal, created_at")
      .single();

    if (insertErr) return json({ error: "order_failed" }, 500);

    // ---- best-effort WhatsApp alert to the restaurant ----
    // Awaited (not "fire and forget") because the edge runtime can suspend the
    // isolate right after the response is sent, which would kill an un-awaited
    // fetch before CallMeBot receives it. A try/catch keeps any failure here
    // from ever affecting the order itself.
    try {
      await notifyRestaurantWhatsApp(supabase, {
        items: orderItems,
        customer_name: String(customer_name).trim(),
        customer_phone: String(customer_phone).trim(),
        order_type,
        emirate: order_type === "delivery" ? emirate : null,
        area: order_type === "delivery" ? area : null,
        address: order_type === "delivery" ? address : null,
        building,
        apartment,
        latitude,
        longitude,
        location_address,
        payment_method,
      });
    } catch (e) {
      console.error("whatsapp_notify_failed", (e as Error)?.message || e);
    }

    try {
      await notifyRestaurantEmail({
        items: orderItems,
        customer_name: String(customer_name).trim(),
        customer_phone: String(customer_phone).trim(),
        order_type,
        emirate: order_type === "delivery" ? emirate : null,
        area: order_type === "delivery" ? area : null,
        address: order_type === "delivery" ? address : null,
        building,
        apartment,
        latitude,
        longitude,
        location_address,
        payment_method,
        order_number: order.order_number,
        subtotal: Number(order.subtotal),
        delivery_fee: Number(order.delivery_fee),
        total: Number(order.total),
      });
    } catch (e) {
      console.error("email_notify_failed", (e as Error)?.message || e);
    }

    return json({ data: order });
  } catch (err) {
    return json({ error: err?.message || "server_error" }, 500);
  }
});
