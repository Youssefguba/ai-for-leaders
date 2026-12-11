// Backs up the database every 6 hours (called by the `backup-data-every-6h` pg_cron job).
//
// Each run writes a new snapshot folder to the private `backups` bucket:
//   tables/<UTC time>/applications.json, visits.json, admins.json, manifest.json
// and copies any payment-proof image not yet backed up to `backups/payment-proofs/`.
//
// It only ever ADDS files: it never overwrites (upsert: false) and never deletes
// anything, in the database or in Storage. Old snapshots are kept forever.
//
// Secrets: WEBHOOK_SECRET (already set; must match vault secret `notify_webhook_secret`).
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const BUCKET = "backups";
const TABLES = ["applications", "visits", "admins"];
const PAGE = 1000;

const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const secret = Deno.env.get("WEBHOOK_SECRET");
  if (!secret || req.headers.get("x-webhook-secret") !== secret) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const takenAt = new Date().toISOString();
    const folder = `tables/${takenAt.slice(0, 16).replace(":", "-")}Z`; // e.g. tables/2026-12-01T18-00Z
    const counts: Record<string, number> = {};

    for (const table of TABLES) {
      const rows = await readAll(table);
      counts[table] = rows.length;
      await save(`${folder}/${table}.json`, rows);
    }
    const proofs = await copyNewPaymentProofs();
    const manifest = { taken_at: takenAt, rows: counts, new_payment_proofs_copied: proofs };
    await save(`${folder}/manifest.json`, manifest);

    console.log(JSON.stringify({ folder, ...manifest }));
    return Response.json({ ok: true, folder, ...manifest });
  } catch (e) {
    console.error(String(e));
    return Response.json({ ok: false, error: String(e) }, { status: 500 });
  }
});

async function readAll(table: string) {
  const rows: unknown[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db.from(table).select("*")
      .order("created_at", { ascending: true }).range(from, from + PAGE - 1);
    if (error) throw new Error(`read ${table}: ${error.message}`);
    rows.push(...data);
    if (data.length < PAGE) return rows;
  }
}

async function save(path: string, value: unknown) {
  const body = new Blob([JSON.stringify(value, null, 2)], { type: "application/json" });
  const { error } = await db.storage.from(BUCKET).upload(path, body, { upsert: false });
  if (error) throw new Error(`upload ${path}: ${error.message}`);
}

async function listNames(bucket: string, prefix: string) {
  const names: string[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await db.storage.from(bucket).list(prefix, { limit: PAGE, offset });
    if (error) throw new Error(`list ${bucket}/${prefix}: ${error.message}`);
    names.push(...data.filter((f) => f.id).map((f) => f.name)); // files only, not folders
    if (data.length < PAGE) return names;
  }
}

// Copies payment-proof images that aren't in the backup yet. Existing copies are left alone.
async function copyNewPaymentProofs() {
  const have = new Set(await listNames(BUCKET, "payment-proofs"));
  let copied = 0;
  for (const name of await listNames("payment-proofs", "")) {
    if (have.has(name)) continue;
    const { error } = await db.storage.from("payment-proofs")
      .copy(name, `payment-proofs/${name}`, { destinationBucket: BUCKET });
    if (error) throw new Error(`copy proof ${name}: ${error.message}`);
    copied++;
  }
  return copied;
}
