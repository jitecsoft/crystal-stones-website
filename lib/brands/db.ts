import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig, hasSupabaseConfig } from "@/lib/supabase/config";
import type { ArchitecturalBrand } from "@/lib/architectural-brands";
import { mergeBrands, publishedBrands, type BrandImage, type BrandRow } from "./merge";

/**
 * Server-side reads for team-managed architectural surface brands.
 *
 * Rows live in `catalogue_brands` and are read with the publishable key, so
 * row-level security only exposes published brands on the public site. Every
 * read falls back to the brands defined in code, which keeps the site correct
 * before the table exists and if Supabase is unreachable.
 */

const brandColumns = "id,slug,name,producer,group_slug,category,summary,applications,status,sort_order";

function publicClient() {
  const { url, key } = getSupabaseConfig();
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/**
 * Brand rows. Pass the signed-in team member's client to include drafts; the
 * default public client only ever returns published brands.
 */
export async function listBrandRows(client?: SupabaseClient): Promise<BrandRow[]> {
  if (!hasSupabaseConfig()) return [];
  try {
    const { data } = await (client ?? publicClient())
      .from("catalogue_brands")
      .select(brandColumns)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });
    return ((data ?? []) as BrandRow[]).map((row) => ({ ...row, applications: row.applications ?? [] }));
  } catch {
    return [];
  }
}

/** One published photo per brand, tagged `brand` in the Image Library. */
async function brandImages(): Promise<Record<string, BrandImage>> {
  if (!hasSupabaseConfig()) return {};
  try {
    const supabase = publicClient();
    const { data } = await supabase
      .from("published_media")
      .select("entity_slug,public_path,alt_text,title")
      .eq("content_type", "brand")
      .eq("variant", "detail")
      .order("position", { ascending: true });
    const images: Record<string, BrandImage> = {};
    for (const row of data ?? []) {
      if (!row.entity_slug || images[row.entity_slug]) continue;
      images[row.entity_slug] = {
        src: supabase.storage.from("crystal-stones-published").getPublicUrl(row.public_path).data.publicUrl,
        alt: row.alt_text || row.title || ""
      };
    }
    return images;
  } catch {
    return {};
  }
}

/** Brands shown on the public site: built-in list with published rows applied. */
export async function getPublishedBrands(): Promise<ArchitecturalBrand[]> {
  const [rows, images] = await Promise.all([listBrandRows(), brandImages()]);
  return publishedBrands(rows, images);
}

/** Every brand, drafts included, for the admin and the catalogue uploader. */
export async function getBrandsForAdmin(client: SupabaseClient): Promise<{ rows: BrandRow[]; brands: ArchitecturalBrand[] }> {
  const [rows, images] = await Promise.all([listBrandRows(client), brandImages()]);
  return { rows, brands: mergeBrands(rows, images) };
}
