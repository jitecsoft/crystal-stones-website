import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export function GET() {
  const base = siteUrl.replace(/\/$/, "");
  const body = `# crystalstones.co.in

Crystal Stones is a natural stone and architectural surface supplier, established 1991. We help architects, interior designers, fabricators, builders and homeowners choose a material direction, confirm the actual lot and request a project quotation.

- Website: ${base}
- Email: info@crystalstones.co.in
- Phone: +91 70931 11580
- WhatsApp: https://wa.me/917093111580
- Instagram: https://www.instagram.com/stones.crystal/
- Sitemap: ${base}/sitemap.xml
- Markdown homepage: ${base}/index.md

## What this site covers

- Imported natural marble by origin (Italy, Turkey, Spain, Greece, Portugal and other trade names) and by named variety.
- Indian marble as its own category under Marble, with published team entries and quarry-lot confirmation on enquiry.
- Natural stone families: granite, onyx, sandstone, travertine and limestone, plus quartzite.
- Architectural and engineered surfaces: Techlam, Dekton, Laminam, Stonelam and other brands and collections.
- Applications: kitchen countertops, flooring, wall cladding, vanities and facades.
- A requirement builder that captures material, application, quantity and timing for a quotation.

## Important accuracy note

Catalogue imagery on this site is illustrative unless explicitly described as a team photograph or a reference photograph of a named stone. Exact identity, origin, technical suitability, current lot and availability must be confirmed with Crystal Stones before specification. Country groupings are research references, not certification of an offered slab.

## Key pages

- Home: ${base}/
- All materials: ${base}/all-materials/
- Imported marble: ${base}/marble/
- Indian marble: ${base}/marble/indian/
- Italian marble: ${base}/marble/origin/italy/
- Granite: ${base}/granite/
- Onyx: ${base}/onyx/
- Sandstone: ${base}/sandstone/
- Travertine: ${base}/travertine/
- Architectural surfaces: ${base}/shop/sintered-stone/
- Requirement builder: ${base}/requirement-builder/
- Contact: ${base}/contact-us/
- FAQ: ${base}/faq/
- How it works: ${base}/how-it-works/
- Projects: ${base}/projects/

## Machine-readable resources

- Structured data: JSON-LD on the homepage describes the Organization, WebSite, WebPage, CollectionPage, ItemList and sourcing Service.
- MCP Server Card: ${base}/.well-known/mcp/server-card.json
- MCP endpoint: ${base}/api/mcp
- Content signals: see ${base}/robots.txt (search=yes, ai-train=no)
`;
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
