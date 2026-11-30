/**
 * Browser-side preparation for large photographs.
 *
 * Phone and camera files are often 10–30 MB and several thousand pixels wide.
 * Uploading them whole can hit the hosting request limit and makes server-side
 * WebP generation slow or memory-hungry. Anything above 8 MB is decoded,
 * resized to a sensible long edge and re-encoded as WebP before it leaves the
 * browser. Smaller files are sent untouched.
 */
const DOWNSCALE_ABOVE_BYTES = 8 * 1024 * 1024;
const MAX_LONG_EDGE = 3600;

type Decoded = {
  width: number;
  height: number;
  draw: (context: CanvasRenderingContext2D, width: number, height: number) => void;
  close?: () => void;
};

async function decode(file: File): Promise<Decoded> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (context, width, height) => context.drawImage(bitmap, 0, 0, width, height),
        close: () => bitmap.close(),
      };
    } catch {
      // Fall through to the <img> decoder below (older Safari, some AVIF files).
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return {
      width: image.naturalWidth,
      height: image.naturalHeight,
      draw: (context, width, height) => context.drawImage(image, 0, 0, width, height),
      close: () => URL.revokeObjectURL(url),
    };
  } catch (cause) {
    URL.revokeObjectURL(url);
    throw cause;
  }
}

export async function prepareImageForUpload(file: File): Promise<File> {
  if (typeof document === "undefined" || !file.type.startsWith("image/")) return file;
  if (file.size <= DOWNSCALE_ABOVE_BYTES) return file;

  let source: Decoded | null = null;
  try {
    source = await decode(file);
    const scale = Math.min(1, MAX_LONG_EDGE / Math.max(source.width, source.height));
    const width = Math.max(1, Math.round(source.width * scale));
    const height = Math.max(1, Math.round(source.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    source.draw(context, width, height);
    source.close?.();
    source = null;

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.9));
    if (!blob || blob.size >= file.size) return file;
    // Some browsers ignore the requested WebP type and return PNG. Keep the
    // real type so the server's content-type check still passes.
    const type = blob.type || "image/webp";
    const extension = type === "image/png" ? "png" : type === "image/jpeg" ? "jpg" : "webp";
    const name = `${file.name.replace(/\.[^.]+$/, "")}.${extension}`;
    return new File([blob], name, { type, lastModified: file.lastModified });
  } catch {
    return file;
  } finally {
    source?.close?.();
  }
}
