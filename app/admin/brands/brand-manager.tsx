"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { brandGroups, type BrandGroupSlug } from "@/lib/architectural-brands";
import type { BrandRow } from "@/lib/brands/merge";

type Values = {
  name: string;
  producer: string;
  group: BrandGroupSlug;
  category: string;
  summary: string;
  applications: string;
  status: "draft" | "published";
  sort_order: number;
};

const emptyValues: Values = {
  name: "",
  producer: "",
  group: "porcelain",
  category: "",
  summary: "",
  applications: "",
  status: "draft",
  sort_order: 100
};

const toList = (value: string) => value.split(",").map((item) => item.trim()).filter(Boolean);
const fromList = (value: string[]) => value.join(", ");

function valuesFromRow(row: BrandRow): Values {
  return {
    name: row.name,
    producer: row.producer,
    group: row.group_slug,
    category: row.category,
    summary: row.summary,
    applications: fromList(row.applications),
    status: row.status,
    sort_order: row.sort_order
  };
}

export function BrandManager({ initial, builtIn }: { initial: BrandRow[]; builtIn: string[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [values, setValues] = useState<Values>(emptyValues);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Keep the list in step when the server page refreshes with new rows.
  useEffect(() => { setRows(initial); }, [initial]);

  const set = <K extends keyof Values>(key: K, value: Values[K]) => setValues((current) => ({ ...current, [key]: value }));

  function startNew() {
    setEditingId(null);
    setValues(emptyValues);
    setError("");
    setMessage("");
  }

  function startEdit(row: BrandRow) {
    setEditingId(row.slug);
    setValues(valuesFromRow(row));
    setError("");
    setMessage("");
  }

  async function save() {
    setBusy(true); setError(""); setMessage("");
    try {
      const payload = {
        name: values.name,
        producer: values.producer,
        group: values.group,
        category: values.category,
        summary: values.summary,
        applications: toList(values.applications),
        status: values.status,
        sort_order: Number(values.sort_order) || 100
      };
      const row = rows.find((item) => item.slug === editingId);
      const editing = Boolean(editingId && row?.id);
      const response = await fetch(editing ? `/api/admin/brands/${row!.id}` : "/api/admin/brands", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Could not save this brand.");
      const saved: BrandRow = {
        id: editing ? row!.id : result.id,
        slug: editing ? row!.slug : result.slug,
        name: payload.name,
        producer: payload.producer,
        group_slug: payload.group,
        category: payload.category,
        summary: payload.summary,
        applications: payload.applications,
        status: payload.status,
        sort_order: payload.sort_order
      };
      // Show the saved brand immediately; the refresh below reconciles with
      // the server without the list appearing to lose it.
      setRows((current) => editing ? current.map((item) => item.id === saved.id ? saved : item) : [saved, ...current]);
      setMessage(editing ? "Brand updated." : values.status === "published" ? "Brand published — it is now on the website." : "Brand saved as a draft.");
      setEditingId(null);
      setValues(emptyValues);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save this brand.");
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(row: BrandRow) {
    setBusy(true); setError(""); setMessage("");
    try {
      const action = row.status === "published" ? "unpublish" : "publish";
      const response = await fetch(`/api/admin/brands/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Could not change this brand.");
      setRows((current) => current.map((item) => item.slug === row.slug ? { ...item, status: action === "publish" ? "published" : "draft" } : item));
      setMessage(action === "publish" ? `${row.name} is now on the website.` : `${row.name} is hidden from the website.`);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not change this brand.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(row: BrandRow) {
    if (!window.confirm(`Remove ${row.name}? Its brand page will stop working. Uploaded catalogues stay in the archive.`)) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/admin/brands/${row.id}`, { method: "DELETE" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Could not remove this brand.");
      setRows((current) => current.filter((item) => item.slug !== row.slug));
      if (editingId === row.slug) startNew();
      setMessage(`${row.name} removed.`);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not remove this brand.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="admin-brand-manager">
    <form className="admin-field-grid admin-product-form" onSubmit={(event) => { event.preventDefault(); save(); }}>
      <div className="admin-field-wide admin-product-form__hint">
        <strong>{editingId ? "Editing a brand" : "Add a brand"}</strong>{" "}
        {editingId ? "Save your changes, or start a new brand instead." : "Brands appear in the Architectural surfaces menu, the brand library and their own page. Add a photo in the Image Library and associate it with the brand to give it a hero image."}
      </div>
      <label>Brand name<input value={values.name} onChange={(event) => set("name", event.target.value)} maxLength={80} required /></label>
      <label>Made by<small>Manufacturer or company, e.g. Iris Ceramica Group</small><input value={values.producer} onChange={(event) => set("producer", event.target.value)} maxLength={120} /></label>
      <label>Material group<select value={values.group} onChange={(event) => set("group", event.target.value as BrandGroupSlug)}>{brandGroups.map((group) => <option key={group.slug} value={group.slug}>{group.label}</option>)}</select></label>
      <label>Material type<small>Short wording shown on cards, e.g. Porcelain slabs</small><input value={values.category} onChange={(event) => set("category", event.target.value)} maxLength={80} /></label>
      <label className="admin-field-wide">Short description<small>One or two sentences. Shown on the brand card and its page.</small><textarea value={values.summary} onChange={(event) => set("summary", event.target.value)} maxLength={600} rows={3} /></label>
      <label className="admin-field-wide">Where it is used<small>Comma-separated, e.g. Kitchen countertop, Wall cladding, Flooring</small><input value={values.applications} onChange={(event) => set("applications", event.target.value)} /></label>
      <label>Order in the menu<small>Lower numbers appear first</small><input type="number" min={0} max={999} value={values.sort_order} onChange={(event) => set("sort_order", Number(event.target.value))} /></label>
      <label className="admin-check"><input type="checkbox" checked={values.status === "published"} onChange={(event) => set("status", event.target.checked ? "published" : "draft")} /> Show this brand on the website</label>
      {error && <p className="admin-error admin-field-wide" role="alert">{error}</p>}
      {message && <p className="admin-success admin-field-wide" role="status">{message}</p>}
      <div className="admin-edit-actions admin-field-wide">
        <button className="button button-dark" disabled={busy}>{busy ? "Working…" : editingId ? "Save changes" : "Add brand"}</button>
        {editingId && <button type="button" className="button button-outline" disabled={busy} onClick={startNew}>Start a new brand</button>}
      </div>
    </form>

    <section className="admin-brand-list" aria-label="Brands added by the team">
      <h2>Brands you added</h2>
      {rows.length === 0
        ? <p className="note">No brands added yet. Use the form above to add the first one.</p>
        : <div className="admin-product-list">{rows.map((row) => <article className="admin-product" key={row.slug}>
          <div className="admin-product__main">
            <div className="admin-product__title">
              <h3>{row.name}</h3>
              <span className={`admin-status admin-status--${row.status === "published" ? "published" : "review_needed"}`}>{row.status === "published" ? "live" : "draft"}</span>
            </div>
            <p className="admin-product__meta">{row.producer || "Maker not set"} · {brandGroups.find((group) => group.slug === row.group_slug)?.label ?? row.group_slug} · /{row.slug}/</p>
            {row.summary && <p className="admin-product__summary">{row.summary}</p>}
          </div>
          <div className="admin-product__actions">
            <button type="button" className="button button-outline" disabled={busy} onClick={() => startEdit(row)}>Edit</button>
            <button type="button" className="button button-outline" disabled={busy} onClick={() => changeStatus(row)}>{row.status === "published" ? "Hide" : "Publish"}</button>
            <button type="button" className="admin-product__delete" disabled={busy} onClick={() => remove(row)}>Remove</button>
          </div>
        </article>)}</div>}
      <p className="note">A brand page shows the catalogue you upload under Catalogues, plus any photos tagged to the brand in the Image Library.</p>
    </section>

    <section className="admin-brand-list" aria-label="Brands included with the site">
      <h2>Included with the site</h2>
      <p className="note">These brands were built with the website. They are listed here for reference; add your own brands above.</p>
      <p className="admin-brand-builtin">{builtIn.join(" · ")}</p>
    </section>
  </div>;
}
