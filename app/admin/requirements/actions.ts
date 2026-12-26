"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireMediaMember } from "@/lib/media/auth";
import { buildEnquiryEmailText } from "@/lib/requirement-brief";
import { leadStages, type LeadStage } from "@/lib/requirement-operations";
import { buildRequirementReply, type ReplySettings } from "@/lib/requirement-reply";
import { getRequirement, readReplySettings, replyDraftFingerprint, saveReplySettings, saveRequirementDraft, sendRequirementReply, notifyRequirementTeam, saveRequirementWorkflow } from "@/lib/requirement-store";

async function requireAdministrator() {
  const { role } = await requireMediaMember();
  if (role !== "administrator") redirect("/admin");
}
function field(form: FormData, name: string, max: number) {
  const value = form.get(name);
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new Error("Invalid form field.");
  return value.trim();
}
function referenceField(form: FormData) {
  const reference = form.get("reference");
  if (typeof reference !== "string" || !/^CS-\d{4}-[A-F0-9]{8}$/.test(reference)) redirect("/admin/requirements/?result=invalid");
  return reference;
}
function done(result: string, reference?: string) {
  revalidatePath("/admin/requirements");
  redirect("/admin/requirements/?"+ new URLSearchParams({ ...(reference ? { ref: reference } : {}), result }).toString());
}

export async function updateReplySettings(form: FormData) {
  await requireAdministrator();
  try {
    const mode = form.get("mode");
    if (mode !== "draft" && mode !== "automatic" && mode !== "off") throw new Error("Invalid mode.");
    if (mode === "automatic" && form.get("confirmAutomatic") !== "yes") throw new Error("Automatic sending not confirmed.");
    const settings: ReplySettings = { mode, intro: field(form, "intro", 1500), closing: field(form, "closing", 1500) };
    await saveReplySettings(settings);
  } catch { done("settings-error"); }
  done("settings-saved");
}

export async function editReplyDraft(form: FormData) {
  await requireAdministrator();
  const reference = referenceField(form);
  try {
    const subject = field(form, "subject", 250);
    if (/[\r\n]/.test(subject)) throw new Error("Invalid subject.");
    await saveRequirementDraft(reference, { subject, body: field(form, "body", 30000) });
  } catch { done("draft-error", reference); }
  done("draft-saved", reference);
}

export async function regenerateReplyDraft(form: FormData) {
  await requireAdministrator();
  const reference = referenceField(form);
  try {
    const record = await getRequirement(reference);
    const settings = await readReplySettings();
    await saveRequirementDraft(reference, buildRequirementReply(record.data, reference, settings));
  } catch { done("draft-error", reference); }
  done("draft-saved", reference);
}

export async function approveReply(form: FormData) {
  await requireAdministrator();
  const reference = referenceField(form);
  if (form.get("confirmSend") !== "yes") done("confirm-send", reference);
  try {
    const record = await getRequirement(reference);
    if (!record.draft || form.get("draftVersion") !== replyDraftFingerprint(record.draft)) throw new Error("Draft changed. Reload and review.");
    await sendRequirementReply(reference, record.draft);
  } catch { done("send-error", reference); }
  done("send-checked", reference);
}

function optionalField(form: FormData, name: string, max: number) {
  const value = form.get(name) ?? "";
  if (typeof value !== "string" || value.length > max) throw new Error("Invalid form field.");
  return value.trim();
}

export async function saveLeadFollowUp(form: FormData) {
  await requireAdministrator();
  const reference = referenceField(form);
  try {
    const stage = field(form, "stage", 40) as LeadStage;
    if (!leadStages.includes(stage)) throw new Error("Invalid stage");
    const checked = form.getAll("checked").map((value) => typeof value === "string" && /^\d+$/.test(value) ? Number(value) : NaN);
    await saveRequirementWorkflow(reference, field(form, "revision", 80), {
      stage, checked, owner: optionalField(form, "owner", 100), followUp: optionalField(form, "followUp", 10),
      quoteReference: optionalField(form, "quoteReference", 120)
    }, optionalField(form, "historyNote", 1500));
  } catch { done("workflow-error", reference); }
  done("workflow-saved", reference);
}

export async function retryTeamNotification(form: FormData) {
  await requireAdministrator();
  const reference = referenceField(form);
  if (form.get("confirmNotify") !== "yes") done("confirm-notify", reference);
  try {
    await notifyRequirementTeam(reference, buildEnquiryEmailText);
  } catch { done("notify-error", reference); }
  done("notify-checked", reference);
}
