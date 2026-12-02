import { NextResponse, type NextRequest } from "next/server";
import { getMediaMember } from "@/lib/media/auth";
import { canReviewMedia } from "@/lib/media/domain";
import { brandSlug } from "@/lib/architectural-brands";
import { brandRowValues } from "@/lib/brands/merge";
import { brandSaveSchema } from "@/lib/brands/validate";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const member = await getMediaMember();
  if (!member) return NextResponse.json({ error: "An active media team account is required." }, { status: 401 });
  if (!canReviewMedia(member.role)) return NextResponse.json({ error: "Only editors and administrators can add brands." }, { status: 403 });

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
  const parsed = brandSaveSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Please check the brand fields." }, { status: 400 });

  const values = parsed.data;
  const slug = brandSlug(values.name);
  if (!slug) return NextResponse.json({ error: "Please use letters or numbers in the brand name." }, { status: 400 });

  const { data: created, error } = await member.supabase
    .from("catalogue_brands")
    .insert({ ...brandRowValues(values), slug, created_by: member.userId })
    .select("id,slug")
    .single();

  if (error) {
    if (error.code === "23505") return NextResponse.json({ error: "A brand with this name already exists." }, { status: 409 });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, id: created.id, slug: created.slug });
}
