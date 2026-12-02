import { NextResponse, type NextRequest } from "next/server";
import { getMediaMember } from "@/lib/media/auth";
import { canReviewMedia } from "@/lib/media/domain";
import { brandRowValues } from "@/lib/brands/merge";
import { brandPatchSchema } from "@/lib/brands/validate";

export const runtime = "nodejs";

type Body = { action?: unknown; [key: string]: unknown };

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const member = await getMediaMember();
  if (!member) return NextResponse.json({ error: "An active media team account is required." }, { status: 401 });
  if (!canReviewMedia(member.role)) return NextResponse.json({ error: "Only editors and administrators can change brands." }, { status: 403 });

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Invalid brand ID." }, { status: 400 });

  let body: Body;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }

  const action = typeof body.action === "string" ? body.action : "save";
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };

  if (action === "publish" || action === "unpublish") {
    patch.status = action === "publish" ? "published" : "draft";
  } else {
    const parsed = brandPatchSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Please check the brand fields." }, { status: 400 });
    Object.assign(patch, brandRowValues(parsed.data));
  }

  const { error } = await member.supabase.from("catalogue_brands").update(patch).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, status: patch.status ?? undefined });
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const member = await getMediaMember();
  if (!member) return NextResponse.json({ error: "An active media team account is required." }, { status: 401 });
  if (!canReviewMedia(member.role)) return NextResponse.json({ error: "Only editors and administrators can remove brands." }, { status: 403 });

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Invalid brand ID." }, { status: 400 });

  const { error } = await member.supabase.from("catalogue_brands").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
