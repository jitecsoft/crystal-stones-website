import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig, hasSupabaseConfig } from "@/lib/supabase/config";
import { subfamiliesForCategory } from "@/lib/products/categories";

/**
 * Published photos associated with a stone *category* (content type "family",
 * e.g. every photo tagged simply "Granite"). Read with the publishable key so
 * row-level security only ever exposes published images on the public site.
 */

export type PublishedCategoryImage = {
  id: string;
  url: string;
  alt: string;
  caption: string;
  attribution: string;
  width: number;
  height: number;
};

export async function getPublishedCategoryMedia(category: string, limit = 12): Promise<PublishedCategoryImage[]> {
  if (!hasSupabaseConfig()) return [];
  try {
    const { url, key } = getSupabaseConfig();
    const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data } = await supabase
      .from("published_media")
      .select("id,title,alt_text,caption,attribution,public_path,width,height,position")
      .eq("content_type", "family")
      .eq("entity_slug", category)
      .eq("variant", "detail")
      .order("position", { ascending: true })
      .limit(limit);
    return (data ?? []).map((item) => ({
      id: item.id,
      url: supabase.storage.from("crystal-stones-published").getPublicUrl(item.public_path).data.publicUrl,
      alt: item.alt_text || item.title || "",
      caption: item.caption || "",
      attribution: item.attribution || "",
      width: item.width,
      height: item.height
    }));
  } catch {
    return [];
  }
}

/**
 * A team photo published at category level whose title matches a catalogue
 * product name becomes that product's cover automatically. This keeps a single
 * published photo useful in both the category strip and the product page
 * without requiring a second upload or a database migration.
 */
export async function getPublishedTeamPhotoForProduct(name: string, category: string, slug?: string): Promise<PublishedCategoryImage | null> {
  if (!hasSupabaseConfig()) return null;
  const normalise = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  try {
    const { url, key } = getSupabaseConfig();
    const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    // A team photo may have been tagged to the category, one of its colour
    // families, or the material/product itself. Match the title exactly so a
    // photo of a different stone is never borrowed.
    const slugs = [category, ...subfamiliesForCategory(category).map((sub) => sub.slug), ...(slug ? [slug] : [])];
    const { data } = await supabase
      .from("published_media")
      .select("id,title,alt_text,caption,attribution,public_path,width,height,position,content_type,entity_slug")
      .in("content_type", ["family", "subfamily", "material", "product"])
      .in("entity_slug", slugs)
      .eq("variant", "detail")
      .order("position", { ascending: true })
      .limit(96);
    const wanted = normalise(name);
    const match = (data ?? []).find((item) => normalise(item.title) === wanted);
    if (!match?.public_path) return null;
    return {
      id: match.id,
      url: supabase.storage.from("crystal-stones-published").getPublicUrl(match.public_path).data.publicUrl,
      alt: match.alt_text || match.title || "",
      caption: match.caption || "",
      attribution: match.attribution || "",
      width: match.width,
      height: match.height,
    };
  } catch {
    return null;
  }
}

export type PublishedRawBlock = { id: string; url: string; alt: string; caption: string; attribution: string };

/** Published raw-block photograph for a product, uploaded from the admin. */
export async function getPublishedRawBlock(slug: string): Promise<PublishedRawBlock | null> {
  if (!hasSupabaseConfig()) return null;
  try {
    const { url, key } = getSupabaseConfig();
    const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data } = await supabase
      .from("published_media")
      .select("id,alt_text,caption,attribution,public_path")
      .eq("content_type", "application")
      .eq("entity_slug", slug)
      .eq("placement", "raw_block")
      .eq("variant", "detail")
      .order("position", { ascending: true })
      .limit(1);
    const row = data?.[0];
    if (!row?.public_path) return null;
    return {
      id: row.id,
      url: supabase.storage.from("crystal-stones-published").getPublicUrl(row.public_path).data.publicUrl,
      alt: row.alt_text || "Raw quarry block",
      caption: row.caption || "",
      attribution: row.attribution || "",
    };
  } catch {
    return null;
  }
}

export type PublishedCategoryPhotos = {
  general: PublishedCategoryImage[];
  groups: { slug: string; label: string; images: PublishedCategoryImage[] }[];
};

/**
 * Every published photo for a stone category: photos tagged with the category
 * itself plus photos tagged with one of its colour-family sub-categories.
 */
export async function getPublishedCategoryPhotos(category: string): Promise<PublishedCategoryPhotos> {
  if (!hasSupabaseConfig()) return { general: [], groups: [] };
  try {
    const { url, key } = getSupabaseConfig();
    const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data } = await supabase
      .from("published_media")
      .select("id,title,alt_text,caption,attribution,public_path,width,height,position,entity_slug")
      .eq("content_type", "subfamily")
      .like("entity_slug", `${category}-%`)
      .eq("variant", "detail")
      .order("position", { ascending: true })
      .limit(48);
    const toImage = (item: Record<string, unknown>) => ({
      id: item.id as string,
      url: supabase.storage.from("crystal-stones-published").getPublicUrl(item.public_path as string).data.publicUrl,
      alt: (item.alt_text as string) || (item.title as string) || "",
      caption: (item.caption as string) || "",
      attribution: (item.attribution as string) || "",
      width: item.width as number,
      height: item.height as number
    });
    const subfamilyImages = (data ?? []).map((item) => ({ slug: item.entity_slug as string, image: toImage(item) }));
    const [general, groupDefs] = await Promise.all([
      getPublishedCategoryMedia(category),
      Promise.resolve(subfamiliesForCategory(category))
    ]);
    return {
      general,
      groups: groupDefs
        .map((sub) => ({ slug: sub.slug, label: sub.label, images: subfamilyImages.filter((row) => row.slug === sub.slug).map((row) => row.image) }))
        .filter((group) => group.images.length > 0)
    };
  } catch {
    return { general: [], groups: [] };
  }
}
