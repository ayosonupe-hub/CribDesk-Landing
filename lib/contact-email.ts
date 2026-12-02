import { createHash } from "node:crypto";

export type ContactMessage = {
  email: string;
  name: string;
  message: string;
  intent?: "contact" | "demo";
};

export async function sendContactEmail(
  contact: ContactMessage,
  config: { apiKey: string; from: string },
  send: typeof fetch = fetch,
) {
  const subject =
    contact.intent === "demo"
      ? "CribDesk demo request"
      : "New message from the CribDesk website";
  const payload = {
    from: config.from,
    to: ["stella@cribdesk.ai"],
    reply_to: contact.email,
    subject,
    text: [
      subject,
      "",
      `Name: ${contact.name || "Not provided"}`,
      `Email: ${contact.email}`,
      "",
      contact.message,
      "",
      "Reply to this email to respond to the visitor.",
    ].join("\n"),
  };
  // Resend retains these keys for 24 hours. Retrying an unchanged draft after
  // a lost response must not deliver the same message twice.
  const key = createHash("sha256")
    .update(JSON.stringify(payload))
    .digest("hex");
  const response = await send("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `contact/${key}`,
    },
    body: JSON.stringify(payload),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15_000),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || typeof result?.id !== "string" || !result.id) {
    // Log only the provider's error category, never visitor content or secrets.
    console.error("Contact email rejected", {
      status: response.status,
      category:
        typeof result?.name === "string" ? result.name : "invalid_response",
    });
    return {
      success: false as const,
      status: response.status === 429 ? 429 : 502,
    };
  }
  console.info("Contact email accepted", { id: result.id });
  return { success: true as const, id: result.id };
}
