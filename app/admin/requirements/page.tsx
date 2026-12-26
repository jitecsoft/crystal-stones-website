import Link from "next/link";
import { redirect } from "next/navigation";
import { requireMediaMember } from "@/lib/media/auth";
import { buildEnquiryEmailText } from "@/lib/requirement-brief";
import { defaultLeadWorkflow, isFollowUpDue, leadStages, leadStageLabels, notificationLabels, quoteChecks, requirementQuantities } from "@/lib/requirement-operations";
import { configuredRequirementDirectory, getRequirement, listRequirements, loadRequirementOperations, readReplySettings, replyDraftFingerprint, requirementMailConfigured, type RequirementRecord } from "@/lib/requirement-store";
import { approveReply, editReplyDraft, regenerateReplyDraft, retryTeamNotification, saveLeadFollowUp, updateReplySettings } from "./actions";
import { buildFollowUpDraft } from "@/lib/requirement-reply";
import { FollowUpDraft } from "./follow-up-draft";
import { SignOutButton } from "../sign-out-button";
import "./requirements.css";

export const metadata = { title: "Requirements & replies | Crystal Stones", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const statusLabel: Record<RequirementRecord["status"], string> = {
  draft: "Review draft", paused: "Collection only", "no-email": "Phone only",
  sending: "Attempt in progress", accepted: "Accepted by Resend", failed: "Send failed", uncertain: "Check Resend log"
};
const messages: Record<string, string> = {
  "settings-saved": "Reply settings saved. They apply to new submissions and regenerated drafts.",
  "settings-error": "Settings could not be saved. Confirm automatic sending if selected and make sure the private data directory is writable.",
  "draft-saved": "Draft saved.",
  "draft-error": "Could not save the draft. It may be locked or already attempted.",
  "confirm-send": "Please confirm the recipient and saved draft before sending.",
  "send-error": "Could not send this reply. Check the stored status and Resend log before attempting manual follow-up.",
  "send-checked": "Send attempt recorded. See the status below; provider acceptance is not proof of inbox delivery.",
  "workflow-saved": "Follow-up and quotation details saved.",
  "workflow-error": "Unable to save. Reload if another editor made a change. Quotation sent and Won require a quotation reference and a completed checklist.",
  "notify-checked": "Team notification checked. See the status below.",
  "notify-error": "Could not retry the team notification. Check the provider log.",
  "confirm-notify": "Confirm the team notification before retrying.",
  invalid: "Invalid requirement reference."
};
const when = (value: string) => new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata"
}).format(new Date(value));
const format = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
const filters = [
  ["all", "All"], ["new", "New"], ["due", "Follow-up due"], ["details", "Awaiting details"],
  ["quote", "Quotation"], ["email", "Needs email attention"], ["closed", "Closed / won"]
] as const;

export default async function RequirementsPage({ searchParams }: { searchParams: Promise<{ ref?: string; result?: string; filter?: string }> }) {
  const { role } = await requireMediaMember();
  if (role !== "administrator") redirect("/admin");
  const query = await searchParams;
  let failure = false;
  let rows: RequirementRecord[] = [];
  let settings: Awaited<ReturnType<typeof readReplySettings>> | null = null;
  let selected: RequirementRecord | null = null;
  let ops: Awaited<ReturnType<typeof loadRequirementOperations>> = {};
  let directory = "";
  const activeFilter = filters.find(([key]) => key === query.filter)?.[0] || "all";
  try {
    directory = configuredRequirementDirectory();
    [rows, settings] = await Promise.all([listRequirements(), readReplySettings()]);
    const wanted = typeof query.ref === "string" ? query.ref.toUpperCase() : undefined;
    if (typeof wanted === "string" && /^CS-\d{4}-[A-F0-9]{8}$/.test(wanted)) {
      selected = rows.find((row) => row.reference === wanted) ?? await getRequirement(wanted).catch(() => null);
    }
    ops = await loadRequirementOperations([...new Set([...rows.map((row) => row.reference), ...(selected ? [selected.reference] : [])])]);
  } catch { failure = true; }
  const mailReady = requirementMailConfigured();
  const stage = (row: RequirementRecord) => ops[row.reference]?.workflow.stage || "new";
  const due = (row: RequirementRecord) => isFollowUpDue(ops[row.reference]?.workflow || defaultLeadWorkflow());
  const emailAttention = (row: RequirementRecord) => ops[row.reference]?.notification.status !== "accepted" || ["draft", "failed", "uncertain", "sending"].includes(row.status);
  const quote = (row: RequirementRecord) => stage(row) === "preparing-quote" || stage(row) === "quote-sent";
  const filtered = rows.filter((row) => activeFilter === "all" || (activeFilter === "new" && stage(row) === "new") || (activeFilter === "due" && due(row)) || (activeFilter === "details" && stage(row) === "awaiting-details") || (activeFilter === "quote" && quote(row)) || (activeFilter === "email" && emailAttention(row)) || (activeFilter === "closed" && ["won", "closed"].includes(stage(row))));
  const record = selected || (query.ref ? null : filtered[0]) || null;
  const editable = record && ["draft", "paused", "no-email"].includes(record.status);
  const workflow = record ? ops[record.reference]?.workflow ?? defaultLeadWorkflow() : null;
  const notification = record ? ops[record.reference]?.notification : undefined;
  const quantities = record ? requirementQuantities(record.data) : null;
  const rowUrl = (ref: string) => "/admin/requirements/?" + new URLSearchParams({ ref, ...(activeFilter !== "all" ? { filter: activeFilter } : {}) }).toString();

  return <div className="admin-workspace">
    <header className="admin-topbar"><Link href="/admin" className="admin-wordmark">CRYSTAL STONES <span>SALES WORKSPACE</span></Link><div><span className="admin-role">Administrator</span><SignOutButton /></div></header>
    <nav className="admin-nav requirement-nav" aria-label="Team workspace"><Link href="/admin/library">Image Library</Link><Link href="/admin/products">Products</Link><Link href="/admin/catalogues">Catalogues</Link><Link href="/admin/brands">Brands</Link><Link aria-current="page" href="/admin/requirements">Requirements</Link></nav>
    <main className="admin-main requirement-admin">
      <div className="admin-heading"><div><p className="eyebrow">Sales operations</p><h1>Requirements &amp; replies</h1><p>From the first project brief to the quotation. New requests are saved before attempting email so a delivery issue does not lose the lead.</p></div><span className="requirement-live"><span aria-hidden="true"/> {settings?.mode === "automatic" ? "Automatic acknowledgement" : settings?.mode === "draft" ? "Review-first mode" : settings?.mode === "off" ? "Collection only" : "Setup required"}</span></div>
      {typeof query.result === "string" && Object.prototype.hasOwnProperty.call(messages, query.result) && <p role="status" className={/error|invalid|confirm/.test(query.result) ? "admin-error" : "admin-success"}>{messages[query.result]}</p>}
      {failure && <p className="admin-error" role="alert">The private requirement directory or settings could not be read. Set REQUIREMENT_DATA_DIR to a writable absolute private directory outside the app and web root in Hostinger hPanel. Existing enquiry email is the fallback.</p>}
      {settings && !failure && <>
        <div className="requirement-metrics">
          <Link href="/admin/requirements/?filter=new"><span>New requirements</span><strong>{rows.filter((row) => stage(row) === "new").length}</strong><small>{rows.length} recent submissions</small></Link>
          <Link href="/admin/requirements/?filter=due"><span>Follow-ups due</span><strong>{rows.filter(due).length}</strong><small>India calendar day</small></Link>
          <Link href="/admin/requirements/?filter=quote"><span>Quotation pipeline</span><strong>{rows.filter(quote).length}</strong><small>Preparing or sent</small></Link>
          <Link href="/admin/requirements/?filter=email"><span>Email attention</span><strong>{rows.filter(emailAttention).length}</strong><small>{mailReady ? "Mail configured" : "Mail not configured"}</small></Link>
        </div>
        <details className="requirement-settings" open={!rows.length}>
          <summary>Reply automation settings <span className="requirement-setting-summary">{mailReady ? "Resend configured" : "Resend setup needed"}</span></summary>
          <form action={updateReplySettings} className="admin-field-grid requirement-settings-form">
            <label className="admin-field-wide">Response mode<select name="mode" defaultValue={settings.mode}><option value="draft">Review first — create a draft for every requirement</option><option value="automatic">Automatic — send personalised acknowledgement to customer</option><option value="off">Collection only — record the requirement without a draft</option></select></label>
            <label className="admin-field-wide">Standard opening<textarea name="intro" required rows={3} maxLength={1500} defaultValue={settings.intro}/></label>
            <label className="admin-field-wide">Standard closing<textarea name="closing" required rows={3} maxLength={1500} defaultValue={settings.closing}/></label>
            <p className="admin-help admin-field-wide">The reply adapts to areas, materials, quantities, technical selections and missing information without promising prices, stock or delivery. Automatic replies are limited to one per address and 20 total per UTC day; excess enquiries remain drafts. Quotations and subsequent follow-ups stay under human control.</p>
            <label className="requirement-check admin-field-wide"><input type="checkbox" name="confirmAutomatic" value="yes"/> I understand that automatic mode sends emails to submitted customer addresses without manual review.</label>
            <button className="button button-dark" type="submit">Save settings</button>
          </form>
          <p className="admin-help">Private Hostinger data directory: <code>{directory}</code>. Keep secure backups outside the public site and deployment directory.</p>
        </details>
        <div className="requirement-workbench">
          <section className="requirement-inbox" aria-label="Recent requirements">
            <div className="requirement-panel-heading"><h2>Requirements</h2><small>Newest 100</small></div>
            <nav className="requirement-filters" aria-label="Filter requirements">{filters.map(([key,label]) => <Link key={key} href={key === "all" ? "/admin/requirements/" : "/admin/requirements/?filter="+key} aria-current={activeFilter === key ? "page" : undefined}>{label}</Link>)}</nav>
            <form action="/admin/requirements/" method="get" className="requirement-search"><label htmlFor="reference-search">Find by reference</label><div><input id="reference-search" name="ref" placeholder="CS-2026-…" pattern="CS-[0-9]{4}-[A-Fa-f0-9]{8}" required/><button className="button button-outline" type="submit">Find</button></div></form>
            {!filtered.length && <div className="requirement-empty">{rows.length ? "No requirements match this filter." : "New requirements will appear here. Past email submissions are not imported automatically."}</div>}
            {filtered.map((row) => <Link key={row.reference} className="requirement-inbox-row" href={rowUrl(row.reference)} aria-current={record?.reference === row.reference ? "page" : undefined}>
              <span><strong>{row.data.name}</strong><small>{row.reference}</small><small>{row.data.material} · {row.data.projectLocation || row.data.destination}</small>{row.data.timeline === "As soon as possible" && <small className="requirement-due">Urgent timeline</small>}<small className={due(row) ? "requirement-due" : ""}>{due(row) ? "Follow-up due · " : ""}{ops[row.reference]?.workflow.followUp || "No follow-up date"}</small></span>
              <span className="requirement-inbox-end"><span className={`admin-status requirement-stage-${stage(row)}`}>{leadStageLabels[stage(row)]}</span><small>{when(row.createdAt)}</small>{emailAttention(row) && <small className="requirement-due">Email needs attention</small>}</span>
            </Link>)}
          </section>
          <section className="requirement-detail" aria-label="Selected requirement">
            {record && workflow && quantities ? <>
              <div className="requirement-panel-heading"><div><span className="eyebrow">{record.reference}</span><h2>{record.data.name}</h2></div><span className={`admin-status requirement-stage-${workflow.stage}`}>{leadStageLabels[workflow.stage]}</span></div>
              <div className="requirement-record-meta"><span>{when(record.createdAt)}</span><span>{record.data.email || "No email provided"}</span><span>{record.data.phone || "No phone provided"}</span>{record.data.company && <span>{record.data.company}</span>}</div>
              <div className="requirement-quantities">
                <div><span>Measured area</span><strong>{quantities.sqft > 0 ? format(quantities.sqft) : "—"} <small>sq ft</small></strong></div>
                <div><span>Indicative order (+{quantities.allowance}%)</span><strong>{quantities.sqft > 0 ? format(quantities.orderSqft) : "—"} <small>sq ft</small></strong></div>
                <div><span>Spaces measured</span><strong>{quantities.measured}/{quantities.spaces}</strong></div>
              </div>
              {quantities.missing.length > 0 && <p className="requirement-alert"><strong>Incomplete quantities:</strong> {quantities.missing.join(", ")}. Do not treat the estimate as the full project order.</p>}
              <details className="requirement-original"><summary>View every submitted field</summary><pre>{buildEnquiryEmailText(record.data, record.reference)}</pre></details>

              <section className="requirement-operations">
                <div className="requirement-section-heading"><h3>Sales follow-up</h3>{isFollowUpDue(workflow) && <span className="requirement-due">Due for follow-up</span>}</div>
                <form action={saveLeadFollowUp} className="admin-field-grid">
                  <input type="hidden" name="reference" value={record.reference}/>
                  <input type="hidden" name="revision" value={workflow.revision}/>
                  <label>Stage<select name="stage" key={workflow.revision + "-stage"} defaultValue={workflow.stage}>{leadStages.map((key) => <option key={key} value={key}>{leadStageLabels[key]}</option>)}</select></label>
                  <label>Assigned to<input name="owner" key={workflow.revision + "-owner"} defaultValue={workflow.owner} maxLength={100} placeholder="Team member"/></label>
                  <label>Next follow-up date<input name="followUp" key={workflow.revision + "-date"} type="date" defaultValue={workflow.followUp}/></label>
                  <label>Quotation reference<input name="quoteReference" key={workflow.revision + "-quote"} defaultValue={workflow.quoteReference} maxLength={120} placeholder="When prepared"/></label>
                  <fieldset className="admin-field-wide requirement-checklist">
                    <legend>Before sending a quotation</legend>
                    {quoteChecks.map((item,index) => <label key={workflow.revision + "-" + index} className="requirement-check"><input type="checkbox" name="checked" value={index} defaultChecked={workflow.checked.includes(index)}/>{item}</label>)}
                  </fieldset>
                  <label className="admin-field-wide">Activity note (internal only)<textarea name="historyNote" key={workflow.revision + "-note"} rows={3} maxLength={1500} placeholder="Customer call, drawings received, next action…"/></label>
                  <button className="button button-dark" type="submit">Save follow-up</button>
                </form>
                {workflow.history.length > 0 && <details className="requirement-original"><summary>Activity history ({workflow.history.length})</summary><ol className="requirement-timeline">{workflow.history.map((event,index) => <li key={event.at+"-"+index}><strong>{leadStageLabels[event.stage]}</strong><small>{when(event.at)}</small><p>{event.note}</p></li>)}</ol></details>}
              </section>

              <section className="requirement-operations">
                <div className="requirement-section-heading"><h3>Internal notification</h3><span className={`admin-status requirement-status-${notification?.status || "pending"}`}>{notificationLabels[notification?.status || "pending"]}</span></div>
                {notification?.message && <p className="admin-help">{notification.message}</p>}
                {notification?.providerId && <p className="admin-help">Provider message ID: {notification.providerId}</p>}
                {notification && ["pending", "not-configured", "failed"].includes(notification.status) && <form action={retryTeamNotification} className="requirement-send requirement-notify">
                  <input type="hidden" name="reference" value={record.reference}/>
                  <label className="requirement-check"><input type="checkbox" name="confirmNotify" value="yes" required/> Retry notification to the configured Crystal Stones enquiry inbox.</label>
                  <button className="button button-outline" type="submit" disabled={!mailReady}>Retry team notification</button>
                </form>}
                {notification && ["uncertain","sending"].includes(notification.status) && <p className="requirement-alert">Check the Resend log before contacting anyone manually. An uncertain attempt is not automatically repeated.</p>}
              </section>
              <div className="requirement-section-heading"><h3>Customer acknowledgement</h3><span className={`admin-status requirement-status-${record.status}`}>{statusLabel[record.status]}</span></div>
              {record.message && <p className="admin-help" role="status">{record.message}</p>}
              {record.providerId && <p className="admin-help">Provider message ID: {record.providerId}</p>}
              {record.status === "sending" && <p className="admin-error">If this persists, check the Resend activity log. The system does not retry an ambiguous send, to avoid duplicates.</p>}
              {record.draft ? <form action={editReplyDraft} className="admin-field-grid requirement-draft">
                <input type="hidden" name="reference" value={record.reference}/>
                <label className="admin-field-wide">Subject<input key={record.reference + record.draft.subject} name="subject" required readOnly={!editable} defaultValue={record.draft.subject} maxLength={250}/></label>
                <label className="admin-field-wide">Email body<textarea key={record.reference + record.draft.body} name="body" required readOnly={!editable} defaultValue={record.draft.body} rows={26} maxLength={30000}/></label>
                {editable && <button type="submit" className="button button-outline">Save edited draft</button>}
              </form> : <p className="admin-help">No draft has been generated yet.</p>}
              {editable && <form action={regenerateReplyDraft}><input type="hidden" name="reference" value={record.reference}/><button type="submit" className="text-button">{record.draft ? "Replace draft using current settings" : "Generate personalised draft"}</button></form>}
              {editable && record.data.email && record.draft && <form action={approveReply} className="requirement-send">
                <input type="hidden" name="reference" value={record.reference}/>
                <input type="hidden" name="draftVersion" value={replyDraftFingerprint(record.draft)}/>
                <label className="requirement-check"><input required type="checkbox" name="confirmSend" value="yes"/> I have reviewed the saved reply and verified the recipient: {record.data.email}.</label>
                <button type="submit" disabled={!mailReady} className="button button-dark">Approve &amp; send saved reply</button>
                <small className="admin-help">Save any edits before sending. Sent or ambiguous replies cannot be automatically sent again.</small>
              </form>}
              {!record.data.email && <p className="admin-help">This customer provided a phone number only. Follow up by phone; no automatic email will be sent.</p>}
              {record.data.email && !["won", "closed"].includes(workflow.stage) && <details className="requirement-original requirement-follow-up"><summary>Prepare a follow-up email</summary><p className="admin-help">Suggested for the saved stage: {leadStageLabels[workflow.stage]}. No message will be sent from this control.</p><FollowUpDraft key={record.reference + workflow.revision} draft={buildFollowUpDraft(record.data, record.reference, workflow.stage, workflow.quoteReference)}/></details>}
            </> : <div className="requirement-empty"><h2>{query.ref ? "Requirement not found" : "No requirement selected"}</h2><p>Select a requirement to review its submitted details and reply.</p></div>}
          </section>
        </div>
      </>}
    </main>
  </div>;
}
