import { NextResponse, type NextRequest } from "next/server";
import { getMediaMember } from "@/lib/media/auth";
import { canReviewMedia } from "@/lib/media/domain";
import { getArchitecturalBrand, brandCollectionSlug } from "@/lib/architectural-brands";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const MAX_PDF = 25 * 1024 * 1024;

function parseItems(text: string) {
  return text.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
    const [main, ...extra] = line.split("|");
    const parts = main.split(/\s+[—–-]\s+/);
    const collection = parts.length > 1 ? parts[0].trim() : "";
    const name = (parts.length > 1 ? parts.slice(1).join(" ") : parts[0]).trim();
    return {
      name,
      collection,
      slug: brandCollectionSlug(name),
      details: extra.length ? { note: extra.join("|").trim() } : {},
    };
  }).filter((item) => item.name);
}

export async function GET() {
  const member = await getMediaMember();
  if (!member) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const { data, error } = await member.supabase
    .from("brand_catalogues")
    .select("id,brand_slug,version_label,notes,status,published_at,pdf_path")
    .order("published_at", { ascending: false })
    .limit(40);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ catalogues: data ?? [] });
}

export async function POST(request: NextRequest) {
  const member = await getMediaMember();
  if (!member) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  if (!canReviewMedia(member.role)) return NextResponse.json({ error: "Only editors can upload catalogues." }, { status: 403 });

  const form = await request.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Invalid upload." }, { status: 400 });
  const brandSlug = String(form.get("brandSlug") || "");
  const versionLabel = String(form.get("versionLabel") || "").trim().slice(0, 120);
  const notes = String(form.get("notes") || "").trim().slice(0, 2000);
  const file = form.get("pdf");
  const brand = getArchitecturalBrand(brandSlug);
  if (!brand) return NextResponse.json({ error: "Choose a known brand." }, { status: 400 });
  if (!versionLabel) return NextResponse.json({ error: "Add a version label, e.g. 2027 general catalogue." }, { status: 400 });
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a PDF file." }, { status: 400 });
  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) return NextResponse.json({ error: "Only PDF catalogues are accepted." }, { status: 400 });
  if (file.size > MAX_PDF) return NextResponse.json({ error: "The PDF is larger than 25 MB." }, { status: 400 });

  const items = parseItems(String(form.get("items") || ""));
  const id = crypto.randomUUID();
  const pdfPath = `${brandSlug}/${id}.pdf`;

  try {
    // Archive the previous active catalogue and its items before publishing
    // the new one. Nothing is deleted — old items remain as discontinued.
    const { error: archiveError } = await member.supabase.rpc("archive_brand_catalogue", { p_brand_slug: brandSlug });
    if (archiveError) return NextResponse.json({ error: `Could not archive the previous catalogue: ${archiveError.message}` }, { status: 400 });

    const { error: uploadError } = await member.supabase.storage.from("brand-catalogues").upload(pdfPath, await file.arrayBuffer(), { contentType: "application/pdf", upsert: false });
    if (uploadError) return NextResponse.json({ error: `PDF could not be stored: ${uploadError.message}` }, { status: 400 });

    const { error: catalogueError } = await member.supabase.from("brand_catalogues").insert({
      id, brand_slug: brandSlug, version_label: versionLabel, notes, pdf_path: pdfPath,
      status: "active", published_at: new Date().toISOString(), created_by: member.userId,
    });
    if (catalogueError) return NextResponse.json({ error: `Catalogue record failed: ${catalogueError.message}` }, { status: 400 });

    if (items.length) {
      const { error: itemsError } = await member.supabase.from("brand_catalogue_items").insert(items.map((item) => ({
        catalogue_id: id, brand_slug: brandSlug, name: item.name, slug: item.slug,
        collection: item.collection, details: item.details, status: "current",
      })));
      if (itemsError) return NextResponse.json({ error: `PDF published but items failed: ${itemsError.message}` }, { status: 400 });
    }
    return NextResponse.json({ ok: true, id, items: items.length });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Catalogue upload failed." }, { status: 500 });
  }
}
