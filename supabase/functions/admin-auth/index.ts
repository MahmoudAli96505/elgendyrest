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

const pbkdf2 = (password: string, salt: string) =>
  new Promise<string>((resolve, reject) => {
    const key = new TextEncoder().encode(password);
    const saltBytes = new TextEncoder().encode(salt);
    crypto.subtle
      .importKey("raw", key, "PBKDF2", false, ["deriveBits"])
      .then((baseKey) =>
        crypto.subtle.deriveBits(
          { name: "PBKDF2", hash: "SHA-256", salt: saltBytes, iterations: 100000 },
          baseKey,
          512,
        ),
      )
      .then((bits) => {
        const arr = new Uint8Array(bits);
        let hex = "";
        for (const b of arr) hex += b.toString(16).padStart(2, "0");
        resolve(hex);
      })
      .catch(reject);
  });

const sha256 = async (value: string) => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
};

function getClientIp(req: Request): string {
  return req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });

  try {
    const url = new URL(req.url);
    const action = url.pathname.replace(/.*\/admin-auth/, "").replace(/^\//, "");
    const authHeader = req.headers.get("Authorization") || "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const supabase = createClient(Deno.env.get("SUPABASE_URL") || "", serviceKey);

    // ----- change password -----
    if (action === "change-password") {
      if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
      const token = authHeader.replace("Bearer ", "");
      if (!token) return json({ error: "unauthorized" }, 401);
      const tokenHash = await sha256(token);
      const { data: session } = await supabase
        .from("admin_sessions")
        .select("id, admin_id, expires_at")
        .eq("token_hash", tokenHash)
        .gt("expires_at", new Date().toISOString())
        .maybeSingle();
      if (!session) return json({ error: "unauthorized" }, 401);

      const { currentPassword, newPassword } = await req.json();
      if (!currentPassword || !newPassword || String(newPassword).length < 8) {
        return json({ error: "weak_password" }, 400);
      }
      const { data: admin } = await supabase
        .from("admin_users")
        .select("username, password_hash, salt")
        .eq("id", session.admin_id)
        .maybeSingle();
      if (!admin) return json({ error: "unauthorized" }, 401);
      const currentHash = await pbkdf2(String(currentPassword), admin.salt);
      if (currentHash !== admin.password_hash) return json({ error: "invalid_credentials" }, 401);

      const newSalt = crypto.getRandomValues(new Uint8Array(16))
        .reduce((s, b) => s + b.toString(16).padStart(2, "0"), "");
      const newHash = await pbkdf2(String(newPassword), newSalt);
      const { error: upErr } = await supabase
        .from("admin_users")
        .update({ password_hash: newHash, salt: newSalt, password_changed_at: new Date().toISOString() })
        .eq("id", session.admin_id);
      if (upErr) return json({ error: "db_error" }, 500);
      // invalidate all other sessions
      await supabase.from("admin_sessions").delete().eq("admin_id", session.admin_id);
      return json({ ok: true, reauth: true });
    }

    // ----- login -----
    if (req.method !== "POST" || action !== "login") return json({ error: "not_found" }, 404);

    const ip = getClientIp(req);
    const { username, password } = await req.json();
    if (!username || !password) return json({ error: "missing_fields" }, 400);

    // rate limiting: max 5 failed attempts per username+ip in 15 min
    const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const { data: recentFails } = await supabase
      .from("login_attempts")
      .select("id")
      .eq("username", String(username))
      .eq("ip", ip)
      .eq("success", false)
      .gt("created_at", since);
    if (recentFails && recentFails.length >= 5) {
      await supabase.from("login_attempts").insert({ username: String(username), ip, success: false });
      return json({ error: "rate_limited" }, 429);
    }

    const { data: admin } = await supabase
      .from("admin_users")
      .select("id, username, password_hash, salt")
      .eq("username", String(username))
      .maybeSingle();

    let valid = false;
    if (admin) {
      const hash = await pbkdf2(String(password), admin.salt);
      valid = hash === admin.password_hash;
    }
    await supabase.from("login_attempts").insert({ username: String(username), ip, success: valid });

    if (!admin || !valid) return json({ error: "invalid_credentials" }, 401);

    const token = crypto.randomUUID() + crypto.randomUUID();
    const tokenHash = await sha256(token);
    const expires = new Date(Date.now() + 8 * 60 * 60 * 1000);
    const { error: sessErr } = await supabase
      .from("admin_sessions")
      .insert({ token_hash: tokenHash, admin_id: admin.id, expires_at: expires.toISOString() });
    if (sessErr) return json({ error: "db_error" }, 500);

    // cleanup expired sessions
    await supabase.from("admin_sessions").delete().lt("expires_at", new Date().toISOString());

    return new Response(JSON.stringify({ token, expires_at: expires.toISOString(), username: admin.username }), {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        "Set-Cookie": `eg_admin=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=28800`,
      },
    });
  } catch (err) {
    return json({ error: err?.message || "server_error" }, 500);
  }
});
