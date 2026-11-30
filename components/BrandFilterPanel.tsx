'use client';

import Link from "next/link";
import { useMemo, useState } from "react";
import { brandCountryGroups, type BrandCountryEntry } from "@/lib/architectural-brand-index";
import { colours } from "@/lib/materials";

const ANY = "Any";
const CONFIRM = "Confirm on enquiry";

type SpecKey = "colours" | "thicknesses" | "sizes";

function specOptions(key: SpecKey) {
  const values = new Set<string>();
  for (const group of brandCountryGroups) {
    for (const brand of group.brands) {
      for (const value of brand.specs?.[key] ?? []) values.add(value);
    }
  }
  if (key === "colours") {
    for (const colour of colours) {
      if (colour !== "Any / recommend options") values.add(colour);
    }
  }
  return [ANY, ...Array.from(values).sort((a, b) => a.localeCompare(b)), CONFIRM];
}

function matchingValues(values: string[] | undefined, selected: string) {
  if (selected === ANY) return true;
  if (selected === CONFIRM) return !values?.length;
  return Boolean(values?.includes(selected));
}

export function BrandFilterPanel() {
  const [country, setCountry] = useState(ANY);
  const [colour, setColour] = useState(ANY);
  const [thickness, setThickness] = useState(ANY);
  const [size, setSize] = useState(ANY);

  const groups = useMemo(() => brandCountryGroups
    .filter((group) => country === ANY || group.country === country)
    .map((group) => ({
      ...group,
      brands: group.brands.filter((brand: BrandCountryEntry) =>
        matchingValues(brand.specs?.colours, colour)
        && matchingValues(brand.specs?.thicknesses, thickness)
        && matchingValues(brand.specs?.sizes, size))
    }))
    .filter((group) => group.brands.length > 0), [country, colour, thickness, size]);

  const count = groups.reduce((total, group) => total + group.brands.length, 0);

  const enquiryHref = useMemo(() => {
    const params = new URLSearchParams({ material: "Porcelain / sintered stone" });
    if (colour !== ANY && colour !== CONFIRM && colours.includes(colour)) params.set("colour", colour);
    const notes: string[] = [];
    if (country !== ANY) notes.push(`Country: ${country}`);
    if (colour === CONFIRM) notes.push("Colour: confirm options on enquiry");
    if (thickness !== ANY) notes.push(`Thickness: ${thickness}`);
    if (size !== ANY) notes.push(`Slab size: ${size}`);
    if (notes.length) params.set("notes", `Please confirm architectural surface options for ${notes.join(", ")}.`);
    return `/requirement-builder/?${params.toString()}`;
  }, [country, colour, thickness, size]);

  return <section className="brand-filter-panel" aria-labelledby="brand-filter-title">
    <div className="section-shell">
      <div className="section-intro">
        <div><p className="eyebrow">Find a surface direction</p><h2 id="brand-filter-title">Filter the <em>brand library.</em></h2></div>
        <p>Narrow the brand reference list by country, colour direction, thickness or slab size. Exact colour, format and availability are always confirmed for the specific project.</p>
      </div>
      <div className="brand-filter-panel__controls">
        <label className="brand-filter-panel__field" htmlFor="filter-country">
          <span>Country</span>
          <select id="filter-country" value={country} onChange={(event) => setCountry(event.target.value)}>
            {[ANY, ...brandCountryGroups.map((group) => group.country)].map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </label>
        <label className="brand-filter-panel__field" htmlFor="filter-colour">
          <span>Colour direction</span>
          <select id="filter-colour" value={colour} onChange={(event) => setColour(event.target.value)}>
            {specOptions("colours").map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </label>
        <label className="brand-filter-panel__field" htmlFor="filter-thickness">
          <span>Thickness</span>
          <select id="filter-thickness" value={thickness} onChange={(event) => setThickness(event.target.value)}>
            {specOptions("thicknesses").map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </label>
        <label className="brand-filter-panel__field" htmlFor="filter-size">
          <span>Slab size</span>
          <select id="filter-size" value={size} onChange={(event) => setSize(event.target.value)}>
            {specOptions("sizes").map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </label>
      </div>
      <div className="brand-filter-panel__actions">
        <Link className="text-link" href={enquiryHref}>Send these preferences to the team <span aria-hidden="true">↗</span></Link>
        <button className="brand-filter-panel__reset" type="button" onClick={() => { setCountry(ANY); setColour(ANY); setThickness(ANY); setSize(ANY); }}>Clear filters</button>
      </div>
      <details className="brand-filter-panel__list">
        <summary>Show {count} matching brand{count === 1 ? "" : "s"}</summary>
        {count === 0
          ? <p className="catalogue-disclosure">No brand has a confirmed match for every filter. Brand ranges, colours, thicknesses and formats are confirmed on enquiry — send the preferences above to the team.</p>
          : <div className="brand-country-grid">{groups.map((group) => <article className="brand-country-group" key={group.country}>
            <header className="brand-country-group__head">
              <h3>{group.country}</h3>
              <p>{group.basis}</p>
            </header>
            <ul className="brand-country-list">{group.brands.map((brand) => <li className="brand-country-row" key={brand.name}>
              <span className="brand-country-row__name">{brand.href ? <Link href={brand.href}>{brand.name} <span aria-hidden="true">↗</span></Link> : <strong>{brand.name}</strong>}</span>
              <span className="brand-country-row__material">{brand.material}</span>
              <span className="brand-country-row__operator">{group.operatorLabel}: {brand.operator}</span>
            </li>)}</ul>
          </article>)}</div>}
      </details>
      <p className="catalogue-disclosure">Filters use only specifications already recorded for a brand. Where colour, thickness or slab size has not been published, the brand appears under “{CONFIRM}”. Colour families are indicative directions, not a stock or exact-colour guarantee. India entries are grouped by Indian manufacturer or operator, not by brand country of origin.</p>
    </div>
  </section>;
}
