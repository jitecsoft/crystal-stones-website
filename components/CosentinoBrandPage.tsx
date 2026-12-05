import Image from "next/image";
import Link from "next/link";
import type { ArchitecturalBrand } from "@/lib/architectural-brands";
import { colours } from "@/lib/materials";
import { siteUrl } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import { BrandCataloguePanel } from "@/components/BrandCataloguePanel";

/** Editorial, image-led page treatment inspired by the brand owner's own site.
 *  All imagery here is our existing illustrative library; nothing is copied
 *  from the manufacturer, and no stock, price or supply claim is made. */
const spaces = [
  { name: "Kitchens", application: "Kitchen countertop", image: "/images/catalogue/architectural-surfaces/dekton.webp", alt: "Illustrative dark kitchen island with a large-format surface" },
  { name: "Bathrooms", application: "Bathroom / vanity", image: "/images/catalogue/materials/pexels-porcelain-application.webp", alt: "Illustrative bathroom interior with a pale veined surface" },
  { name: "Facades", application: "Facade / exterior", image: "/images/uploads/neolith-facade-reference.webp", alt: "Illustrative building facade with large-format cladding panels" },
  { name: "Commercial", application: "Multiple applications", image: "/images/catalogue/application-scenes/exterior-stone-facade.webp", alt: "Illustrative pale stone facade on a commercial building" },
];

const swatchColours: Record<string, string> = {
  "White": "#f5f1e8",
  "Beige": "#cdb795",
  "Grey": "#9b9d99",
  "Black": "#2d2d2a",
  "Brown / earthy": "#8b6249",
  "Amber / orange": "#c98648",
  "Green / blue": "#5d8079",
};

function enquiryHref(brand: ArchitecturalBrand, options: { application?: string; colour?: string; note?: string } = {}) {
  const params = new URLSearchParams({ material: "Porcelain / sintered stone", stone: brand.name });
  if (options.application) params.set("application", options.application);
  if (options.colour && colours.includes(options.colour)) params.set("colour", options.colour);
  const notes = [options.note, `Please confirm the current ${brand.name} range, colours, finishes, formats and regional availability.`].filter(Boolean);
  params.set("notes", notes.join(" "));
  return `/requirement-builder/?${params.toString()}`;
}

export function CosentinoBrandPage({ brand }: { brand: ArchitecturalBrand }) {
  const primaryEnquiry = enquiryHref(brand);
  return <main className="cos-brand-page">
    <JsonLd data={{ "@context": "https://schema.org", "@type": "CollectionPage", name: `${brand.name} architectural surfaces`, description: `${brand.summary} Product range and availability are confirmed on enquiry.`, url: `${siteUrl}${brand.href}` }} />

    <section className="cos-hero">
      <div className="cos-hero__media"><Image src={brand.image.src} alt={brand.image.alt} fill priority sizes="100vw" /></div>
      <div className="section-shell cos-hero__inner">
        <p className="cos-hero__eyebrow">Cosentino <span>/</span> {brand.category}</p>
        <h1>{brand.name}<em> surfaces for architecture and design.</em></h1>
        <p className="cos-hero__intro">{brand.summary}</p>
        <div className="cos-hero__actions">
          <Link className="cos-button" href={primaryEnquiry}>Request range &amp; availability <span aria-hidden="true">↗</span></Link>
          <Link className="cos-text-link" href="#directions">Explore directions <span aria-hidden="true">↓</span></Link>
        </div>
      </div>
      <p className="cos-hero__note">Brand reference for discovery · Range, colour, thickness and availability confirmed on enquiry</p>
    </section>

    <section className="cos-spaces" aria-labelledby="cos-spaces-title">
      <div className="section-shell">
        <div className="cos-section-head"><p className="eyebrow">Spaces</p><h2 id="cos-spaces-title">Made for <em>every space.</em></h2><p>Choose the application you have in mind. The team confirms the right collection, finish and format for the project.</p></div>
        <div className="cos-spaces__grid">{spaces.map((space) => <Link className="cos-space-card" key={space.name} href={enquiryHref(brand, { application: space.application, note: `Interested in ${brand.name} for ${space.name.toLowerCase()}.` })}>
          <Image src={space.image} alt={space.alt} fill sizes="(max-width: 760px) 100vw, 25vw" />
          <span className="cos-space-card__shade" aria-hidden="true" />
          <span className="cos-space-card__label">{space.name} <b aria-hidden="true">↗</b></span>
        </Link>)}</div>
      </div>
    </section>

    <BrandCataloguePanel brandSlug={brand.slug} brandName={brand.name} />

    <section className="cos-directions" id="directions" aria-labelledby="cos-directions-title">
      <div className="section-shell">
        <div className="cos-section-head"><p className="eyebrow">Current directions</p><h2 id="cos-directions-title">A closer look at <em>{brand.name}.</em></h2><p>Names published in Cosentino&apos;s public catalogue, shown here for discovery. Confirm the current range, specification and availability for your project.</p></div>
        <div className="cos-directions__grid">{(brand.directions ?? []).map((direction, index) => <Link className="cos-direction-card" key={direction.name} href={enquiryHref(brand, { note: `Please tell me about ${brand.name} ${direction.name}.` })}>
          <span className="cos-direction-card__index">0{index + 1}</span>
          <h3>{direction.name}</h3>
          <p>{direction.note}</p>
          <span className="cos-direction-card__cta">Ask about this direction <b aria-hidden="true">↗</b></span>
        </Link>)}</div>
        <p className="catalogue-disclosure">Collection names are references from the manufacturer&apos;s public catalogue. They do not imply Crystal Stones authorization, current stock, pricing or supply terms.</p>
      </div>
    </section>

    <section className="cos-colours" aria-labelledby="cos-colours-title">
      <div className="section-shell cos-colours__inner">
        <div><p className="eyebrow">Colour direction</p><h2 id="cos-colours-title">Start with a <em>tone.</em></h2><p>Colour families are indicative directions, not a stock or exact-colour guarantee. Open a requirement with the tone you prefer and the team will confirm current options.</p></div>
        <div className="cos-colours__grid">{colours.filter((colour) => colour !== "Any / recommend options").map((colour) => <Link className="cos-swatch" key={colour} href={enquiryHref(brand, { colour, note: `Looking for ${colour.toLowerCase()} ${brand.name} options.` })}>
          <span className="cos-swatch__chip" style={{ backgroundColor: swatchColours[colour] ?? "#d8d2c4" }} aria-hidden="true" />
          <span>{colour}</span>
        </Link>)}</div>
      </div>
    </section>

    <section className="cos-closing">
      <div className="section-shell cos-closing__inner">
        <p className="eyebrow">Project-led enquiry</p>
        <h2>Ready to see the <em>range?</em></h2>
        <p>Share the application, approximate size and colour direction. Crystal Stones confirms the current {brand.name} collection, technical documents and regional availability before you specify.</p>
        <Link className="cos-button cos-button--light" href={primaryEnquiry}>Start a {brand.name} requirement <span aria-hidden="true">↗</span></Link>
      </div>
    </section>
    <p className="catalogue-disclosure cos-disclosure">Brand names are used for identification and discovery. This page does not claim authorization, current stock, pricing or supply terms from the manufacturer.</p>
    <Link className="cos-quote-pill" href={primaryEnquiry}>Request a quote <span aria-hidden="true">↗</span></Link>
  </main>;
}
