import { NextRequest, NextResponse } from "next/server";
import { enquirySchema } from "@/lib/enquiry-schema";
import { buildEnquiryEmailText } from "@/lib/requirement-brief";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  const siteOrigin = process.env.NEXT_PUBLIC_SITE_URL;
  if (origin && siteOrigin) {
    try {
      if (new URL(origin).origin !== new URL(siteOrigin).origin) {
        return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "Site configuration is invalid." }, { status: 500 });
    }
  }

  const length = Number(request.headers.get("content-length") || "0");
  if (length > 30_000) return NextResponse.json({ error: "Request is too large." }, { status: 413 });

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Please submit a valid requirement." }, { status: 400 });
  }

  const parsed = enquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Please check the requirement details." }, { status: 400 });
  }

  const { RESEND_API_KEY, ENQUIRY_TO_EMAIL, ENQUIRY_FROM_EMAIL } = process.env;
  if (!RESEND_API_KEY || !ENQUIRY_TO_EMAIL || !ENQUIRY_FROM_EMAIL) {
    return NextResponse.json({
      error: "Enquiry submission is not connected yet. Please contact the site administrator to configure the enquiry email service before launch."
    }, { status: 503 });
  }

  const data = parsed.data;
  const reference = `CS-${new Date().getUTCFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const summary = buildEnquiryEmailText(data, reference);

  const result = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: ENQUIRY_FROM_EMAIL,
      to: [ENQUIRY_TO_EMAIL],
      subject: `New Crystal Stones requirement ${reference}`,
      text: summary,
      reply_to: data.email || undefined
    })
  });

  if (!result.ok) {
    return NextResponse.json({ error: "We could not send your requirement right now. Please try again or contact us directly." }, { status: 502 });
  }
  return NextResponse.json({ ok: true, reference }, { status: 201 });
}
