import { NextRequest, NextResponse } from "next/server";
import { sendContactEmail } from "@/lib/contact-email";

export const runtime = "nodejs";
const headers = { "cache-control": "no-store" };
const unavailable =
  "We couldn’t send your message. Your draft is still here. Please try again, or email Stella below.";
const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status, headers });

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      // Next may normalize the internal request URL; Host retains the public
      // address used by the browser (including the local development port).
      const parsed = new URL(origin);
      if (
        !["http:", "https:"].includes(parsed.protocol) ||
        parsed.host !== request.headers.get("host")
      )
        return fail("Invalid request.", 403);
    } catch {
      return fail("Invalid request.", 403);
    }
  }
  let input: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw, "utf8") > 16_384)
      return fail("Your message is too long.", 413);
    const body: unknown = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body))
      return fail("Invalid request.", 400);
    input = body as Record<string, unknown>;
  } catch {
    return fail("Invalid request.", 400);
  }
  if (input.website !== undefined && input.website !== "")
    return fail("Invalid request.", 400);
  if (
    input.intent !== undefined &&
    input.intent !== "contact" &&
    input.intent !== "demo"
  )
    return fail("Invalid request.", 400);
  const intent =
    input.intent === "demo" ? ("demo" as const) : ("contact" as const);
  const email = typeof input.email === "string" ? input.email.trim() : "";
  if (input.message !== undefined && typeof input.message !== "string")
    return fail("Invalid message.", 400);
  const message =
    (typeof input.message === "string" ? input.message.trim() : "") ||
    (intent === "demo" ? "I’d like a demo of CribDesk." : "");
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return fail("Enter a valid email address.", 400);
  if (!message || message.length > 2000)
    return fail("Enter a message of up to 2,000 characters.", 400);
  if (
    input.name !== undefined &&
    (typeof input.name !== "string" || input.name.length > 100)
  )
    return fail("Enter a name of up to 100 characters.", 400);
  const contact = {
    email,
    name: typeof input.name === "string" ? input.name.trim() : "",
    message,
    ...(intent === "demo" ? { intent } : {}),
  };
  // An explicitly configured backend remains supported; otherwise deliver
  // through CribDesk's existing Resend service directly from the server.
  const endpoint = process.env.CONTACT_API_URL;
  if (!endpoint) {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM_EMAIL;
    if (!apiKey || !from) return fail(unavailable, 503);
    try {
      const result = await sendContactEmail(contact, { apiKey, from });
      if (!result.success) return fail(unavailable, result.status);
      return NextResponse.json({ success: true }, { headers });
    } catch {
      return fail(unavailable, 503);
    }
  }
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json",
        ...(process.env.CONTACT_API_TOKEN
          ? { authorization: `Bearer ${process.env.CONTACT_API_TOKEN}` }
          : {}),
      },
      body: JSON.stringify({
        to: "stella@cribdesk.ai",
        ...contact,
        source:
          intent === "demo" ? "landing-page-demo" : "landing-page-contact",
      }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(15_000),
    });
    if (response.status === 429)
      return fail(
        "Too many attempts. Please wait a moment and try again, or email Stella below.",
        429,
      );
    const result = await response.json().catch(() => null);
    if (!response.ok || result?.success !== true) return fail(unavailable, 502);
    return NextResponse.json({ success: true }, { headers });
  } catch {
    return fail(unavailable, 503);
  }
}
