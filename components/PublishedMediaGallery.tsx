"use client";

import Image from "next/image";
import Link from "next/link";
import { pendingStonePhoto, stoneReferencePhotos } from "@/lib/stone-reference-photos";
import { useEffect, useState } from "react";

type PublishedMedia = { id: string; title: string; alt: string; caption: string; attribution: string; variant: string; width: number; height: number; placement: string; position: number; url: string };

type Props = { contentType: "material" | "marble_variety" | "brand" | "product"; slug: string; fallbackSrc: string; fallbackAlt: string; fallbackNote: string; className?: string };

export function PublishedMediaGallery({ contentType, slug, fallbackSrc, fallbackAlt, fallbackNote, className = "" }: Props) {
  const [items, setItems] = useState<PublishedMedia[]>([]);
  useEffect(() => {
    let active = true;
    fetch(`/api/media/?type=${encodeURIComponent(contentType)}&slug=${encodeURIComponent(slug)}`, { headers: { Accept: "application/json" } })
      .then((response) => response.ok ? response.json() : { items: [] })
      .then((result: { items?: PublishedMedia[] }) => { if (active && Array.isArray(result.items)) setItems(result.items); })
      .catch(() => { if (active) setItems([]); });
    return () => { active = false; };
  }, [contentType, slug]);

  const reference = Object.values(stoneReferencePhotos).find((photo) => photo.src === fallbackSrc);
  const pending = fallbackSrc === pendingStonePhoto;
  if (!items.length) return <figure className={`${className} stone-gallery-fallback`}>
    <div className="stone-gallery-frame"><Image src={fallbackSrc} alt={fallbackAlt} fill priority sizes="(max-width: 800px) 100vw, 52vw" style={{ objectFit: "contain" }} /></div>
    <figcaption><strong>{pending ? "Photo on request" : reference ? reference.title : fallbackNote.startsWith("Illustrative") ? "Illustrative reference" : "Material photograph"}</strong><span>{fallbackNote}</span>
      {!pending && <a href={fallbackSrc} target="_blank" rel="noreferrer">View full photograph{reference ? ` (${reference.width} × ${reference.height})` : ""} ↗</a>}
      {reference && <span><a href={reference.sourceUrl} target="_blank" rel="noreferrer">Photo source</a> · {reference.licenseUrl ? <a href={reference.licenseUrl} target="_blank" rel="noreferrer">{reference.license}</a> : reference.author} · <Link href="/stone-photo-credits/">Image credits</Link></span>}
    </figcaption>
  </figure>;

  return <div className={`published-media-gallery ${className}`} aria-label="Published product images">
    {items.map((item) => <figure className="published-media-item" key={`${item.id}-${item.variant}`}>
      <Image src={item.url} alt={item.alt || item.title || ""} width={item.width} height={item.height} unoptimized sizes="(max-width: 800px) 100vw, 52vw" priority={item.position === 0} />
      <figcaption><a href={item.url} target="_blank" rel="noreferrer">View full photograph ↗</a>{item.caption && <span>{item.caption}</span>}{item.attribution && <small>{item.attribution}</small>}</figcaption>
    </figure>)}
  </div>;
}
