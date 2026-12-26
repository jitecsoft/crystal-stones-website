'use client';

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { colours, families } from "@/lib/materials";
import {
  RESIN_NOT_APPLICABLE,
  SQFT_PER_SQM,
  applicationOptions,
  areaSqft,
  areaTotals,
  areaUnitLabel,
  audiences,
  buildEnquiryPayload,
  describeStoneName,
  destinations,
  finishes,
  hasValidQuantity,
  initialRequirementForm,
  isGenericStoneName,
  missingSpacesMentionedInNotes,
  newArea,
  resinAppliesTo,
  resinProcesses,
  resinTreatments,
  resolveApplication,
  resolveColour,
  resolveFinish,
  resolveMaterial,
  resolveResinProcess,
  resolveResinTreatment,
  sizePresets,
  stepLabels,
  supplyFormats,
  thicknessOptions,
  timelines,
  type AreaUnit,
  type ProjectArea,
  type RequirementForm
} from "@/lib/requirement-brief";

const formatNumber = (value: number) => value.toLocaleString("en-IN", { maximumFractionDigits: 1 });

export function RequirementBuilder() {
  const [form, setForm] = useState<RequirementForm>(initialRequirementForm);
  const [step, setStep] = useState(1);
  const [areaIndex, setAreaIndex] = useState(0);
  const [showTech, setShowTech] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submittingRef = useRef(false);
  const submissionRef = useRef<{ body: string; key: string } | null>(null);
  const [success, setSuccess] = useState<{ reference: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const areaHeadingRef = useRef<HTMLHeadingElement>(null);
  const successHeadingRef = useRef<HTMLHeadingElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const focusAreaRef = useRef(false);
  const hasMounted = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const rawMaterial = params.get("material");
    const rawColour = params.get("colour");
    const rawStone = params.get("stone");
    const rawApplication = params.get("application");
    const rawFinish = params.get("finish");
    const rawNotes = params.get("notes");
    if (!rawMaterial && !rawColour && !rawStone && !rawApplication && !rawFinish && !rawNotes) return;

    const material = resolveMaterial(rawMaterial);
    const colour = resolveColour(rawColour);
    const finish = resolveFinish(rawFinish);
    const application = resolveApplication(rawApplication);
    const stone = rawStone?.trim() || "";
    const notes = rawNotes || "";

    setForm((current) => {
      const next: RequirementForm = {
        ...current,
        ...(material ? { material } : {}),
        ...(colour ? { colour } : {}),
        ...(stone ? { stoneName: stone } : {}),
        ...(finish ? { finish } : {}),
        ...(notes ? { notes } : {})
      };
      let areas = current.areas.map((area) => ({
        ...area,
        ...(material ? { material } : {}),
        ...(colour ? { colour } : {}),
        ...(stone ? { stoneName: stone } : {}),
        ...(finish ? { finish } : {})
      }));
      if (application) {
        const existing = areas.find((area) => area.application === application);
        areas = [existing ?? newArea(application, next)];
      }
      return { ...next, areas };
    });
    if (application) setAreaIndex(0);
  }, []);

  useEffect(() => {
    if (success) {
      successHeadingRef.current?.focus();
      return;
    }
    if (!hasMounted.current) {
      hasMounted.current = true;
      return;
    }
    stepHeadingRef.current?.focus();
  }, [step, success]);

  useEffect(() => {
    if (step === 2 && focusAreaRef.current) {
      focusAreaRef.current = false;
      areaHeadingRef.current?.focus();
    }
  }, [areaIndex, step]);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  const safeAreaIndex = Math.min(areaIndex, Math.max(0, form.areas.length - 1));
  const activeArea = form.areas[safeAreaIndex];
  const totals = areaTotals(form.areas);
  const remainingUnmeasured = form.areas.length - totals.counted.length;
  const orderSqft = totals.totalSqft * (1 + form.waste / 100);
  const orderSqm = orderSqft / SQFT_PER_SQM;
  const noteWarnings = missingSpacesMentionedInNotes(form.areas);
  const activeNoteWarnings = activeArea ? noteWarnings.get(activeArea.id) ?? [] : [];
  const resinApplicable = resinAppliesTo(form);
  const effectiveResinTreatment = resolveResinTreatment(form);
  const effectiveResinProcess = resolveResinProcess(form);

  const update = <K extends keyof RequirementForm>(key: K, value: RequirementForm[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  // Top-level material and stone name act as defaults for the selected areas.
  // Editing them updates only areas still using the previous default, so a
  // per-area override is never silently overwritten.
  const setPrimaryMaterial = (value: string) => setForm((current) => ({
    ...current,
    material: value,
    areas: current.areas.map((area) => area.material === current.material ? { ...area, material: value } : area)
  }));

  const setPrimaryStone = (value: string) => setForm((current) => ({
    ...current,
    stoneName: value,
    areas: current.areas.map((area) => area.stoneName === current.stoneName ? { ...area, stoneName: value } : area)
  }));

  const toggleArea = (application: string) => {
    setError("");
    const existingIndex = form.areas.findIndex((area) => area.application === application);
    if (existingIndex >= 0) {
      const nextAreas = form.areas.filter((area) => area.application !== application);
      setForm((current) => ({ ...current, areas: nextAreas }));
      setAreaIndex((current) => {
        if (!nextAreas.length) return 0;
        if (existingIndex < current) return current - 1;
        return Math.min(current, nextAreas.length - 1);
      });
    } else {
      setForm((current) => ({ ...current, areas: [...current.areas, newArea(application, current)] }));
    }
  };

  const updateArea = (id: string, patch: Partial<ProjectArea>) => setForm((current) => ({
    ...current,
    areas: current.areas.map((area) => area.id === id ? { ...area, ...patch } : area)
  }));

  const switchAreaUnit = (area: ProjectArea, nextUnit: AreaUnit) => {
    if (area.unit === nextUnit) return;
    const value = Number(area.area);
    let nextArea = area.area;
    if (area.area.trim() !== "" && Number.isFinite(value) && value > 0) {
      const sqft = areaSqft(area);
      const converted = nextUnit === "sqm" ? sqft / SQFT_PER_SQM : sqft;
      nextArea = String(nextUnit === "sqm" ? Math.round(converted * 100) / 100 : Math.round(converted * 10) / 10);
    }
    updateArea(area.id, { unit: nextUnit, area: nextArea });
  };

  const goToStep = (target: number) => {
    if (target >= step) return;
    setError("");
    setStep(target);
  };

  const goToArea = (index: number) => {
    setError("");
    focusAreaRef.current = true;
    setAreaIndex(index);
  };

  const goNext = () => {
    setError("");
    if (step === 1) {
      if (!form.material) return setError("Choose a material type or select the option for guidance.");
      if (!form.areas.length) return setError("Select at least one space that needs stone.");
      setAreaIndex((current) => Math.min(current, form.areas.length - 1));
      setStep(2);
      return;
    }
    if (step === 2) {
      const invalidIndex = form.areas.findIndex((area) => area.area.trim() !== "" && !(Number(area.area) > 0));
      if (invalidIndex >= 0) {
        const invalid = form.areas[invalidIndex];
        setAreaIndex(invalidIndex);
        return setError(`Enter a valid approximate area for ${invalid.application}, or leave it blank.`);
      }
      setStep(3);
      return;
    }
    if (step === 3) setStep(4);
  };

  const goBack = () => {
    setError("");
    setStep((current) => Math.max(1, current - 1));
  };

  const previousArea = () => {
    if (safeAreaIndex > 0) goToArea(safeAreaIndex - 1);
  };

  const nextArea = () => {
    setError("");
    if (!activeArea) return;
    if (activeArea.area.trim() !== "" && !(Number(activeArea.area) > 0)) {
      return setError(`Enter a valid approximate area for ${activeArea.application}, or leave it blank.`);
    }
    if (safeAreaIndex < form.areas.length - 1) goToArea(safeAreaIndex + 1);
  };

  const editArea = (id: string) => {
    const index = form.areas.findIndex((area) => area.id === id);
    setError("");
    focusAreaRef.current = true;
    setAreaIndex(index >= 0 ? index : 0);
    setStep(2);
  };

  const submit = async () => {
    if (submittingRef.current) return;
    setError("");
    if (!form.name.trim()) return setError("Please enter your name.");
    if (!form.email.trim() && !form.phone.trim()) return setError("Please provide an email address or phone number.");
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setError("Enter a valid email address or leave email blank and provide a phone number.");
    submittingRef.current = true;
    setBusy(true);
    try {
      const body = JSON.stringify(buildEnquiryPayload(form, window.location.pathname));
      // Reuse the same opaque key on retry, but generate a fresh one when the customer changes the brief.
      if (submissionRef.current?.body !== body) submissionRef.current = { body, key: `${new Date().getUTCFullYear()}-${crypto.randomUUID()}` };
      const response = await fetch("/api/enquiries/", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Requirement-Id": submissionRef.current!.key },
        body
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 409) submissionRef.current = null;
        throw new Error(data.error || "We could not submit your request. Please try again.");
      }
      setSuccess({ reference: data.reference });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong. Please try again.");
    } finally {
      submittingRef.current = false;
      setBusy(false);
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (step < stepLabels.length) goNext();
    else void submit();
  };

  const copyReference = async () => {
    if (!success) return;
    try {
      await navigator.clipboard.writeText(success.reference);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  if (success) return <div className="form-success">
    <p className="eyebrow">Requirement received</p>
    <h2 ref={successHeadingRef} tabIndex={-1}>Thank you. Your brief is ready for review.</h2>
    <p>Reference: <strong>{success.reference}</strong> <button className="text-button" type="button" onClick={copyReference}>{copied ? "Copied" : "Copy reference"}</button></p>
    <p>Keep this reference for follow-up. The Crystal Stones team will contact you using the details provided.</p>
    <div className="builder-success__next">
      <div><span>01</span><strong>We review the brief</strong><small>The team checks the material direction, quantity and application details you shared.</small></div>
      <div><span>02</span><strong>We confirm the details</strong><small>Origin, finish, technical suitability and current availability are checked for the project.</small></div>
      <div><span>03</span><strong>You receive a response</strong><small>We come back with the relevant next step, documentation or quotation direction.</small></div>
    </div>
    <div className="builder-success__actions"><Link className="button button-dark" href="/all-materials/">Explore the material library <span aria-hidden="true">↗</span></Link><Link className="text-link" href="/">Back to home</Link></div>
  </div>;

  return <div className="builder-shell">
    <div className="builder-panel">
      <ol className="stepper" aria-label="Project brief steps">
        {stepLabels.map((label, index) => {
          const number = index + 1;
          const active = step === number;
          const complete = step > number;
          return <li key={label}>
            <button
              type="button"
              className={`step ${active ? "active" : ""} ${complete ? "complete" : ""}`}
              aria-current={active ? "step" : undefined}
              disabled={!complete}
              onClick={() => complete && goToStep(number)}
            >
              <span className="step-number">{complete ? "✓" : number}</span><span>{label}</span>
            </button>
          </li>;
        })}
      </ol>

      <form onSubmit={handleSubmit} noValidate {...({ toolname: "crystal_stones_requirement_brief", tooldescription: "Build a structured stone requirement brief with material, application, area and timing for a Crystal Stones quotation." } as Record<string, string>)}>
        {error && <div className="form-error" role="alert" tabIndex={-1} ref={errorRef}>{error}</div>}

        {step === 1 && <div className="form-section">
          <h2 ref={stepHeadingRef} tabIndex={-1}>Start with the project and the spaces.</h2>
          <p className="form-help">Pick what you know today. You can choose a different material, colour and finish for every space — you&apos;ll set each one up next.</p>
          <div className="form-grid">
            <fieldset className="field full form-fieldset">
              <legend>Who is this requirement for? *</legend>
              <div className="choice-grid">{audiences.map((value, index) => <div className="choice" key={value}><input type="radio" name="audience" id={`aud-${index}`} checked={form.audience === value} onChange={() => update("audience", value)} /><label htmlFor={`aud-${index}`}>{value}</label></div>)}</div>
            </fieldset>
            <div className="field"><label htmlFor="material">Material type *</label><select id="material" value={form.material} onChange={(event) => setPrimaryMaterial(event.target.value)}>{families.map((value) => <option key={value}>{value}</option>)}</select><small className="field-hint">A starting direction — each space can be changed next.</small></div>
            <div className="field">
              <label htmlFor="stone-name">Specific stone / product name</label>
              <input id="stone-name" value={form.stoneName} onChange={(event) => setPrimaryStone(event.target.value)} placeholder="Brand, series or shade — leave blank if unsure" />
              {isGenericStoneName(form.stoneName)
                ? <small className="field-hint field-warning">&ldquo;{form.stoneName.trim()}&rdquo; describes the material type, not a specific product. Add the brand, series or shade — or leave it blank and the team can suggest options.</small>
                : <small className="field-hint">Brand, series or shade if known. Leave blank for recommendations.</small>}
            </div>
            <fieldset className="field full form-fieldset">
              <legend>Which spaces need stone? Select all that apply. *</legend>
              <div className="choice-grid">{applicationOptions.map((application, index) => {
                const checked = form.areas.some((area) => area.application === application);
                return <div className="choice choice--check" key={application}><input type="checkbox" id={`area-choice-${index}`} checked={checked} onChange={() => toggleArea(application)} /><label htmlFor={`area-choice-${index}`}>{application}</label></div>;
              })}</div>
              <p className="brief-note" role="status">{form.areas.length ? `${form.areas.length} ${form.areas.length === 1 ? "space" : "spaces"} selected: ${form.areas.map((area) => area.application).join(", ")}.` : "Select at least one space to continue."}</p>
            </fieldset>
          </div>
        </div>}

        {step === 2 && activeArea && <div className="form-section">
          <h2 ref={stepHeadingRef} tabIndex={-1}>Set the stone for each space.</h2>
          <p className="form-help">Go through your selected spaces one at a time. Each space keeps its own material, colour, finish and quantity.</p>
          <div className="area-tabs" role="group" aria-label="Selected spaces">
            {form.areas.map((area, index) => <button
              type="button"
              key={area.id}
              className="area-tab"
              aria-current={index === safeAreaIndex ? "true" : undefined}
              onClick={() => goToArea(index)}
            >
              <span className="area-tab__number">{index + 1}</span><span>{area.application}</span>
            </button>)}
          </div>

          <div className="area-editor">
            <div className="area-editor__head">
              <div>
                <p className="eyebrow">Area {safeAreaIndex + 1} of {form.areas.length}</p>
                <h3 ref={areaHeadingRef} tabIndex={-1}>{activeArea.application}</h3>
              </div>
              <span className="area-editor__badge">{activeArea.material} · {activeArea.colour}</span>
            </div>
            <p className="area-editor__hint">Choose the stone and approximate quantity for this space only.</p>
            <div className="form-grid">
              <div className="field"><label htmlFor={`area-material-${activeArea.id}`}>Material category</label><select id={`area-material-${activeArea.id}`} value={activeArea.material} onChange={(event) => updateArea(activeArea.id, { material: event.target.value })}>{families.map((value) => <option key={value}>{value}</option>)}</select></div>
              <div className="field">
                <label htmlFor={`area-stone-${activeArea.id}`}>Named stone / product (if known)</label>
                <input id={`area-stone-${activeArea.id}`} value={activeArea.stoneName} onChange={(event) => updateArea(activeArea.id, { stoneName: event.target.value })} placeholder="Brand, series or shade — optional" />
                {isGenericStoneName(activeArea.stoneName)
                  ? <small className="field-hint field-warning">&ldquo;{activeArea.stoneName.trim()}&rdquo; is the material category, not a product name. Add a brand, series or shade — or clear it if you want suggestions.</small>
                  : null}
              </div>
              <div className="field"><label htmlFor={`area-colour-${activeArea.id}`}>Preferred colour</label><select id={`area-colour-${activeArea.id}`} value={activeArea.colour} onChange={(event) => updateArea(activeArea.id, { colour: event.target.value })}>{colours.map((value) => <option key={value}>{value}</option>)}</select></div>
              <div className="field"><label htmlFor={`area-finish-${activeArea.id}`}>Preferred finish</label><select id={`area-finish-${activeArea.id}`} value={activeArea.finish} onChange={(event) => updateArea(activeArea.id, { finish: event.target.value })}>{finishes.map((value) => <option key={value}>{value}</option>)}</select></div>
              <div className="field">
                <label htmlFor={`area-quantity-${activeArea.id}`}>Approximate area for this space (if known)</label>
                <input id={`area-quantity-${activeArea.id}`} type="number" inputMode="decimal" min="0" step="any" value={activeArea.area} onChange={(event) => updateArea(activeArea.id, { area: event.target.value })} placeholder="e.g. 120 — leave blank if unknown" />
              </div>
              <fieldset className="unit-field">
                <legend>Area unit</legend>
                <div className="unit-switch">
                  {(["sqft", "sqm"] as AreaUnit[]).map((unit) => <span key={unit}>
                    <input
                      type="radio"
                      name={`area-unit-${activeArea.id}`}
                      id={`area-unit-${activeArea.id}-${unit}`}
                      checked={activeArea.unit === unit}
                      onChange={() => switchAreaUnit(activeArea, unit)}
                    />
                    <label htmlFor={`area-unit-${activeArea.id}-${unit}`}>{unit === "sqft" ? "sq ft" : "m²"}</label>
                  </span>)}
                </div>
              </fieldset>
              <p className="area-quantity-hint">Enter the floor or surface area for this space only. Leave it blank if not known yet &mdash; the team can advise. <strong>sq ft</strong> (square feet) is common in India; <strong>m²</strong> (square metres) is common internationally. Switching units converts the number automatically.</p>
              <div className="field full">
                <label htmlFor={`area-notes-${activeArea.id}`}>Notes or reference for this space (optional)</label>
                <textarea id={`area-notes-${activeArea.id}`} value={activeArea.notes} onChange={(event) => updateArea(activeArea.id, { notes: event.target.value })} placeholder="For this space only — e.g. island and splashback, book-matched, or a drawing to follow" />
                {activeNoteWarnings.length > 0 && <p className="field-warning">This note mentions {activeNoteWarnings.join(", ")}, but {activeNoteWarnings.length === 1 ? "that space isn't" : "those spaces aren't"} selected. Go back to Step 1 to add {activeNoteWarnings.length === 1 ? "it" : "them"} so each space gets its own quantity.</p>}
                <small className="field-hint">Notes apply to this space only. If the stone is also needed in another space (for example a bathroom vanity), add that space in Step 1.</small>
              </div>
            </div>
          </div>

          {totals.counted.length > 0 && <div className="project-total" aria-live="polite">
            <div>
              <span className="project-total__label">Project total so far</span>
              <strong>{formatNumber(totals.totalSqft)} sq ft <small>≈ {formatNumber(totals.totalSqm)} m²</small></strong>
            </div>
            <p>Included: {totals.counted.map((area) => `${area.application} (${formatNumber(Number(area.area))} ${areaUnitLabel(area.unit)})`).join(", ")}.{remainingUnmeasured > 0 ? ` ${remainingUnmeasured} selected ${remainingUnmeasured === 1 ? "space has" : "spaces have"} no quantity yet.` : ""}</p>
          </div>}

          <div className="area-nav">
            <button type="button" className="button button-outline" onClick={previousArea} disabled={safeAreaIndex === 0}>← Previous area</button>
            <span className="area-nav__count" aria-live="polite">Area {safeAreaIndex + 1} of {form.areas.length}</span>
            <button type="button" className="button button-outline" onClick={nextArea} disabled={safeAreaIndex >= form.areas.length - 1}>Next area →</button>
          </div>
        </div>}

        {step === 3 && <div className="form-section">
          <h2 ref={stepHeadingRef} tabIndex={-1}>Delivery and project logistics.</h2>
          <p className="form-help">Share what you know. We can confirm the rest with you.</p>
          <div className="form-grid">
            <div className="field"><label htmlFor="destination">Delivery destination *</label><select id="destination" value={form.destination} onChange={(event) => update("destination", event.target.value)}>{destinations.map((value) => <option key={value}>{value}</option>)}</select></div>
            <div className="field"><label htmlFor="timeline">Expected timeline</label><select id="timeline" value={form.timeline} onChange={(event) => update("timeline", event.target.value)}>{timelines.map((value) => <option key={value}>{value}</option>)}</select></div>
            <div className="field"><label htmlFor="location">Project city and country</label><input id="location" autoComplete="address-level2" value={form.projectLocation} onChange={(event) => update("projectLocation", event.target.value)} placeholder="e.g. Bengaluru, India or Dubai, UAE" /></div>
            <div className="field"><label htmlFor="format">Supply format</label><select id="format" value={form.supplyFormat} onChange={(event) => update("supplyFormat", event.target.value)}>{supplyFormats.map((value) => <option key={value}>{value}</option>)}</select></div>
            <div className="field"><label htmlFor="size">Piece / slab dimensions</label><select id="size" value={form.sizePreset} onChange={(event) => update("sizePreset", event.target.value)}>{sizePresets.map((value) => <option key={value}>{value}</option>)}</select></div>
            {form.sizePreset === "Custom dimensions" && <>
              <div className="field"><label htmlFor="length">Length (mm)</label><input id="length" type="number" inputMode="numeric" min="1" value={form.customLength} onChange={(event) => update("customLength", event.target.value)} /></div>
              <div className="field"><label htmlFor="width">Width (mm)</label><input id="width" type="number" inputMode="numeric" min="1" value={form.customWidth} onChange={(event) => update("customWidth", event.target.value)} /></div>
            </>}
            <div className="field full"><label htmlFor="piece-qty">Known number of slabs / tiles / pieces (optional)</label><input id="piece-qty" value={form.pieceQuantity} onChange={(event) => update("pieceQuantity", event.target.value)} placeholder="e.g. 24 slabs, 180 tiles, or leave blank" /></div>
          </div>

          <div className="disclosure">
            <button
              type="button"
              className="disclosure-toggle"
              aria-expanded={showTech}
              aria-controls="technical-details"
              onClick={() => setShowTech((current) => !current)}
            >
              <span>Optional technical details — thickness, resin and cutting allowance</span>
              <span className="disclosure-toggle__icon" aria-hidden="true">{showTech ? "−" : "+"}</span>
            </button>
            <p className="disclosure__hint">Only set these if you already have a preference. Anything left as &ldquo;Not sure / advise me&rdquo; is confirmed by the team &mdash; it is not taken as a selection.</p>
            {showTech && <div id="technical-details" className="technical-details">
              <div className="form-grid">
                <div className="field"><label htmlFor="thickness">Thickness</label><select id="thickness" value={form.thickness} onChange={(event) => update("thickness", event.target.value)}>{thicknessOptions.map((value) => <option key={value}>{value}</option>)}</select><small className="field-hint">Slab thicknesses vary by stone and lot &mdash; 15&ndash;20 mm is typical for marble slabs. Leave as &ldquo;Not sure / advise me&rdquo; if you want the team to confirm.</small></div>
                {resinApplicable ? <>
                  <div className="field"><label htmlFor="resin">Resin treatment</label><select id="resin" value={form.resinTreatment} onChange={(event) => update("resinTreatment", event.target.value)}>{resinTreatments.map((value) => <option key={value}>{value}</option>)}</select><small className="field-hint">Resin fills cracks, fissures and surface voids. Hand-applied resin is done manually on the slab; factory resin is applied in a processing plant.</small></div>
                  {form.resinTreatment.startsWith("Factory") && <div className="field"><label htmlFor="resin-process">Factory resin process (if known)</label><select id="resin-process" value={form.resinProcess} onChange={(event) => update("resinProcess", event.target.value)}><option value="">Not specified / confirm with the team</option>{resinProcesses.map((value) => <option key={value}>{value}</option>)}</select><small className="field-hint">Factory resin does not automatically mean vacuum treatment — the exact process is confirmed per lot.</small></div>}
                </> : <div className="field full">
                  <span className="field-label">Resin treatment</span>
                  <p className="tech-note">Not applicable &mdash; all selected spaces use porcelain / sintered stone. This will be recorded as &ldquo;{RESIN_NOT_APPLICABLE}&rdquo;.</p>
                </div>}
                <div className="field full"><label htmlFor="waste">Cutting / wastage allowance: {form.waste}%</label><input id="waste" type="range" min="0" max="20" step="5" value={form.waste} onChange={(event) => update("waste", Number(event.target.value))} /><div className="range-scale" aria-hidden="true"><span>0%</span><span>10%</span><span>20%</span></div><small className="field-hint">10% is a planning starting point &mdash; adjust only if your installer has advised a different cut allowance.</small></div>
                {totals.counted.length > 0 && <div className="field full"><div className="qty-result"><span>{remainingUnmeasured > 0 ? "Estimated material area from provided quantities" : "Estimated material area including allowance"}</span><strong>{formatNumber(orderSqft)} sq ft</strong><span>≈ {formatNumber(orderSqm)} m² · measured total: {formatNumber(totals.totalSqft)} sq ft across {totals.counted.length} of {form.areas.length} spaces{remainingUnmeasured > 0 ? ` — ${remainingUnmeasured} ${remainingUnmeasured === 1 ? "space has" : "spaces have"} no quantity yet` : ""}</span></div></div>}
              </div>
            </div>}
          </div>
        </div>}

        {step === 4 && <div className="form-section">
          <h2 ref={stepHeadingRef} tabIndex={-1}>Review your brief and share your details.</h2>
          <p className="form-help">Check each space below — you can edit any of them. Then add contact details so the team can respond.</p>
          <div className="brief-review">
            <div className="review-areas">
              {form.areas.map((area) => <article className="review-area" key={area.id}>
                <div className="review-area__head">
                  <h3>{area.application}</h3>
                  <button type="button" className="review-area__edit" onClick={() => editArea(area.id)} aria-label={`Edit ${area.application}`}>Edit</button>
                </div>
                <dl className="review-area__grid">
                  <div><dt>Material</dt><dd>{area.material}</dd></div>
                  <div><dt>Stone / product</dt><dd className={isGenericStoneName(area.stoneName) ? "review-flag" : undefined}>{describeStoneName(area.stoneName)}</dd></div>
                  <div><dt>Colour</dt><dd>{area.colour}</dd></div>
                  <div><dt>Finish</dt><dd>{area.finish}</dd></div>
                  <div><dt>Approximate area</dt><dd>{hasValidQuantity(area) ? `${formatNumber(Number(area.area))} ${areaUnitLabel(area.unit)}` : "Not specified — team to advise"}</dd></div>
                </dl>
                {area.notes.trim() && <p className="review-area__notes"><strong>Notes:</strong> {area.notes}</p>}
              </article>)}
            </div>

            <div className="review-logistics">
              <h3>Project logistics</h3>
              <dl className="review-logistics__grid">
                <div><dt>Delivery</dt><dd>{form.destination}</dd></div>
                <div><dt>Timeline</dt><dd>{form.timeline}</dd></div>
                <div><dt>Project location</dt><dd>{form.projectLocation || "Not specified"}</dd></div>
                <div><dt>Supply format</dt><dd>{form.supplyFormat}</dd></div>
                <div><dt>Dimensions</dt><dd>{form.sizePreset === "Custom dimensions" ? `${form.customLength || "?"} × ${form.customWidth || "?"} mm` : form.sizePreset}</dd></div>
                <div><dt>Piece / slab count</dt><dd>{form.pieceQuantity || "Not specified — team to advise"}</dd></div>
                <div><dt>Thickness</dt><dd>{form.thickness === "Not sure / advise me" ? "To be advised" : form.thickness}</dd></div>
                <div><dt>Resin treatment</dt><dd>{!resinApplicable ? RESIN_NOT_APPLICABLE : effectiveResinTreatment.startsWith("Not sure") ? "To be advised" : effectiveResinTreatment.replace(" (manual resin treatment)", "").replace(" (plant-applied)", "")}</dd></div>
                {resinApplicable && effectiveResinProcess && <div><dt>Resin process</dt><dd>{effectiveResinProcess}</dd></div>}
                <div><dt>Cutting allowance</dt><dd>{form.waste}%</dd></div>
              </dl>
              {totals.counted.length > 0 && <div className="review-total">
                <div>
                  <span className="eyebrow">{remainingUnmeasured > 0 ? "Project total so far" : "Project total"}</span>
                  <strong>{formatNumber(totals.totalSqft)} sq ft <small>≈ {formatNumber(totals.totalSqm)} m²</small></strong>
                </div>
                <p>Included: {totals.counted.map((area) => area.application).join(", ")}.{remainingUnmeasured > 0 ? ` ${remainingUnmeasured} selected ${remainingUnmeasured === 1 ? "space has" : "spaces have"} no quantity yet — team to advise.` : ""} Estimated order area including {form.waste}% allowance{remainingUnmeasured > 0 ? " on provided quantities only" : ""}: {formatNumber(orderSqft)} sq ft (≈ {formatNumber(orderSqm)} m²).</p>
              </div>}
            </div>

            <div className="form-grid">
              <div className="field"><label htmlFor="name">Full name *</label><input id="name" autoComplete="name" value={form.name} onChange={(event) => update("name", event.target.value)} /></div>
              <div className="field"><label htmlFor="company">Company / practice</label><input id="company" autoComplete="organization" value={form.company} onChange={(event) => update("company", event.target.value)} /></div>
              <div className="field"><label htmlFor="phone">Phone / WhatsApp (or provide email)</label><input id="phone" autoComplete="tel" value={form.phone} onChange={(event) => update("phone", event.target.value)} placeholder="Include country code for international enquiries" /></div>
              <div className="field"><label htmlFor="email">Email address (or provide phone)</label><input id="email" type="email" autoComplete="email" value={form.email} onChange={(event) => update("email", event.target.value)} /></div>
              <div className="field full"><label htmlFor="notes">Additional requirements (optional)</label><textarea id="notes" value={form.notes} onChange={(event) => update("notes", event.target.value)} placeholder="Timeline, delivery details, drawings, cut-outs, edge profiles or other notes" /></div>
            </div>
          </div>
        </div>}

        <div className="form-actions">
          {step > 1 ? <button className="button button-outline" type="button" onClick={goBack}>← Back</button> : <span className="muted" style={{ fontSize: 10 }}>Step 1 of {stepLabels.length}</span>}
          {step < stepLabels.length
            ? <button className="button button-dark" type="submit">{step === 2 ? "Continue to logistics" : "Continue"} <span aria-hidden="true">→</span></button>
            : <button className="button button-dark" type="submit" disabled={busy}>{busy ? "Submitting…" : "Submit requirement ↗"}</button>}
        </div>
      </form>
      <p className="note">Area estimates help start the quotation and are not a guaranteed slab count or cutting yield. Do not include confidential information. By submitting, you ask Crystal Stones to contact you about this requirement.</p>
    </div>
  </div>;
}
