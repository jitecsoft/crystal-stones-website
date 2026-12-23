import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export function GET() {
  const base = siteUrl.replace(/\/$/, "");
  const body = `# Crystal Stones — natural stone & architectural surfaces

Crystal Stones has been working with natural stone since 1991. We help architects, designers, fabricators, builders and homeowners select a material direction, verify the actual lot and request a project quotation. Enquiries are handled online across India, with international enquiry support.

**Contact:** info@crystalstones.co.in · +91 70931 11580 · [WhatsApp](https://wa.me/917093111580)

**Address:** Sabri Mills, Ambala Road, Saharanpur, Uttar Pradesh 247001, India

## Material families

- [Imported marble](${base}/marble/) — named varieties by origin: [Italy](${base}/marble/origin/italy/), Turkey, Spain, Greece, Portugal and other trade names.
- [Indian marble](${base}/marble/indian/) — marble offered from India; quarry, stone family and lot confirmed on enquiry.
- [Granite](${base}/granite/) — hard-wearing surfaces for countertops, flooring and exteriors.
- [Onyx](${base}/onyx/) — decorative, translucent stone for expressive interiors.
- [Sandstone](${base}/sandstone/) and [travertine](${base}/travertine/) — layered, warm stones for floors, walls and facades.
- [Architectural surfaces](${base}/shop/sintered-stone/) — Techlam, Dekton, Laminam, Stonelam and engineered surface collections.

## How the process works

1. **Share the space** — application, approximate area, location and project team.
2. **Explore directions** — compare materials and visual references without treating placeholders as stock.
3. **Confirm the details** — origin, stone family, finish, technical information and current lot.
4. **Request a quotation** — [build a requirement](${base}/requirement-builder/) for a usable brief.

## Applications

Kitchen countertops, floors and walls, bathroom vanities, facade and exterior cladding.

## Accuracy and imagery

Catalogue imagery is illustrative unless described as team photography or a reference photograph of a named stone. Origin groupings are research references, not certification of an offered slab. Exact identity, origin, dimensions, technical suitability, current stock and availability must be confirmed by Crystal Stones before specification.

## More information

- [All materials](${base}/all-materials/)
- [Contact](${base}/contact-us/)
- [FAQ](${base}/faq/)
- [How it works](${base}/how-it-works/)
- [Projects](${base}/projects/)
- [llms.txt](${base}/llms.txt) · [sitemap.xml](${base}/sitemap.xml)
`;
  return new Response(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
