"use client";

import { useState } from "react";
import type { ReplyDraft } from "@/lib/requirement-reply";

export function FollowUpDraft({ draft }: { draft: ReplyDraft }) {
  const [subject, setSubject] = useState(draft.subject);
  const [body, setBody] = useState(draft.body);
  const [notice, setNotice] = useState("");
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice("Copied. Paste into your email client for review.");
    } catch {
      setNotice("Clipboard access is unavailable. Select and copy the text manually.");
    }
  }
  return <div className="admin-field-grid requirement-followup-template">
    <label className="admin-field-wide">Subject<input value={subject} onChange={(event) => setSubject(event.target.value)} maxLength={250}/></label>
    <label className="admin-field-wide">Body<textarea value={body} rows={9} onChange={(event) => setBody(event.target.value)}/></label>
    <div className="admin-field-wide requirement-copy-actions"><button type="button" className="button button-outline" onClick={() => void copy(subject)}>Copy subject</button><button type="button" className="button button-outline" onClick={() => void copy(body)}>Copy body</button></div>
    <p className="admin-help admin-field-wide" aria-live="polite">{notice || "Review and edit the text, then copy it into your email. Nothing is sent or saved automatically."}</p>
  </div>;
}
