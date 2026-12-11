// Called by the `applications_notify` trigger on every new application (Telegram + sheet)
// and by `applications_sync_update` on status/comment edits (sheet only).
//
// Secrets (Supabase -> Edge Functions -> Secrets):
//   TELEGRAM_BOT_TOKEN     from @BotFather
//   TELEGRAM_CHAT_ID       your chat id with the bot
//   WEBHOOK_SECRET         must match vault secret `notify_webhook_secret`
//   SHEETS_WEBHOOK_URL     Apps Script web app URL (scripts/sheets-sync)
//   SHEETS_WEBHOOK_SECRET  must match WEBHOOK_SECRET in scripts/sheets-sync/Config.js
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const esc = (v: unknown) =>
  String(v ?? "—").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });

  const secret = Deno.env.get("WEBHOOK_SECRET");
  if (!secret || req.headers.get("x-webhook-secret") !== secret) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { type, record: r } = await req.json();
  if (!r) return new Response("No record", { status: 400 });

  // New application -> Telegram + sheet. Status/comment edit -> sheet only.
  const jobs = type === "UPDATE" ? [sendToSheet(r)] : [sendTelegram(r), sendToSheet(r)];
  const results = await Promise.allSettled(jobs);
  const errors = results
    .filter((p): p is PromiseRejectedResult => p.status === "rejected")
    .map((p) => String(p.reason));
  if (errors.length) {
    console.error(errors.join(" | "));
    return new Response(errors.join("\n"), { status: 502 });
  }
  return new Response("ok");
});

async function sendTelegram(r: Record<string, unknown>) {
  const token = Deno.env.get("TELEGRAM_BOT_TOKEN");
  const chatId = Deno.env.get("TELEGRAM_CHAT_ID");
  if (!token || !chatId) throw new Error("Telegram secrets missing");

  const text = [
    "🆕 <b>New workshop application</b>",
    "",
    `👤 <b>${esc(r.full_name)}</b>`,
    `💼 ${esc(r.job_title)} @ ${esc(r.company)}`,
    `📞 ${esc(r.phone)}`,
    `✉️ ${esc(r.email)}`,
    `🤖 AI experience: ${esc(r.ai_experience)}`,
    r.source ? `📣 Source: ${esc(r.source)}` : null,
    `🌐 Lang: ${esc(r.lang)}`,
    "",
    `<b>Pain point:</b>\n${esc(r.pain_point)}`,
  ].filter((l) => l !== null).join("\n");

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
  });
  if (!res.ok) throw new Error(`Telegram error ${res.status}: ${await res.text()}`);
}

async function sendToSheet(r: Record<string, unknown>) {
  const url = Deno.env.get("SHEETS_WEBHOOK_URL");
  const secret = Deno.env.get("SHEETS_WEBHOOK_SECRET");
  if (!url || !secret) throw new Error("Sheets secrets missing");

  // Apps Script answers with a redirect; fetch follows it to the JSON result.
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret, record: r }),
  });
  const body = await res.text();
  let ok = false;
  try { ok = JSON.parse(body).ok === true; } catch { /* not JSON */ }
  if (!res.ok || !ok) throw new Error(`Sheets error ${res.status}: ${body.slice(0, 300)}`);
}
