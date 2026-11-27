import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { materials } from "@/lib/materials";
import { LiveFamilyReferences } from "@/components/LiveFamilyReferences";
import { ProductCardStrip } from "@/components/ProductCardStrip";
import { CategoryMediaStrip } from "@/components/CategoryMediaStrip";
import { categoryFallbackImages, categoryForFamily, getProductCover, getPublishedProductsByCategory, productCategoryLabel, subfamilyLabel } from "@/lib/products/db";

export type FamilyFact = { label: string; value: string };
export type FamilyNote = { number: string; title: string; copy: string };
export type FamilyApplication = { label: string; value: string };

export type FamilyLandingConfig = {
  family: string;
  shortName: string;
  eyebrow: string;
  title: ReactNode;
  intro: string;
  heroImage: string;
  heroAlt: string;
  heroCaption: string;
  facts: FamilyFact[];
  headline: string;
  sectionCopy: string;
  notes: FamilyNote[];
  applications: FamilyApplication[];
  quoteHref: string;
  related: { href: string; label: string }[];
};

export async function FamilyLanding({ config }: { config: FamilyLandingConfig }) {
  const items = materials.filter((material) => material.family === config.family);
  const category = categoryForFamily(config.family);
  const products = category ? await getPublishedProductsByCategory(category) : [];
  const productCards = await Promise.all(products.map(async (product) => {
    const cover = await getProductCover(product);
    return {
      id: product.id,
      name: product.name,
      summary: product.summary,
      meta: `${productCategoryLabel(product.category)}${product.subfamily ? ` · ${subfamilyLabel(product.subfamily)}` : ""}`,
      image: cover?.url ?? (category ? categoryFallbackImages[category] : "/images/marble-sourcing.webp"),
      imageAlt: cover?.alt ?? `${product.name} illustrative reference`,
      imageNote: cover?.note ?? "Illustrative category reference",
      href: `/material/${product.slug}/`,
    };
  }));
  return (
    <main className="family-page">
      <section className="family-hero">
        <div className="family-hero__copy">
          <div className="breadcrumb">
            <Link href="/">Home</Link> / <Link href="/all-materials/">Materials</Link> / {config.shortName}
          </div>
          <p className="eyebrow">{config.eyebrow}</p>
          <h1>{config.title}</h1>
          <p className="family-hero__intro">{config.intro}</p>
          <div className="hero-actions">
            <Link className="button button-dark" href={config.quoteHref}>Request a quotation <span aria-hidden="true">↗</span></Link>
            <Link className="button button-outline" href="/all-materials/">Explore all materials</Link>
          </div>
          <dl className="family-facts">
            {config.facts.map((fact) => (
              <div key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <figure className="family-hero__image">
          <Image src={config.heroImage} alt={config.heroAlt} fill priority sizes="(max-width: 900px) 100vw, 48vw" />
          <figcaption>{config.heroCaption}</figcaption>
        </figure>
      </section>

      <section className="family-notes" aria-label="What to confirm">
        <div className="section-shell family-notes__grid">
          {config.notes.map((note) => (
            <article key={note.number}>
              <span>{note.number}</span>
              <h2>{note.title}</h2>
              <p>{note.copy}</p>
            </article>
          ))}
        </div>
      </section>

      <LiveFamilyReferences
        materials={items}
        initialProducts={productCards}
        category={category}
        heading={config.headline}
        copy={config.sectionCopy}
        quoteHref={config.quoteHref}
      />

      {products.length > 0 && <ProductCardStrip products={products} heading={`${config.shortName} products from the team.`} copy="Latest catalogue entries added by the Crystal Stones team. Availability, lot photographs and technical details are confirmed on enquiry." />}

      {category && <CategoryMediaStrip category={category} heading={`${config.shortName}, photographed by the team.`} copy="Real photographs of this stone category published by Crystal Stones. Exact identity, finish and availability are confirmed per lot on enquiry." />}

      <section className="family-applications">
        <div className="section-shell">
          <div className="section-intro">
            <div><p className="eyebrow">Where it works</p><h2>Start with the application.</h2></div>
            <p>Suitability depends on format, finish, thickness and exposure. Share the intended use and we will confirm the right direction.</p>
          </div>
          <div className="family-application-links">
            {config.applications.map((application) => (
              <Link href={`/requirement-builder/?${new URLSearchParams({ material: config.family, application: application.value }).toString()}`} key={application.label}>
                <span aria-hidden="true">↗</span>
                <strong>{application.label}</strong>
                <b>Build a brief</b>
              </Link>
            ))}
          </div>
          <div className="family-related">
            <span>Related</span>
            {config.related.map((link) => <Link href={link.href} key={link.href}>{link.label} <span aria-hidden="true">↗</span></Link>)}
          </div>
        </div>
      </section>
    </main>
  );
}
