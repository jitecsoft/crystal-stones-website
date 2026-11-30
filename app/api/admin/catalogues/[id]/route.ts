import { NextResponse, type NextRequest } from "next/server";
import { getMediaMember } from "@/lib/media/auth";
import { canReviewMedia } from "@/lib/media/domain";
import { parseCatalogueItems } from "@/lib/catalogue-items";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

/** Add current items to an already published catalogue without re-uploading the PDF. */
export async function PATCH(request: NextRequest, { params }: Props) {
  const member = await getMediaMember();
  if (!member) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  if (!canReviewMedia(member.role)) return NextResponse.json({ error: "Only editors can update catalogues." }, { status: 403 });

  const { id } = await params;
  const { data: catalogue, error: findError } = await member.supabase
    .from("brand_catalogues")
    .select("id,brand_slug,status")
    .eq("id", id).maybeSingle();
  if (findError) return NextResponse.json({ error: findError.message }, { status: 400 });
  if (!catalogue) return NextResponse.json({ error: "Catalogue not found." }, { status: 404 });
  if (catalogue.status !== "active") return NextResponse.json({ error: "Only the active catalogue can be updated." }, { status: 400 });

  const body = await request.json().catch(() => null);
  const items = parseCatalogueItems(String(body?.items ?? ""));
  if (!items.length) return NextResponse.json({ error: "Add at least one item, one per line." }, { status: 400 });

  // Repeated clicks (or a re-run of the extraction) must not create duplicate
  // cards. Keep one entry per slug and skip anything already on this catalogue.
  const unique = items.filter((item, index) => items.findIndex((other) => other.slug === item.slug) === index);
  const { data: existing, error: existingError } = await member.supabase
    .from("brand_catalogue_items")
    .select("slug")
    .eq("catalogue_id", id);
  if (existingError) return NextResponse.json({ error: existingError.message }, { status: 400 });
  const existingSlugs = new Set((existing ?? []).map((row) => row.slug));
  const fresh = unique.filter((item) => !existingSlugs.has(item.slug));
  const skipped = items.length - fresh.length;
  if (!fresh.length) {
    return NextResponse.json({ ok: true, items: 0, skipped, note: "All of these items are already on this catalogue." });
  }

  const { error } = await member.supabase.from("brand_catalogue_items").insert(fresh.map((item) => ({
    catalogue_id: id,
    brand_slug: catalogue.brand_slug,
    name: item.name,
    slug: item.slug,
    collection: item.collection,
    details: item.details,
    status: "current",
  })));
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, items: fresh.length, skipped });
}
