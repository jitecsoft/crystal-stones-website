import { NextResponse, type NextRequest } from "next/server";
import sharp from "sharp";
import { getMediaMember } from "@/lib/media/auth";
import { canReviewMedia } from "@/lib/media/domain";
import { aiConfigured, aiFill, gatherWebContext } from "@/lib/ai/ai-fill";

export const runtime = "nodejs";

type Body = {
  assetId?: string;
  imageUrl?: string;
  name?: string;
  description?: string;
  hint?: string;
  mode?: "media" | "product";
};

/** The model only needs a screen-sized copy. A 10 MB phone photo sent as
 *  base64 is slow from the browser, can be refused by the hosting proxy and
 *  adds nothing to the description, so every image is shrunk here first. */
const AI_IMAGE_EDGE = 1280;
const INPUT_BUDGET_BYTES = 20_000_000;

async function shrinkForAi(buffer: Buffer): Promise<string | null> {
  if (!buffer.length || buffer.length > INPUT_BUDGET_BYTES) return null;
  try {
    const output = await sharp(buffer, { failOn: "none", limitInputPixels: 80_000_000 })
      .rotate()
      .resize({ width: AI_IMAGE_EDGE, height: AI_IMAGE_EDGE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    return `data:image/webp;base64,${output.toString("base64")}`;
  } catch {
    return null;
  }
}

async function toDataUrl(url: string) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) return null;
    return await shrinkForAi(Buffer.from(await response.arrayBuffer()));
  } catch {
    return null;
  }
}

/** Keep the whole request inside a window the admin screen can wait for. */
function withDeadline<T>(work: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("The assistant did not answer in time. This is usually a slow link between the hosting server and the AI provider — try again in a moment.")), ms);
    work.then(
      (value) => { clearTimeout(timer); resolve(value); },
      (cause) => { clearTimeout(timer); reject(cause); }
    );
  });
}

export async function POST(request: NextRequest) {
  const member = await getMediaMember();
  if (!member) return NextResponse.json({ error: "An active media team account is required." }, { status: 401 });
  if (!canReviewMedia(member.role)) return NextResponse.json({ error: "Only editors and administrators can use AI fill." }, { status: 403 });
  if (!aiConfigured()) {
    return NextResponse.json({
      error: "The AI assistant is not switched on for this site yet. Ask your developer to enable it."
    }, { status: 503 });
  }

  let body: Body;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
  const name = (body.name ?? "").trim().slice(0, 180);
  const description = (body.description ?? "").trim().slice(0, 2000);
  const hint = (body.hint ?? "").trim().slice(0, 600);
  const mode = body.mode === "product" ? "product" : "media";
  if (!body.assetId && !body.imageUrl && !name && !hint) {
    return NextResponse.json({ error: "Give an image, a name or a short description so the assistant has something to work from." }, { status: 400 });
  }

  let imageDataUrl: string | null = null;
  if (body.assetId && /^[0-9a-f-]{36}$/i.test(body.assetId)) {
    const { data: asset } = await member.supabase
      .from("media_assets")
      .select("id,original_path,original_mime")
      .eq("id", body.assetId)
      .maybeSingle();
    if (asset?.original_path) {
      const { data: file, error } = await member.supabase.storage.from("crystal-stones-private").download(asset.original_path);
      if (!error && file) imageDataUrl = await shrinkForAi(Buffer.from(await file.arrayBuffer()));
    }
  } else if (body.imageUrl && /^https?:\/\//i.test(body.imageUrl)) {
    imageDataUrl = await toDataUrl(body.imageUrl);
  } else if (body.imageUrl && /^data:image\/(jpeg|png|webp|avif);base64,/i.test(body.imageUrl)) {
    // Copy of a client-selected file (bulk upload fill). The browser already
    // sends a reduced copy, but shrink again so older cached pages stay small.
    if (body.imageUrl.length <= 20_000_000) {
      const comma = body.imageUrl.indexOf(",");
      imageDataUrl = await shrinkForAi(Buffer.from(body.imageUrl.slice(comma + 1), "base64"));
    }
  }

  const query = [name, hint].filter(Boolean).join(" ").trim();
  const context = query ? await gatherWebContext(query) : { text: "", sources: [] };

  try {
    const result = await withDeadline(aiFill({
      imageDataUrl,
      name: name || undefined,
      description: description || undefined,
      hint: hint || undefined,
      contextText: context.text,
      sources: context.sources,
      mode
    }), 25_000);
    return NextResponse.json(result);
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "The assistant could not complete the request.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
