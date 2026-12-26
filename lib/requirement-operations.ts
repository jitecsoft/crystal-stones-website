import type { EnquiryData } from "./enquiry-schema";

export const leadStages = ["new", "reviewing", "awaiting-details", "preparing-quote", "quote-sent", "won", "closed"] as const;
export type LeadStage = typeof leadStages[number];
export const leadStageLabels: Record<LeadStage, string> = {
  new: "New", reviewing: "Under review", "awaiting-details": "Awaiting customer details",
  "preparing-quote": "Preparing quotation", "quote-sent": "Quotation sent", won: "Won", closed: "Closed"
};
export const quoteChecks = [
  "Confirm measurements, all applications and drawing/cut-out details",
  "Confirm product, shade, lot and application-specific thickness/finish",
  "Confirm available quantity and cutting/wastage plan",
  "Confirm supply/fabrication scope, freight and delivery feasibility",
  "Verify price, taxes, commercial terms and quotation reference"
] as const;
export type LeadWorkflow = {
  stage: LeadStage;
  owner: string;
  followUp: string;
  quoteReference: string;
  checked: number[];
  revision: string;
  updatedAt?: string;
  history: { at: string; stage: LeadStage; note: string }[];
};
function indiaDate(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const part = (type: string) => parts.find((p) => p.type === type)?.value || "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}
export const defaultLeadWorkflow = (createdAt?: string, urgent = false): LeadWorkflow => ({
  stage: "new", owner: "", followUp: createdAt ? indiaDate(new Date(new Date(createdAt).getTime() + (urgent ? 0 : 86_400_000))) : "", quoteReference: "", checked: [],
  revision: "initial", history: []
});
export type NotificationState = {
  status: "pending" | "not-configured" | "sending" | "accepted" | "failed" | "uncertain";
  message?: string;
  providerId?: string;
  attemptedAt?: string;
  acceptedAt?: string;
};
export const notificationLabels: Record<NotificationState["status"], string> = {
  pending: "Not attempted", "not-configured": "Email not configured", sending: "Attempting notification",
  accepted: "Team notification accepted", failed: "Notification rejected", uncertain: "Check email log"
};
export function isFollowUpDue(workflow: LeadWorkflow, now = new Date()) {
  if (!workflow.followUp || workflow.stage === "won" || workflow.stage === "closed") return false;
  // Use the sales team's India calendar day, independent of hosting timezone.
  return workflow.followUp <= indiaDate(now);
}
export function validFollowUp(value: string) {
  if (!value) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
const sqFtPerSqM = 10.7639104167;
const numberArea = (amount: string | number | null | undefined) => {
  if (typeof amount === "string" && !/^\d+(?:\.\d+)?$/.test(amount.trim())) return 0;
  const value = Number(amount);
  return Number.isFinite(value) && value > 0 && value <= 1_000_000_000 ? value : 0;
};
export function requirementQuantities(data: EnquiryData) {
  const areas = data.areas?.length ? data.areas : [{ application: data.application, area: data.area || data.measuredArea || "", unit: data.area ? data.unit : data.measuredUnit ?? data.unit }];
  const known = areas.filter((area) => numberArea(area.area) > 0);
  const sqft = known.reduce((sum, area) => sum + numberArea(area.area) * (area.unit === "sqm" ? sqFtPerSqM : 1), 0);
  const allowance = Math.max(0, Math.min(20, Number.isFinite(data.waste) ? data.waste : 0));
  return { sqft, allowance, orderSqft: sqft * (1 + allowance / 100), measured: known.length, spaces: areas.length, missing: areas.filter((area) => !numberArea(area.area)).map((area) => area.application) };
}
export function normalizeRequirementData(data: EnquiryData): EnquiryData {
  const { summary: _summary, ...fields } = data;
  void _summary;
  const quantities = requirementQuantities(fields);
  const round = (value: number) => value > 0 ? Math.max(.01, Math.round(value * 100) / 100) : null;
  return { ...fields, area: quantities.sqft > 0 ? String(round(quantities.sqft)) : "", unit: "sqft",
    measuredArea: round(quantities.sqft), measuredUnit: "sqft", measuredAreaSqft: round(quantities.sqft),
    wastagePercent: quantities.allowance, estimatedOrderAreaSqft: round(quantities.orderSqft),
    estimatedOrderAreaSqm: round(quantities.orderSqft / sqFtPerSqM) };
}
