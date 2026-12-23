"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { architecturalBrands, type ArchitecturalBrand } from "@/lib/architectural-brands";
import { MAX_CATALOGUE_PDF_BYTES, MAX_CATALOGUE_PDF_LABEL } from "@/lib/catalogue-limits";
import { CatalogueItemsEditor } from "@/components/CatalogueItemsEditor";

type CatalogueRow = { id: string; brand_slug: string; version_label: string; status: string; published_at: string; pdf_path: string };

export function CatalogueManager({ initial, brands = architecturalBrands }: { initial: CatalogueRow[]; brands?: ArchitecturalBrand[] }) {
  const router = useRouter();
  const [brandSlug, setBrandSlug] = useState(brands[0]?.slug ?? "techlam");
  const [versionLabel, setVersionLabel] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => { setVersionLabel(""); }, [brandSlug]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!file) { setError("Choose the PDF catalogue."); return; }
    if (file.size > MAX_CATALOGUE_PDF_BYTES) { setError(`The PDF is larger than ${MAX_CATALOGUE_PDF_LABEL}.`); return; }
    setBusy(true); setError(""); setMessage("");
    const data = new FormData();
    data.append("brandSlug", brandSlug);
    data.append("versionLabel", versionLabel);
    data.append("notes", notes);
    data.append("items", items);
    data.append("pdf", file);
    try {
      const response = await fetch("/api/admin/catalogues/", { method: "POST", body: data });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Upload failed.");
      setMessage(result.items
        ? `Published ${result.items} current item(s). The previous catalogue is archived and its items are marked discontinued.`
        : "Catalogue published, but no item list was supplied. The public page will show a 'request the current range' prompt until items are added below.");
      setVersionLabel(""); setNotes(""); setItems(""); setFile(null);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-field-grid">
      <form className="admin-field-grid admin-card" onSubmit={submit}>
        <label>Brand<select value={brandSlug} onChange={(event) => setBrandSlug(event.target.value)}>{brands.map((brand) => <option key={brand.slug} value={brand.slug}>{brand.name}</option>)}</select></label>
        <label>Version label<input value={versionLabel} onChange={(event) => setVersionLabel(event.target.value)} placeholder="2027 general catalogue" maxLength={120} required /></label>
        <label className="admin-field-wide">Notes<textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={2} maxLength={2000} placeholder="Effective date, source, revisions…" /></label>
        <label className="admin-field-wide">Current items (optional)<textarea value={items} onChange={(event) => setItems(event.target.value)} rows={8} placeholder={"One per line. Collection — Item name | optional detail\nPure — Ice\nBlaze — Snow | new for 2027"} /><small>Anything already on the site but missing here is kept in the archive as discontinued, not deleted.</small></label>
        <label className="admin-field-wide">Catalogue PDF<input type="file" accept="application/pdf,.pdf" onChange={(event) => setFile(event.target.files?.[0] ?? null)} required /><small>PDF only, up to {MAX_CATALOGUE_PDF_LABEL}.</small></label>
        {error && <p className="admin-error admin-field-wide" role="alert">{error}</p>}
        {message && <p className="admin-success admin-field-wide" role="status">{message}</p>}
        <div className="admin-edit-actions admin-field-wide"><button className="button button-dark" disabled={busy}>{busy ? "Publishing…" : "Publish catalogue"}</button></div>
      </form>

      <div className="admin-card admin-field-wide">
        <h2>Published catalogues</h2>
        {initial.length ? <ul className="admin-catalogue-list">
          {initial.map((row) => <li key={row.id}>
            <strong>{brands.find((brand) => brand.slug === row.brand_slug)?.name ?? row.brand_slug}</strong>
            <span>{row.version_label} · {row.status} · {new Date(row.published_at).toLocaleDateString()}</span>
            <Link href={`/architectural-surfaces/brands/${row.brand_slug}/`} target="_blank" rel="noreferrer">View brand page ↗</Link>
            <Link href={`/api/admin/catalogues/${row.id}/pdf/`} target="_blank" rel="noreferrer">Open PDF privately ↗</Link>
            {row.status === "active" && <CatalogueItemsEditor catalogueId={row.id} />}
          </li>)}
        </ul> : <p>No catalogues uploaded yet.</p>}
        <p className="note">PDFs stay private. The public brand page shows only the item cards you add to the active catalogue — the uploaded PDF itself is never published. If the page reports that catalogue storage is unavailable, ask your developer to finish the one-time setup.</p>
      </div>
    </div>
  );
}
