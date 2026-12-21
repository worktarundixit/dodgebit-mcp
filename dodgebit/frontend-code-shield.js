/**
 * Dodgebit Frontend Code Shield — Runtime Domain Lock & Canary Watermark
 * License: MIT (zero external dependencies)
 *
 * Non-destructive client-side anti-clone deterrent for planningpal.io.
 * - Checks window.location.hostname against allowed production domains.
 * - Embeds an invisible zero-width canary watermark token for clone attribution.
 * - Sends a silent clone alert beacon (sendBeacon with fetch keepalive fallback)
 *   to Dodgebit ingest if loaded on an unauthorized host.
 *
 * IMPORTANT: Never place server secrets (such as VIGIL_ADDON_SECRET) in client JS.
 */
(function (root) {
  "use strict";

  var EXPECTED_HOST = "planningpal.io";
  var ALLOWED_HOSTS = ["planningpal.io","www.planningpal.io"];
  var CANARY_TOKEN = "dbg_cw_222c86fa8c12c2ef";
  var INGEST_URL = "https://api.dodgebit.com/v1/addons/83633f4b-3f07-4d71-8fdc-8e62aff7ed7c/events";
  var SESSION_FLAG_PREFIX = "db_fcs_alerted_";

  function encodeZeroWidth(value) {
    var input = String(value || "").slice(0, 32);
    var out = "";
    for (var i = 0; i < input.length; i += 1) {
      var bits = (input.charCodeAt(i) & 0xff).toString(2);
      while (bits.length < 8) bits = "0" + bits;
      for (var b = 0; b < bits.length; b += 1) {
        out += bits.charAt(b) === "1" ? "\u200C" : "\u200B";
      }
    }
    return out + "\u200D";
  }

  function isLocalDevHost(host) {
    return (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "[::1]" ||
      host === "::1" ||
      host.slice(-10) === ".localhost"
    );
  }

  function isAllowedHost(host) {
    if (!host) return true;
    var normalized = String(host).trim().toLowerCase().replace(/\.+$/, "");
    if (!normalized || isLocalDevHost(normalized)) return true;
    for (var i = 0; i < ALLOWED_HOSTS.length; i += 1) {
      if (normalized === ALLOWED_HOSTS[i]) return true;
    }
    return false;
  }

  function attachCanaryWatermark() {
    var marker = encodeZeroWidth(CANARY_TOKEN);
    try {
      if (root && typeof root === "object") {
        Object.defineProperty(root, "__DODGEBIT_CANARY__", {
          value: CANARY_TOKEN,
          enumerable: false,
          configurable: false,
          writable: false,
        });
      }
    } catch (_) {
      // Ignore environments where defining globals is restricted.
    }

    try {
      var doc = root && root.document;
      if (!doc || !doc.documentElement) return;
      doc.documentElement.setAttribute("data-db-canary", marker);
    } catch (_) {
      // Ignore DOM restrictions.
    }
  }

  function sendCloneAlert(currentHost) {
    var flagKey = SESSION_FLAG_PREFIX + currentHost;
    try {
      if (root.sessionStorage && root.sessionStorage.getItem(flagKey) === "1") {
        return;
      }
      if (root.sessionStorage) {
        root.sessionStorage.setItem(flagKey, "1");
      }
    } catch (_) {
      // Ignore storage failures in restricted contexts.
    }

    var loc = root.location || {};
    var doc = root.document || {};
    var payload = JSON.stringify({
      addon: "frontend_code_shield",
      trapType: "domain_clone_detected",
      method: "GET",
      path: String(loc.pathname || "/").slice(0, 256),
      host: currentHost,
      userAgent: String((root.navigator && root.navigator.userAgent) || "").slice(0, 512),
      meta: {
        expectedHost: EXPECTED_HOST,
        allowedHosts: ALLOWED_HOSTS,
        canaryToken: CANARY_TOKEN,
        clonedHost: currentHost,
        href: String(loc.href || "").slice(0, 512),
        referrer: String(doc.referrer || "").slice(0, 512),
      },
    });

    try {
      if (root.navigator && typeof root.navigator.sendBeacon === "function") {
        var blob = new Blob([payload], { type: "application/json" });
        if (root.navigator.sendBeacon(INGEST_URL, blob)) {
          return;
        }
      }
    } catch (_) {
      // Fall through to fetch keepalive.
    }

    try {
      if (typeof root.fetch === "function") {
        root
          .fetch(INGEST_URL, {
            method: "POST",
            mode: "cors",
            credentials: "omit",
            keepalive: true,
            headers: { "Content-Type": "application/json" },
            body: payload,
          })
          .catch(function () {});
      }
    } catch (_) {
      // Silent failure — never interrupt host page rendering.
    }
  }

  attachCanaryWatermark();

  try {
    var currentHost = String((root.location && root.location.hostname) || "")
      .trim()
      .toLowerCase()
      .replace(/\.+$/, "");
    if (currentHost && !isAllowedHost(currentHost)) {
      sendCloneAlert(currentHost);
    }
  } catch (_) {
    // Silent failure.
  }
})(typeof window !== "undefined" ? window : globalThis);
