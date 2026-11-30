import { NextResponse } from "next/server";
import { extractText, getDocumentProxy } from "unpdf";
import { getMediaMember } from "@/lib/media/auth";
import { canReviewMedia } from "@/lib/media/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

const stopWords = new Set([
  "collection", "collections", "catalogue", "contents", "index", "page", "pages",
  "general catalogue", "technical data", "available finishes", "all colours",
  "stone surfaces", "architectural surfaces", "natural stone", "for further information",
]);

function candidateLines(text: string) {
  const seen = new Set<string>();
  const lines: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim().replace(/\s+/g, " ");
    const lower = line.toLowerCase();
    const words = line.split(" ");
    if (line.length < 3 || line.length > 70 || words.length > 6) continue;
    if (!/[A-Za-z]/.test(line) || /^[^A-Za-z]*\d/.test(line)) continue;
    if (stopWords.has(lower) || /^(www\.|https?:|@|\(|–|-)/.test(line)) continue;
    if (!/[A-Z]/.test(line)) continue;
    if (seen.has(lower)) continue;
    seen.add(lower);
    lines.push(line);
    if (lines.length >= 120) break;
  }
  return lines;
}

/** Extract candidate item names from the uploaded PDF for editor review. */
export async function POST(_request: Request, { params }: Props) {
  const member = await getMediaMember();
  if (!member) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  if (!canReviewMedia(member.role)) return NextResponse.json({ error: "Only editors can extract catalogue items." }, { status: 403 });

  const { id } = await params;
  const { data: catalogue, error: findError } = await member.supabase
    .from("brand_catalogues")
    .select("id,pdf_path,status")
    .eq("id", id).maybeSingle();
  if (findError) return NextResponse.json({ error: findError.message }, { status: 400 });
  if (!catalogue) return NextResponse.json({ error: "Catalogue not found." }, { status: 404 });

  const { data: file, error: downloadError } = await member.supabase.storage
    .from("brand-catalogues").download(catalogue.pdf_path);
  if (downloadError || !file) return NextResponse.json({ error: `PDF could not be read: ${downloadError?.message ?? "not found"}` }, { status: 400 });

  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const pdf = await getDocumentProxy(bytes);
    if (pdf.numPages > 200) return NextResponse.json({ error: "This catalogue has over 200 pages; extraction is refused for safety." }, { status: 400 });
    const { totalPages, text } = await extractText(pdf, { mergePages: true });
    const candidates = candidateLines(String(text));
    return NextResponse.json({
      pages: totalPages,
      candidates,
      note: "Candidate lines extracted from the PDF text layer. Review and edit before adding — no line is published automatically. Image-only PDFs may return no candidates.",
    });
  } catch (cause) {
    return NextResponse.json({ error: cause instanceof Error ? cause.message : "PDF text extraction failed." }, { status: 500 });
  }
}
