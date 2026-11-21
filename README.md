<p align="center"><img src="https://raw.githubusercontent.com/vybase/mcp/main/.github/banner.png" alt="Vybase" width="100%"></p>

# @vybase/mcp

MCP server that lets AI coding tools (Claude Code, Claude Desktop, Cursor, Windsurf, VS Code) work with your
Vybase projects: create a project, fetch keys as `.env` lines, turn sign-in methods on, look at users and logs,
and read the integration guide before writing code.

Create a token in the dashboard → Access tokens, then add the server:

```bash
claude mcp add zyvraon -e VYBASE_ACCESS_TOKEN=zyv_pat_… -- npx -y @vybase/mcp
```

```json
{
  "mcpServers": {
    "zyvraon": {
      "command": "npx",
      "args": ["-y", "@vybase/mcp"],
      "env": { "VYBASE_ACCESS_TOKEN": "zyv_pat_…" }
    }
  }
}
```

Tools: `list_projects`, `create_project`, `get_project_keys`, `get_integration_guide`, `get_auth_settings`,
`update_auth_settings`, `list_users`, `set_user_banned`, `get_project_stats`, `list_auth_logs`.

Secret keys are never returned and nothing can be deleted through MCP — those stay in the dashboard.

---

**Vybase** is the backend for apps built with AI: auth, hosting, database and email in one platform.
Console: https://console.zyvraone.site · Docs for AI tools: https://auth.zyvraone.site/llms.txt · Built in India by [Zyvraon](https://api.zyvraone.site).

License: MIT
