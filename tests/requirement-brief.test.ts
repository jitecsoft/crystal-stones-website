import assert from "node:assert/strict";
import { test } from "node:test";
import { enquirySchema } from "../lib/enquiry-schema";
import {
  RESIN_NOT_APPLICABLE,
  SQFT_PER_SQM,
  areaId,
  areaSqft,
  areaTotals,
  buildEnquiryEmailText,
  buildEnquiryPayload,
  describeArea,
  describeStoneName,
  initialRequirementForm,
  isGenericStoneName,
  missingSpacesMentionedInNotes,
  newArea,
  resinAppliesTo,
  resolveApplication,
  resolveColour,
  resolveFinish,
  resolveMaterial,
  resolveResinProcess,
  resolveResinTreatment,
  type ProjectArea,
  type RequirementForm
} from "../lib/requirement-brief";

const makeArea = (overrides: Partial<ProjectArea> = {}): ProjectArea => ({
  id: "kitchen-countertop",
  application: "Kitchen countertop",
  material: "Marble",
  stoneName: "Statuario",
  colour: "White",
  finish: "Polished",
  area: "100",
  unit: "sqft",
  notes: "",
  ...overrides
});

const makeForm = (areas: ProjectArea[]): RequirementForm => ({
  ...initialRequirementForm,
  material: areas[0]?.material ?? initialRequirementForm.material,
  colour: areas[0]?.colour ?? initialRequirementForm.colour,
  finish: areas[0]?.finish ?? initialRequirementForm.finish,
  areas
});

test("material aliases from product and brand links resolve to a known family", () => {
  assert.equal(resolveMaterial("Marble"), "Marble");
  assert.equal(resolveMaterial("marble"), "Marble");
  assert.equal(resolveMaterial("Indian marble"), "Marble");
  assert.equal(resolveMaterial("Porcelain / sintered stone"), "Porcelain / sintered stone");
  assert.equal(resolveMaterial("Architectural surface"), "Porcelain / sintered stone");
  assert.equal(resolveMaterial("Sintered stone architectural surfaces"), "Porcelain / sintered stone");
  assert.equal(resolveMaterial("Ultracompact surface"), "Porcelain / sintered stone");
  assert.equal(resolveMaterial("Large-format ceramic slabs"), "Porcelain / sintered stone");
  assert.equal(resolveMaterial("Travertine"), "Travertine / limestone");
  assert.equal(resolveMaterial("Not sure"), "Other / need guidance");
  assert.equal(resolveMaterial("Unobtainium"), null);
  assert.equal(resolveMaterial("  "), null);
});

test("colour, finish and application aliases resolve case-insensitively", () => {
  assert.equal(resolveColour("white"), "White");
  assert.equal(resolveColour("Brown"), "Brown / earthy");
  assert.equal(resolveColour("Amber / orange"), "Amber / orange");
  assert.equal(resolveColour("Any"), "Any / recommend options");
  assert.equal(resolveColour("chartreuse"), null);

  assert.equal(resolveFinish("Polished"), "Polished");
  assert.equal(resolveFinish("matte"), "Honed / matte");
  assert.equal(resolveFinish("Honed"), "Honed / matte");
  assert.equal(resolveFinish("Leathered / textured"), "Leathered / textured");
  assert.equal(resolveFinish("Not decided"), "Not decided");
  assert.equal(resolveFinish("satin"), null);

  assert.equal(resolveApplication("Kitchen countertop"), "Kitchen countertop");
  assert.equal(resolveApplication("kitchen worktop"), "Kitchen countertop");
  assert.equal(resolveApplication("Flooring"), "Flooring");
  assert.equal(resolveApplication("staircase"), "Staircase");
  assert.equal(resolveApplication("Wall cladding / feature wall"), "Wall cladding / feature wall");
  assert.equal(resolveApplication("Bathroom / vanity"), "Bathroom / vanity");
  assert.equal(resolveApplication("Facade / exterior"), "Facade / exterior");
  assert.equal(resolveApplication("Furniture / bespoke work"), "Furniture / bespoke work");
  assert.equal(resolveApplication("Other"), "Other");
  // Multiple applications must not collapse the selected spaces into one.
  assert.equal(resolveApplication("Multiple applications"), null);
  assert.equal(resolveApplication("Somewhere else"), null);
});

test("new areas get stable ids, copy the defaults and keep their own notes", () => {
  const source = { material: "Granite", stoneName: "", colour: "Black", finish: "Honed / matte", unit: "sqft" as const };
  const first = newArea("Kitchen countertop", source);
  const second = newArea("Bathroom / vanity", source);
  assert.equal(first.id, "kitchen-countertop");
  assert.equal(second.id, "bathroom-vanity");
  assert.notEqual(first.id, second.id);
  assert.equal(first.material, "Granite");
  assert.equal(first.colour, "Black");
  assert.equal(first.finish, "Honed / matte");
  assert.equal(first.area, "");
  assert.equal(first.notes, "");
  assert.equal(areaId("Wall cladding / feature wall"), "wall-cladding-feature-wall");
  assert.equal(areaId("Other"), "other");
});

test("bare material wording is flagged as a generic stone name, not a product", () => {
  assert.equal(isGenericStoneName("Sintered stone"), true);
  assert.equal(isGenericStoneName("Porcelain / sintered stone"), true);
  assert.equal(isGenericStoneName("Porcelain slab"), true);
  assert.equal(isGenericStoneName("Large-format porcelain surface"), true);
  assert.equal(isGenericStoneName("Marble"), true);
  assert.equal(isGenericStoneName("Engineered quartz"), true);
  assert.equal(isGenericStoneName("Neolith Calacatta"), false);
  assert.equal(isGenericStoneName("Statuario"), false);
  assert.equal(isGenericStoneName("Calacatta marble"), false);
  assert.equal(isGenericStoneName(""), false);
  assert.equal(isGenericStoneName("   "), false);
  assert.match(describeStoneName("Sintered stone"), /material type only/);
  assert.equal(describeStoneName("Statuario"), "Statuario");
  assert.equal(describeStoneName(""), "Open to recommendations");
});

test("notes that mention another unselected space are flagged", () => {
  const kitchen = makeArea({ notes: "Countertop and back splash and for bathroom countertop" });
  const warnings = missingSpacesMentionedInNotes([kitchen]);
  assert.deepEqual(warnings.get("kitchen-countertop"), ["Bathroom / vanity"]);
  assert.equal(missingSpacesMentionedInNotes([
    kitchen,
    makeArea({ id: "bathroom-vanity", application: "Bathroom / vanity", notes: "" })
  ]).size, 0);
  assert.equal(missingSpacesMentionedInNotes([makeArea({ notes: "Island only" })]).size, 0);
});

test("area totals convert sq ft and m² and ignore empty or invalid quantities", () => {
  const areas = [
    makeArea({ area: "100", unit: "sqft" }),
    makeArea({ id: "flooring", application: "Flooring", area: "10", unit: "sqm" }),
    makeArea({ id: "staircase", application: "Staircase", area: "", unit: "sqft" }),
    makeArea({ id: "facade-exterior", application: "Facade / exterior", area: "0", unit: "sqft" })
  ];
  const totals = areaTotals(areas);
  assert.equal(totals.counted.length, 2);
  const expectedSqft = 100 + 10 * SQFT_PER_SQM;
  assert.ok(Math.abs(totals.totalSqft - expectedSqft) < 1e-6);
  assert.ok(Math.abs(totals.totalSqm - (expectedSqft / SQFT_PER_SQM)) < 1e-6);
  assert.ok(Math.abs(areaSqft(areas[1]) - 10 * SQFT_PER_SQM) < 1e-6);
  assert.equal(areaSqft(areas[2]), 0);
  assert.equal(areaSqft(areas[3]), 0);
});

test("each area's choices and notes are kept separately in the enquiry payload", () => {
  const kitchen = makeArea({
    area: "120",
    unit: "sqft",
    material: "Marble",
    stoneName: "Statuario",
    colour: "White",
    finish: "Polished",
    notes: "Island and splashback"
  });
  const flooring = makeArea({
    id: "flooring",
    application: "Flooring",
    area: "10",
    unit: "sqm",
    material: "Granite",
    stoneName: "Steel Grey",
    colour: "Grey",
    finish: "Honed / matte",
    notes: "Book-matched at entry"
  });
  const form: RequirementForm = {
    ...makeForm([kitchen, flooring]),
    waste: 10,
    supplyFormat: "Full slabs",
    thickness: "20 mm",
    destination: "India",
    timeline: "Within 1–3 months",
    projectLocation: "Bengaluru, India",
    pieceQuantity: "18 slabs",
    sizePreset: "Custom dimensions",
    customLength: "3200",
    customWidth: "1600"
  };

  const payload = buildEnquiryPayload(form, "/requirement-builder/");
  assert.equal(payload.areas.length, 2);
  assert.deepEqual(payload.areas[0], kitchen);
  assert.deepEqual(payload.areas[1], flooring);
  assert.equal(payload.application, "Multiple applications");
  // Legacy scalar fields stay populated for older readers and email summaries.
  assert.equal(payload.material, "Marble");
  assert.equal(payload.stoneName, "Statuario");
  assert.equal(payload.colour, "White");
  assert.equal(payload.finish, "Polished");
  assert.equal(payload.unit, "sqft");
  assert.equal(payload.measuredUnit, "sqft");
  const totalSqft = 120 + 10 * SQFT_PER_SQM;
  assert.ok(Math.abs(Number(payload.area) - Math.round(totalSqft * 10) / 10) < 1e-9);
  assert.ok(Math.abs((payload.measuredArea ?? 0) - Math.round(totalSqft * 100) / 100) < 1e-9);
  assert.ok(Math.abs((payload.measuredAreaSqft ?? 0) - Math.round(totalSqft * 100) / 100) < 1e-9);
  const orderSqft = totalSqft * 1.1;
  assert.ok(Math.abs((payload.estimatedOrderAreaSqft ?? 0) - Math.round(orderSqft * 100) / 100) < 1e-9);
  assert.ok(Math.abs((payload.estimatedOrderAreaSqm ?? 0) - Math.round((orderSqft / SQFT_PER_SQM) * 100) / 100) < 1e-9);
  assert.equal(payload.summary["Areas and preferences"], `${describeArea(kitchen)}; ${describeArea(flooring)}`);
  assert.match(payload.summary["Areas and preferences"], /Kitchen countertop: Marble \(Statuario\), White, Polished, 120 sq ft — notes: Island and splashback/);
  assert.match(payload.summary["Areas and preferences"], /Flooring: Granite \(Steel Grey\), Grey, Honed \/ matte, 10 m² — notes: Book-matched at entry/);
  assert.match(payload.summary["Project total"], /2 of 2 areas/);
  assert.equal(payload.summary.Dimensions, "3200 × 1600 mm");
  assert.equal(payload.sourcePath, "/requirement-builder/");
});

test("the enquiry API schema accepts the per-area payload and keeps each area's notes", () => {
  const kitchen = makeArea({ notes: "Island and splashback" });
  const flooring = makeArea({
    id: "flooring",
    application: "Flooring",
    material: "Granite",
    stoneName: "",
    colour: "Grey",
    finish: "Honed / matte",
    area: "10",
    unit: "sqm",
    notes: "Book-matched at entry"
  });
  const payload = buildEnquiryPayload({
    ...makeForm([kitchen, flooring]),
    name: "Test Buyer",
    email: "buyer@example.com"
  }, "/requirement-builder");
  const parsed = enquirySchema.safeParse(payload);
  assert.equal(parsed.success, true, parsed.success ? "" : JSON.stringify(parsed.error.issues));
  if (parsed.success) {
    assert.equal(parsed.data.areas?.length, 2);
    assert.equal(parsed.data.areas?.[0].notes, "Island and splashback");
    assert.equal(parsed.data.areas?.[1].notes, "Book-matched at entry");
    assert.equal(parsed.data.areas?.[1].material, "Granite");
    assert.equal(parsed.data.areas?.[1].unit, "sqm");
  }
});

test("older area submissions without notes still validate, and legacy contact payloads stay compatible", () => {
  const areaWithoutNotes = {
    id: "kitchen-countertop",
    application: "Kitchen countertop",
    material: "Marble",
    stoneName: "",
    colour: "White",
    finish: "Polished",
    area: "50",
    unit: "sqft"
  };
  const withOldArea = enquirySchema.safeParse({
    audience: "Home / renovation",
    material: "Marble",
    colour: "White",
    application: "Kitchen countertop",
    areas: [areaWithoutNotes],
    unit: "sqft",
    waste: 10,
    supplyFormat: "Cut-to-size",
    thickness: "18 mm",
    resinTreatment: "Not sure / advise me",
    finish: "Polished",
    sizePreset: "Custom / not sure",
    destination: "India",
    name: "Old Submission",
    phone: "+91 90000 00000"
  });
  assert.equal(withOldArea.success, true, withOldArea.success ? "" : JSON.stringify(withOldArea.error.issues));
  if (withOldArea.success) assert.equal(withOldArea.data.areas?.[0].notes, "");

  const legacyContact = enquirySchema.safeParse({
    audience: "General enquiry",
    material: "Marble",
    stoneName: "",
    colour: "Any / recommend options",
    application: "Other",
    area: "",
    unit: "sqft",
    waste: 0,
    supplyFormat: "To be advised",
    thickness: "To be advised",
    finish: "To be advised",
    sizePreset: "To be advised",
    destination: "To be confirmed",
    timeline: "",
    name: "Contact Form",
    company: "",
    phone: "",
    email: "contact@example.com",
    projectLocation: "Mumbai",
    notes: "Please call me.",
    sourcePath: "/contact-us"
  });
  assert.equal(legacyContact.success, true, legacyContact.success ? "" : JSON.stringify(legacyContact.error.issues));

  const noContact = enquirySchema.safeParse({ ...(withOldArea.success ? withOldArea.data : {}), phone: "", email: "", name: "No Contact" });
  assert.equal(noContact.success, false);
});

test("a single area keeps its application, and missing quantities stay unset", () => {
  const kitchen = makeArea({ area: "", unit: "sqft", notes: "" });
  const payload = buildEnquiryPayload(makeForm([kitchen]), "/requirement-builder/");
  assert.equal(payload.application, "Kitchen countertop");
  assert.equal(payload.areas.length, 1);
  assert.equal(payload.area, "");
  assert.equal(payload.measuredArea, null);
  assert.equal(payload.measuredAreaSqft, null);
  assert.equal(payload.estimatedOrderAreaSqft, null);
  assert.equal(payload.estimatedOrderAreaSqm, null);
  assert.equal(payload.summary["Project total"], "Not calculated");
  assert.equal(payload.summary["Estimated order area"], "Not calculated");
  assert.equal(payload.summary.Dimensions, "Custom / not sure");
  assert.match(payload.summary["Areas and preferences"], /Kitchen countertop: Marble \(Statuario\), White, Polished, quantity not provided/);
});

test("all porcelain/sintered briefs skip resin treatment and flag missing quantities clearly", () => {
  const kitchen = makeArea({
    material: "Porcelain / sintered stone",
    stoneName: "Sintered stone",
    colour: "Beige",
    finish: "Polished",
    area: "264",
    unit: "sqft",
    notes: "Countertop and back splash and for bathroom countertop"
  });
  const wall = makeArea({
    id: "wall-cladding-feature-wall",
    application: "Wall cladding / feature wall",
    material: "Porcelain / sintered stone",
    stoneName: "Sintered stone",
    colour: "White",
    finish: "Polished",
    area: "",
    unit: "sqft",
    notes: ""
  });
  const form: RequirementForm = {
    ...makeForm([kitchen, wall]),
    resinTreatment: "Hand-applied resin (manual resin treatment)",
    resinProcess: "Surface resin coating",
    thickness: "Not sure / advise me"
  };
  assert.equal(initialRequirementForm.thickness, "Not sure / advise me");
  assert.equal(resinAppliesTo(form), false);
  assert.equal(resolveResinTreatment(form), RESIN_NOT_APPLICABLE);
  assert.equal(resolveResinProcess(form), "");

  const payload = buildEnquiryPayload(form, "/requirement-builder");
  assert.equal(payload.resinTreatment, RESIN_NOT_APPLICABLE);
  assert.equal(payload.resinProcess, "");
  assert.equal(payload.summary["Resin treatment"], RESIN_NOT_APPLICABLE);
  assert.equal(payload.summary["Resin process"], undefined);
  const areaText = payload.summary["Areas and preferences"];
  assert.match(areaText, /Kitchen countertop: Porcelain \/ sintered stone \(Sintered stone — material type only; brand\/series to confirm\), Beige, Polished, 264 sq ft — notes: Countertop and back splash and for bathroom countertop/);
  assert.match(areaText, /Wall cladding \/ feature wall: Porcelain \/ sintered stone \(Sintered stone — material type only; brand\/series to confirm\), White, Polished, quantity not provided/);
  assert.equal(areaText, `${describeArea(kitchen)}; ${describeArea(wall)}`);
  assert.match(payload.summary["Project total"], /1 of 2 areas/);
  assert.match(payload.summary["Project total"], /1 area without a quantity/);
  assert.match(payload.summary["Estimated order area"], /290\.4 sq ft/);
  assert.match(payload.summary["Estimated order area"], /on the 1 of 2 areas with quantities only/);
  assert.equal(payload.summary.Thickness, "Not sure / advise me");

  const parsed = enquirySchema.safeParse({ ...payload, name: "Pavan SN", email: "pavan@example.com" });
  assert.equal(parsed.success, true, parsed.success ? "" : JSON.stringify(parsed.error.issues));
  if (parsed.success) {
    const email = buildEnquiryEmailText(parsed.data, "CS-2026-TEST0001");
    assert.match(email, /Stone: Sintered stone — material type only; brand\/series\/shade to confirm/);
    assert.match(email, /Wall cladding \/ feature wall: Porcelain \/ sintered stone \(Sintered stone — material type only; brand\/series to confirm\), White, Polished, quantity not provided/);
    assert.match(email, /Measured area: 264 sqft \(from 1 of 2 spaces; 1 space has no quantity — team to advise\)/);
    assert.match(email, /Estimated order area: 290\.4 sq ft \/ 26\.98 m² \(calculated on the 1 of 2 spaces with quantities only — not the full project\)/);
    assert.match(email, /Resin treatment: Not applicable \(porcelain \/ sintered stone\)/);
    assert.match(email, /Resin process: Not applicable/);
    assert.match(email, /Thickness: Not sure \/ advise me/);
  }
});

test("resin treatment stays available for mixed or natural stone projects", () => {
  const marble = makeArea({ material: "Marble" });
  const porcelain = makeArea({
    id: "wall-cladding-feature-wall",
    application: "Wall cladding / feature wall",
    material: "Porcelain / sintered stone",
    area: "50"
  });
  const form: RequirementForm = {
    ...makeForm([marble, porcelain]),
    resinTreatment: "Factory resin treatment (plant-applied)",
    resinProcess: "Vacuum resin impregnation"
  };
  assert.equal(resinAppliesTo(form), true);
  assert.equal(resolveResinTreatment(form), "Factory resin treatment (plant-applied)");
  assert.equal(resolveResinProcess(form), "Vacuum resin impregnation");
  const payload = buildEnquiryPayload(form, "/requirement-builder");
  assert.equal(payload.resinTreatment, "Factory resin treatment (plant-applied)");
  assert.equal(payload.resinProcess, "Vacuum resin impregnation");
  assert.equal(payload.summary["Resin process"], "Vacuum resin impregnation");
  assert.equal(resolveResinProcess({ ...form, resinTreatment: "Not sure / advise me" }), "");
});
