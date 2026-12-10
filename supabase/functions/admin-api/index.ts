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

async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function requireAdmin(req: Request, supabase: ReturnType<typeof createClient>) {
  const token = (req.headers.get("Authorization") || "").replace("Bearer ", "");
  if (!token) return null;
  const tokenHash = await sha256(token);
  const { data: session } = await supabase
    .from("admin_sessions")
    .select("id, admin_id, expires_at")
    .eq("token_hash", tokenHash)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  return session || null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });

  try {
    const supabase = createClient(Deno.env.get("SUPABASE_URL") || "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "");
    const session = await requireAdmin(req, supabase);
    if (!session) return json({ error: "unauthorized" }, 401);

    const url = new URL(req.url);
    const resource = url.pathname.replace(/.*\/admin-api/, "").replace(/^\//, "");
    const method = req.method;
    const isJson = (req.headers.get("Content-Type") || "").includes("application/json");
    const body = (method === "POST" || method === "PUT") && isJson ? await req.json().catch(() => ({})) : null;
    const id = url.searchParams.get("id");

    // ============ CATEGORIES ============
    if (resource === "categories") {
      if (method === "GET") {
        const { data, error } = await supabase.from("categories").select("*").order("sort_order");
        if (error) return json({ error: error.message }, 500);
        return json({ data });
      }
      if (method === "POST") {
        const { data, error } = await supabase.from("categories").insert(body).select().single();
        if (error) return json({ error: error.message }, 400);
        return json({ data });
      }
      if (method === "PUT") {
        const { data, error } = await supabase.from("categories").update(body).eq("id", id).select().single();
        if (error) return json({ error: error.message }, 400);
        return json({ data });
      }
      if (method === "DELETE") {
        const { count } = await supabase
          .from("products")
          .select("id", { count: "exact", head: true })
          .eq("category_id", id);
        if (count && count > 0) {
          return json({ error: "category_not_empty", count }, 400);
        }
        const { error } = await supabase.from("categories").delete().eq("id", id);
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true });
      }
    }

    // ============ PRODUCTS ============
    if (resource === "products") {
      if (method === "GET") {
        const categoryId = url.searchParams.get("category_id");
        let q = supabase.from("products").select("*").order("sort_order");
        if (categoryId) q = q.eq("category_id", categoryId);
        const { data, error } = await q;
        if (error) return json({ error: error.message }, 500);
        return json({ data });
      }
      if (method === "POST") {
        const { data, error } = await supabase.from("products").insert(body).select().single();
        if (error) return json({ error: error.message }, 400);
        return json({ data });
      }
      if (method === "PUT") {
        const { data, error } = await supabase.from("products").update(body).eq("id", id).select().single();
        if (error) return json({ error: error.message }, 400);
        return json({ data });
      }
      if (method === "DELETE") {
        const { error } = await supabase.from("products").delete().eq("id", id);
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true });
      }
    }

    // ============ REORDER ============
    if (resource === "reorder" && method === "POST") {
      const { table, items } = body as { table: string; items: { id: string; sort_order: number }[] };
      const allowed = ["categories", "products", "delivery_areas"];
      if (!allowed.includes(table)) return json({ error: "invalid_table" }, 400);
      for (const item of items || []) {
        const { error } = await supabase.from(table).update({ sort_order: item.sort_order }).eq("id", item.id);
        if (error) return json({ error: error.message }, 400);
      }
      return json({ ok: true });
    }

    // ============ DELIVERY AREAS ============
    if (resource === "delivery-areas") {
      if (method === "GET") {
        const { data, error } = await supabase.from("delivery_areas").select("*").order("sort_order");
        if (error) return json({ error: error.message }, 500);
        return json({ data });
      }
      if (method === "POST") {
        const { data, error } = await supabase.from("delivery_areas").insert(body).select().single();
        if (error) return json({ error: error.message }, 400);
        return json({ data });
      }
      if (method === "PUT") {
        const { data, error } = await supabase.from("delivery_areas").update(body).eq("id", id).select().single();
        if (error) return json({ error: error.message }, 400);
        return json({ data });
      }
      if (method === "DELETE") {
        const { error } = await supabase.from("delivery_areas").delete().eq("id", id);
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true });
      }
    }

    // ============ ORDERS ============
    if (resource === "orders") {
      if (method === "GET") {
        const status = url.searchParams.get("status");
        const search = url.searchParams.get("search");
        let q = supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(500);
        if (status && status !== "all") q = q.eq("status", status);
        if (search) q = q.or(`order_number.ilike.%${search}%,customer_name.ilike.%${search}%,customer_phone.ilike.%${search}%`);
        const { data, error } = await q;
        if (error) return json({ error: error.message }, 500);
        return json({ data });
      }
      if (method === "PUT" && id) {
        const allowed = ["status"];
        const patch: Record<string, unknown> = {};
        for (const k of allowed) if (body && k in body) patch[k] = body[k];
        const { data, error } = await supabase.from("orders").update(patch).eq("id", id).select().single();
        if (error) return json({ error: error.message }, 400);
        return json({ data });
      }
      if (method === "DELETE" && id) {
        const { error } = await supabase.from("orders").delete().eq("id", id);
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true });
      }
    }

    // ============ ORDERS STATS ============
    if (resource === "stats" && method === "GET") {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const { data: all, error } = await supabase
        .from("orders")
        .select("status, total, created_at");
      if (error) return json({ error: error.message }, 500);
      const orders = all || [];
      const today = orders.filter((o) => new Date(o.created_at) >= startOfDay);
      const completed = orders.filter((o) => o.status === "completed");
      const sales = completed.reduce((s, o) => s + Number(o.total), 0);
      const salesToday = today.filter((o) => o.status !== "cancelled").reduce((s, o) => s + Number(o.total), 0);
      return json({
        data: {
          total: orders.length,
          new: orders.filter((o) => o.status === "new").length,
          completed: completed.length,
          cancelled: orders.filter((o) => o.status === "cancelled").length,
          today: today.length,
          sales,
          salesToday,
        },
      });
    }

    // ============ SETTINGS ============
    if (resource === "settings") {
      if (method === "GET") {
        const { data, error } = await supabase.from("settings").select("*");
        if (error) return json({ error: error.message }, 500);
        const map: Record<string, unknown> = {};
        for (const row of data || []) map[row.key] = row.value;
        return json({ data: map });
      }
      if (method === "PUT") {
        const entries = Object.entries(body || {});
        for (const [key, value] of entries) {
          const { error } = await supabase
            .from("settings")
            .upsert({ key, value }, { onConflict: "key" });
          if (error) return json({ error: error.message }, 400);
        }
        return json({ ok: true });
      }
    }

    // ============ IMAGE UPLOAD ============
    if (resource === "upload" && method === "POST") {
      const contentType = req.headers.get("Content-Type") || "";
      if (!contentType.includes("multipart/form-data")) return json({ error: "expected_multipart" }, 400);
      const form = await req.formData();
      const file = form.get("file") as File | null;
      if (!file) return json({ error: "no_file" }, 400);
      const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
      if (!allowedTypes.includes(file.type)) return json({ error: "invalid_type" }, 400);
      if (file.size > 5 * 1024 * 1024) return json({ error: "too_large" }, 400);

      const ext = file.type.split("/")[1].replace("jpeg", "jpg");
      const path = `uploads/${Date.now()}-${crypto.randomUUID()}.${ext}`;
      const bytes = new Uint8Array(await file.arrayBuffer());
      const { error: upErr } = await supabase.storage.from("menu-images").upload(path, bytes, {
        contentType: file.type,
        upsert: false,
      });
      if (upErr) return json({ error: upErr.message }, 500);
      const { data: pub } = supabase.storage.from("menu-images").getPublicUrl(path);
      return json({ data: { url: pub.publicUrl, path } });
    }

    return json({ error: "not_found" }, 404);
  } catch (err) {
    return json({ error: err?.message || "server_error" }, 500);
  }
});
