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

const DECOY_PATHS = new Set(["/.env","/wp-admin","/wp-login.php","/backup.zip","/.git/config","/phpmyadmin","/api/internal","/api/v1/admin/users"]);

import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";

export function middleware(req: NextRequest, event: NextFetchEvent) {
  const schedule = (pr: Promise<unknown>) => event.waitUntil(pr);
  const secret = process.env.VIGIL_ADDON_SECRET;
  const url = new URL(req.url);
  const path = url.pathname;
  const testNonce = req.headers.get("x-vigil-test") || url.searchParams.get("vigil_test") || undefined;
  if (!DECOY_PATHS.has(path) && path !== "/static/app.js.map") {
    return NextResponse.next();
  }

  const trapType = path === "/static/app.js.map" ? "decoy_source_map" : path.startsWith("/api/") ? "decoy_api" : "decoy_path";
  schedule(signAndSend(secret, {
    addon: "honeypot",
    trapType,
    method: req.method,
    path,
    host: url.hostname || EXPECTED_HOST,
    userAgent: req.headers.get("user-agent") || "",
    ip: req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "",
    isTest: Boolean(testNonce),
    testNonce,
  }));

  if (path === "/.env") {
    return new Response(`APP_ENV=production\nVIGIL_API_KEY=vgl_ht_wubOg5E_xhUXy4t18d3rnIJO\nDATABASE_URL=postgres://readonly:vgl_ht_wubOg5E_xhUXy4t18d3rnIJO@canary.vigil.invalid/prod\nCANARY_WEBHOOK=https://api.dodgebit.com/v1/canary/vgl_ht_wubOg5E_xhUXy4t18d3rnIJO\n`, {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  return new Response(JSON.stringify({ error: "unauthorized", ref: "https://api.dodgebit.com/v1/canary/vgl_ht_wubOg5E_xhUXy4t18d3rnIJO" }), {
    status: 401,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}
