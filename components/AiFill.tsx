"use client";

import { useState } from "react";
import type { AiFields } from "@/lib/ai/ai-fill";

type Props = {
  mode: "media" | "product";
  assetId?: string;
  imageUrl?: string | null;
  name?: string;
  description?: string;
  onFill: (fields: AiFields) => void;
};

/**
 * "Fill with AI" control. The assistant reads the uploaded image, checks
 * public reference material for the name when one is given, and fills the
 * form fields. The team always reviews before saving.
 */
export function AiFill({ mode, assetId, imageUrl, name, description, onFill }: Props) {
  const [hint, setHint] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [sources, setSources] = useState<string[]>([]);

  async function run() {
    setBusy(true);
    setStatus("");
    setSources([]);
    // A backstop for a stalled hosting proxy: stop the spinner even when no
    // response ever arrives.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30_000);
    try {
      const response = await fetch("/api/admin/ai/metadata/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assetId, imageUrl, name, description, hint, mode }),
        signal: controller.signal
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "The assistant could not fill the details.");
      onFill(result.fields ?? {});
      setSources(result.sources ?? []);
      setStatus(result.note || "Details filled in. Review them before saving.");
    } catch (cause) {
      const aborted = cause instanceof DOMException && cause.name === "AbortError";
      const message = aborted
        ? "The assistant did not answer within 30 seconds."
        : cause instanceof Error ? cause.message : "The assistant could not fill the details.";
      setStatus(await diagnose(message));
    } finally {
      clearTimeout(timer);
      setBusy(false);
    }
  }

  /** Ask the server what it actually sees and whether the provider answers
   *  right now, so the team can tell a missing variable, a rejected key and a
   *  busy model apart. No secret values are returned. */
  async function diagnose(message: string) {
    try {
      const response = await fetch("/api/admin/ai/status/?probe=1", { signal: AbortSignal.timeout(12_000) });
      if (!response.ok) return message;
      const state = await response.json();
      const parts = [
        state.apiKeyPresent ? "AI_API_KEY visible" : "AI_API_KEY missing",
        state.baseUrlIsDefault ? "AI_BASE_URL not set (default OpenAI)" : `AI_BASE_URL visible (${state.baseUrl})`,
        state.modelIsDefault ? "AI_MODEL not set (default gpt-4o-mini)" : `AI_MODEL visible (${state.model})`
      ];
      const probe = state.probe as { ok?: boolean; model?: string; error?: string } | null;
      const provider = !probe
        ? ""
        : probe.ok
          ? `Provider check: ${probe.model} answered just now, so this looks temporary — try again.`
          : `Provider check failed: ${probe.error ?? "no model answered"}.`;
      return `${message} ${provider} Technical check: ${parts.join(" · ")}. If the variables were just saved in the hosting panel, restart the application so the running process picks them up.`;
    } catch {
      return message;
    }
  }

  return (
    <div className="ai-fill">
      <div className="ai-fill__row">
        <input
          value={hint}
          onChange={(event) => setHint(event.target.value)}
          placeholder="Name or one-line description (optional)"
          maxLength={300}
          aria-label="Name or description for the assistant"
        />
        <button type="button" className="button button-outline" onClick={run} disabled={busy}>
          {busy ? "Reading…" : "✦ Fill with AI"}
        </button>
      </div>
      {status && <p className="ai-fill__status">{status}</p>}
      {sources.length > 0 && <p className="ai-fill__sources">Reference checked: {sources.join(" · ")}</p>}
    </div>
  );
}
