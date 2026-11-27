import fs from "node:fs";
import path from "node:path";

/**
 * Raw-block / quarry references for natural stone only. Engineered surfaces
 * (porcelain, quartz, composite, ceramic) are pressed or manufactured into
 * slabs — they are not cut from natural blocks, so these entries deliberately
 * exclude them.
 *
 * Each natural category has a curated, honestly-labelled quarry photograph so
 * the section is always populated. AI generation is intentionally not used:
 * it requires paid image quota, which is currently disabled. The lookup is
 * centralised here so a generated or team-uploaded image can be swapped in
 * later without touching page code.
 */
export const naturalStoneCategories = ["marble", "granite", "quartzite", "onyx", "sandstone", "travertine-limestone"] as const;
export type NaturalStoneCategory = (typeof naturalStoneCategories)[number];

export function isNaturalStoneCategory(category: string): category is NaturalStoneCategory {
  return (naturalStoneCategories as readonly string[]).includes(category);
}

type RawBlockImage = { src: string; alt: string; caption: string };

const rawBlocks: Record<NaturalStoneCategory, RawBlockImage> = {
  marble: {
    src: "/images/catalogue/application-scenes/raw-block-marble.webp",
    alt: "Quarried white marble blocks stacked in the Carrara quarry, Italy",
    caption: "Quarry reference: cut marble blocks in the Carrara basin. Wikimedia Commons · User:Vmenkov · CC BY-SA 3.0. Not a photograph of the offered lot.",
  },
  granite: {
    src: "/images/catalogue/application-scenes/raw-block-granite.webp",
    alt: "Large quarried granite blocks stacked in a quarry face",
    caption: "Quarry reference: extracted granite blocks awaiting transport. Pexels stock photography. Not a photograph of the offered lot.",
  },
  quartzite: {
    src: "/images/catalogue/application-scenes/raw-block-quartzite.webp",
    alt: "Quartzite quarry face with a large exposed rock mass",
    caption: "Quarry reference: quartzite formation at the extraction face. Wikimedia Commons · James St. John · CC BY 2.0. Not a photograph of the offered lot.",
  },
  onyx: {
    src: "/images/catalogue/application-scenes/raw-block-onyx.webp",
    alt: "Banded onyx quarry face showing natural colour banding",
    caption: "Quarry reference: banded onyx at the extraction face. Pexels stock photography. Not a photograph of the offered lot.",
  },
  sandstone: {
    src: "/images/catalogue/application-scenes/raw-block-sandstone.webp",
    alt: "A large cut sandstone block standing at a quarry",
    caption: "Quarry reference: a cut sandstone block at the extraction site. Wikimedia Commons · Mick Garratt · CC BY-SA 2.0. Not a photograph of the offered lot.",
  },
  "travertine-limestone": {
    src: "/images/catalogue/application-scenes/raw-block-travertine.webp",
    alt: "A cut travertine block showing natural porous structure",
    caption: "Quarry reference: a cut travertine block with characteristic porosity. Wikimedia Commons · Ustill · CC BY-SA 2.0 DE. Not a photograph of the offered lot.",
  },
};

export function rawBlockImageFor(category: string): RawBlockImage | null {
  if (!isNaturalStoneCategory(category)) return null;
  // If a generated image has been produced with scripts/generate-raw-block.mjs
  // (requires paid image quota), prefer it automatically. Otherwise serve the
  // curated real quarry photograph above.
  const generated = path.join(process.cwd(), "public/images/catalogue/application-scenes", `ai-raw-block-${category}.webp`);
  if (fs.existsSync(generated)) {
    return {
      src: `/images/catalogue/application-scenes/ai-raw-block-${category}.webp`,
      alt: `AI-generated raw quarry-block illustration for ${category}`,
      caption: "AI-generated illustrative reference of a natural quarry block. Not a photograph of the offered lot; confirm current block photographs and quarry documents on enquiry.",
    };
  }
  return rawBlocks[category];
}
