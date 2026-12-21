const VIGIL_INGEST_URL = "https://api.dodgebit.com/v1/addons/83633f4b-3f07-4d71-8fdc-8e62aff7ed7c/events";
const EXPECTED_HOST = "planningpal.io";

async function signAndSend(secret: string | undefined, event: Record<string, unknown>): Promise<void> {
  if (!secret) return;
  const ts = Math.floor(Date.now() / 1000).toString();
  const body = JSON.stringify(event);
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sigBuf = await crypto.subtle.sign("HMAC", key, enc.encode(`${ts}.${body}`));
  const sigHex = Array.from(new Uint8Array(sigBuf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  await fetch(VIGIL_INGEST_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Vigil-Timestamp": ts, "X-Vigil-Signature": `sha256=${sigHex}` },
    body,
  }).catch(() => {});
}

const BLOCKED_BOTS = ["GPTBot","ChatGPT-User","OAI-SearchBot","CCBot","Bytespider","ClaudeBot","anthropic-ai","Google-Extended","PerplexityBot","Amazonbot","Applebot-Extended","Meta-ExternalAgent","cohere-ai","Diffbot"];

import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";

export function middleware(req: NextRequest, event: NextFetchEvent) {
  const schedule = (pr: Promise<unknown>) => event.waitUntil(pr);
  const secret = process.env.VIGIL_ADDON_SECRET;
  const url = new URL(req.url);
  const ua = req.headers.get("user-agent") || "";
  const testNonce = req.headers.get("x-vigil-test") || url.searchParams.get("vigil_test") || undefined;
  if (/googlebot|bingbot|msnbot/i.test(ua)) {
    return NextResponse.next();
  }
  const matchedBot = BLOCKED_BOTS.find((b) => ua.toLowerCase().includes(b.toLowerCase()));
  if (!matchedBot) {
    return NextResponse.next();
  }

  schedule(signAndSend(secret, {
    addon: "anti_scraping",
    trapType: "ai_bot_block",
    method: req.method,
    path: url.pathname,
    host: url.hostname || EXPECTED_HOST,
    userAgent: ua,
    ip: req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "",
    meta: { matchedBot, blocked: true },
    isTest: Boolean(testNonce),
    testNonce,
  }));

  return new Response(JSON.stringify({ error: "bot_blocked", bot: matchedBot }), { status: 403, headers: { "Content-Type": "application/json" } });
}
