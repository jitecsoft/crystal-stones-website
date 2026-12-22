import { colours, families } from "./materials";

export type AreaUnit = "sqft" | "sqm";

export type ProjectArea = {
  id: string;
  application: string;
  material: string;
  stoneName: string;
  colour: string;
  finish: string;
  area: string;
  unit: AreaUnit;
  notes: string;
};

export type RequirementForm = {
  audience: string;
  material: string;
  stoneName: string;
  colour: string;
  finish: string;
  areas: ProjectArea[];
  waste: number;
  supplyFormat: string;
  thickness: string;
  resinTreatment: string;
  resinProcess: string;
  sizePreset: string;
  customLength: string;
  customWidth: string;
  pieceQuantity: string;
  destination: string;
  timeline: string;
  name: string;
  company: string;
  phone: string;
  email: string;
  projectLocation: string;
  notes: string;
};

export const SQFT_PER_SQM = 10.7639104167;

export const applicationOptions = [
  "Kitchen countertop",
  "Flooring",
  "Staircase",
  "Wall cladding / feature wall",
  "Bathroom / vanity",
  "Facade / exterior",
  "Furniture / bespoke work",
  "Other"
];

export const finishes = ["Polished", "Honed / matte", "Leathered / textured", "Brushed / other", "Not decided"];
export const audiences = ["Trade / commercial project", "Home / renovation", "Stone dealer / bulk purchase"];
export const thicknessOptions = ["Not sure / advise me", "6 mm", "12 mm", "15 mm", "16 mm", "17 mm", "18 mm", "20 mm", "30 mm", "Other"];
export const resinTreatments = [
  "Not sure / advise me",
  "No resin treatment",
  "Hand-applied resin (manual resin treatment)",
  "Factory resin treatment (plant-applied)"
];
export const resinProcesses = ["Surface resin coating", "Vacuum resin impregnation", "Resin with mesh reinforcement"];
export const supplyFormats = ["Full slabs", "Tiles", "Cut-to-size", "Not sure / advise me"];
export const sizePresets = ["Custom / not sure", "Large slabs", "600 × 600 mm tiles", "600 × 1200 mm tiles", "Custom dimensions"];
export const destinations = ["India", "International"];
export const timelines = ["As soon as possible", "Within 1–3 months", "Within 3–6 months", "Planning / exploring"];
export const stepLabels = ["Project & spaces", "Area details", "Logistics", "Review & contact"];

export const initialRequirementForm: RequirementForm = {
  audience: "Trade / commercial project",
  material: "Marble",
  stoneName: "",
  colour: "White",
  finish: "Polished",
  areas: [{
    id: "flooring",
    application: "Flooring",
    material: "Marble",
    stoneName: "",
    colour: "White",
    finish: "Polished",
    area: "",
    unit: "sqft",
    notes: ""
  }],
  waste: 10,
  supplyFormat: "Cut-to-size",
  thickness: "18 mm",
  resinTreatment: "Not sure / advise me",
  resinProcess: "",
  sizePreset: "Custom / not sure",
  customLength: "",
  customWidth: "",
  pieceQuantity: "",
  destination: "India",
  timeline: "Within 1–3 months",
  name: "",
  company: "",
  phone: "",
  email: "",
  projectLocation: "",
  notes: ""
};

export function areaId(application: string) {
  return application.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "area";
}

export function newArea(
  application: string,
  source: Pick<ProjectArea, "material" | "stoneName" | "colour" | "finish"> & { unit?: AreaUnit }
): ProjectArea {
  return {
    id: areaId(application),
    application,
    material: source.material,
    stoneName: source.stoneName,
    colour: source.colour,
    finish: source.finish,
    area: "",
    unit: source.unit ?? "sqft",
    notes: ""
  };
}

export function resolveMaterial(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const exact = families.find((family) => family.toLowerCase() === trimmed.toLowerCase());
  if (exact) return exact;
  if (/porcelain|sintered|ceramic|ultracompact|large[\s-]?format|quartz\s+mineral|architectural\s+surface/i.test(trimmed)) return "Porcelain / sintered stone";
  if (/travertine|limestone/i.test(trimmed)) return "Travertine / limestone";
  if (/marble/i.test(trimmed)) return "Marble";
  if (/granite/i.test(trimmed)) return "Granite";
  if (/quartzite/i.test(trimmed)) return "Quartzite";
  if (/onyx/i.test(trimmed)) return "Onyx";
  if (/sandstone/i.test(trimmed)) return "Sandstone";
  if (/guid|not sure|other/i.test(trimmed)) return "Other / need guidance";
  return null;
}

export function resolveColour(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const exact = colours.find((colour) => colour.toLowerCase() === trimmed.toLowerCase());
  if (exact) return exact;
  if (/^brown$/i.test(trimmed)) return "Brown / earthy";
  if (/^(amber|orange)$/i.test(trimmed)) return "Amber / orange";
  if (/^(green|blue)$/i.test(trimmed)) return "Green / blue";
  if (/^(any|recommend)/i.test(trimmed)) return "Any / recommend options";
  return null;
}

export function resolveFinish(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const exact = finishes.find((finish) => finish.toLowerCase() === trimmed.toLowerCase());
  if (exact) return exact;
  if (/polish/i.test(trimmed)) return "Polished";
  if (/honed|matt|matte/i.test(trimmed)) return "Honed / matte";
  if (/leather|textur/i.test(trimmed)) return "Leathered / textured";
  if (/brush/i.test(trimmed)) return "Brushed / other";
  if (/not decided|undecided|unsure/i.test(trimmed)) return "Not decided";
  return null;
}

export function resolveApplication(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || /multiple/i.test(trimmed)) return null;
  const exact = applicationOptions.find((application) => application.toLowerCase() === trimmed.toLowerCase());
  if (exact) return exact;
  if (/kitchen|countertop|worktop|island/i.test(trimmed)) return "Kitchen countertop";
  if (/floor/i.test(trimmed)) return "Flooring";
  if (/stair/i.test(trimmed)) return "Staircase";
  if (/wall|cladding|feature/i.test(trimmed)) return "Wall cladding / feature wall";
  if (/bath|vanity|wet/i.test(trimmed)) return "Bathroom / vanity";
  if (/fa[cç]ade|exterior|elevation/i.test(trimmed)) return "Facade / exterior";
  if (/furniture|bespoke|joinery/i.test(trimmed)) return "Furniture / bespoke work";
  if (/other/i.test(trimmed)) return "Other";
  return null;
}

export function hasValidQuantity(area: Pick<ProjectArea, "area">) {
  const raw = area.area.trim();
  if (!raw) return false;
  const value = Number(raw);
  return Number.isFinite(value) && value > 0;
}

export function areaSqft(area: Pick<ProjectArea, "area" | "unit">) {
  if (!hasValidQuantity(area)) return 0;
  const value = Number(area.area);
  return area.unit === "sqm" ? value * SQFT_PER_SQM : value;
}

export function areaTotals(areas: ProjectArea[]) {
  const counted = areas.filter(hasValidQuantity);
  const totalSqft = counted.reduce((sum, area) => sum + areaSqft(area), 0);
  return { counted, totalSqft, totalSqm: totalSqft / SQFT_PER_SQM };
}

export function areaUnitLabel(unit: AreaUnit) {
  return unit === "sqm" ? "m²" : "sq ft";
}

export function describeArea(area: ProjectArea) {
  return `${area.application}: ${area.material}${area.stoneName ? ` (${area.stoneName})` : ""}, ${area.colour}, ${area.finish}${hasValidQuantity(area) ? `, ${area.area.trim()} ${areaUnitLabel(area.unit)}` : ""}${area.notes.trim() ? ` — notes: ${area.notes.trim()}` : ""}`;
}

function uniqueValue(values: string[], fallback: string) {
  const unique = [...new Set(values)];
  return unique.length === 1 ? unique[0] : unique.length > 1 ? "Mixed" : fallback;
}

function roundForTotal(value: number) {
  return Math.max(0.01, Math.round(value * 100) / 100);
}

export function buildEnquiryPayload(form: RequirementForm, sourcePath: string) {
  const primary = form.areas[0];
  const { counted, totalSqft, totalSqm } = areaTotals(form.areas);
  const orderSqft = totalSqft * (1 + form.waste / 100);
  const orderSqm = orderSqft / SQFT_PER_SQM;
  const hasQuantity = counted.length > 0;
  const dimensions = form.sizePreset === "Custom dimensions"
    ? `${form.customLength || "?"} × ${form.customWidth || "?"} mm`
    : form.sizePreset;
  const summary: Record<string, string> = {
    Buyer: form.audience,
    Areas: form.areas.map((area) => area.application).join(", ") || "Not selected",
    Material: uniqueValue(form.areas.map((area) => area.material), form.material),
    Colour: uniqueValue(form.areas.map((area) => area.colour), form.colour),
    Finish: uniqueValue(form.areas.map((area) => area.finish), form.finish),
    "Areas and preferences": form.areas.map(describeArea).join("; ") || "Not selected",
    "Project total": hasQuantity
      ? `${Math.round(totalSqft * 10) / 10} sq ft / ${Math.round(totalSqm * 10) / 10} m² across ${counted.length} of ${form.areas.length} areas`
      : "Not calculated",
    "Estimated order area": hasQuantity
      ? `${Math.round(orderSqft * 10) / 10} sq ft / ${Math.round(orderSqm * 10) / 10} m² (including ${form.waste}% cutting allowance)`
      : "Not calculated",
    "Supply format": form.supplyFormat,
    Thickness: form.thickness,
    "Resin treatment": form.resinTreatment,
    ...(form.resinProcess ? { "Resin process": form.resinProcess } : {}),
    Dimensions: dimensions,
    "Piece quantity": form.pieceQuantity || "Calculate / advise",
    Destination: form.destination,
    Timeline: form.timeline,
    ...(form.projectLocation.trim() ? { "Project location": form.projectLocation.trim() } : {})
  };

  return {
    ...form,
    material: primary?.material || form.material,
    stoneName: primary ? primary.stoneName : form.stoneName,
    colour: primary?.colour || form.colour,
    finish: primary?.finish || form.finish,
    application: form.areas.length > 1 ? "Multiple applications" : primary?.application || "Other",
    areas: form.areas,
    area: hasQuantity ? String(Math.round(totalSqft * 10) / 10) : "",
    unit: "sqft" as const,
    measuredArea: hasQuantity ? roundForTotal(totalSqft) : null,
    measuredUnit: "sqft" as const,
    measuredAreaSqft: hasQuantity ? roundForTotal(totalSqft) : null,
    wastagePercent: form.waste,
    estimatedOrderAreaSqft: hasQuantity ? roundForTotal(orderSqft) : null,
    estimatedOrderAreaSqm: hasQuantity ? roundForTotal(orderSqm) : null,
    summary,
    sourcePath
  };
}
