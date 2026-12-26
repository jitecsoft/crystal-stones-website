import "@/app/styles/families.css";
import type { Metadata } from "next";
import { FamilyLanding, type FamilyLandingConfig } from "@/components/FamilyLanding";

export const metadata: Metadata = {
  title: "Indian Marble",
  description: "Explore Indian marble directions and published entries from the Crystal Stones team. Confirm quarry, stone family, finish, current lot and availability on enquiry.",
  alternates: { canonical: "/marble/indian/" },
};

const config: FamilyLandingConfig = {
  family: "Indian marble",
  shortName: "Indian marble",
  eyebrow: "Marble · Indian category",
  title: <>Indian marble, <em>considered by project.</em></>,
  intro: "A dedicated space for marble offered from India. Regional names and appearances vary, so we present published entries with their photographs and leave quarry, lithology and lot confirmation to the enquiry stage.",
  heroImage: "/images/catalogue/stone-reference/indian-marble.webp",
  heroAlt: "Salumbar Pink marble sample from Rajasthan; reference photograph, not current Crystal Stones stock",
  heroCaption: "Salumbar Pink marble sample from Rajasthan · Reference photograph; not current stock",
  facts: [
    { label: "Category", value: "Indian marble" },
    { label: "Selection", value: "Colour, pattern and finish" },
    { label: "Best for", value: "Floors, walls, countertops" },
    { label: "Confirmed", value: "Quarry, lot and availability" },
  ],
  headline: "Selected Indian marble references.",
  sectionCopy: "Published team entries appear here with their photographs. A regional name alone does not establish origin or stone family; confirm the offered slab before specification.",
  notes: [
    { number: "01", title: "Confirm the quarry", copy: "Indian marble names can cover more than one quarry basin. Ask for quarry documents for the actual block or slab being offered." },
    { number: "02", title: "Check the stone family", copy: "Some materials sold as marble are geologically limestone or another stone. Confirm the classification from supplier documents before technical specification." },
    { number: "03", title: "Review the slab", copy: "Colour, veining and movement vary between blocks. Request current slab photographs and the block sequence for the quantity required." },
  ],
  applications: [
    { label: "Floors & walls", value: "Flooring" },
    { label: "Kitchen countertops", value: "Kitchen countertop" },
    { label: "Bathroom vanities", value: "Bathroom / vanity" },
    { label: "Feature panels", value: "Wall cladding" },
  ],
  quoteHref: `/requirement-builder/?${new URLSearchParams({ material: "Indian marble" }).toString()}`,
  related: [
    { href: "/marble/", label: "Imported marble" },
    { href: "/marble/origin/italy/", label: "Italian marble" },
    { href: "/all-materials/", label: "All materials" },
  ],
};

export default function IndianMarblePage() {
  return <FamilyLanding config={config} />;
}
