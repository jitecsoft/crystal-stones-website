import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export function GET() {
  const base = siteUrl.replace(/\/$/, "");
  const body = [
    "User-agent: *",
    "Allow: /",
    "Content-Signal: search=yes, ai-train=no",
    `Sitemap: ${base}/sitemap.xml`,
    `Host: ${base}`,
    "",
  ].join("\n");
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
