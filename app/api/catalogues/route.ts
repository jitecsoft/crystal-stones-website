import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig, hasSupabaseConfig } from "@/lib/supabase/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const brand = request.nextUrl.searchParams.get("brand") ?? "";
  if (!hasSupabaseConfig() || !brand) return NextResponse.json({ catalogue: null, current: [], discontinued: [] });
  try {
    const { url, key } = getSupabaseConfig();
    const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const [catalogueResult, itemsResult] = await Promise.all([
      supabase.from("brand_catalogues")
        .select("id,brand_slug,version_label,notes,published_at,pdf_path")
        .eq("brand_slug", brand).eq("status", "active").order("published_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("brand_catalogue_items")
        .select("id,name,slug,collection,details,status")
        .eq("brand_slug", brand)
        .order("created_at", { ascending: false })
        .limit(200),
    ]);
    const catalogue = catalogueResult.data;
    const items = itemsResult.data ?? [];
    const publicUrl = catalogue?.pdf_path
      ? supabase.storage.from("brand-catalogues").getPublicUrl(catalogue.pdf_path).data.publicUrl
      : null;
    return NextResponse.json({
      catalogue: catalogue ? { ...catalogue, url: publicUrl } : null,
      current: items.filter((item) => item.status === "current"),
      discontinued: items.filter((item) => item.status === "discontinued"),
    }, { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } });
  } catch {
    return NextResponse.json({ catalogue: null, current: [], discontinued: [] });
  }
}
