import { NextResponse } from "next/server";
import { getPublishedBrands } from "@/lib/brands/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Published brands for the navigation. The menus are rendered from the brands
 * compiled into the site, then refreshed from here so a brand added in the
 * admin appears without a redeploy.
 */
export async function GET() {
  const brands = await getPublishedBrands();
  return NextResponse.json({
    brands: brands.map((brand) => ({
      slug: brand.slug,
      name: brand.name,
      href: brand.href,
      producer: brand.producer,
      category: brand.category,
      group: brand.group,
      summary: brand.summary,
      applications: brand.applications,
      image: brand.image,
      sourceChecked: brand.sourceChecked
    }))
  });
}
