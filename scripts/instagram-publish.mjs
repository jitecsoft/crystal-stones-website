/**
 * Publishes organized Crystal Stones posts to Instagram via the Graph API.
 *
 * Dry run (default):  node scripts/instagram-publish.mjs
 * Publish next post:  node scripts/instagram-publish.mjs --publish
 * Publish 3 posts:    node scripts/instagram-publish.mjs --publish --limit 3
 *
 * Credentials live only in .env.local (never in chat):
 *   META_ACCESS_TOKEN, META_IG_USER_ID
 * Optional: META_GRAPH_HOST, META_API_VERSION, NEXT_PUBLIC_SITE_URL
 */
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const has = (flag) => args.includes(flag);
const value = (flag, fallback) => {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const publish = has("--publish");
const limit = Math.max(1, Number(value("--limit", "1")) || 1);

const postsFile = path.join("marketing/instagram/posts.json");
const stateFile = path.join("marketing/instagram/published.json");
const posts = JSON.parse(fs.readFileSync(postsFile, "utf8"));
const published = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, "utf8")) : [];
const done = new Set(published.map((p) => p.slug));
const pending = posts.filter((post) => !done.has(post.slug)).slice(0, limit);

if (!pending.length) {
  console.log("No pending posts. Add more entries to marketing/instagram/posts.json.");
  process.exit(0);
}

const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split("\n").map((line) => line.split(/=(.*)/s)).filter((pair) => pair[0]).map(([key, val]) => [key.trim(), (val ?? "").trim()]));
const host = (env.META_GRAPH_HOST || "https://graph.facebook.com").replace(/\/$/, "");
const version = env.META_API_VERSION || "v27.0";
const token = env.META_ACCESS_TOKEN || "";
const igUserId = env.META_IG_USER_ID || "";
const baseUrl = (value("--base-url", env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000")).replace(/\/$/, "");
const endpoint = `${host}/${version}`;

if (!publish) {
  console.log(`DRY RUN — ${pending.length} post(s) queued. Nothing will be published.\n`);
  for (const post of pending) {
    console.log(`[${post.theme}] ${post.slug}`);
    console.log(`  image: ${baseUrl}/api/instagram/image/${encodeURIComponent(post.slug)}`);
    console.log(`  site:  ${baseUrl}${post.destination}`);
    console.log(`  alt:   ${post.altText}`);
    console.log(`  caption (${post.caption.length} chars): ${post.caption.slice(0, 160)}…\n`);
  }
  console.log("Add --publish when the Meta credentials are ready.");
  process.exit(0);
}

if (!token || !igUserId) {
  console.error("Missing META_ACCESS_TOKEN or META_IG_USER_ID in .env.local. See marketing/instagram/README.md");
  process.exit(1);
}

async function apiCall(url, init = {}) {
  const response = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = body?.error?.message ?? `HTTP ${response.status}`;
    throw new Error(`${message}${body?.error?.code ? ` (code ${body.error.code})` : ""}`);
  }
  return body;
}

try {
  const usage = await apiCall(`${endpoint}/${igUserId}/content_publishing_limit`);
  console.log(`Publishing quota: ${JSON.stringify(usage.data?.[0] ?? {})}`);
} catch (error) {
  console.warn(`Quota check skipped: ${error instanceof Error ? error.message : String(error)}`);
}

for (const post of pending) {
  try {
    const imageUrl = `${baseUrl}/api/instagram/image/${encodeURIComponent(post.slug)}`;
    const container = await apiCall(`${endpoint}/${igUserId}/media`, {
      method: "POST",
      body: JSON.stringify({ image_url: imageUrl, caption: post.caption, alt_text: post.altText }),
    });
    const containerId = container.id;
    if (!containerId) throw new Error("Instagram did not return a media container ID.");

    let state = "IN_PROGRESS";
    for (let attempt = 0; attempt < 5 && state === "IN_PROGRESS"; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 60_000));
      const status = await apiCall(`${endpoint}/${containerId}?fields=status_code`);
      state = status.status_code ?? "UNKNOWN";
    }
    if (state !== "FINISHED") throw new Error(`Container not ready (${state}). Check it before retrying; the container expires in 24 hours.`);

    const result = await apiCall(`${endpoint}/${igUserId}/media_publish`, {
      method: "POST",
      body: JSON.stringify({ creation_id: containerId }),
    });
    published.push({ slug: post.slug, publishedAt: new Date().toISOString(), mediaId: result.id ?? "" });
    fs.writeFileSync(stateFile, `${JSON.stringify(published, null, 2)}\n`);
    console.log(`${post.slug}: published (media ${result.id ?? "unknown"})`);
  } catch (error) {
    console.error(`${post.slug}: FAILED — ${error instanceof Error ? error.message : String(error)}`);
    break;
  }
}
console.log(`\nDone. ${published.length}/${posts.length} posts published.`);
