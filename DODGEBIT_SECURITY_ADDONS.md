# Dodgebit Security Add-ons Setup Guide

This pull request adds non-destructive **Dodgebit** security add-on files under `dodgebit/` for **planningpal.io** (`83633f4b-3f07-4d71-8fdc-8e62aff7ed7c`). None of your existing application files were modified or overwritten.

- **Detected / Selected Platform:** Next.js (`nextjs`)
- **Branch:** `dodgebit/security-addons-20261221-005403` -> `main`

## Enabled Add-ons

- **Honeypot** (`honeypot`)
- **AI Trap** (`ai_trap`)
- **Anti-Scraping** (`anti_scraping`)
- **Frontend Code Shield** (`frontend_code_shield`)

## Files Added

- `dodgebit/honeypot.ts`
- `dodgebit/honeypot-extras.html`
- `dodgebit/ai-trap.ts`
- `dodgebit/anti-scraping.ts`
- `dodgebit/anti-scraping-companion.txt`
- `dodgebit/frontend-code-shield.js`
- `dodgebit/frontend-code-shield-build.md`
- `DODGEBIT_SECURITY_ADDONS.md`

## 1. Set the `VIGIL_ADDON_SECRET` Environment Variable

1. Open **Dodgebit -> Security Add-ons** and launch the setup wizard for each enabled edge add-on.
2. Generate (or reuse) your **`VIGIL_ADDON_SECRET`** signing key.
3. Add `VIGIL_ADDON_SECRET` as a secret environment variable in your hosting platform or server runtime.
4. **Never commit `VIGIL_ADDON_SECRET` to Git.** All generated snippets read it dynamically from the runtime environment.

## 2. Wire Into Next.js

Import the generated handler(s) into your root `middleware.ts` (or `src/middleware.ts`) and forward requests through them. Ensure `VIGIL_ADDON_SECRET` is configured in your environment variables.

### Honeypot Form Trap & CSS
Include the styles and hidden form field from `dodgebit/honeypot-extras.html` in your layout and forms.

### Anti-Scraping `robots.txt` & PoW Script
Merge the rules from `dodgebit/anti-scraping-companion.txt` into your `public/robots.txt` and optionally load the CSP-safe Proof-of-Work script.

## 3. Frontend Code Shield (Web)

1. Copy `dodgebit/frontend-code-shield.js` into your static public directory and load it with `<script src="/dodgebit/frontend-code-shield.js" defer></script>` (or Next.js `<Script>`).
2. Review `dodgebit/frontend-code-shield-build.md` to disable production source maps (`productionBrowserSourceMaps: false`, `build.sourcemap: false`, or `devtool: false`).
3. Optionally enable permissive minification/obfuscation (`terser` [BSD-2-Clause] or `javascript-obfuscator` [BSD-2-Clause]). No existing build files were modified automatically.
4. **Never embed server secrets in client JS.** The runtime domain lock + canary script sends silent clone beacons without credentials.

## 4. Verification

1. Deploy this branch (or merge after reviewing), open **Dodgebit -> Security Add-ons** for **planningpal.io**, and run **Test** in the setup wizard to confirm signed telemetry.
2. Verify no `.js.map` files ship in your production bundle, `/dodgebit/frontend-code-shield.js` returns HTTP 200, and `window.__DODGEBIT_CANARY__` is set without firing alerts on your production host or `localhost`.

## 5. Rollback Instructions

- **Before merging:** Close this pull request and delete the `dodgebit/security-addons-20261221-005403` branch. No changes touch `main`.
- **After merging:** Revert the merge commit (`git revert -m 1 <merge-commit-sha>`), remove any optional imports/includes referencing `dodgebit/`, and rebuild/redeploy.
