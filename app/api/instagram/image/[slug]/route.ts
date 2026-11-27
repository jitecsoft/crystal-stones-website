import fs, { promises as fsp } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { NextResponse, type NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Post = { slug: string; source: string };

function findPost(slug: string): Post | null {
  const posts = JSON.parse(fs.readFileSync(path.join(process.cwd(), "marketing/instagram/posts.json"), "utf8")) as Post[];
  return posts.find((post) => post.slug === slug) ?? null;
}

export async function GET(_request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const post = findPost(slug);
  if (!post?.source.startsWith("/images/")) return NextResponse.json({ error: "Unknown Instagram post." }, { status: 404 });
  const publicRoot = path.resolve(process.cwd(), "public");
  const source = path.resolve(publicRoot, post.source.replace(/^\//, ""));
  if (!source.startsWith(`${publicRoot}${path.sep}`)) return NextResponse.json({ error: "Invalid image path." }, { status: 400 });
  try {
    const jpeg = await sharp(await fsp.readFile(source))
      .resize(1080, 1350, { fit: "cover", position: "attention" })
      .jpeg({ quality: 90, mozjpeg: true })
      .toBuffer();
    return new Response(new Uint8Array(jpeg), {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=86400",
        "Content-Length": String(jpeg.length),
      },
    });
  } catch {
    return NextResponse.json({ error: "Image could not be prepared." }, { status: 500 });
  }
}
