import { NextRequest, NextResponse } from "next/server";
import { enquirySchema } from "@/lib/enquiry-schema";
import { buildEnquiryEmailText } from "@/lib/requirement-brief";
import { normalizeRequirementData } from "@/lib/requirement-operations";
import { isRequirementBuilder } from "@/lib/requirement-reply";
import { archiveRequirement, maybeSendAutomaticReply, notifyRequirementTeam, RequirementConflict, submissionReference } from "@/lib/requirement-store";

export const runtime = "nodejs";
const maxBody = 30_000;
class BodyTooLarge extends Error {}

async function readJsonBody(request: NextRequest) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Missing body");
  const pieces: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maxBody) { await reader.cancel(); throw new BodyTooLarge(); }
      pieces.push(value);
    }
    return JSON.parse(Buffer.concat(pieces).toString("utf8")) as unknown;
  } finally { reader.releaseLock(); }
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  const siteOrigin = process.env.NEXT_PUBLIC_SITE_URL;
  let trustedOrigin = false;
  if (origin && siteOrigin) {
    try {
      trustedOrigin = new URL(origin).origin === new URL(siteOrigin).origin;
      if (!trustedOrigin) return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403 });
    } catch {
      return NextResponse.json({ error: "Site configuration is invalid." }, { status: 500 });
    }
  }

  const length = Number(request.headers.get("content-length") || "0");
  if (length > maxBody) return NextResponse.json({ error: "Request is too large." }, { status: 413 });

  let body: unknown;
  try { body = await readJsonBody(request); } catch (error) {
    return NextResponse.json({ error: error instanceof BodyTooLarge ? "Request is too large." : "Please submit a valid requirement." }, { status: error instanceof BodyTooLarge ? 413 : 400 });
  }

  const parsed = enquirySchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Please check the requirement details." }, { status: 400 });

  const data = parsed.data;
  const builder = isRequirementBuilder(data.sourcePath);
  const key = builder ? request.headers.get("x-requirement-id") : null;
  // Older clients (and other enquiry pages) remain compatible without a key.
  let reference: string;
  try { reference = submissionReference(key); }
  catch { return NextResponse.json({ error: "Your submission session is invalid. Please reload the form." }, { status: 400 }); }

  if (builder) {
    try {
      const archived = await archiveRequirement(data, reference, key ?? undefined);
      if (archived.created) {
        // The private record is already durable. Separate mail failures must
        // not lose a lead or persuade the customer to submit it again.
        const outcomes = await Promise.allSettled([
          notifyRequirementTeam(reference, buildEnquiryEmailText),
          maybeSendAutomaticReply(archived.record, trustedOrigin)
        ]);
        if (outcomes.some((result) => result.status === "rejected")) console.error("Requirement mail operation failed", reference);
      }
      return NextResponse.json({ ok: true, reference }, { status: archived.created ? 201 : 200 });
    } catch (error) {
      if (error instanceof RequirementConflict) return NextResponse.json({ error: "The reference could not be reused for this brief. Please submit again to get a new reference." }, { status: 409 });
      // Fail over to the established notification only when the archive
      // cannot be accessed. A valid internal email is still better than a lost lead.
      console.error("Requirement archive unavailable; using notification fallback", reference);
    }
  }

  const { RESEND_API_KEY, ENQUIRY_TO_EMAIL, ENQUIRY_FROM_EMAIL } = process.env;
  if (!RESEND_API_KEY || !ENQUIRY_TO_EMAIL || !ENQUIRY_FROM_EMAIL) {
    return NextResponse.json({ error: "We could not save or send your requirement right now. Please contact us directly or try again later." }, { status: 503 });
  }

  try {
    const result = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json", ...(builder ? { "Idempotency-Key": "requirement-internal/" + reference } : {}) },
      body: JSON.stringify({
        from: ENQUIRY_FROM_EMAIL, to: [ENQUIRY_TO_EMAIL], subject: `New Crystal Stones requirement ${reference}`,
        text: buildEnquiryEmailText(builder ? normalizeRequirementData(data) : data, reference), reply_to: data.email || undefined
      }),
      signal: AbortSignal.timeout(10_000)
    });
    if (result.ok) return NextResponse.json({ ok: true, reference }, { status: 201 });
  } catch { console.error("Enquiry notification unavailable", reference); }
  return NextResponse.json({ error: "We could not send your requirement right now. Please try again or contact us directly." }, { status: 502 });
}
