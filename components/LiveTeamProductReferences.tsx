"use client";

import { useEffect, useState } from "react";
import { ProductReferenceCard } from "@/components/ProductReferenceCard";

export type ProductCard = {
  id: string;
  name: string;
  summary: string;
  meta: string;
  image: string;
  imageAlt: string;
  imageNote: string;
  href: string;
};

/**
 * Build-time cards are passed in for SEO; on mount the live product feed is
 * fetched so a product published in the admin appears on its category page
 * within a minute — no rebuild or redeploy needed.
 */
export function LiveTeamProductReferences({
  heading,
  copy,
  initial,
  category,
  all,
}: {
  heading: string;
  copy: string;
  initial: ProductCard[];
  category?: string | null;
  all?: boolean;
}) {
  const [cards, setCards] = useState<ProductCard[]>(initial);
  const query = all ? "all=1" : `category=${encodeURIComponent(category ?? "")}`;

  useEffect(() => {
    let active = true;
    fetch(`/api/products/?${query}`, { headers: { Accept: "application/json" }, cache: "no-store" })
      .then((res) => res.ok ? res.json() : { items: [] })
      .then((result: { items?: ProductCard[] }) => { if (active && Array.isArray(result.items)) setCards(result.items); })
      .catch(() => { /* keep the build-time cards on failure */ });
    return () => { active = false; };
  }, [query]);

  if (!cards.length) return null;
  return (
    <section className="section team-products" aria-label={heading}>
      <div className="section-shell">
        <div className="section-intro">
          <div><p className="eyebrow">Team catalogue</p><h2>{heading}</h2></div>
          <p>{copy}</p>
        </div>
        <div className="material-grid">
          {cards.map((card) => <ProductReferenceCard key={card.id} {...card} />)}
        </div>
        <p className="note">Published Crystal Stones photography and catalogue entries. Specifications and current availability are confirmed on enquiry.</p>
      </div>
    </section>
  );
}
