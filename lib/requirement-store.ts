import { createHash, randomUUID } from "node:crypto";
import { link, mkdir, open, readFile, readdir, realpath, rename, stat, unlink, utimes, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { isAbsolute, join, resolve, sep } from "node:path";
import type { EnquiryData } from "./enquiry-schema";
import { defaultLeadWorkflow, leadStages, quoteChecks, validFollowUp, normalizeRequirementData, type LeadWorkflow, type NotificationState } from "./requirement-operations";
import { buildRequirementReply, defaultReplySettings, type ReplyDraft, type ReplySettings } from "./requirement-reply";

export type ReplyStatus = "draft" | "paused" | "no-email" | "sending" | "accepted" | "failed" | "uncertain";
export type RequirementRecord = {
  reference: string;
  createdAt: string;
  data: EnquiryData;
  draft: ReplyDraft | null;
  status: ReplyStatus;
  message?: string;
  attemptedAt?: string;
  acceptedAt?: string;
  providerId?: string;
  submissionKey?: string;
  submissionFingerprint?: string;
};
const REFERENCE = /^CS-\d{4}-[A-F0-9]{8}$/;
const fileMode = 0o600;
const dirMode = 0o700;

function safeDirectory(path: string) {
  const absolute = resolve(path);
  const cwd = resolve(process.cwd());
  if (absolute === cwd || absolute.startsWith(cwd + sep) || absolute.split(sep).some((part) => part === "public" || part === "public_html")) {
    throw new Error("Requirement data must be outside the app and public web directories.");
  }
  return absolute;
}

export function configuredRequirementDirectory() {
  const configured = process.env.REQUIREMENT_DATA_DIR?.trim();
  if (configured && !isAbsolute(configured)) throw new Error("REQUIREMENT_DATA_DIR must be an absolute private path.");
  return safeDirectory(configured || join(homedir(), ".crystal-stones", "requirements"));
}

async function directories() {
  const base = configuredRequirementDirectory();
  await mkdir(base, { recursive: true, mode: dirMode });
  // Reject redirected directories, including accidental web directory symlinks.
  if (safeDirectory(await realpath(base)) !== base) throw new Error("Use a direct private directory, not a symlink.");
  if (((await stat(base)).mode & 0o077) !== 0) throw new Error("Requirement data directory must be private (0700).");
  for (const name of ["records", "send-locks", "auto-limits", "notifications", "notification-locks", "workflows", "workflow-locks"]) {
    const path = join(base, name);
    await mkdir(path, { mode: dirMode, recursive: true });
    if (await realpath(path) !== path) throw new Error("Invalid data subdirectory.");
    if (((await stat(path)).mode & 0o077) !== 0) throw new Error("Data subdirectory must be accessible only by the Node account.");
  }
  return base;
}

function missing(error: unknown) { return (error as NodeJS.ErrnoException).code === "ENOENT"; }
function exists(error: unknown) { return (error as NodeJS.ErrnoException).code === "EEXIST"; }

async function atomicJson(path: string, data: unknown, exclusive = false) {
  const temp = path + "." + randomUUID() + ".tmp";
  try {
    await writeFile(temp, JSON.stringify(data, null, 2) + "\n", { mode: fileMode, flag: "wx" });
    if (data && typeof data === "object" && "createdAt" in data && typeof data.createdAt === "string") {
      const created = new Date(data.createdAt);
      await utimes(temp, created, created);
    }
    if (exclusive) await link(temp, path);
    else await rename(temp, path);
  } finally {
    await unlink(temp).catch(() => undefined);
  }
}

function recordPath(base: string, reference: string) {
  if (!REFERENCE.test(reference)) throw new Error("Invalid requirement reference.");
  return join(base, "records", reference + ".json");
}

async function readJson<T>(path: string) {
  return JSON.parse(await readFile(path, "utf8")) as T;
}

export async function readReplySettings(): Promise<ReplySettings> {
  const base = await directories();
  try {
    const value = await readJson<ReplySettings>(join(base, "settings.json"));
    if (!["draft", "automatic", "off"].includes(value.mode) || typeof value.intro !== "string" || typeof value.closing !== "string") throw new Error("Invalid reply settings.");
    return value;
  } catch (error) {
    if (missing(error)) return { ...defaultReplySettings };
    throw error;
  }
}

export async function saveReplySettings(settings: ReplySettings) {
  const base = await directories();
  await atomicJson(join(base, "settings.json"), settings);
}

export async function getRequirement(reference: string) {
  const base = await directories();
  return readJson<RequirementRecord>(recordPath(base, reference));
}

export async function listRequirements(limit = 100) {
  const base = await directories();
  const recordsDir = join(base, "records");
  const names = (await readdir(recordsDir)).filter((name) => REFERENCE.test(name.replace(/\.json$/, "")) && name.endsWith(".json"));
  const metadata = await Promise.all(names.map(async (name) => ({ name, time: (await stat(join(recordsDir, name))).mtimeMs })));
  const recent = metadata.sort((a, b) => b.time - a.time).slice(0, limit);
  const rows = await Promise.all(recent.map(({ name }) => readJson<RequirementRecord>(join(recordsDir, name))));
  return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

async function claim(path: string) {
  try {
    const handle = await open(path, "wx", fileMode);
    await handle.close();
    return true;
  } catch (error) {
    if (exists(error)) return false;
    throw error;
  }
}

// Automatic replies are intentionally conservative on a public form:
// one per recipient per UTC day, at most 20 total per day. Excess
// submissions still become drafts and all internal notifications still go out.
async function reserveAutoReply(base: string, email: string) {
  const day = new Date().toISOString().slice(0, 10);
  const recipient = createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
  const byRecipient = join(base, "auto-limits", day + "-" + recipient);
  if (!(await claim(byRecipient))) return false;
  for (let slot = 0; slot < 20; slot++) {
    if (await claim(join(base, "auto-limits", day + "-slot-" + slot))) return true;
  }
  return false;
}

function resendConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.ENQUIRY_FROM_EMAIL && process.env.ENQUIRY_TO_EMAIL);
}
export function requirementMailConfigured() { return resendConfigured(); }
export function replyDraftFingerprint(draft: ReplyDraft) {
  return createHash("sha256").update(JSON.stringify([draft.subject, draft.body])).digest("hex");
}

async function dispatch(base: string, record: RequirementRecord, draft: ReplyDraft) {
  const email = record.data.email;
  if (!email || !resendConfigured()) throw new Error("A recipient or verified Resend sender is missing.");
  if (!["draft", "paused"].includes(record.status)) throw new Error("This response cannot be sent again.");
  // A persistent exclusive claim prevents two admin clicks or workers from
  // sending the same reference. On a crash/ambiguous result, do not retry blindly.
  const lock = join(base, "send-locks", record.reference);
  if (!(await claim(lock))) throw new Error("A reply has already been attempted. Check the Resend log before sending another.");
  const latest = await readJson<RequirementRecord>(recordPath(base, record.reference));
  if (!["draft", "paused"].includes(latest.status) || !latest.draft || replyDraftFingerprint(latest.draft) !== replyDraftFingerprint(draft)) {
    await unlink(lock);
    throw new Error("The draft changed or is no longer sendable. Reload the requirement.");
  }
  const next: RequirementRecord = { ...latest, draft, status: "sending", message: undefined, attemptedAt: new Date().toISOString() };
  const path = recordPath(base, record.reference);
  await atomicJson(path, next);
  try {
    const result = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": "requirement-reply/" + record.reference
      },
      body: JSON.stringify({
        from: process.env.ENQUIRY_FROM_EMAIL,
        to: [email],
        subject: draft.subject,
        text: draft.body,
        reply_to: process.env.ENQUIRY_TO_EMAIL
      }),
      signal: AbortSignal.timeout(10_000)
    });
    if (result.ok) {
      const data = await result.json().catch(() => ({})) as { id?: string };
      next.status = "accepted";
      next.acceptedAt = new Date().toISOString();
      next.providerId = typeof data.id === "string" ? data.id : undefined;
      next.message = "Accepted by Resend; check the provider for final delivery.";
    } else {
      next.status = result.status >= 500 ? "uncertain" : "failed";
      next.message = `Resend returned HTTP ${result.status}. Check the provider's email log before sending manually.`;
    }
  } catch {
    next.status = "uncertain";
    next.message = "No definitive response from Resend. Check its email log before sending manually.";
  }
  await atomicJson(path, next);
  return next;
}

export async function sendRequirementReply(reference: string, draft: ReplyDraft) {
  const base = await directories();
  const record = await readJson<RequirementRecord>(recordPath(base, reference));
  return dispatch(base, record, draft);
}

export async function saveRequirementDraft(reference: string, draft: ReplyDraft) {
  const base = await directories();
  // Reuse the exclusive lock for an edit so saving cannot overwrite an
  // in-flight or already-sent response. Release only on completed edits.
  const lock = join(base, "send-locks", reference);
  const path = recordPath(base, reference);
  if (!(await claim(lock))) throw new Error("This reply is locked or already attempted.");
  try {
    const record = await readJson<RequirementRecord>(path);
    if (!["draft", "paused", "no-email"].includes(record.status)) throw new Error("This reply has already been attempted.");
    await atomicJson(path, { ...record, draft, status: record.data.email ? "draft" : "no-email" });
  } finally {
    await unlink(lock);
  }
}

export class RequirementConflict extends Error {}

export function submissionReference(key: string | null, date = new Date()) {
  if (!key) return `CS-${date.getUTCFullYear()}-${randomUUID().slice(0,8).toUpperCase()}`;
  const match = /^(\d{4})-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.exec(key);
  if (!match || Number(match[1]) < date.getUTCFullYear() - 1 || Number(match[1]) > date.getUTCFullYear()) throw new RequirementConflict("Invalid submission key");
  return `CS-${match[1]}-${createHash("sha256").update(key.toLowerCase()).digest("hex").slice(0,8).toUpperCase()}`;
}

// The canonical record is written before any external mail call. Concurrent
// retries with the same browser key and payload return the original reference.
export async function archiveRequirement(data: EnquiryData, reference: string, submissionKey?: string) {
  const base = await directories();
  const fields = normalizeRequirementData(data);
  const fingerprint = createHash("sha256").update(JSON.stringify(fields)).digest("hex");
  const path = recordPath(base, reference);
  const settings = await readReplySettings().catch(() => ({ ...defaultReplySettings }));
  const record: RequirementRecord = {
    reference, createdAt: new Date().toISOString(), data: fields,
    submissionKey: submissionKey?.toLowerCase(), submissionFingerprint: fingerprint,
    draft: settings.mode === "off" ? null : buildRequirementReply(fields, reference, settings),
    status: !fields.email ? "no-email" : settings.mode === "off" ? "paused" : "draft"
  };
  try {
    await atomicJson(path, record, true);
    return { record, created: true };
  } catch (error) {
    if (!exists(error)) throw error;
    const current = await readJson<RequirementRecord>(path);
    if (!submissionKey || current.submissionKey !== submissionKey.toLowerCase() || current.submissionFingerprint !== fingerprint) throw new RequirementConflict("Submission reference collision or changed payload");
    return { record: current, created: false };
  }
}

export async function maybeSendAutomaticReply(record: RequirementRecord, trustedOrigin: boolean) {
  const base = await directories();
  const settings = await readReplySettings();
  const { reference, data } = record;
  if (settings.mode === "automatic" && record.status === "draft" && record.draft && data.email) {
    if (!trustedOrigin || !resendConfigured() || !(await reserveAutoReply(base, data.email))) {
      const lock = join(base, "send-locks", reference);
      if (await claim(lock)) {
        try {
          const path = recordPath(base, reference);
          const latest = await readJson<RequirementRecord>(path);
          if (latest.status === "draft") {
            latest.message = "Automatic send withheld (daily limit, origin check or mail configuration); review this draft.";
            await atomicJson(path, latest);
          }
        } finally { await unlink(lock); }
      }
      return record;
    }
    return dispatch(base, record, record.draft);
  }
  return record;
}

export async function captureRequirement(data: EnquiryData, reference: string, trustedOrigin: boolean) {
  const { record, created } = await archiveRequirement(data, reference);
  return created ? maybeSendAutomaticReply(record, trustedOrigin) : record;
}

function companionPath(base: string, subdir: string, reference: string) {
  if (!REFERENCE.test(reference)) throw new Error("Invalid requirement reference.");
  return join(base, subdir, reference + ".json");
}

async function readNotification(base: string, reference: string): Promise<NotificationState> {
  try { return await readJson<NotificationState>(companionPath(base, "notifications", reference)); }
  catch (error) { if (missing(error)) return { status: "pending" }; throw error; }
}
export async function getRequirementNotification(reference: string) {
  return readNotification(await directories(), reference);
}
export async function notifyRequirementTeam(reference: string, summary: (data: EnquiryData, reference: string) => string) {
  const base = await directories();
  const record = await readJson<RequirementRecord>(recordPath(base, reference));
  const path = companionPath(base, "notifications", reference);
  const lock = join(base, "notification-locks", reference);
  let current = await readNotification(base, reference);
  if (!["pending", "not-configured", "failed"].includes(current.status)) return current;
  if (!(await claim(lock))) return readNotification(base, reference);
  let release = true;
  try {
    current = await readNotification(base, reference);
    if (!["pending", "not-configured", "failed"].includes(current.status)) return current;
    if (!resendConfigured()) {
      current = { status: "not-configured", message: "Saved in the workspace. Configure the existing Resend settings, then retry the team notification." };
      await atomicJson(path, current);
      return current;
    }
    current = { status: "sending", attemptedAt: new Date().toISOString() };
    await atomicJson(path, current);
    // Keep the claim if the request or persistence is ambiguous; never blindly
    // resend. A clear rejection can be retried manually with the same key.
    release = false;
    try {
      const result = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": "requirement-internal/" + reference },
        body: JSON.stringify({ from: process.env.ENQUIRY_FROM_EMAIL, to: [process.env.ENQUIRY_TO_EMAIL], subject: `New Crystal Stones requirement ${reference}`, text: summary(record.data, reference), reply_to: record.data.email || undefined }),
        signal: AbortSignal.timeout(10_000)
      });
      if (result.ok) {
        const data = await result.json().catch(() => ({})) as { id?: string };
        current = { ...current, status: "accepted", acceptedAt: new Date().toISOString(), providerId: typeof data.id === "string" ? data.id : undefined, message: "Accepted by Resend; check the provider for final delivery." };
      } else if (result.status >= 400 && result.status < 500 && result.status !== 408 && result.status !== 409) {
        current = { ...current, status: "failed", message: `Resend returned HTTP ${result.status}. Check the settings and retry manually.` };
      } else {
        current = { ...current, status: "uncertain", message: `Resend returned HTTP ${result.status}. Verify the provider log before any manual follow-up.` };
      }
    } catch {
      current = { ...current, status: "uncertain", message: "No definitive response from Resend. Check the provider log before any manual follow-up." };
    }
    await atomicJson(path, current);
    if (current.status === "failed") release = true;
    return current;
  } finally { if (release) await unlink(lock); }
}

async function readWorkflow(base: string, reference: string): Promise<LeadWorkflow> {
  try { return await readJson<LeadWorkflow>(companionPath(base, "workflows", reference)); }
  catch (error) {
    if (missing(error)) {
      const record = await readJson<RequirementRecord>(recordPath(base, reference));
      return defaultLeadWorkflow(record.createdAt, record.data.timeline === "As soon as possible");
    }
    throw error;
  }
}
export async function getRequirementWorkflow(reference: string) {
  return readWorkflow(await directories(), reference);
}
export async function saveRequirementWorkflow(reference: string, revision: string, update: Omit<LeadWorkflow, "revision" | "updatedAt" | "history">, note: string) {
  const base = await directories();
  await readJson<RequirementRecord>(recordPath(base, reference));
  const lock = join(base, "workflow-locks", reference);
  if (!(await claim(lock))) throw new Error("Workflow is being updated.");
  try {
    const previous = await readWorkflow(base, reference);
    if (previous.revision !== revision) throw new Error("Workflow changed; reload and review.");
    if (!leadStages.includes(update.stage) || !validFollowUp(update.followUp) || update.owner.length > 100 || update.quoteReference.length > 120 || note.length > 1500 ||
      update.checked.some((index) => !Number.isInteger(index) || index < 0 || index >= quoteChecks.length)) throw new Error("Invalid workflow values.");
    // A quote is a recorded human action, never an automated price or promise.
    if ((update.stage === "quote-sent" || update.stage === "won") && (!update.quoteReference.trim() || new Set(update.checked).size !== quoteChecks.length)) throw new Error("Complete the quotation checklist and reference before marking this stage.");
    const now = new Date().toISOString();
    const history = previous.history;
    const event = { at: now, stage: update.stage, note: note.trim() || (previous.stage !== update.stage ? "Stage updated" : "Follow-up details updated") };
    const next = { ...update, checked: [...new Set(update.checked)], revision: randomUUID(), updatedAt: now, history: [event, ...history].slice(0, 50) };
    await atomicJson(companionPath(base, "workflows", reference), next);
    return next;
  } finally { await unlink(lock); }
}

export async function loadRequirementOperations(references: string[]) {
  const base = await directories();
  return Object.fromEntries(await Promise.all(references.map(async (reference) => {
    const [workflow, notification] = await Promise.all([readWorkflow(base, reference), readNotification(base, reference)]);
    return [reference, { workflow, notification }] as const;
  })));
}
