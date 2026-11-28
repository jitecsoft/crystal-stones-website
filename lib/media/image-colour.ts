import sharp from "sharp";
import { categorySubfamilies, isValidSubfamily } from "@/lib/products/categories";

/**
 * Last-resort colour detection for a newly uploaded stone photo, used only
 * when the product has neither a chosen sub-family nor colour attributes.
 * Classifies the average tone of the image into a colour-family keyword and
 * maps it to a real sub-family of the product's category.
 */
export async function subfamilyForImage(buffer: Buffer, category: string): Promise<string | null> {
  const { data, info } = await sharp(buffer)
    .resize(64, 64, { fit: "cover" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let r = 0;
  let g = 0;
  let b = 0;
  for (let i = 0; i < data.length; i += info.channels) {
    r += data[i];
    g += data[i + 1];
    b += data[i + 2];
  }
  const pixels = (info.width ?? 64) * (info.height ?? 64);
  r /= pixels; g /= pixels; b /= pixels;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const brightness = (r + g + b) / 3;
  const saturation = max === 0 ? 0 : (max - min) / max;
  let keyword: string;
  if (brightness < 55) keyword = "black";
  else if (saturation < 0.13 && brightness > 165) keyword = "white";
  else if (saturation < 0.13) keyword = "grey";
  else if (g > r * 1.08 && g > b * 1.05) keyword = "green";
  else if (b > r * 1.1 && b > g * 1.04) keyword = "blue";
  else if (r > g * 1.12 && r > b * 1.18) keyword = "red";
  else if (r > 140 && g > 110 && b < g * 0.9) keyword = "beige";
  else keyword = "coloured";
  const list = (categorySubfamilies as Record<string, { slug: string; label: string }[]>)[category] ?? [];
  const match = list.find((sub) => sub.slug.includes(keyword) || sub.label.toLowerCase().includes(keyword));
  return match && isValidSubfamily(match.slug) ? match.slug : null;
}
