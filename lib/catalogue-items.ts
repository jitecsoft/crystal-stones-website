import { brandCollectionSlug } from "@/lib/architectural-brands";

export type ParsedCatalogueItem = {
  name: string;
  collection: string;
  slug: string;
  details: { note?: string };
};

/** One item per line: "Collection — Item name | optional detail". */
export function parseCatalogueItems(text: string): ParsedCatalogueItem[] {
  return text.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
    const [main, ...extra] = line.split("|");
    const parts = main.split(/\s+[—–-]\s+/);
    const collection = parts.length > 1 ? parts[0].trim() : "";
    const name = (parts.length > 1 ? parts.slice(1).join(" ") : parts[0]).trim();
    return {
      name,
      collection,
      slug: brandCollectionSlug(name),
      details: extra.length ? { note: extra.join("|").trim() } : {},
    };
  }).filter((item) => item.name);
}
