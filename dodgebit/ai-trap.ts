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

const MAZE_PREFIX = "/_vgl_maze";
const MAZE_API = "https://api.dodgebit.com/v1/maze/83633f4b-3f07-4d71-8fdc-8e62aff7ed7c";

import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";

export function middleware(req: NextRequest, event: NextFetchEvent) {
  const schedule = (pr: Promise<unknown>) => event.waitUntil(pr);
  const secret = process.env.VIGIL_ADDON_SECRET;
  const url = new URL(req.url);
  if (!url.pathname.startsWith(MAZE_PREFIX)) {
    return NextResponse.next();
  }
  const ua = req.headers.get("user-agent") || "";
  // Fail open for claimed search bots when edge runtime cannot perform rDNS
  if (/googlebot|bingbot|msnbot/i.test(ua)) {
    return NextResponse.next();
  }
  const subPath = url.pathname.slice(MAZE_PREFIX.length) || "/entry";
  const upstream = new URL(`${MAZE_API}${subPath}${url.search}`);
  const resp = await fetch(upstream.toString(), {
    headers: { "User-Agent": ua, "X-Vigil-Host": url.hostname || EXPECTED_HOST },
  });
  return new Response(resp.body, {
    status: resp.status,
    headers: {
      "Content-Type": resp.headers.get("content-type") || "text/html; charset=utf-8",
      "X-Vigil-Maze": resp.headers.get("x-vigil-maze") || "1",
    },
  });
}
