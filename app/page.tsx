import "@/app/styles/home.css";
import type { Metadata } from "next";
import { HomePage } from "@/components/HomePage";
import { JsonLd } from "@/components/JsonLd";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Techlam & Imported Natural Marble",
  description: "Discover Techlam architectural surfaces, imported natural marble and a wider collection of architectural materials for your project.",
  alternates: { canonical: "/" },
};

const base = siteUrl.replace(/\/$/, "");

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${base}/#organization`,
      name: "Crystal Stones",
      url: base,
      foundingDate: "1991",
      email: "info@crystalstones.co.in",
      telephone: "+91 70931 11580",
      address: {
        "@type": "PostalAddress",
        streetAddress: "Sabri Mills, Ambala Road",
        addressLocality: "Saharanpur",
        addressRegion: "Uttar Pradesh",
        postalCode: "247001",
        addressCountry: "IN",
      },
      sameAs: [
        "https://www.instagram.com/stones.crystal/",
        "https://wa.me/917093111580",
      ],
      contactPoint: [{
        "@type": "ContactPoint",
        telephone: "+91 70931 11580",
        email: "info@crystalstones.co.in",
        contactType: "customer service",
        areaServed: ["India"],
        availableLanguage: ["English"],
      }],
    },
    {
      "@type": "WebSite",
      "@id": `${base}/#website`,
      url: base,
      name: "Crystal Stones",
      inLanguage: "en",
      publisher: { "@id": `${base}/#organization` },
    },
    {
      "@type": "WebPage",
      "@id": `${base}/#webpage`,
      url: base,
      name: "Crystal Stones | Natural Stone & Architectural Surfaces",
      description: "Explore Techlam architectural surfaces, imported natural marble and a wider collection of architectural materials for your project.",
      isPartOf: { "@id": `${base}/#website` },
      about: { "@id": `${base}/#organization` },
    },
    {
      "@type": "CollectionPage",
      "@id": `${base}/#material-library`,
      url: `${base}/all-materials/`,
      name: "Crystal Stones material library",
      isPartOf: { "@id": `${base}/#website` },
      mainEntity: { "@id": `${base}/#material-list` },
    },
    {
      "@type": "ItemList",
      "@id": `${base}/#material-list`,
      name: "Natural stone and architectural surface families",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Imported marble", url: `${base}/marble/` },
        { "@type": "ListItem", position: 2, name: "Indian marble", url: `${base}/marble/indian/` },
        { "@type": "ListItem", position: 3, name: "Granite", url: `${base}/granite/` },
        { "@type": "ListItem", position: 4, name: "Onyx", url: `${base}/onyx/` },
        { "@type": "ListItem", position: 5, name: "Travertine", url: `${base}/travertine/` },
        { "@type": "ListItem", position: 6, name: "Architectural surfaces", url: `${base}/shop/sintered-stone/` },
      ],
    },
    {
      "@type": "Service",
      "@id": `${base}/#sourcing-service`,
      name: "Stone sourcing and project requirement support",
      serviceType: "Natural stone and architectural surface sourcing",
      provider: { "@id": `${base}/#organization` },
      areaServed: ["India", "International"],
      url: `${base}/requirement-builder/`,
      description: "Share an application, approximate area and material direction; the team confirms lot identity, origin, technical suitability and availability before specification.",
    },
  ],
};

export default function Page() {
  return <><JsonLd data={structuredData} /><HomePage /></>;
}
