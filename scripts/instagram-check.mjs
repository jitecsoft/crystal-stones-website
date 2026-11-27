/**
 * Verifies Meta credentials without printing secrets.
 * Usage: npm run instagram:check
 */
import fs from "node:fs";

const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split("\n").map((line) => line.split(/=(.*)/s)).filter((pair) => pair[0]).map(([key, val]) => [key.trim(), (val ?? "").trim()]));
const token = env.META_ACCESS_TOKEN || "";
const igUserId = env.META_IG_USER_ID || "";
const host = (env.META_GRAPH_HOST || "https://graph.facebook.com").replace(/\/$/, "");
const version = env.META_API_VERSION || "v27.0";

if (!token || !igUserId) {
  console.error("Missing META_ACCESS_TOKEN or META_IG_USER_ID in .env.local. See marketing/instagram/README.md");
  process.exit(1);
}

async function graph(pathname) {
  const response = await fetch(`${host}/${version}${pathname}`, { headers: { Authorization: `Bearer ${token}` } });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body?.error?.message ?? `HTTP ${response.status}`);
  return body;
}

try {
  const account = await graph(`/${igUserId}?fields=id,username,account_type`);
  console.log(`Connected Instagram account: @${account.username ?? "unknown"} (${account.account_type ?? "professional"})`);
  console.log(`IG user ID matches config: ${String(account.id) === igUserId}`);
  const limit = await graph(`/${igUserId}/content_publishing_limit`);
  console.log(`Publishing quota: ${JSON.stringify(limit.data?.[0] ?? {})}`);
  console.log("Credential check passed. Run: npm run instagram:dry");
} catch (error) {
  console.error(`Check failed: ${error instanceof Error ? error.message : String(error)}`);
  console.error("Confirm the token has instagram_basic, instagram_content_publish and pages_read_engagement, and that META_IG_USER_ID is the Instagram professional account ID.");
  process.exit(1);
}
