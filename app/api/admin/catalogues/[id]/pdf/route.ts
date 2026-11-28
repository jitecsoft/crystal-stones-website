import { NextResponse, type NextRequest } from "next/server";
import { getMediaMember } from "@/lib/media/auth";
import { canReviewMedia } from "@/lib/media/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const member = await getMediaMember();
  if (!member) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  if (!canReviewMedia(member.role)) return NextResponse.json({ error: "Only editors can open catalogues." }, { status: 403 });
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Invalid catalogue ID." }, { status: 400 });
  const { data: catalogue, error } = await member.supabase.from("brand_catalogues").select("pdf_path,brand_slug,version_label").eq("id", id).maybeSingle();
  if (error || !catalogue?.pdf_path) return NextResponse.json({ error: "Catalogue not found." }, { status: 404 });
  const { data: signed, error: signError } = await member.supabase.storage.from("brand-catalogues").createSignedUrl(catalogue.pdf_path, 3600);
  if (signError || !signed?.signedUrl) return NextResponse.json({ error: "Could not open the PDF." }, { status: 400 });
  return NextResponse.redirect(signed.signedUrl);
}
