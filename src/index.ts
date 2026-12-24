#!/usr/bin/env node
/**
 * Vybase MCP server (stdio).
 *
 *   VYBASE_ACCESS_TOKEN=zyv_pat_…  npx @vybase/mcp
 *
 * Gives AI coding tools the same powers as the dashboard, scoped to the token owner's projects.
 * Secret keys are never returned; destructive actions (deleting users or projects) are not exposed.
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createManagementClient, envLines, VybaseApiError } from "./management/index.js";
import { collectSiteFiles, findOutputDir } from "./management/node.js";
import { z } from "zod";

const token = process.env.VYBASE_ACCESS_TOKEN ?? process.env.ZYVRAON_ACCESS_TOKEN;
const url = process.env.VYBASE_API_URL ?? process.env.ZYVRAON_API_URL ?? "https://api.vybase.in";
if (!token) {
  console.error("VYBASE_ACCESS_TOKEN is not set. Create one in the Vybase dashboard → Access tokens.");
  process.exit(1);
}
const zyv = createManagementClient({ url, token });

const server = new McpServer({ name: "vybase", version: "0.1.0" });

type Result = { content: { type: "text"; text: string }[]; isError?: boolean };

async function run(fn: () => Promise<unknown>): Promise<Result> {
  try {
    const v = await fn();
    return { content: [{ type: "text", text: typeof v === "string" ? v : JSON.stringify(v, null, 2) }] };
  } catch (e) {
    const msg = e instanceof VybaseApiError ? `${e.code}: ${e.message}` : String((e as Error).message ?? e);
    return { content: [{ type: "text", text: `Error — ${msg}` }], isError: true };
  }
}

const projectId = z.string().describe("Project ID, e.g. prj_abc123 (from list_projects)");

server.registerTool(
  "list_projects",
  { title: "List projects", description: "List the Vybase projects in this account with their user counts." },
  () => run(() => zyv.projects.list()),
);

server.registerTool(
  "create_project",
  {
    title: "Create project",
    description:
      "Create a new Vybase project (an isolated user pool with its own keys). Returns the API URL and publishable key. The secret key is not returned here — the owner can roll one in the dashboard.",
    inputSchema: { name: z.string().min(1).max(64).describe("Project name, e.g. the app's name") },
  },
  ({ name }) =>
    run(async () => {
      const r = await zyv.projects.create(name);
      return { project: r.project, api_url: zyv.url, publishable_key: r.keys.publishable, note: "Secret key withheld. Get it from the dashboard if a server needs it." };
    }),
);

server.registerTool(
  "get_project_keys",
  {
    title: "Get project keys",
    description: "Get the API URL and the publishable key (pk_…) to put in an app's environment. Optionally formatted as .env lines.",
    inputSchema: {
      project_id: projectId,
      framework: z.enum(["vite", "next", "nuxt", "expo", "astro", "sveltekit", "node"]).optional().describe("Return .env lines with this framework's public prefix"),
    },
  },
  ({ project_id, framework }) =>
    run(async () => {
      const k = await zyv.keys(project_id);
      const pk = k.keys.find((x) => x.kind === "publishable")?.value ?? "";
      return framework ? envLines(framework, k.url, pk) : { api_url: k.url, project_id, publishable_key: pk };
    }),
);

server.registerTool(
  "get_integration_guide",
  {
    title: "Integration guide",
    description: "How to add Vybase Auth to an app: SDK methods, error codes and rules. Read this before writing integration code.",
  },
  () =>
    run(async () => {
      const res = await fetch(`${zyv.url}/llms.txt`);
      if (!res.ok) throw new Error(`Could not load the guide (${res.status})`);
      return await res.text();
    }),
);

server.registerTool(
  "get_auth_settings",
  { title: "Get auth settings", description: "Show which sign-in methods are on, the site URL, redirect URLs and the OAuth callback URL.", inputSchema: { project_id: projectId } },
  ({ project_id }) => run(() => zyv.settings.get(project_id)),
);

server.registerTool(
  "update_auth_settings",
  {
    title: "Update auth settings",
    description:
      "Change sign-in settings. Only the fields given change. Google needs google_client_id and google_client_secret before google_enabled can be true.",
    inputSchema: {
      project_id: projectId,
      site_url: z.string().url().nullable().optional().describe("The app's main URL"),
      redirect_urls: z.array(z.string()).optional().describe("Full list of allowed redirect URLs (replaces the current list). End with * for a path prefix."),
      email_password_enabled: z.boolean().optional(),
      email_otp_enabled: z.boolean().optional(),
      require_email_verification: z.boolean().optional(),
      google_enabled: z.boolean().optional(),
      google_client_id: z.string().nullable().optional(),
      google_client_secret: z.string().nullable().optional(),
      google_extra_client_ids: z.array(z.string()).optional().describe("Android / iOS client IDs for native Google sign-in"),
      sms_enabled: z.boolean().optional(),
      whatsapp_enabled: z.boolean().optional(),
      zyvraon_enabled: z.boolean().optional(),
      app_name: z.string().nullable().optional(),
    },
  },
  ({ project_id, ...patch }) =>
    run(async () => {
      const clean = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined));
      if (Object.keys(clean).length === 0) throw new Error("Nothing to change.");
      return zyv.settings.update(project_id, clean);
    }),
);

server.registerTool(
  "list_users",
  {
    title: "List users",
    description: "List a project's users, newest first. Search matches email, phone or user ID.",
    inputSchema: { project_id: projectId, search: z.string().optional(), page: z.number().int().min(1).optional() },
  },
  ({ project_id, search, page }) => run(() => zyv.users.list(project_id, { q: search, page })),
);

server.registerTool(
  "set_user_banned",
  {
    title: "Ban or unban a user",
    description: "Ban (signs them out everywhere and blocks sign-in) or unban a user.",
    inputSchema: { project_id: projectId, user_id: z.string(), banned: z.boolean() },
  },
  ({ project_id, user_id, banned }) => run(() => zyv.users.update(project_id, user_id, { banned })),
);

server.registerTool(
  "get_project_stats",
  { title: "Project stats", description: "Totals (users, active in 24h, sessions), daily sign-ups for 30 days and sign-in methods.", inputSchema: { project_id: projectId } },
  ({ project_id }) => run(() => zyv.stats(project_id)),
);

server.registerTool(
  "list_auth_logs",
  {
    title: "Auth logs",
    description: "Recent auth events: signed_up, signed_in, sign_in_failed, otp_sent, password_changed, user_banned, … Useful for debugging sign-in problems.",
    inputSchema: { project_id: projectId, event: z.string().optional(), limit: z.number().int().min(1).max(200).optional() },
  },
  ({ project_id, event, limit }) => run(() => zyv.logs(project_id, { event, limit: limit ?? 50 })),
);

// ---- hosting -----------------------------------------------------------------------------------

const siteRef = z.string().describe("Site name (e.g. my-shop for my-shop.zyvraone.site) or site id");

server.registerTool(
  "list_sites",
  { title: "List sites", description: "Hosted sites of a project with their live URLs and current deployment.", inputSchema: { project_id: projectId } },
  ({ project_id }) => run(() => zyv.sites.list(project_id)),
);

server.registerTool(
  "create_site",
  {
    title: "Create site",
    description: "Create a hosted site at <name>.zyvraone.site. Names: 3–40 lowercase letters, numbers and hyphens.",
    inputSchema: { project_id: projectId, name: z.string().min(3).max(40) },
  },
  ({ project_id, name }) => run(() => zyv.sites.create(project_id, name)),
);

server.registerTool(
  "deploy_site",
  {
    title: "Deploy a folder",
    description:
      "Upload a built static site (HTML/CSS/JS) from a folder on this computer and make it live. Build first (e.g. npm run build). " +
      "If folder is omitted, dist/, build/, out/ or public/ inside cwd is used. Preview deploys get their own URL and don't touch the live site. " +
      "Add a vybase.json for redirects, rewrites, headers or SPA routing ({\"spa\": true}).",
    inputSchema: {
      site: siteRef,
      cwd: z.string().describe("Absolute path of the project folder"),
      folder: z.string().optional().describe("Output folder relative to cwd, e.g. dist"),
      preview: z.boolean().optional().describe("true = preview URL, live site untouched"),
      branch: z.string().optional().describe("Branch name for the preview URL (<site>--<branch>.zyvraone.site)"),
      message: z.string().optional(),
    },
  },
  ({ site, cwd, folder, preview, branch, message }) =>
    run(async () => {
      const { dir } = findOutputDir(cwd, folder);
      const files = await collectSiteFiles(dir);
      const d = await zyv.deploy(site, files, { target: preview || branch ? "preview" : "production", branch, message, source: "mcp" });
      return { url: d.target === "production" ? d.urls.production : (d.urls.branch ?? d.urls.deployment), deployment: d.id, files: d.file_count, folder: dir };
    }),
);

server.registerTool(
  "list_deployments",
  { title: "Deployments", description: "Recent deployments of a site; the live one has is_production = true.", inputSchema: { site: siteRef } },
  ({ site }) => run(() => zyv.sites.deployments(site)),
);

server.registerTool(
  "rollback_site",
  { title: "Rollback / promote", description: "Make any ready deployment of a site the live one, instantly.", inputSchema: { site: siteRef, deployment_id: z.string() } },
  ({ site, deployment_id }) => run(() => zyv.sites.promote(site, deployment_id)),
);

server.registerTool(
  "site_analytics",
  { title: "Site analytics", description: "Daily requests, page views and visitors, and the top pages.", inputSchema: { site: siteRef, days: z.number().int().min(1).max(90).optional() } },
  ({ site, days }) => run(() => zyv.sites.analytics(site, days ?? 7)),
);

// ---- functions ---------------------------------------------------------------------------------

const fnName = z.string().regex(/^[a-z0-9][a-z0-9_-]{0,62}$/).describe("Function name, e.g. ask-ai");

server.registerTool(
  "list_functions",
  { title: "Functions", description: "A project's functions: address, access (signed_in/public/secret), version, calls and failures in 24 h, plan limits.", inputSchema: { project_id: projectId } },
  ({ project_id }) => run(() => zyv.functions.list(project_id)),
);

server.registerTool(
  "deploy_function",
  {
    title: "Create or deploy a function",
    description:
      "Deploy server code: files (path → TypeScript/JavaScript; relative imports work) with an entry (default index.ts). Code: export default async (req: Request, ctx) => Response; ctx.user is the signed-in caller. Node built-ins and fetch only (npm packages: `npx vybase functions deploy`, which bundles locally). Creates the function when it doesn't exist (access default signed_in).",
    inputSchema: {
      project_id: projectId,
      name: fnName,
      files: z.record(z.string(), z.string()),
      entry: z.string().optional(),
      access: z.enum(["signed_in", "public", "secret"]).optional(),
      message: z.string().max(300).optional(),
    },
  },
  ({ project_id, name, files, entry, access, message }) =>
    run(async () => {
      const exists = (await zyv.functions.list(project_id)).functions.some((f) => f.name === name);
      if (!exists) return zyv.functions.create(project_id, { name, files, entry, message, ...(access ? { access } : {}) });
      const r = await zyv.functions.deploy(project_id, name, { files, entry, message });
      if (access) await zyv.functions.update(project_id, name, { access });
      return r;
    }),
);

server.registerTool(
  "invoke_function",
  {
    title: "Call a function (test)",
    description: "Call a function as the project's server and get its status, body and logs.",
    inputSchema: {
      project_id: projectId,
      name: fnName,
      method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]).optional(),
      path: z.string().optional(),
      body: z.string().optional(),
    },
  },
  ({ project_id, name, method, path, body }) =>
    run(() => zyv.functions.invoke(project_id, name, { method: method ?? (body !== undefined ? "POST" : "GET"), path: path ?? "", ...(body !== undefined ? { body } : {}) })),
);

server.registerTool(
  "function_logs",
  {
    title: "Function logs",
    description: "Recent calls with status, duration, errors and console output.",
    inputSchema: { project_id: projectId, name: fnName.optional(), errors_only: z.boolean().optional() },
  },
  ({ project_id, name, errors_only }) => run(() => zyv.functions.logs(project_id, { name, errorsOnly: errors_only, limit: 20 })),
);

server.registerTool(
  "set_function_secrets",
  {
    title: "Set function secrets",
    description: "Save secrets the functions read as process.env.NAME (e.g. OPENAI_API_KEY). Values are encrypted and never shown again.",
    inputSchema: { project_id: projectId, secrets: z.record(z.string(), z.string()) },
  },
  ({ project_id, secrets }) => run(async () => (await zyv.functions.secrets.set(project_id, secrets)).map((s) => s.name)),
);

await server.connect(new StdioServerTransport());
