export type Material = {
  slug: string;
  name: string;
  family: string;
  colour: string;
  finish: string[];
  applications: string[];
  summary: string;
  image: string;
  /** Illustrative interior showing the material family applied in a space — not the specific stone. */
  applicationImage?: {
    src: string;
    alt: string;
  };
  illustrative: boolean;
};

export const materials: Material[] = [
  {
    slug: "calacatta-style-marble",
    name: "Calacatta-style marble",
    family: "Marble",
    colour: "White",
    finish: ["Polished", "Honed"],
    applications: ["Flooring", "Feature walls", "Vanities"],
    summary: "A bright, expressive marble look for statement interiors. Confirm exact stone identity and lot availability before specification.",
    image: "/images/catalogue/stone-reference/calacatta-gold.webp",
    applicationImage: {
      src: "/images/catalogue/imported-marble/marble-feature-hero.webp",
      alt: "Calacatta Gold marble slab in a warehouse; reference photograph, not current Crystal Stones stock"
    },
    illustrative: true
  },
  {
    slug: "silver-grey-granite",
    name: "Silver-grey granite",
    family: "Granite",
    colour: "Grey",
    finish: ["Polished", "Honed", "Flamed"],
    applications: ["Flooring", "Countertops", "Exterior"],
    summary: "A versatile grey-toned granite reference for residential and commercial applications.",
    image: "/images/catalogue/stone-reference/silver-grey-granite.webp",
    applicationImage: {
      src: "/images/neolith-interior.webp",
      alt: "Azul Platino granite sample; reference photograph, not current Crystal Stones stock"
    },
    illustrative: true
  },
  {
    slug: "warm-travertine",
    name: "Warm travertine",
    family: "Travertine / limestone",
    colour: "Beige",
    finish: ["Honed", "Brushed"],
    applications: ["Flooring", "Wall cladding", "Bathrooms"],
    summary: "Warm, layered natural texture for calm interiors and architectural detailing.",
    image: "/images/catalogue/stone-reference/warm-travertine.webp",
    applicationImage: {
      src: "/images/home-hero.webp",
      alt: "Travertino Etrusco stone surface; reference photograph, not current Crystal Stones stock"
    },
    illustrative: true
  },
  {
    slug: "dramatic-quartzite",
    name: "Dramatic quartzite",
    family: "Quartzite",
    colour: "Green / blue",
    finish: ["Polished", "Honed"],
    applications: ["Countertops", "Feature walls", "Furniture"],
    summary: "A dramatic stone direction for feature surfaces; confirm technical suitability for the intended use.",
    image: "/images/catalogue/stone-reference/dramatic-quartzite.webp",
    applicationImage: {
      src: "/images/catalogue/interiors/interior-blue-kitchen.webp",
      alt: "Renoir Blue quartzite surface; reference photograph, not current Crystal Stones stock"
    },
    illustrative: true
  },
  {
    slug: "dark-granite",
    name: "Dark granite",
    family: "Granite",
    colour: "Black",
    finish: ["Polished", "Flamed", "Leathered"],
    applications: ["Countertops", "Flooring", "Exterior"],
    summary: "A dark-toned granite reference for bold, durable-looking surface schemes.",
    image: "/images/catalogue/stone-reference/dark-granite.webp",
    applicationImage: {
      src: "/images/neolith-interior.webp",
      alt: "Absolute Black Zimbabwe commercial granite (dolerite) sample; reference photograph, not current Crystal Stones stock"
    },
    illustrative: true
  },
  {
    slug: "amber-onyx",
    name: "Amber onyx",
    family: "Onyx",
    colour: "Amber / orange",
    finish: ["Polished", "Honed"],
    applications: ["Feature walls", "Backlit panels", "Vanities"],
    summary: "A translucent, patterned onyx direction for expressive feature surfaces. Backlighting, slab condition and reinforcement need project-specific review.",
    image: "/images/catalogue/stone-reference/amber-onyx.webp",
    applicationImage: {
      src: "/images/catalogue/interiors/interior-backlit-bar.webp",
      alt: "Banded warm-toned Pakistani onyx specimen; reference photograph, not current Crystal Stones stock"
    },
    illustrative: true
  },
  {
    slug: "layered-sandstone",
    name: "Layered sandstone",
    family: "Sandstone",
    colour: "Brown / earthy",
    finish: ["Natural / sawn", "Honed", "Sandblasted"],
    applications: ["Facade / exterior", "Flooring", "Landscape"],
    summary: "A warm, layered sedimentary stone direction for architectural and landscape use. Confirm porosity, finish and exposure suitability.",
    image: "/images/catalogue/stone-reference/layered-sandstone.webp",
    applicationImage: {
      src: "/images/catalogue/natural-stone-families/sandstone-outdoor.webp",
      alt: "Natural layered sandstone texture from Australia; reference photograph, not current Crystal Stones stock"
    },
    illustrative: true
  },
  {
    slug: "porcelain-surface",
    name: "Large-format porcelain surface",
    family: "Porcelain / sintered stone",
    colour: "White",
    finish: ["Polished", "Honed / matte"],
    applications: ["Countertops", "Wall cladding", "Bathrooms"],
    summary: "A contemporary large-format surface category. Confirm manufacturer, thickness and slab dimensions.",
    image: "/images/catalogue/materials/pexels-porcelain-application.webp",
    applicationImage: {
      src: "/images/neolith-interior.webp",
      alt: "Illustrative kitchen interior clad in large-format surface slabs"
    },
    illustrative: true
  }
];

export const families = [
  "Marble",
  "Granite",
  "Quartzite",
  "Travertine / limestone",
  "Onyx",
  "Sandstone",
  "Porcelain / sintered stone",
  "Other / need guidance"
];

export const colours = ["White", "Beige", "Grey", "Black", "Brown / earthy", "Amber / orange", "Green / blue", "Any / recommend options"];
