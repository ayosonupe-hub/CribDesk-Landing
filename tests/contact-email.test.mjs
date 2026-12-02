import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

// Compile the server helper in memory; mock fetch so tests never send email.
const compiled = ts.transpileModule(
  readFileSync(new URL("../lib/contact-email.ts", import.meta.url), "utf8"),
  {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ES2022,
    },
  },
).outputText;
const { sendContactEmail } = await import(
  `data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`
);
const config = { apiKey: "test-secret", from: "CribDesk <mail@cribdesk.ai>" };
const contact = {
  email: "visitor@example.com",
  name: "Visitor",
  message: "Can we talk?\n<script>example</script>",
};

test("Resend sends to Stella from the verified sender, with visitor Reply-To", async () => {
  const result = await sendContactEmail(
    contact,
    config,
    async (url, options) => {
      assert.equal(url, "https://api.resend.com/emails");
      assert.equal(options.headers.Authorization, "Bearer test-secret");
      assert.equal(options.redirect, "error");
      const payload = JSON.parse(options.body);
      assert.equal(payload.from, config.from);
      assert.deepEqual(payload.to, ["stella@cribdesk.ai"]);
      assert.equal(payload.reply_to, contact.email);
      assert.equal(payload.subject, "New message from the CribDesk website");
      assert.ok(payload.text.includes(contact.message));
      assert.equal(payload.html, undefined);
      return Response.json({ id: "message-123" });
    },
  );
  assert.deepEqual(result, { success: true, id: "message-123" });
});

test("retries of the same message reuse an idempotency key; edited drafts do not", async () => {
  const keys = [];
  const send = async (_url, options) => {
    keys.push(options.headers["Idempotency-Key"]);
    return Response.json({ id: "message-123" });
  };
  await sendContactEmail(contact, config, send);
  await sendContactEmail(contact, config, send);
  await sendContactEmail(
    { ...contact, message: "Another question" },
    config,
    send,
  );
  assert.match(keys[0], /^contact\/[a-f0-9]{64}$/);
  assert.equal(keys[0], keys[1]);
  assert.notEqual(keys[1], keys[2]);
});

test("demo requests are identified in Stella's inbox and do not deduplicate against general contact", async () => {
  const payloads = [];
  const keys = [];
  const send = async (_url, options) => {
    payloads.push(JSON.parse(options.body));
    keys.push(options.headers["Idempotency-Key"]);
    return Response.json({ id: "demo-123" });
  };
  await sendContactEmail(contact, config, send);
  await sendContactEmail({ ...contact, intent: "demo" }, config, send);
  assert.equal(payloads[1].subject, "CribDesk demo request");
  assert.deepEqual(payloads[1].to, ["stella@cribdesk.ai"]);
  assert.equal(payloads[1].reply_to, contact.email);
  assert.ok(payloads[1].text.includes(contact.message));
  assert.notEqual(keys[0], keys[1]);
});

test("provider rejection, missing IDs, and non-JSON replies cannot report success", async () => {
  for (const [response, status] of [
    [
      Response.json(
        { message: "Private error", name: "validation_error" },
        { status: 403 },
      ),
      502,
    ],
    [Response.json({ name: "rate_limit_exceeded" }, { status: 429 }), 429],
    [Response.json({}), 502],
    [new Response("<html>Unavailable</html>", { status: 502 }), 502],
  ]) {
    const result = await sendContactEmail(
      contact,
      config,
      async () => response,
    );
    assert.deepEqual(result, { success: false, status });
  }
  await assert.rejects(
    sendContactEmail(contact, config, async () => {
      throw new Error("Network unavailable");
    }),
  );
});
