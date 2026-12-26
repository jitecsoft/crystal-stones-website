import type { EnquiryData } from "./enquiry-schema";
import type { LeadStage } from "./requirement-operations";

export type ReplyMode = "draft" | "automatic" | "off";
export type ReplySettings = { mode: ReplyMode; intro: string; closing: string };
export type ReplyDraft = { subject: string; body: string };

export const defaultReplySettings: ReplySettings = {
  mode: "draft",
  intro: "Thank you for sharing your project requirements through Crystal Stones. We have received your brief and would like to help you narrow down the right material options.",
  closing: "Please reply with any available drawings, measurements or reference photographs. We will review the relevant product specifications, availability, pricing and delivery options before confirming a quotation."
};

// Only selected/recognised form values and short, non-link identifiers are
// included in automated email. Free-form notes are analysed for known spaces
// rather than reproduced; admin staff can see the original submission.
const choices = {
  material: ["Marble", "Granite", "Quartzite", "Porcelain / sintered stone", "Travertine / limestone", "Onyx", "Sandstone", "Engineered quartz", "Other / need guidance", "Limestone", "Quartz"],
  colour: ["White", "Beige", "Black", "Grey", "Brown / earthy", "Amber / orange", "Green / blue", "Any / recommend options", "Brown", "Cream", "Pink", "Yellow", "Multicolour"],
  finish: ["Polished", "Honed / matte", "Leathered / textured", "Brushed / other", "Not decided"],
  application: ["Kitchen countertop", "Flooring", "Staircase", "Wall cladding / feature wall", "Bathroom / vanity", "Facade / exterior", "Furniture / bespoke work", "Other", "Multiple applications"],
  thickness: ["6 mm", "12 mm", "15 mm", "16 mm", "17 mm", "18 mm", "20 mm", "30 mm", "Other", "Not sure / advise me"],
  format: ["Full slabs", "Tiles", "Cut-to-size", "Not sure / advise me"],
  size: ["Custom / not sure", "Large slabs", "600 × 600 mm tiles", "600 × 1200 mm tiles", "Custom dimensions"],
  timeline: ["As soon as possible", "Within 1–3 months", "Within 3–6 months", "Planning / exploring"],
  resin: ["Not sure / advise me", "No resin treatment", "Hand-applied resin (manual resin treatment)", "Factory resin treatment (plant-applied)"],
  process: ["Surface resin coating", "Vacuum resin impregnation", "Resin with mesh reinforcement"],
  destination: ["India", "International"]
} as const;

function pick(value: string | undefined, allowed: readonly string[], fallback = "to be confirmed") {
  return allowed.find((item) => item.toLowerCase() === value?.trim().toLowerCase()) ?? fallback;
}
function identifier(value: string | undefined, fallback: string, max = 80) {
  const clean = value?.trim().replace(/\s+/g, " ") || "";
  return clean.length <= max && /^[\p{L}\p{M}\p{N} ,&'’()-]+$/u.test(clean) ? clean : fallback;
}
function numeric(value: string | number | null | undefined) {
  if (typeof value === "string" && !/^\d+(?:\.\d+)?$/.test(value.trim())) return 0;
  const n = Number(value);
  return Number.isFinite(n) && n > 0 && n <= 1_000_000_000 ? n : 0;
}
const fmt = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
const guidance = (value: string) => /not sure|not decided|recommend|confirm|other/i.test(value);
const materialTypeOnly = /^(?:natural stone|stone|marble|granite|quartzite|sintered stone|porcelain|porcelain slab|ceramic|engineered quartz|onyx|sandstone|travertine|limestone)$/i;
const sqftPerSqm = 10.7639104167;

export function isRequirementBuilder(sourcePath: string | undefined) {
  return sourcePath?.replace(/\/$/, "") === "/requirement-builder";
}

export function buildRequirementReply(data: EnquiryData, reference: string, settings = defaultReplySettings): ReplyDraft {
  const spaces = data.areas?.length ? data.areas : [{
    id: "overall", application: data.application, material: data.material, stoneName: data.stoneName,
    colour: data.colour, finish: data.finish, area: data.area || String(data.measuredArea ?? ""),
    unit: data.measuredUnit ?? data.unit, notes: data.notes || ""
  }];
  const lines: string[] = [];
  const questions = new Set<string>();
  const recommendations = new Set<string>();
  let knownArea = 0;
  let measuredCount = 0;
  const allPorcelain = spaces.every((area) => /porcelain|sintered/i.test(pick(area.material, choices.material, "")));
  for (const area of spaces) {
    const application = pick(area.application, choices.application, "Additional space");
    const material = pick(area.material, choices.material);
    const colour = pick(area.colour, choices.colour);
    const finish = pick(area.finish, choices.finish);
    const stone = identifier(area.stoneName, "");
    const amount = numeric(area.area);
    if (amount) {
      measuredCount++;
      knownArea += amount * (area.unit === "sqm" ? sqftPerSqm : 1);
    } else {
      questions.add(`Please share the approximate dimensions or surface area for ${application.toLowerCase()}.`);
    }
    lines.push(`• ${application}: ${material}${stone && !materialTypeOnly.test(stone) ? ` (${stone})` : ""}; ${colour}; ${finish}; ${amount ? `${fmt(amount)} ${area.unit === "sqm" ? "m²" : "sq ft"}` : "area to be confirmed"}.`);
    if (!stone || materialTypeOnly.test(stone)) recommendations.add("We can help shortlist the brand, series or shade once the design direction and product availability are checked.");
    if (guidance(material) || guidance(colour) || guidance(finish)) questions.add(`Please share any preferred design or reference image for ${application.toLowerCase()}.`);
    if (application === "Kitchen countertop") {
      questions.add("Please share the countertop layout, cut-outs, edge details and any backsplash height so we can assess slab utilisation.");
      recommendations.add("Countertop suitability, edge details, cut-outs and support must be checked against the chosen product and fabrication instructions.");
    }
    if (application === "Wall cladding / feature wall") {
      recommendations.add("For wall cladding, we can evaluate suitable slab thickness, panel size, fixing method and substrate separately from the countertop.");
    }
    if (application === "Bathroom / vanity" || application === "Flooring" || application === "Staircase") {
      recommendations.add("For wet areas and walking surfaces, the selected finish and slip resistance need to be appropriate for the actual use.");
    }
    if (application === "Facade / exterior") recommendations.add("Exterior suitability and fixing must be confirmed for the specific product and site conditions.");
    if (/marble|travertine|limestone|onyx/i.test(material)) recommendations.add("For natural stone, review the actual lot, variation, surface treatment and care requirements before confirming the selection.");
    if (/porcelain|sintered/i.test(material)) recommendations.add("For porcelain or sintered stone, we can evaluate slab format and suitable thickness according to the selected manufacturer's application guidance.");
    if (/\b(back\s?splash|splash\s?back)\b/i.test(area.notes)) questions.add("Please confirm the separate backsplash measurements and whether they are included in the measured area.");
  }
  const notes = spaces.map((space) => space.notes).concat(data.notes || "").join(" ");
  const additional = [
    ["Bathroom / vanity", /\b(bathroom|vanity|wash\s?basin)\b/i],
    ["Flooring", /\b(flooring|floor tiles?)\b/i],
    ["Wall cladding / feature wall", /\b(wall cladding|feature wall)\b/i],
    ["Staircase", /\b(stairs?|staircase)\b/i],
    ["Facade / exterior", /\b(facade|exterior elevation)\b/i],
    ["Furniture / bespoke work", /\b(furniture|joinery|table ?top)\b/i]
  ] as const;
  for (const [space, pattern] of additional) {
    if (pattern.test(notes) && !spaces.some((area) => pick(area.application, choices.application) === space)) {
      questions.add(`Your notes also mention ${space.toLowerCase()}. Please confirm its separate dimensions, material, colour and finish, and whether its area is already included in the stated total.`);
    }
  }

  const allowance = Math.max(0, Math.min(20, Number.isFinite(data.waste) ? data.waste : 0));
  const amountText = knownArea > 0 ? [
    `Measured area for the entered quantities: ${fmt(knownArea)} sq ft${measuredCount < spaces.length ? ` (only ${measuredCount} of ${spaces.length} selected spaces)` : ""}.`,
    `Indicative order area: ${fmt(knownArea * (1 + allowance / 100))} sq ft, including the ${fmt(allowance)}% allowance. Final quantities depend on the cutting layout.`
  ] : ["The total measured area and order quantity still need to be calculated."];
  if (knownArea > 0 && measuredCount < spaces.length) questions.add("Please confirm whether any other application is included in the measured quantity; the estimate above is not yet a complete project total.");

  const format = pick(data.supplyFormat, choices.format);
  const thickness = pick(data.thickness, choices.thickness);
  const size = pick(data.sizePreset, choices.size);
  const width = numeric(data.customWidth), length = numeric(data.customLength);
  const pieces = identifier(data.pieceQuantity, "");
  if (guidance(format) || guidance(thickness) || guidance(size) || (size === "Custom dimensions" && (!length || !width))) {
    recommendations.add("We can recommend supply format, thickness and slab or cut-to-size dimensions after reviewing the drawings and intended applications.");
  }
  if (!pieces) recommendations.add("Piece and slab quantities can be calculated from the final measurements and cutting plan.");
  const resin = allPorcelain ? "Not generally applicable to porcelain / sintered stone" : pick(data.resinTreatment, choices.resin);
  if (allPorcelain) recommendations.add("Natural-stone resin treatments are generally not required for porcelain or sintered stone; we will confirm any product-specific requirements.");
  else if (guidance(resin)) recommendations.add("For applicable natural stones, we can discuss resin treatment after inspecting the material and intended application.");
  const destination = pick(data.destination, choices.destination);
  const location = identifier(data.projectLocation, "");
  const timeline = pick(data.timeline, choices.timeline);
  if (!location) questions.add("Please confirm the project city and delivery destination.");
  if (destination === "International") questions.add("Please confirm the delivery country and whether you require export packing or shipping coordination.");
  if (timeline === "As soon as possible") recommendations.add("We note the urgent timeline and will assess available product options and delivery feasibility before confirming dates.");
  if (data.audience === "Trade / commercial project") questions.add("If available, please share the BOQ, specification schedule and site drawings.");
  else if (data.audience === "Stone dealer / bulk purchase") questions.add("Please confirm the expected lot or repeat-order quantities and supply requirements.");
  else questions.add("Please let us know whether you require material supply only or would like to discuss fabrication and installation requirements.");

  return {
    subject: `Your stone requirement | Crystal Stones | ${reference}`,
    body: [
      `Dear ${identifier(data.name, "Customer")},`,
      settings.intro,
      "Your requirement summary",
      ...lines,
      ...amountText,
      `Supply format: ${format}. Preferred thickness: ${thickness}. Dimensions: ${size === "Custom dimensions" && length && width ? `${fmt(length)} × ${fmt(width)} mm` : size}. Piece quantity: ${pieces || "to be calculated"}.`,
      `Resin treatment: ${resin}.${!allPorcelain && resin.startsWith("Factory") ? ` Process: ${pick(data.resinProcess, choices.process)}.` : ""}`,
      `Project location: ${location || "to be confirmed"}; destination: ${destination}; timeline: ${timeline}.`,
      "Our preliminary recommendations",
      ...[...recommendations].map((line) => `• ${line}`),
      "Information to help us proceed",
      ...[...questions].map((line) => `• ${line}`),
      settings.closing,
      "Warm regards,\nTeam Crystal Stones",
      `Requirement reference: ${reference}`
    ].join("\n\n")
  };
}

/** Prepare, but never send, a stage-specific follow-up for the sales team. */
export function buildFollowUpDraft(data: EnquiryData, reference: string, stage: LeadStage, quoteReference = ""): ReplyDraft {
  const name = identifier(data.name, "Customer");
  const subject = `Following up on your stone project | Crystal Stones | ${reference}`;
  const missing = (data.areas || []).filter((area) => !numeric(area.area)).map((area) => pick(area.application, choices.application, "additional space"));
  const lines: string[] = [];
  if (stage === "awaiting-details") {
    lines.push("We are following up on the measurements and project specifications needed to progress your stone requirement.");
    if (missing.length) lines.push(`We still need to confirm the dimensions or quantity for: ${[...new Set(missing)].join(", ")}.`);
    lines.push("If available, please reply with your updated drawings, site measurements and design references. Let us know if you would prefer to discuss these details by phone.");
  } else if (stage === "preparing-quote") {
    lines.push("We are reviewing the selected material specifications and quantities to prepare the next step for your project. Please let us know if your application, measurements or timeline have changed.");
    lines.push("Final availability, pricing, quantities and delivery will be confirmed in the quotation.");
  } else if (stage === "quote-sent") {
    lines.push(`We are following up on the quotation${identifier(quoteReference, "", 80) ? " (" + identifier(quoteReference, "", 80) + ")" : ""} shared for your project. Have you had a chance to review the proposed materials and commercial details?`);
    lines.push("Please let us know if you have questions, would like to discuss alternatives or need the quotation updated.");
  } else {
    lines.push("We are following up on your recent stone requirement. Please let us know whether your project plans have changed or if you would like assistance reviewing the material selection and measurements.");
  }
  return { subject, body: [
    `Dear ${name},`, ...lines, "Warm regards,\nTeam Crystal Stones", `Requirement reference: ${reference}`
  ].join("\n\n") };
}
