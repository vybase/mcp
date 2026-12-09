<p align="center"><img src="https://raw.githubusercontent.com/vybase/mcp/main/.github/banner.png" alt="Vybase" width="100%"></p>

# Vybase MCP: backend and hosting for apps, from your AI tool

**Vybase** is the developer platform by **Zyvraon** (founded by Hamza Ali, Gorakhpur, India): sign-in, hosting, a
realtime database, file storage, serverless functions with cron, email, push and one-click Android apps in one place.
A Supabase / Firebase alternative with a free plan. Website: https://vybase.zyvraone.site · Console:
https://console.zyvraone.site · Docs for AI tools: https://vybase.zyvraone.site/llms.txt

The **Vybase MCP server** lets Claude, ChatGPT, Cursor, Windsurf and VS Code set all of it up for you: say "build me
an app with Google sign-in and a database and put it online" and the agent does it in your Vybase account.

## Easiest: the hosted connector (50+ tools)

Add `https://auth.zyvraone.site/mcp` as a custom connector in Claude, ChatGPT or Cursor, sign in and press Allow.
Every change the AI makes can be undone for 24 hours.

## Local alternative: this package

Create a token in the console → Access tokens, then:

```bash
claude mcp add vybase -e VYBASE_ACCESS_TOKEN=zyv_pat_… -- npx -y @vybase/mcp
```

```json
{
  "mcpServers": {
    "vybase": {
      "command": "npx",
      "args": ["-y", "@vybase/mcp"],
      "env": { "VYBASE_ACCESS_TOKEN": "zyv_pat_…" }
    }
  }
}
```

## What the tools cover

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

- Website and docs: https://vybase.zyvraone.site
- Console (free plan): https://console.zyvraone.site
- Made by [Zyvraon](https://vybase.zyvraone.site/zyvraon/), founder [Hamza Ali](https://vybase.zyvraone.site/founder/)
