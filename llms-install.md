# Dodgebit MCP — Installation Guide for AI Agents

You are installing the **Dodgebit** remote MCP server. Dodgebit is an ownership-verified, defensive-first website, API and GitHub Code SAST security testing platform. The server is hosted remotely; nothing needs to be cloned, built, or run locally.

- Remote endpoint: `https://api.dodgebit.com/mcp` (Streamable HTTP)
- Auth: `Authorization: Bearer <DODGEBIT_API_KEY>` (keys start with `dgb_live_`)
- Docs: https://dodgebit.com/docs/mcp

## Step 1: Get an API key

Ask the user for their Dodgebit API key. If they do not have one:

1. Sign in at https://dodgebit.com.
2. Verify ownership of their domain (DNS TXT, HTML meta tag, or `/.well-known/dodgebit-verify.txt`).
3. Open **Settings → API keys** and create a scoped `dgb_live_` key with `scans:read` (add `scans:write` if the agent should start scans).

Never print, log, or commit the API key. Prefer storing it in an environment variable or the client's secret input.

## Step 2: Add the server configuration

### Cline (`cline_mcp_settings.json`)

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

### Cursor (`.cursor/mcp.json`)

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

### Gemini CLI

```bash
gemini extensions install https://github.com/worktarundixit/dodgebit-mcp
```

### Antigravity

```bash
git clone https://github.com/worktarundixit/dodgebit-mcp
agy plugin install ./dodgebit-mcp
```

### stdio-only clients (e.g. Claude Desktop)

```json
{
  "mcpServers": {
    "dodgebit": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://api.dodgebit.com/mcp", "--header", "Authorization: Bearer ${DODGEBIT_API_KEY}"],
      "env": { "DODGEBIT_API_KEY": "dgb_live_YOUR_API_KEY" }
    }
  }
}
```

Replace `dgb_live_YOUR_API_KEY` with the user's key.

## Step 3: Verify the installation

1. Ask the user to reload or restart the MCP client.
2. Call the `list_domains` tool.
3. Success: the tool returns the user's verified domains (possibly an empty list if none are verified yet).
4. If the call returns HTTP 401, the API key is missing or invalid. If it returns `insufficient_scope`, the key needs `scans:read`.

## Available tools

`list_domains`, `start_scan`, `get_scan_status`, `list_findings`, `get_finding`, `get_fix`, `compare_scans`, `list_addons`.

Typical flow: `list_domains` → `start_scan` → `get_scan_status` → `list_findings` → `get_finding` / `get_fix` → apply fix → `start_scan` → `compare_scans`.
