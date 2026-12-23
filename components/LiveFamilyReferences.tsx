"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MaterialCard } from "@/components/MaterialCard";
import { ProductReferenceCard } from "@/components/ProductReferenceCard";
import type { ProductCard } from "@/components/LiveTeamProductReferences";
import type { Material } from "@/lib/materials";

/** Static reference materials plus live-published team products in one grid. */
export function LiveFamilyReferences({
  materials,
  initialProducts,
  category,
  heading,
  copy,
  quoteHref,
}: {
  materials: Material[];
  initialProducts: ProductCard[];
  category: string | null;
  heading: string;
  copy: string;
  quoteHref: string;
}) {
  const [products, setProducts] = useState<ProductCard[]>(initialProducts);
  useEffect(() => {
    if (!category) return;
    let active = true;
    fetch(`/api/products/?category=${encodeURIComponent(category)}`, { headers: { Accept: "application/json" }, cache: "no-store" })
      .then((res) => res.ok ? res.json() : { items: [] })
      .then((result: { items?: ProductCard[] }) => { if (active && Array.isArray(result.items)) setProducts(result.items); })
      .catch(() => { /* keep build-time cards */ });
    return () => { active = false; };
  }, [category]);

  return (
    <section className="section family-library">
      <div className="section-shell">
        <div className="section-intro">
          <div><p className="eyebrow">Reference directions</p><h2>{heading}</h2></div>
          <p>{copy}</p>
        </div>
        {materials.length > 0 || products.length > 0 ? (
          <div className="material-grid">
            {materials.map((material) => <MaterialCard material={material} key={material.slug} />)}
            {products.map((card) => <ProductReferenceCard key={card.id} {...card} />)}
          </div>
        ) : (
          <div className="catalogue-empty">
            <p className="eyebrow">Catalogue in progress</p>
            <h2>Selected references for this family are being prepared.</h2>
            <p>Photography and specifications are confirmed before a material is published. Share the application and look you have in mind and the team will shortlist suitable current options.</p>
            <div className="hero-actions">
              <Link className="button button-dark" href={quoteHref}>Request guidance <span aria-hidden="true">↗</span></Link>
              <Link className="button button-outline" href="/marble/">Browse imported marble</Link>
            </div>
          </div>
        )}
        <p className="note">Illustrative references only. Confirm lot identity, origin, technical suitability and availability before specification.</p>
      </div>
    </section>
  );
}
