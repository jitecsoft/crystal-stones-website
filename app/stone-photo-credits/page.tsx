import "@/app/styles/legacy.css";
import type { Metadata } from "next";
import { stoneReferencePhotos } from "@/lib/stone-reference-photos";

export const metadata: Metadata = { title: "Natural stone photograph credits", description: "Sources, contributors and licences for the natural stone reference photography." };

export default function PhotoCredits() {
  return <main className="section-shell" style={{ paddingBlock: "64px" }}>
    <h1>Natural stone photograph credits</h1>
    <p>These photographs show examples of each material. Supplier images belong to their respective owners. Ask for current slab photographs before ordering.</p>
    <div style={{ display: "grid", gap: "24px", marginTop: "32px" }}>
      {Object.entries(stoneReferencePhotos).map(([slug, photo]) => <article key={slug} style={{ borderBottom: "1px solid #ddd", paddingBottom: "16px" }}>
        <h2 style={{ fontSize: "1.2rem" }}>{photo.title}</h2>
        <p>{photo.author} · {photo.licenseUrl ? <a href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license}</a> : photo.license} · <a href={photo.sourceUrl} target="_blank" rel="noreferrer">Original source</a></p>
        <p>Original: {photo.originalWidth} × {photo.originalHeight} px · Website image: {photo.width} × {photo.height} px. {photo.changes}</p>
        <a href={photo.src} target="_blank" rel="noreferrer">View photograph ↗</a>
      </article>)}
    </div>
  </main>;
}
