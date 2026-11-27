/** Tool definitions shared by the WebMCP browser registration and the MCP card. */
export const agentTools = [
  {
    name: "find_crystal_stones_material",
    description: "Open the right Crystal Stones material family or origin page for a natural stone or architectural surface enquiry.",
    inputSchema: {
      type: "object",
      properties: {
        family: { type: "string", description: "Material family, e.g. marble, granite, onyx, sandstone, travertine, porcelain, quartz, composite." },
        origin: { type: "string", description: "Optional marble origin, e.g. Italy, Turkey, Spain, Greece, Portugal." },
      },
      additionalProperties: false,
    },
  },
  {
    name: "build_crystal_stones_requirement",
    description: "Open the Crystal Stones requirement builder pre-filled with a material, application and project notes so the team can quote the actual requirement.",
    inputSchema: {
      type: "object",
      properties: {
        material: { type: "string", description: "Material or stone family." },
        stone: { type: "string", description: "Optional named variety or product." },
        application: { type: "string", description: "Intended application, e.g. kitchen countertop, flooring, facade." },
        notes: { type: "string", description: "Any extra project context." },
      },
      additionalProperties: false,
    },
  },
] as const;

export function materialHref(family?: string, origin?: string) {
  const families: Record<string, string> = {
    marble: "/marble/", "indian marble": "/marble/indian/", "indian-marble": "/marble/indian/", granite: "/granite/", onyx: "/onyx/", sandstone: "/sandstone/",
    travertine: "/travertine/", porcelain: "/shop/porcelain/", quartz: "/all-materials/quartz/",
    composite: "/shop/composite/", ceramic: "/all-materials/ceramic/", sintered: "/shop/sintered-stone/",
  };
  if (family && families[family.toLowerCase()]) {
    const base = families[family.toLowerCase()];
    if (origin && family.toLowerCase() === "marble") {
      const slug = origin.toLowerCase();
      if (["italy", "turkey", "spain", "greece", "portugal", "other"].includes(slug)) return `/marble/origin/${slug}/`;
    }
    return base;
  }
  return "/all-materials/";
}

export function requirementHref(input: Record<string, string | undefined>) {
  const params = new URLSearchParams();
  for (const key of ["material", "stone", "application", "notes"]) {
    if (input[key]) params.set(key, input[key]!);
  }
  return `/requirement-builder/?${params.toString()}`;
}
