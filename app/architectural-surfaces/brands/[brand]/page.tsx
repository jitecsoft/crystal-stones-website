import "@/app/styles/surfaces.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArchitecturalBrandPage } from "@/components/ArchitecturalSurfaces";
import { CosentinoBrandPage } from "@/components/CosentinoBrandPage";
import { architecturalBrands } from "@/lib/architectural-brands";
import { getPublishedBrands } from "@/lib/brands/db";

type Props = { params: Promise<{ brand: string }> };

// New brands are rendered on demand and refreshed every minute, so a brand
// published in the admin has a page without a redeploy.
export const revalidate = 60;

export function generateStaticParams() {
  return architecturalBrands.filter((brand) => brand.slug !== "neolith").map((brand) => ({ brand: brand.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { brand: slug } = await params;
  const brands = await getPublishedBrands();
  const brand = brands.find((item) => item.slug === slug);
  if (!brand || brand.slug === "neolith") return {};
  return {
    title: `${brand.name} Architectural Surfaces`,
    description: `${brand.summary} Ask for current range information, product-specific details and availability for your project.`,
    alternates: { canonical: brand.href },
    openGraph: { title: `${brand.name} Architectural Surfaces`, description: brand.summary },
  };
}

export default async function BrandPage({ params }: Props) {
  const { brand: slug } = await params;
  const brands = await getPublishedBrands();
  const brand = brands.find((item) => item.slug === slug);
  if (!brand || brand.slug === "neolith") notFound();
  if (["dekton", "silestone"].includes(brand.slug)) return <CosentinoBrandPage brand={brand} />;
  return <ArchitecturalBrandPage brand={brand} />;
}
