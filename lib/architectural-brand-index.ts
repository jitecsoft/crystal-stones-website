export type BrandCountry = "Italy" | "Spain" | "India";

export type BrandCountryEntry = {
  name: string;
  material: string;
  /** Manufacturer for origin groups; Indian manufacturer / operator for the India group. */
  operator: string;
  /** Only set when the brand has a dedicated detail route. */
  href?: string;
  /**
   * Only populated from data already recorded on the site (current Techlam
   * catalogue). Unlisted values stay on "Confirm on enquiry" rather than
   * being guessed. Colour families are indicative directions from published
   * collection colourway names, not a stock or exact-colour guarantee.
   */
  specs?: {
    colours?: string[];
    thicknesses?: string[];
    sizes?: string[];
  };
};

export type BrandCountryGroup = {
  country: BrandCountry;
  basis: string;
  operatorLabel: string;
  brands: BrandCountryEntry[];
};

/**
 * Country-wise reference index for the architectural surfaces hub.
 *
 * Italy and Spain are grouped by manufacturer origin from the existing brand
 * library. India is grouped by the Indian manufacturer or operator listed for
 * each brand; it does not assert that the brand itself originates in India.
 * Brand names are references for discovery only: no authorization, stock,
 * pricing or supply terms are claimed.
 */
export const brandCountryGroups: BrandCountryGroup[] = [
  {
    country: "Spain",
    basis: "Grouped by manufacturer origin. Regional availability is confirmed on enquiry.",
    operatorLabel: "Manufacturer",
    brands: [
      { name: "Neolith", material: "Sintered stone", operator: "Neolith", href: "/neolith/" },
      { name: "Dekton", material: "Ultracompact surface", operator: "Cosentino", href: "/architectural-surfaces/brands/dekton/" },
      { name: "Techlam", material: "Sintered stone surfaces", operator: "Levantina Group", href: "/architectural-surfaces/brands/techlam/", specs: { colours: ["White", "Beige", "Grey", "Black", "Brown / earthy", "Green / blue"], thicknesses: ["3–20 mm"], sizes: ["Up to 3200 × 1600 mm"] } },
      { name: "Silestone", material: "Quartz surfaces", operator: "Cosentino", href: "/architectural-surfaces/brands/silestone/" },
    ],
  },
  {
    country: "Italy",
    basis: "Grouped by manufacturer origin. Regional availability is confirmed on enquiry.",
    operatorLabel: "Manufacturer",
    brands: [
      { name: "Laminam", material: "Large-format ceramic slabs", operator: "Laminam", href: "/architectural-surfaces/brands/laminam/" },
      { name: "SapienStone", material: "Full-body porcelain slabs", operator: "Iris Ceramica Group", href: "/architectural-surfaces/brands/sapienstone/" },
    ],
  },
  {
    country: "India",
    basis: "Brands listed with their Indian manufacturer or operator. Availability and product details are confirmed on enquiry.",
    operatorLabel: "Indian manufacturer / operator",
    brands: [
      { name: "Stonelam", material: "Architectural porcelain", operator: "Stonelam Surfaces LLP", href: "/architectural-surfaces/brands/stonelam/" },
      { name: "Lioli Ceramica", material: "Large-format porcelain", operator: "Lioli Porcelain by Caesarstone" },
      { name: "Adicon Ceramica", material: "Large-format porcelain", operator: "Adicon Ceramics Ltd." },
      { name: "Qtone", material: "Ceramic / porcelain", operator: "Qtone" },
      { name: "Simpolo", material: "Vitrified / porcelain surfaces", operator: "Simpolo" },
      { name: "AGL – Asian Granito", material: "Ceramic / porcelain / quartz", operator: "Asian Granito India" },
      { name: "Varmora", material: "Ceramic / porcelain", operator: "Varmora" },
      { name: "Gruppo Zebra", material: "Porcelain slabs", operator: "Gruppo Zebra" },
      { name: "Monolith Surfaces", material: "Large-format porcelain", operator: "Murano Group" },
      { name: "Quantra", material: "Engineered quartz", operator: "Pokarna Engineered Stone" },
      { name: "KalingaStone", material: "Engineered quartz / engineered marble", operator: "Classic Marble Company" },
      { name: "Belhexa", material: "Engineered quartz", operator: "Indian manufacturer" },
      { name: "Christone", material: "Solid surface", operator: "Indian supplier/manufacturer" },
    ],
  },
];
