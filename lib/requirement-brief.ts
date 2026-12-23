import { colours, families } from "./materials";
import type { EnquiryData } from "./enquiry-schema";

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
export const RESIN_NOT_APPLICABLE = "Not applicable (porcelain / sintered stone)";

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
  thickness: "Not sure / advise me",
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

const genericStonePattern = /^(stone|natural stone|engineered stone|artificial stone|sintered stone|porcelain|porcelain stoneware|porcelain sintered stone|porcelain tile|porcelain slab|ceramic|ceramic slab|ceramic tile|ultracompact|ultracompact surface|sintered|quartz|quartz surface|quartz mineral surface|engineered quartz|marble|granite|quartzite|travertine|limestone|onyx|sandstone)$/;

/**
 * True when someone entered only a material category (for example
 * "Sintered stone" or "Porcelain slab") instead of a brand, series or shade.
 */
export function isGenericStoneName(value: string | null | undefined) {
  if (!value) return false;
  const normalized = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b(large format|architectural|engineered|artificial|natural|premium|slabs?|tiles?|surfaces?|sheets?)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return normalized.length > 0 && genericStonePattern.test(normalized);
}

export function describeStoneName(value: string | null | undefined, emptyFallback = "Open to recommendations") {
  const trimmed = value?.trim() || "";
  if (!trimmed) return emptyFallback;
  return isGenericStoneName(trimmed)
    ? `${trimmed} — material type only; brand/series/shade to confirm`
    : trimmed;
}

export function isPorcelainOrSinteredStone(material: string | null | undefined) {
  return /porcelain|sintered|ceramic|ultracompact/i.test(material?.trim() || "");
}

type MaterialSource = { material?: string; areas?: { material: string }[] };

export function resinAppliesTo(source: MaterialSource) {
  if (source.areas?.length) return !source.areas.every((area) => isPorcelainOrSinteredStone(area.material));
  return !isPorcelainOrSinteredStone(source.material);
}

export function resolveResinTreatment(source: MaterialSource & { resinTreatment?: string }) {
  if (!resinAppliesTo(source)) return RESIN_NOT_APPLICABLE;
  return source.resinTreatment?.trim() || "Not provided";
}

export function resolveResinProcess(source: MaterialSource & { resinTreatment?: string; resinProcess?: string }) {
  if (!resinAppliesTo(source) || !source.resinTreatment?.startsWith("Factory")) return "";
  return source.resinProcess?.trim() || "";
}

const noteSpaceMatchers: { application: string; pattern: RegExp }[] = [
  { application: "Bathroom / vanity", pattern: /\b(bathroom|bath|vanity|wash\s?basin|basin)\b/i },
  { application: "Flooring", pattern: /\b(flooring|floor tiles?)\b/i },
  { application: "Wall cladding / feature wall", pattern: /\b(wall cladding|feature wall|feature walls)\b/i },
  { application: "Staircase", pattern: /\b(staircase|stairs?|stair treads?)\b/i },
  { application: "Facade / exterior", pattern: /\b(fa[cç]ade|exterior elevation)\b/i },
  { application: "Furniture / bespoke work", pattern: /\b(furniture|joinery|table ?top)\b/i }
];

/** Finds spaces mentioned in an area's notes that are not selected as their own space yet. */
export function missingSpacesMentionedInNotes(areas: ProjectArea[]) {
  const selected = new Set(areas.map((area) => area.application));
  const missingByArea = new Map<string, string[]>();
  areas.forEach((area) => {
    if (!area.notes.trim()) return;
    const missing = noteSpaceMatchers
      .filter(({ application, pattern }) => !selected.has(application) && pattern.test(area.notes))
      .map(({ application }) => application);
    if (missing.length) missingByArea.set(area.id, missing);
  });
  return missingByArea;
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
  const stone = area.stoneName.trim();
  const stonePart = stone
    ? ` (${stone}${isGenericStoneName(stone) ? " — material type only; brand/series to confirm" : ""})`
    : "";
  const quantityPart = hasValidQuantity(area)
    ? `, ${area.area.trim()} ${areaUnitLabel(area.unit)}`
    : ", quantity not provided";
  return `${area.application}: ${area.material}${stonePart}, ${area.colour}, ${area.finish}${quantityPart}${area.notes.trim() ? ` — notes: ${area.notes.trim()}` : ""}`;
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
  const missingCount = form.areas.length - counted.length;
  const resinTreatment = resolveResinTreatment(form);
  const resinProcess = resolveResinProcess(form);
  const dimensions = form.sizePreset === "Custom dimensions"
    ? `${form.customLength || "?"} × ${form.customWidth || "?"} mm`
    : form.sizePreset;
  const summary: Record<string, string> = {
    Buyer: form.audience,
    Areas: form.areas.map((area) => area.application).join(", ") || "Not selected",
    Material: uniqueValue(form.areas.map((area) => area.material), form.material),
    Stone: describeStoneName(primary ? primary.stoneName : form.stoneName),
    Colour: uniqueValue(form.areas.map((area) => area.colour), form.colour),
    Finish: uniqueValue(form.areas.map((area) => area.finish), form.finish),
    "Areas and preferences": form.areas.map(describeArea).join("; ") || "Not selected",
    "Project total": hasQuantity
      ? `${Math.round(totalSqft * 10) / 10} sq ft / ${Math.round(totalSqm * 10) / 10} m² across ${counted.length} of ${form.areas.length} areas${missingCount > 0 ? ` (${missingCount} ${missingCount === 1 ? "area" : "areas"} without a quantity — team to advise)` : ""}`
      : "Not calculated",
    "Estimated order area": hasQuantity
      ? `${Math.round(orderSqft * 10) / 10} sq ft / ${Math.round(orderSqm * 10) / 10} m² (including ${form.waste}% cutting allowance${missingCount > 0 ? ` on the ${counted.length} of ${form.areas.length} areas with quantities only` : ""})`
      : "Not calculated",
    "Supply format": form.supplyFormat,
    Thickness: form.thickness,
    "Resin treatment": resinTreatment,
    ...(resinProcess ? { "Resin process": resinProcess } : {}),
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
    resinTreatment,
    resinProcess,
    summary,
    sourcePath
  };
}

export function buildEnquiryEmailText(data: EnquiryData, reference: string) {
  const areas = data.areas ?? [];
  const measuredAreas = areas.filter(hasValidQuantity);
  const missingAreas = areas.length - measuredAreas.length;
  const resinTreatment = resolveResinTreatment(data);
  const resinProcess = resolveResinProcess(data);
  const resinApplicable = resinAppliesTo(data);
  const measuredValue = data.measuredArea ?? (data.area?.trim() ? data.area.trim() : null);
  const measuredUnit = data.measuredUnit ?? data.unit;
  const measuredLine = measuredValue != null
    ? `${measuredValue} ${measuredUnit}${missingAreas > 0 ? ` (from ${measuredAreas.length} of ${areas.length} spaces; ${missingAreas} ${missingAreas === 1 ? "space has" : "spaces have"} no quantity — team to advise)` : ""}`
    : "Not provided";
  const estimatedLine = data.estimatedOrderAreaSqft != null
    ? `${data.estimatedOrderAreaSqft} sq ft${data.estimatedOrderAreaSqm != null ? ` / ${data.estimatedOrderAreaSqm} m²` : ""}${missingAreas > 0 ? ` (calculated on the ${measuredAreas.length} of ${areas.length} spaces with quantities only — not the full project)` : ""}`
    : "Not calculated";

  return [
    `Reference: ${reference}`,
    `Name: ${data.name}`,
    `Company: ${data.company || "Not provided"}`,
    `Email: ${data.email || "Not provided"}`,
    `Phone: ${data.phone || "Not provided"}`,
    `Audience: ${data.audience}`,
    `Material: ${data.material}`,
    `Stone: ${describeStoneName(data.stoneName)}`,
    `Colour: ${data.colour}`,
    `Application: ${data.application}`,
    `Areas and preferences: ${areas.length ? areas.map(describeArea).join("; ") : "Not provided"}`,
    `Measured area: ${measuredLine}`,
    `Estimated order area: ${estimatedLine}`,
    `Allowance: ${data.wastagePercent ?? data.waste}%`,
    `Format: ${data.supplyFormat}`,
    `Thickness: ${data.thickness}`,
    `Resin treatment: ${resinTreatment}`,
    `Resin process: ${resinApplicable ? resinProcess || "Not specified" : "Not applicable"}`,
    `Finish: ${data.finish}`,
    `Dimensions: ${data.sizePreset} ${data.customLength || ""} ${data.customWidth || ""}`,
    `Piece quantity: ${data.pieceQuantity || "Not provided"}`,
    `Destination: ${data.destination}`,
    `Timeline: ${data.timeline || "Not provided"}`,
    `Project location: ${data.projectLocation || "Not provided"}`,
    `Source path: ${data.sourcePath || "Not provided"}`,
    `Notes: ${data.notes || "None"}`
  ].join("\n");
}
