"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export function CatalogueItemsEditor({ catalogueId }: { catalogueId: string }) {
  const router = useRouter();
  const [items, setItems] = useState("");
  const [busy, setBusy] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/admin/catalogues/${catalogueId}/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Could not add items.");
      const added = result.items ?? 0;
      const skipped = result.skipped ?? 0;
      setMessage(added
        ? `Added ${added} current item(s)${skipped ? ` and skipped ${skipped} already present` : ""}. They now appear on the public brand page.`
        : "Those items are already on this catalogue — nothing was duplicated.");
      setItems("");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not add items.");
    } finally {
      setBusy(false);
    }
  }

  async function extract() {
    setExtracting(true); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/admin/catalogues/${catalogueId}/extract/`, { method: "POST" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Could not extract PDF text.");
      const lines: string[] = Array.isArray(result.candidates) ? result.candidates : [];
      if (!lines.length) {
        setMessage(`No candidate lines found in the text layer of ${result.pages ?? "the"} page(s). Use a PDF with selectable text or type the items manually.`);
        return;
      }
      setItems(lines.join("\n"));
      setMessage(`Extracted ${lines.length} candidate line(s) from ${result.pages ?? "the"} page(s). Review and remove unwanted lines before adding.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not extract PDF text.");
    } finally {
      setExtracting(false);
    }
  }

  return <details className="catalogue-items-editor">
    <summary>Add current items to this catalogue</summary>
    <form onSubmit={submit} className="admin-field-grid">
      <label className="admin-field-wide">Items<textarea value={items} onChange={(event) => setItems(event.target.value)} rows={5} placeholder={"One per line. Collection — Item name | optional detail\nElegante — Ice\nElegante — Bone | new for 2026"} required /><small>One item per line: &quot;Collection — Item name | optional detail&quot;. No re-upload needed.</small></label>
      <div className="admin-edit-actions admin-field-wide">
        <button className="button button-dark" disabled={busy || extracting}>{busy ? "Adding…" : "Add items"}</button>
        <button className="button button-outline" type="button" onClick={extract} disabled={busy || extracting}>{extracting ? "Extracting…" : "Extract from PDF"}</button>
      </div>
      {error && <p className="admin-error admin-field-wide" role="alert">{error}</p>}
      {message && <p className="admin-success admin-field-wide" role="status">{message}</p>}
    </form>
  </details>;
}
