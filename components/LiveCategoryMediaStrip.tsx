"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { subfamiliesForCategory } from "@/lib/products/categories";

type StripImage = {
  id: string;
  url: string;
  alt: string;
  caption: string;
  attribution: string;
  width: number;
  height: number;
};

type Photos = {
  general: StripImage[];
  groups: { slug: string; label: string; images: StripImage[] }[];
};

type ApiImage = {
  id: string;
  title: string;
  alt: string;
  caption: string;
  attribution: string;
  width: number;
  height: number;
  url: string;
};

function Grid({ images }: { images: StripImage[] }) {
  return (
    <div className="category-media__grid">
      {images.map((image) => (
        <figure key={image.id}>
          <div className="category-media__frame"><Image src={image.url} alt={image.alt} width={image.width || 1200} height={image.height || 900} unoptimized sizes="(max-width: 700px) 92vw, 440px" /></div>
          {(image.caption || image.attribution) && <figcaption>{image.caption}{image.attribution && <small>{image.attribution}</small>}</figcaption>}
        </figure>
      ))}
    </div>
  );
}

/**
 * Published team photography for a stone category: photos tagged with the
 * category itself plus colour-family groups. The server passes photos known
 * at build time (kept in the HTML); this component then refreshes them from
 * the live media API so newly published uploads appear without a redeploy.
 */
export function LiveCategoryMediaStrip({ category, heading, copy, initial }: { category: string; heading: string; copy: string; initial: Photos }) {
  const [photos, setPhotos] = useState<Photos>(initial);

  useEffect(() => {
    let active = true;
    const subfamilies = subfamiliesForCategory(category);
    const toImage = (item: ApiImage): StripImage => ({
      id: item.id,
      url: item.url,
      alt: item.alt || item.title || "",
      caption: item.caption || "",
      attribution: item.attribution || "",
      width: item.width,
      height: item.height,
    });
    const request = (type: string, slug: string) =>
      fetch(`/api/media?type=${encodeURIComponent(type)}&slug=${encodeURIComponent(slug)}`, { headers: { Accept: "application/json" } })
        .then((res) => res.ok ? res.json() : { items: [] })
        .catch(() => ({ items: [] }));

    Promise.all([
      request("family", category),
      ...subfamilies.map((sub) => request("subfamily", sub.slug)),
    ]).then((results) => {
      if (!active) return;
      const general = ((results[0] as { items?: ApiImage[] })?.items ?? []).map(toImage);
      const groups = subfamilies
        .map((sub, index) => ({ slug: sub.slug, label: sub.label, images: ((results[index + 1] as { items?: ApiImage[] })?.items ?? []).map(toImage) }))
        .filter((group) => group.images.length > 0);
      setPhotos({ general, groups });
    });
    return () => { active = false; };
  }, [category]);

  if (!photos.general.length && !photos.groups.length) return null;
  return (
    <section className="category-media" aria-label={heading}>
      <div className="section-shell">
        <div className="section-intro">
          <div><p className="eyebrow">From the team</p><h2>{heading}</h2></div>
          <p>{copy}</p>
        </div>
        {photos.general.length > 0 && <Grid images={photos.general} />}
        {photos.groups.map((group) => (
          <div className="category-media__group" key={group.slug}>
            <h3>{group.label}</h3>
            <Grid images={group.images} />
          </div>
        ))}
      </div>
    </section>
  );
}
