# Dodgebit Frontend Code Shield — Build Hardening Guide

Non-destructive hardening instructions and copy-paste templates for **planningpal.io** (`83633f4b-3f07-4d71-8fdc-8e62aff7ed7c`). None of your existing build configuration files were modified automatically.

- **Allowed Production Hosts:** `planningpal.io`, `www.planningpal.io`
- **Canary Watermark Token:** `dbg_cw_222c86fa8c12c2ef`
- **Runtime Script:** `dodgebit/frontend-code-shield.js`

> All referenced tools use permissive open-source licenses (**MIT**, **BSD-2-Clause**, **BSD-3-Clause**, **Apache-2.0**, or **ISC**).

## 1. Load the Runtime Domain Lock & Canary Script

Copy `dodgebit/frontend-code-shield.js` into your static public directory (for example `public/dodgebit/frontend-code-shield.js`) and load it as an external, CSP-safe script:

```html
<!-- index.html / layout template -->
<script src="/dodgebit/frontend-code-shield.js" defer></script>
```

Next.js (App Router):

```tsx
import Script from "next/script";

<Script src="/dodgebit/frontend-code-shield.js" strategy="afterInteractive" />
```

> Tip: Add any legitimate preview/staging hostnames to `ALLOWED_HOSTS` in `dodgebit/frontend-code-shield.js` if you want to suppress clone alerts there. Localhost (`localhost`, `127.0.0.1`, `*.localhost`) is already skipped automatically.

## 2. Disable Production Source Maps

Prevent original TypeScript/React source trees from shipping publicly in production builds.

### Next.js (`next.config.mjs` / `next.config.ts`)

```js
/** @type {import('next').NextConfig} */
const nextConfig = {
  productionBrowserSourceMaps: false,
};

export default nextConfig;
```

### Vite (`vite.config.ts`)

```ts
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    sourcemap: false,
  },
});
```

### Webpack (`webpack.config.js`)

```js
module.exports = {
  mode: "production",
  devtool: false,
};
```

## 3. Permissive Minification & Optional Obfuscation Hook

### Option A (Recommended): `terser` (BSD-2-Clause)

Identifier mangling, dead-code elimination, and comment stripping with minimal runtime overhead:

```bash
npm install -D terser
```

```ts
// vite.config.ts (example)
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    sourcemap: false,
    minify: "terser",
    terserOptions: {
      compress: {
        dead_code: true,
        drop_debugger: true,
        drop_console: true,
      },
      mangle: true,
      format: {
        comments: false,
      },
    },
  },
});
```

### Option B (Optional): `javascript-obfuscator` (BSD-2-Clause)

For high-value client bundles (licensing UI, anti-abuse checks), apply a selective post-build obfuscation hook. Keep control-flow flattening conservative to avoid bundle bloat or latency regressions.

```bash
npm install -D javascript-obfuscator
```

```mjs
// scripts/obfuscate-shield.mjs (run manually after your production build)
import fs from "node:fs";
import JavaScriptObfuscator from "javascript-obfuscator";

const target = "dist/dodgebit/frontend-code-shield.js";
const source = fs.readFileSync(target, "utf8");

const result = JavaScriptObfuscator.obfuscate(source, {
  compact: true,
  identifierNamesGenerator: "hexadecimal",
  stringArray: true,
  stringArrayThreshold: 0.75,
  selfDefending: false,
  disableConsoleOutput: false,
  controlFlowFlattening: false,
});

fs.writeFileSync(target, result.getObfuscatedCode(), "utf8");
```

## License Summary

| Tool | License | Role |
| --- | --- | --- |
| `terser` | BSD-2-Clause | Identifier mangling, dead-code stripping, comment removal |
| `javascript-obfuscator` | BSD-2-Clause | Optional selective JS obfuscation hook |

## 4. Verification

1. Run your production build and confirm no `.js.map` files exist in your output directory (`dist/`, `.next/static/`, or `build/`).
2. Confirm `/dodgebit/frontend-code-shield.js` loads with HTTP 200 on **planningpal.io**.
3. Open browser DevTools and verify `window.__DODGEBIT_CANARY__` returns `dbg_cw_222c86fa8c12c2ef` and `document.documentElement.getAttribute("data-db-canary")` is present.
4. Confirm no clone alert beacon fires on **planningpal.io** or `localhost`.

## 5. Rollback

- Remove the `<script src="/dodgebit/frontend-code-shield.js" defer></script>` tag (or Next.js `<Script>` component).
- Revert any optional changes to `next.config.*`, `vite.config.*`, or `webpack.config.*`.
- Delete `dodgebit/frontend-code-shield.js` and `dodgebit/frontend-code-shield-build.md`.
