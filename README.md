# CribDesk waitlist landing page

Next.js + TypeScript landing page based on the CribDesk design. Signup, live counts, invite attribution, and the confirmation page use the existing [CribDesk Waitlist API](https://cribdesk.vercel.app/docs).

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:9000. Both `npm run dev` and `npm start` use port 9000. **Submitting a form uses the configured backend and can create a real signup and send its welcome email.** The old local JSON database and Upstash integration are no longer used. The waitlist does not need an API key; the contact drawer uses server-only email credentials as described below.

## Configuration

- `WAITLIST_API_URL`: backend origin, default `https://cribdesk.vercel.app`. Server-only; requests are restricted to the documented `/api/v1/waitlist` endpoints.
- `NEXT_PUBLIC_SITE_URL`: landing page's public origin for metadata and sitemap; default `https://cribdesk.ai`.

The browser calls the landing page's `/api/waitlist` server route because the upstream responses currently lack CORS headers. The bridge unwraps the API envelope, preserves errors (including 429 and Retry-After), and never stores signups itself. Before public launch, confirm the backend's per-IP limiter supports this server-to-server path; otherwise proxy traffic may share a rate-limit bucket. Do not trust arbitrary client-supplied IP headers as a workaround.

## Waitlist flow

- Landing-page waitlist buttons lead to the inline signup form. The signup form sends `email`, a hidden `website` honeypot, `source: landing-page`, the optional inviter `ref`, and any standard UTM query parameters.
- The API handles duplicate emails and referral credits. New signups return 201; existing signups return 200 and retain their code.
- `/early/[code]` is the waitlist invite landing page. `/join/[code]` remains a compatibility alias for earlier landing links. `?ref=CODE` is also supported.
- `/joined?code=CODE` reads the member's position, invite count, boost, rewards, and unlocked milestones from the API.
- Sharing always uses `https://cribdesk.ai/early/CODE`, including on localhost and preview deployments. The bridge normalizes upstream links and sharing copy, so a misconfigured backend cannot put app-domain or localhost links in the UI. `https://cribdesk.ai/joined?code=CODE` is the member’s progress page; it is not the invitation to share with new agents.
- Welcome emails are generated in the separate `cribdeskapp` backend (`src/lib/waitlist/api.ts`). Its matching fix uses the public landing domain independently of `NEXT_PUBLIC_APP_URL`, and supplies separate “View your progress” and invitation links. Deploy that backend change to fix future emails; deploying only this landing page cannot change emails sent by the backend. Previously delivered localhost URLs cannot be redirected by the public site.
- The confirmation screen shares the landing page’s typography, colors, drawers, and footer interaction states. It has retry/refresh states, copy feedback and a manual-copy fallback. Referral rewards come from the backend; the calculated personal score is not presented as a literal queue rank.
- Position is the API's personal referral score, not a globally unique queue rank.

## Deploy to Vercel

1. Select the team's landing-page project, separate from the `cribdesk` API project.
2. Connect a GitHub repository the team can deploy, or deploy this folder with Vercel CLI.
3. Set the two environment variables above for Preview and Production.
4. Deploy a preview, verify the form flow with an approved test email, and confirm the backend share links reach this landing page.
5. Connect the intended public domain and deploy production.

The waitlist uses the existing API for storage and email. Contact messages use the separate integration described below.

## Contact drawer

The footer opens an accessible message drawer without navigating away. Drafts survive closing and reopening it during the page visit. The direct email fallback and copy button use `stella@cribdesk.ai`.

Both Request a demo buttons open a dedicated version of the drawer. Only email is required; name, interests, and preferred timing are optional. Demo and general-contact drafts stay separate. Demo submissions use `intent: "demo"` and the fixed subject `CribDesk demo request`; Stella follows up by email to arrange the walkthrough. An empty demo message becomes “I’d like a demo of CribDesk.” on the server. The optional backend receives `intent: "demo"` and `source: "landing-page-demo"` for these requests.

The `/api/contact` route sends through CribDesk's existing Resend service. Configure these **server-only** variables in `.env.local` for local development and in the landing-page Vercel project's Preview and Production environments for deployment:

- `RESEND_API_KEY`: a Resend sending key authorized for the CribDesk sending domain. Keep it out of source control and never prefix it with `NEXT_PUBLIC_`.
- `RESEND_FROM_EMAIL`: `CribDesk <mail@cribdesk.ai>` (or the existing `mail@cribdesk.ai` sender). The domain must be verified in Resend; a send-only key cannot inspect domain verification status.

Messages always go to **stella@cribdesk.ai**. The visitor's address is set as **Reply-To**, so Stella can reply directly. The body is plain text, the subject is fixed, and visitors cannot change the recipient or sender. An unchanged draft uses the same Resend idempotency key for 24 hours, preventing duplicate delivery when a response is lost and the visitor retries. Success means Resend accepted the message; final delivery is checked in Resend's email log. Only the provider message ID/error category is logged, never the visitor's message or credentials.

After setting Vercel environment variables, create a new deployment for them to take effect. This local implementation does not change the public deployment automatically. Before enabling the public route, configure a durable edge rate limit for `POST /api/contact` in Vercel Firewall (or use a backend with durable rate limiting). The honeypot and input checks are not a distributed rate limiter.

If Node on this development machine cannot reach Resend due to IPv6/connection fallback, run the local server with `NODE_OPTIONS="--no-network-family-autoselection --dns-result-order=ipv4first" npm run dev`. This is a local network workaround, not a required production setting.

### Optional existing backend

To route messages through another service instead, configure `CONTACT_API_URL` and optionally `CONTACT_API_TOKEN`. An explicitly configured backend takes precedence over direct Resend delivery. The route validates the form and forwards this JSON:

```json
{
  "to": "stella@cribdesk.ai",
  "email": "visitor@example.com",
  "name": "Visitor name (optional)",
  "message": "The visitor's message",
  "source": "landing-page-contact"
}
```

The endpoint must accept `POST` with `Content-Type: application/json`, and return a successful HTTP status with `{ "success": true }` only after accepting the message for delivery. When configured, the token is sent as `Authorization: Bearer ...`. The backend should send from a verified address, use the visitor's email as Reply-To, deliver to Stella, and apply durable rate limiting/spam controls. Use HTTPS outside local testing. The public form cannot change the recipient or pass arbitrary fields to the backend.

Missing configuration, failed delivery, or an unrecognised response produces an error with the draft preserved and Stella's email available. It never displays a simulated success. Mock-backed tests exercise the integration without sending email.

## Checks

```bash
npm run test
npm run lint
npm run typecheck
npm run build
```

The integration test starts an isolated local mock API and Next.js server. It checks the real route handler without creating signups or sending email on the live backend.

### Website design

The main landing page uses `components/studio/studio-landing.tsx` and its scoped styles. The hero automatically cycles through real showing photographs and dialogue, with demo requests addressed to stella@cribdesk.ai. The Capture → Connect → Follow through walkthrough uses scroll transitions and supports reduced-motion preferences. Photo credits are recorded in `public/images/photo-credits.json`; names and conversations are illustrative.

`/`, `/early/[code]`, and `/join/[code]` use this design and the existing waitlist integration. Referral routes pass their invite code into the signup form. `/studio` and `/explore` remain no-index aliases of the current design. The retired landing-page designs have been removed.
