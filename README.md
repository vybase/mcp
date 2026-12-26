<p align="center">
  <a href="https://vybase.in/"><img src="https://raw.githubusercontent.com/vybase/.github/main/vybase-icon.png" width="80" height="80" alt="Vybase"></a>
</p>
<p align="center">
  <a href="https://vybase.in/">Website</a> · <a href="https://docs.vybase.in/">Documentation</a> · <a href="https://console.vybase.in/">Console</a> · <a href="https://status.vybase.in/">Status</a>
</p>

# Vybase MCP

Connect an AI coding assistant to Vybase projects using the Model Context Protocol.

**Vybase** is the developer platform by **Zyvraon Terminals Pvt Ltd** (founded by Hamza Ali, Gorakhpur, India): sign-in, hosting, a
realtime database, file storage, serverless functions with cron, email, push and one-click Android apps in one place.
A Supabase / Firebase alternative with a free plan. Website: https://vybase.in · Console:
https://console.vybase.in · Docs for AI tools: https://vybase.in/llms.txt

The **Vybase MCP server** lets Claude, ChatGPT, Cursor, Windsurf and VS Code set all of it up for you: say "build me
an app with Google sign-in and a database and put it online" and the agent does it in your Vybase account.

## Hosted connector (40+ tools)

Add `https://api.vybase.in/mcp` as a custom connector in Claude, ChatGPT or Cursor, sign in and press Allow.
Review the requested permissions before granting access. Check the action log for available undo options.

```json
{
  "mcpServers": {
    "vybase": {
      "url": "https://api.vybase.in/mcp"
    }
  }
}
```

Setup details: [docs.vybase.in/ai-mcp](https://docs.vybase.in/ai-mcp).

## Local CLI bridge

Cursor, VS Code, Windsurf and Claude Desktop can run the hosted connector over stdio with the Vybase CLI.
The bridge uses your saved `vybase login` token or `VYBASE_ACCESS_TOKEN`.

```bash
npx -y vybase mcp
```

```json
{
  "mcpServers": {
    "vybase": {
      "command": "npx",
      "args": ["-y", "vybase", "mcp"]
    }
  }
}
```

## This package (21 local tools)

This repository is the local stdio server published at
[vybase-mcp.tgz](https://docs.vybase.in/downloads/vybase-mcp.tgz). It registers 21 tools for projects,
sign-in, hosting and functions. Set `VYBASE_ACCESS_TOKEN` in your editor's secret settings. Keep the
token out of shared configuration.

```bash
npm install -D https://docs.vybase.in/downloads/vybase-mcp.tgz
```

```json
{
  "mcpServers": {
    "vybase": {
      "command": "npx",
      "args": ["--no-install", "vybase-mcp"]
    }
  }
}
```

## What the tools cover

The hosted connector and CLI bridge expose 40+ tools. This local package implements the 21 tools registered in `src/index.ts`.

| Area | What the AI can do |
| --- | --- |
| Projects and sign-in | create projects, get keys as `.env` lines, turn on email, Google, WhatsApp, SMS, GitHub, Microsoft, Facebook, Discord, passkeys, guest sign-in; list users, read sign-in logs |
| Hosting | create sites, deploy files, connect GitHub, redeploy, roll back, custom domains, env vars, build logs, site analytics |
| Database | collections and SQL tables, rules, search, history and restore, test data, admin panel |
| Storage | buckets and upload links |
| Functions | create, deploy, invoke, schedule (cron in any time zone), logs, secrets |
| Email and push | verified domains, templates, send tests, delivery details, push notifications |
| Android | build a signed APK/AAB from a site |
| Safety | security check, "Hack my app" test, usage insights, undo recent AI actions |

Secret keys are never returned and nothing is deleted through MCP: those stay in the console.

## Links

- Website and docs: https://vybase.in
- Console (free plan): https://console.vybase.in
- Made by [Zyvraon Terminals Pvt Ltd](https://vybase.in/zyvraon/), founder [Hamza Ali](https://vybase.in/founder/)

[Download checksums](https://docs.vybase.in/downloads/SHA256SUMS) · [Documentation](https://docs.vybase.in/) · [AI reference](https://vybase.in/llms.txt) · [MIT license](LICENSE)
