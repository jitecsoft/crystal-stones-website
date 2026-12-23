import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export function GET() {
  const base = siteUrl.replace(/\/$/, "");
  const body = `# Crystal Stones

> Crystal Stones is a natural stone and architectural surface supplier established in 1991. We help architects, interior designers, fabricators, builders and homeowners choose a material direction, confirm the actual lot and request a project quotation.

Crystal Stones operates online across India with international enquiry support. The registered business address is Sabri Mills, Ambala Road, Saharanpur, Uttar Pradesh 247001, India.

## Contact

- [Email Crystal Stones](mailto:info@crystalstones.co.in): info@crystalstones.co.in
- [Call Crystal Stones](tel:+917093111580): +91 70931 11580
- [WhatsApp the team](https://wa.me/917093111580): message the project team
- [Instagram](https://www.instagram.com/stones.crystal/): stone notes and references
- [Sitemap](${base}/sitemap.xml): every public page on this site
- [Homepage in Markdown](${base}/index.md): plain-language site summary

## Key pages

- [Home](${base}/): overview of Crystal Stones and our material directions
- [All materials](${base}/all-materials/): natural stone and architectural surface families
- [Imported marble](${base}/marble/): Italian, Turkish, Spanish, Greek, Portuguese and other trade varieties
- [Indian marble](${base}/marble/indian/): marble offered from India, with quarry and lot confirmed on enquiry
- [Italian marble](${base}/marble/origin/italy/): origin reference for Italian varieties
- [Granite](${base}/granite/): hard-wearing stone for countertops, flooring and exteriors
- [Onyx](${base}/onyx/): decorative translucent stone for interiors
- [Sandstone](${base}/sandstone/): layered stone for floors, walls and facades
- [Travertine](${base}/travertine/): warm, textured stone for interiors and exteriors
- [Architectural surfaces](${base}/shop/sintered-stone/): Techlam, Dekton, Laminam, Stonelam and engineered collections
- [Requirement builder](${base}/requirement-builder/): capture application, material, area and timing for a quotation
- [Contact](${base}/contact-us/): call, email, WhatsApp or send a short enquiry
- [FAQ](${base}/faq/): common questions about sourcing, availability and quotations
- [How it works](${base}/how-it-works/): from material exploration to confirmed lot and quotation
- [Projects](${base}/projects/): applications and project context

## What this site covers

- [Marble by origin](${base}/marble/): imported natural marble by origin and by named variety.
- [Indian marble](${base}/marble/indian/): its own category under Marble, with published team entries and quarry-lot confirmation on enquiry.
- [Natural stone families](${base}/all-materials/): granite, onyx, sandstone, travertine and limestone, plus quartzite.
- [Architectural and engineered surfaces](${base}/shop/sintered-stone/): Techlam, Dekton, Laminam, Stonelam and other brands and collections.
- [Applications](${base}/projects/): kitchen countertops, flooring, wall cladding, vanities and facades.
- [Requirement builder](${base}/requirement-builder/): captures material, application, quantity and timing for a quotation.

## Important accuracy note

Catalogue imagery on this site is illustrative unless explicitly described as a team photograph or a reference photograph of a named stone. Exact identity, origin, technical suitability, current lot and availability must be confirmed with Crystal Stones before specification. Country groupings are research references, not certification of an offered slab.

## Machine-readable resources

- [Structured data](${base}/): JSON-LD on the homepage describes the Organization, WebSite, WebPage, CollectionPage, ItemList and sourcing Service.
- [MCP Server Card](${base}/.well-known/mcp/server-card.json): agent tool definitions and discovery details.
- [MCP endpoint](${base}/api/mcp/): read-only JSON-RPC endpoint for agent navigation tools.
- [Content signals](${base}/robots.txt): search=yes, ai-train=no.
`;
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
