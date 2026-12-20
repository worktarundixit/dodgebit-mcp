<p align="center">
  <img src="assets/logo-400.png" alt="Dodgebit logo" width="120" height="120">
</p>

<h1 align="center">Dodgebit MCP</h1>

<p align="center">
  Ownership-verified, defensive-first website, API and GitHub Code SAST security testing, directly inside your AI coding agent.
</p>

<p align="center">
  <a href="https://dodgebit.com"><img alt="Website" src="https://img.shields.io/badge/website-dodgebit.com-1DAE76"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue"></a>
  <img alt="MCP Registry" src="https://img.shields.io/badge/MCP%20Registry-com.dodgebit%2Fmcp%400.1.0-6E56CF">
  <a href="https://dodgebit.com/docs/mcp"><img alt="Docs" src="https://img.shields.io/badge/docs-MCP%20guide-142738"></a>
</p>

This repository contains the public setup manifests and documentation for the **Dodgebit remote MCP server**. It contains no proprietary source code: only docs, client manifests and logos. The MCP server itself is hosted by Dodgebit.

- **Remote MCP endpoint:** `https://api.dodgebit.com/mcp` (Streamable HTTP)
- **Authentication:** `Authorization: Bearer dgb_live_YOUR_API_KEY`
- **Official MCP Registry:** `com.dodgebit/mcp@0.1.0`
- **Website:** https://dodgebit.com
- **MCP docs:** https://dodgebit.com/docs/mcp
- **MCP guide:** https://dodgebit.com/guides/mcp-security-scanner

## What Dodgebit MCP can do

From Cursor, Claude, Cline, Gemini CLI, Antigravity, or any MCP client that supports remote Streamable HTTP servers, your agent can:

- List your **ownership-verified domains** and their verification status.
- Start **defensive, read-only surface scans** (passive GET/HEAD checks across 16 modules and 92 rules) and GitHub Code SAST.
- Check scan progress, the **0–100 security score**, and severity counts.
- Inspect prioritized findings with **secret-redacted evidence**.
- Fetch **copy-paste remediation snippets** for Next.js, Vercel, Netlify, Cloudflare, Nginx, Apache, Express and more.
- Compare two scans to confirm what was fixed, unchanged, or newly introduced.

Every domain scan requires live proof of domain ownership (DNS TXT, HTML meta tag, or `/.well-known/dodgebit-verify.txt`). Dodgebit MCP is defensive by default; offensive AI penetration testing is not exposed through the default MCP workflow.

## Tools

| Tool | Scope | Description |
| --- | --- | --- |
| `list_domains` | `scans:read` | List verified domains, verification status/method, and latest scan summary. |
| `start_scan` | `scans:write` | Start a defensive read-only surface scan on a verified domain. |
| `get_scan_status` | `scans:read` | Poll completion, 0–100 security score, severity counts, and CI gate status. |
| `list_findings` | `scans:read` | List prioritized findings for a domain or scan, most severe first. |
| `get_finding` | `scans:read` | Inspect one finding with redacted, size-bounded evidence. |
| `get_fix` | `scans:read` | Fetch copy-paste remediation snippets and an AI fix prompt. |
| `compare_scans` | `scans:read` | Diff two scans (new / fixed / unchanged). |
| `list_addons` | `scans:read` | Check configured defensive Security Add-ons per verified domain. |

## Before you start

1. Create a free account at https://dodgebit.com and verify ownership of your domain.
2. Open **Settings → API keys** and create a scoped `dgb_live_` key:
   - `scans:read` to list domains, read findings, scores and fixes.
   - Add `scans:write` only if you want the agent to start scans.
3. Keep the key secret. Never commit it to git.

## Setup

### Cursor

Add to `.cursor/mcp.json` (project) or `~/.cursor/mcp.json` (global). Export `DODGEBIT_API_KEY` in your shell first, then reload MCP servers in Cursor.

```json
{
  "mcpServers": {
    "dodgebit": {
      "url": "https://api.dodgebit.com/mcp",
      "headers": {
        "Authorization": "Bearer ${env:DODGEBIT_API_KEY}"
      }
    }
  }
}
```

### Claude Code

```bash
claude mcp add --transport http dodgebit https://api.dodgebit.com/mcp \
  --header "Authorization: Bearer dgb_live_YOUR_API_KEY"
```

### Claude Desktop (stdio-only clients)

`@dodgebit/mcp` is not yet published on npm, so use the `mcp-remote` bridge:

```json
{
  "mcpServers": {
    "dodgebit": {
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "https://api.dodgebit.com/mcp",
        "--header",
        "Authorization: Bearer ${DODGEBIT_API_KEY}"
      ],
      "env": {
        "DODGEBIT_API_KEY": "dgb_live_YOUR_API_KEY"
      }
    }
  }
}
```

### Cline

Open **Cline → MCP Servers → Configure MCP Servers** and add:

```json
{
  "mcpServers": {
    "dodgebit": {
      "type": "streamableHttp",
      "url": "https://api.dodgebit.com/mcp",
      "headers": {
        "Authorization": "Bearer dgb_live_YOUR_API_KEY"
      }
    }
  }
}
```

See [`llms-install.md`](llms-install.md) for agent-guided installation.

### Gemini CLI

Install this repository as a Gemini CLI extension:

```bash
gemini extensions install https://github.com/worktarundixit/dodgebit-mcp
```

During installation Gemini CLI asks for your Dodgebit API key (`DODGEBIT_API_KEY`) and stores it in the extension's `.env` file. The extension manifest is [`gemini-extension.json`](gemini-extension.json).

Or add it manually to `~/.gemini/settings.json`:

```json
{
  "mcpServers": {
    "dodgebit": {
      "httpUrl": "https://api.dodgebit.com/mcp",
      "headers": {
        "Authorization": "Bearer dgb_live_YOUR_API_KEY"
      }
    }
  }
}
```

### Antigravity

This repository is also an Antigravity plugin ([`plugin.json`](plugin.json) + [`mcp_config.json`](mcp_config.json)). Install it from a local clone:

```bash
git clone https://github.com/worktarundixit/dodgebit-mcp
agy plugin install ./dodgebit-mcp
```

Antigravity prompts for your Dodgebit API key when you enable the plugin. To configure manually, add this to `~/.gemini/antigravity/mcp_config.json`:

```json
{
  "mcpServers": {
    "dodgebit": {
      "serverUrl": "https://api.dodgebit.com/mcp",
      "headers": {
        "Authorization": "Bearer dgb_live_YOUR_API_KEY"
      }
    }
  }
}
```

### VS Code

```json
{
  "inputs": [
    { "type": "promptString", "id": "dodgebit-api-key", "description": "Dodgebit API key (dgb_live_...)", "password": true }
  ],
  "servers": {
    "dodgebit": {
      "type": "http",
      "url": "https://api.dodgebit.com/mcp",
      "headers": { "Authorization": "Bearer ${input:dodgebit-api-key}" }
    }
  }
}
```

## Example prompts

- "List my verified Dodgebit domains."
- "Run a defensive scan on example.com and tell me the security score."
- "Show the critical and high findings from my latest scan."
- "Give me the Nginx fix for this missing Content-Security-Policy finding."
- "Re-scan and compare with the previous scan to confirm the fixes landed."

## Troubleshooting

| Symptom | Cause |
| --- | --- |
| HTTP 401 | Missing, mistyped, revoked or invalid API key. The key must be sent in the `Authorization` header. |
| `insufficient_scope` | The key lacks `scans:read` or `scans:write`. |
| `domain_not_verified` | Verify the domain in the Dodgebit dashboard, or the verification expired. |
| HTTP 429 / `daily_cap_reached` | Per-key rate limit or per-domain daily scan cap. |

## Repository contents

| File | Purpose |
| --- | --- |
| `README.md` | Setup documentation for all supported clients. |
| `llms-install.md` | Installation guide for AI agents (e.g. Cline MCP Marketplace). |
| `gemini-extension.json` | Gemini CLI extension manifest. |
| `plugin.json` | Antigravity plugin manifest. |
| `mcp_config.json` | Antigravity MCP server configuration. |
| `assets/logo-400.png` | 400×400 logo. |
| `assets/icon-512.png` | 512×512 icon. |
| `LICENSE` | MIT License. |

## Legal

- [Privacy Policy](https://dodgebit.com/privacy)
- [Terms of Service](https://dodgebit.com/terms)
- Support: hello@dodgebit.com · Security: security@dodgebit.com

## License

[MIT](LICENSE) © 2026 Tarun Dixit / Dodgebit
