// Receives visit data from the site's tracker (src/lib/tracker.js) and upserts it
// into `public.visits`. The browser sends the whole visit each time; this function
// adds the IP and country from the request and keeps only known columns.
//
// Deployed with verify_jwt = false: the browser calls it with navigator.sendBeacon,
// which can't send auth headers. It can only write to `visits`.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_BODY = 64 * 1024;

const str = (v: unknown, max = 300) =>
  typeof v === "string" && v.length ? v.slice(0, max) : null;
const int = (v: unknown, max = 2_147_483_647) =>
  typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(Math.round(v), max)) : null;
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const bool = (v: unknown) => (typeof v === "boolean" ? v : null);
const date = (v: unknown) => {
  if (typeof v !== "string") return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d.toISOString();
};
const strArr = (v: unknown, n = 30, max = 60) =>
  Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, n).map((x) => x.slice(0, max)) : null;
const list = (v: unknown, n: number) => (Array.isArray(v) ? v.slice(0, n) : null);

function sectionsMap(v: unknown) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const out: Record<string, number> = {};
  for (const [k, ms] of Object.entries(v).slice(0, 50)) {
    const n = int(ms);
    if (n !== null) out[k.slice(0, 60)] = n;
  }
  return out;
}

// What the visitor typed into the apply form. Only known fields, trimmed and capped.
const DRAFT_FIELDS: Record<string, number> = {
  full_name: 120, phone: 40, email: 200, job_title: 120, company: 160,
  ai_experience: 20, pain_point: 1000, source: 20, promo_code: 40, last_field: 40,
};
function formDraft(v: unknown) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const out: Record<string, string> = {};
  for (const [k, max] of Object.entries(DRAFT_FIELDS)) {
    const x = (v as Record<string, unknown>)[k];
    if (typeof x === "string" && x.trim()) out[k] = x.trim().slice(0, max);
  }
  if (!Object.keys(out).some((k) => k !== "last_field")) return null;
  const at = date((v as Record<string, unknown>).updated_at);
  if (at) out.updated_at = at;
  return out;
}

function clientIp(req: Request) {
  const h = req.headers;
  return (
    h.get("cf-connecting-ip") ??
    h.get("x-real-ip") ??
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    null
  );
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: CORS });

  const raw = await req.text();
  if (raw.length > MAX_BODY) return new Response("Too large", { status: 413, headers: CORS });

  let b: Record<string, unknown>;
  try {
    b = JSON.parse(raw);
  } catch {
    return new Response("Bad JSON", { status: 400, headers: CORS });
  }
  if (typeof b.id !== "string" || !UUID.test(b.id) || typeof b.visitor_id !== "string" || !UUID.test(b.visitor_id)) {
    return new Response("Bad id", { status: 400, headers: CORS });
  }
  const now = new Date().toISOString();

  const row = {
    id: b.id,
    visitor_id: b.visitor_id,
    visit_number: int(b.visit_number) ?? 1,
    updated_at: now,

    ip: clientIp(req),
    country: str(req.headers.get("cf-ipcountry") ?? req.headers.get("x-country"), 8),

    user_agent: str(req.headers.get("user-agent"), 500),
    is_bot: bool(b.is_bot) ?? false,
    device_type: str(b.device_type, 20),
    os: str(b.os, 40),
    os_version: str(b.os_version, 40),
    browser: str(b.browser, 40),
    browser_version: str(b.browser_version, 40),
    touch: bool(b.touch),
    screen_w: int(b.screen_w, 20000),
    screen_h: int(b.screen_h, 20000),
    viewport_w: int(b.viewport_w, 20000),
    viewport_h: int(b.viewport_h, 20000),
    pixel_ratio: num(b.pixel_ratio),
    cpu_cores: int(b.cpu_cores, 1024),
    device_memory_gb: num(b.device_memory_gb),
    connection_type: str(b.connection_type, 20),

    language: str(b.language, 30),
    languages: strArr(b.languages, 10, 30),
    timezone: str(b.timezone, 60),
    site_lang: str(b.site_lang, 5),
    theme: str(b.theme, 10),

    referrer: str(b.referrer, 1000),
    landing_url: str(b.landing_url, 1000),
    landing_path: str(b.landing_path, 300),
    utm_source: str(b.utm_source),
    utm_medium: str(b.utm_medium),
    utm_campaign: str(b.utm_campaign),
    utm_term: str(b.utm_term),
    utm_content: str(b.utm_content),

    started_at: date(b.started_at) ?? now,
    last_seen_at: date(b.last_seen_at) ?? now,
    duration_ms: int(b.duration_ms, 864e5 * 7) ?? 0,
    active_ms: int(b.active_ms, 864e5 * 7) ?? 0,
    max_scroll_pct: int(b.max_scroll_pct, 100) ?? 0,

    pages: list(b.pages, 50) ?? [],
    sections: sectionsMap(b.sections) ?? {},
    section_order: strArr(b.section_order) ?? [],
    clicks: list(b.clicks, 100) ?? [],
    apply_clicked: bool(b.apply_clicked) ?? false,
    apply_clicks: int(b.apply_clicks, 1000) ?? 0,
    first_apply_source: str(b.first_apply_source, 40),
    form_started: bool(b.form_started) ?? false,
    form_submitted: bool(b.form_submitted) ?? false,
  };
  // Only sent once they type something; leave the column alone otherwise.
  const draft = formDraft(b.form_draft);
  if (draft) (row as Record<string, unknown>).form_draft = draft;

  const res = await fetch(`${SUPABASE_URL}/rest/v1/visits?on_conflict=id`, {
    method: "POST",
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify(row),
  });
  if (!res.ok) {
    console.error("visits upsert failed", res.status, await res.text());
    return new Response("Store failed", { status: 502, headers: CORS });
  }
  return new Response("ok", { headers: CORS });
});
