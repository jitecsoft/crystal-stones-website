import type { Metadata } from "next";
import { ArchitecturalSurfacesPage } from "@/components/ArchitecturalSurfaces";

export const metadata: Metadata = {
  title: "Architectural Surface Brands",
  description: "Filter architectural surface brands by country, colour, thickness and slab size. Explore Neolith, Dekton, Laminam, Silestone and Stonelam references; confirm collection and availability for each project.",
  alternates: { canonical: "/shop/sintered-stone/" },
};

export default function Page() {
  return <ArchitecturalSurfacesPage />;
}
