import "@/app/styles/surfaces.css";
import type { Metadata } from "next";
import { ArchitecturalSurfacesPage } from "@/components/ArchitecturalSurfaces";
import { getPublishedBrands } from "@/lib/brands/db";

export const metadata: Metadata = {
  title: "Architectural Surface Brands",
  description: "Filter architectural surface brands by country, colour, thickness and slab size. Explore Neolith, Dekton, Laminam, Silestone and Stonelam references; confirm collection and availability for each project.",
  alternates: { canonical: "/shop/sintered-stone/" },
};

// Brands added in the admin appear without a redeploy; a minute of caching
// keeps the page fast.
export const revalidate = 60;

export default async function Page() {
  const brands = await getPublishedBrands();
  return <ArchitecturalSurfacesPage brands={brands} />;
}
