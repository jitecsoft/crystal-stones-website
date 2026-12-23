"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getArchitecturalBrand, brandCollectionSlug, getBrandCollections } from "@/lib/architectural-brands";

type Item = { id: string; name: string; collection: string; details: { note?: string } };
type Catalogue = { version_label: string; notes: string; published_at: string };

export function BrandCataloguePanel({ brandSlug, brandName }: { brandSlug: string; brandName: string }) {
  const [data, setData] = useState<{ catalogue: Catalogue | null; current: Item[]; discontinued: Item[] } | null>(null);
  useEffect(() => {
    let active = true;
    fetch(`/api/catalogues/?brand=${encodeURIComponent(brandSlug)}`, { headers: { Accept: "application/json" }, cache: "no-store" })
      .then((res) => res.ok ? res.json() : { catalogue: null, current: [], discontinued: [] })
      .then((result) => { if (active) setData(result); })
      .catch(() => { if (active) setData({ catalogue: null, current: [], discontinued: [] }); });
    return () => { active = false; };
  }, [brandSlug]);

  if (!data || (!data.catalogue && !data.current.length && !data.discontinued.length)) return null;
  const brand = getArchitecturalBrand(brandSlug);
  const collectionSlugs = new Set((brand ? getBrandCollections(brand) : []).map((collection) => brandCollectionSlug(collection.name)));
  const itemHref = (item: Item) => {
    const slug = brandCollectionSlug(item.name);
    if (collectionSlugs.has(slug)) return `/architectural-surfaces/brands/${brandSlug}/${slug}/`;
    return `/requirement-builder/?${new URLSearchParams({ material: "Architectural surface", stone: brandName, notes: `Enquiry about ${brandName} ${item.name}${item.collection ? ` (${item.collection})` : ""}.` }).toString()}`;
  };
  return (
    <section className="brand-catalogue-panel" aria-label={`${brandName} catalogue documents`}>
      <div className="section-shell">
        <div className="section-intro">
          <div><p className="eyebrow">Manufacturer document</p><h2>The current catalogue.</h2></div>
          <p>The current range from the latest manufacturer catalogue is listed below. The source PDF is kept on file privately and is not published, because factory documents can contain their own contact details. Request technical documents through the enquiry form.</p>
        </div>
        {data.catalogue && (
          <div className="brand-catalogue-current">
            <p className="note">Current catalogue version: {data.catalogue.version_label} · published {new Date(data.catalogue.published_at).toLocaleDateString()}{data.catalogue.notes ? ` · ${data.catalogue.notes}` : ""}</p>
          </div>
        )}
        {data.catalogue && data.current.length === 0 && (
          <div className="brand-catalogue-empty">
            <h3>The current range is available on request.</h3>
            <p>This catalogue has been published. Item-level entries are still being prepared, so ask the team for the current {brandName} collection, colours, finishes, formats and technical documents.</p>
            <Link className="button button-dark" href={`/requirement-builder/?${new URLSearchParams({ material: "Porcelain / sintered stone", stone: brandName, notes: `Please send the current ${brandName} catalogue range, colours, finishes, formats and technical documents.` }).toString()}`}>Request the current range <span aria-hidden="true">↗</span></Link>
          </div>
        )}
        {data.current.length > 0 && (
          <div className="brand-catalogue-current-items">
            <div className="section-intro"><div><p className="eyebrow">From the uploaded catalogue</p><h2>Current items.</h2></div><p>{data.current.length} item{data.current.length === 1 ? "" : "s"} from the latest manufacturer catalogue. Open a known collection page or ask the team about a newly added item.</p></div>
            <div className="brand-collection-grid">
              {data.current.map((item) => <Link className="brand-collection-card" key={item.id} href={itemHref(item)}>
                <div className="brand-collection-card__body">
                  {item.collection && <p className="brand-collection-card__meta">{item.collection}</p>}
                  <h3>{item.name}</h3>
                  {item.details?.note && <p className="brand-collection-card__note">{item.details.note}</p>}
                  <span className="brand-collection-card__cta">View item <em aria-hidden="true">↗</em></span>
                </div>
              </Link>)}
            </div>
          </div>
        )}
        {data.discontinued.length > 0 && (
          <div className="brand-catalogue-archive">
            <h3>Archive — items no longer in the current catalogue</h3>
            <p>Kept for reference and reorder enquiries. Availability is confirmed with the manufacturer.</p>
            <ul>
              {data.discontinued.slice(0, 60).map((item) => <li key={item.id}>
                <strong>{item.name}</strong>{item.collection && <span> · {item.collection}</span>}
                {item.details?.note && <small>{item.details.note}</small>}
                <Link href={`/requirement-builder/?${new URLSearchParams({ material: "Architectural surface", stone: brandName, notes: `Enquiry about archived item: ${item.name}` }).toString()}`}>Ask about this item ↗</Link>
              </li>)}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
