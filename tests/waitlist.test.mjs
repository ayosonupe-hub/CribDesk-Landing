import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";

const member = {
  code: "MAYA204718",
  position: 1301,
  aheadOfYou: 1300,
  invitedCount: 2,
  inviteBoost: 700,
  milestoneMax: 8,
  milestones: [{ threshold: 2, reward: "Early access", unlocked: true }],
  shareUrl: "http://localhost:9000/joined?code=MAYA204718",
  shareMessage: "Join me: http://localhost:9000/joined?code=MAYA204718",
};
const publicMember = {
  ...member,
  shareUrl: "https://cribdesk.ai/early/MAYA204718",
  statusUrl: "https://cribdesk.ai/joined?code=MAYA204718",
  shareMessage:
    "I’m joining CribDesk, an AI co-agent for real estate agents that turns showing notes into client context and follow-up drafts. Join me: https://cribdesk.ai/early/MAYA204718",
};
let lastSignup;
let signupRequests = 0;
let contactRequests = 0;
let lastContact;
let app;
let logs = "";
let origin;
const backend = createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  res.setHeader("content-type", "application/json");
  if (url.pathname === "/contact" && req.method === "POST") {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    lastContact = JSON.parse(raw);
    contactRequests++;
    assert.equal(req.headers.authorization, "Bearer contact-test-token");
    if (lastContact.email === "limited@example.com") {
      res.statusCode = 429;
      return res.end(JSON.stringify({ success: false }));
    }
    if (lastContact.email === "broken@example.com") {
      res.statusCode = 502;
      return res.end("<html>Service unavailable</html>");
    }
    if (lastContact.email === "unconfirmed@example.com") {
      return res.end(
        JSON.stringify({ success: false, message: "Private backend detail" }),
      );
    }
    return res.end(JSON.stringify({ success: true }));
  }
  const success = (data) =>
    res.end(
      JSON.stringify({ status: true, statusCode: 200, message: "OK", data }),
    );
  if (url.pathname === "/api/v1/waitlist/count")
    return success({ count: 1456 });
  if (url.pathname === "/api/v1/waitlist/referrer")
    return success({
      handle: url.searchParams.get("code") === member.code ? "Maya" : null,
      brokerage: null,
    });
  if (url.pathname === "/api/v1/waitlist/status") {
    if (url.searchParams.get("code") === member.code) return success(member);
    res.statusCode = 404;
    return res.end(
      JSON.stringify({
        status: false,
        message: "Waitlist entry not found",
        data: null,
      }),
    );
  }
  if (req.method === "POST" && url.pathname === "/api/v1/waitlist") {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    lastSignup = JSON.parse(raw);
    signupRequests++;
    if (lastSignup.email === "limited@example.com") {
      res.statusCode = 429;
      res.setHeader("retry-after", "60");
      return res.end(
        JSON.stringify({ status: false, message: "Rate limited", data: null }),
      );
    }
    if (lastSignup.email === "broken@example.com") {
      res.statusCode = 502;
      return res.end("<html>Bad gateway</html>");
    }
    if (lastSignup.email === "invalid@example.com") {
      res.statusCode = 400;
      return res.end(
        JSON.stringify({
          status: false,
          message: "Invalid referral code",
          data: null,
        }),
      );
    }
    const alreadyJoined = lastSignup.email === "existing@example.com";
    res.statusCode = alreadyJoined ? 200 : 201;
    return success({ ...member, alreadyJoined });
  }
  res.statusCode = 404;
  res.end("{}");
});

before(async () => {
  backend.listen(0, "127.0.0.1");
  await once(backend, "listening");
  const portProbe = createServer();
  portProbe.listen(0, "127.0.0.1");
  await once(portProbe, "listening");
  const port = portProbe.address().port;
  await new Promise((resolve) => portProbe.close(resolve));
  origin = `http://127.0.0.1:${port}`;
  app = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "dev",
      "--hostname",
      "127.0.0.1",
      "--port",
      String(port),
    ],
    {
      env: {
        ...process.env,
        WAITLIST_API_URL: `http://127.0.0.1:${backend.address().port}`,
        CONTACT_API_URL: `http://127.0.0.1:${backend.address().port}/contact`,
        CONTACT_API_TOKEN: "contact-test-token",
        NEXT_TELEMETRY_DISABLED: "1",
      },
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  app.stdout.on("data", (chunk) => {
    logs += chunk;
  });
  app.stderr.on("data", (chunk) => {
    logs += chunk;
  });
  for (let i = 0; i < 100; i++) {
    if (app.exitCode !== null) throw new Error(logs);
    try {
      const response = await fetch(`${origin}/api/waitlist`);
      if (response.ok) return;
    } catch {
      /* Wait for the dev server to bind. */
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Dev server failed to start: ${logs}`);
});

after(async () => {
  if (app && app.exitCode === null) {
    const exited = once(app, "exit");
    app.kill("SIGTERM");
    await exited;
  }
  await new Promise((resolve) => backend.close(resolve));
});

function post(payload) {
  return fetch(`${origin}/api/waitlist`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
}

test("reads the real API envelope for count, referrer, and status", async () => {
  assert.deepEqual(await (await fetch(`${origin}/api/waitlist`)).json(), {
    count: 1456,
  });
  assert.deepEqual(
    await (await fetch(`${origin}/api/waitlist?code=${member.code}`)).json(),
    publicMember,
  );
  assert.equal(
    (
      await (
        await fetch(`${origin}/api/waitlist?view=referrer&code=${member.code}`)
      ).json()
    ).handle,
    "Maya",
  );
  assert.equal(
    (
      await (
        await fetch(`${origin}/api/waitlist?view=referrer&code=UNKNOWN`)
      ).json()
    ).handle,
    null,
  );
  assert.equal(
    (await fetch(`${origin}/api/waitlist?code=UNKNOWN`)).status,
    404,
  );
});

test("new and duplicate signup preserve membership and replace broken backend links with public invitations", async () => {
  const payload = {
    email: " new@example.com ",
    ref: member.code,
    source: "landing-page",
    website: "",
    utm: { utm_source: "newsletter" },
  };
  const created = await post(payload);
  assert.equal(created.status, 201);
  assert.equal(created.headers.get("cache-control"), "no-store");
  assert.deepEqual(await created.json(), {
    ...publicMember,
    alreadyJoined: false,
  });
  assert.deepEqual(lastSignup, { ...payload, email: "new@example.com" });
  const duplicate = await post({ email: "existing@example.com" });
  assert.equal(duplicate.status, 200);
  assert.deepEqual(await duplicate.json(), {
    ...publicMember,
    alreadyJoined: true,
  });
});

test("rejects invalid input and honeypot before contacting the API", async () => {
  const before = signupRequests;
  for (const payload of [
    null,
    [],
    { email: "bad" },
    { email: "new@example.com", website: "bot" },
    { email: "new@example.com", ref: "x".repeat(61) },
    { email: "new@example.com", utm: { utm_source: 7 } },
  ]) {
    assert.equal((await post(payload)).status, 400);
  }
  assert.equal(signupRequests, before);
});

test("preserves rate limits and validation errors; handles non-JSON outages", async () => {
  const limited = await post({ email: "limited@example.com" });
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get("retry-after"), "60");
  assert.match((await limited.json()).error, /Too many attempts/);
  const invalid = await post({ email: "invalid@example.com" });
  assert.equal(invalid.status, 400);
  assert.equal((await invalid.json()).error, "Invalid referral code");
  const broken = await post({ email: "broken@example.com" });
  assert.equal(broken.status, 502);
  assert.match((await broken.json()).error, /temporarily unavailable/);
});

test("both referral paths render the landing form and confirmation route renders", async () => {
  for (const path of [`/early/${member.code}`, `/join/${member.code}`]) {
    const response = await fetch(`${origin}${path}`);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /name="email"/);
    assert.match(html, /name="website"/);
    assert.match(html, /noindex/);
  }
  assert.equal(
    (await fetch(`${origin}/joined?code=${member.code}`)).status,
    200,
  );
});

function postContact(payload, extraHeaders = {}) {
  return fetch(`${origin}/api/contact`, {
    method: "POST",
    headers: { "content-type": "application/json", origin, ...extraHeaders },
    body: JSON.stringify(payload),
  });
}

test("contact messages use Stella's fixed address and only succeed after backend acceptance", async () => {
  const response = await postContact({
    email: " visitor@example.com ",
    name: " Visitor ",
    message: " A product question. ",
    to: "unwanted@example.com",
    website: "",
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), { success: true });
  assert.deepEqual(lastContact, {
    to: "stella@cribdesk.ai",
    email: "visitor@example.com",
    name: "Visitor",
    message: "A product question.",
    source: "landing-page-contact",
  });
});

test("invalid contact submissions never reach the delivery service", async () => {
  const before = contactRequests;
  for (const payload of [
    null,
    [],
    { email: "bad", message: "Hello" },
    { email: "v@example.com", message: " " },
    { email: "v@example.com", message: "x".repeat(2001) },
    { email: "v@example.com", message: "Hello", name: 7 },
    { email: "v@example.com", message: "Hello", website: "bot" },
    { email: "v@example.com", intent: "unknown", message: "Hello" },
    { email: "v@example.com", intent: "demo", message: 42 },
  ]) {
    assert.equal((await postContact(payload)).status, 400);
  }
  assert.equal(
    (
      await postContact(
        { email: "v@example.com", message: "Hello" },
        { origin: "https://unrelated.example" },
      )
    ).status,
    403,
  );
  assert.equal(
    (await postContact({ email: "v@example.com", message: "x".repeat(17000) }))
      .status,
    413,
  );
  assert.equal(contactRequests, before);
});

test("demo requests need only an email and preserve optional details", async () => {
  const response = await postContact({
    email: "visitor@example.com",
    intent: "demo",
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { success: true });
  assert.deepEqual(lastContact, {
    to: "stella@cribdesk.ai",
    email: "visitor@example.com",
    name: "",
    message: "I’d like a demo of CribDesk.",
    intent: "demo",
    source: "landing-page-demo",
  });
  const detailed = await postContact({
    email: "visitor@example.com",
    intent: "demo",
    message: " Tour planning. Friday afternoon, WAT. ",
  });
  assert.equal(detailed.status, 200);
  assert.equal(lastContact.message, "Tour planning. Friday afternoon, WAT.");
});

test("contact delivery failures and non-confirmations cannot appear as success", async () => {
  for (const [email, status] of [
    ["limited@example.com", 429],
    ["broken@example.com", 502],
    ["unconfirmed@example.com", 502],
  ]) {
    const response = await postContact({ email, message: "Question" });
    assert.equal(response.status, status);
    const result = await response.json();
    assert.equal(result.success, undefined);
    assert.match(result.error, /Stella/);
    assert.doesNotMatch(result.error, /Private backend detail/);
  }
});
