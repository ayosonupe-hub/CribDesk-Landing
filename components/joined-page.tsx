"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Mail,
  RefreshCw,
  Share2,
} from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { Anybody } from "next/font/google";
import { BrandMark } from "./brand-mark";
import { ContactDrawer } from "./contact-drawer";
import type { WaitlistMember } from "@/lib/waitlist";
import { waitlistLinks } from "@/lib/waitlist-links";
import studio from "./studio/studio-landing.module.css";
import s from "./joined-page.module.css";

const inviteFont = Anybody({
  axes: ["wdth"],
  subsets: ["latin"],
  variable: "--font-invite",
  display: "swap",
});

function FooterLabel({ children }: { children: string }) {
  const { pending } = useLinkStatus();
  return (
    <span data-pending={pending || undefined} aria-busy={pending}>
      {children}
    </span>
  );
}

export function JoinedPage({ code }: { code: string }) {
  const [member, setMember] = useState<WaitlistMember | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [contact, setContact] = useState(false);
  const [demo, setDemo] = useState(false);
  const linkInput = useRef<HTMLInputElement>(null);
  const linkMeasure = useRef<HTMLSpanElement>(null);
  const closeContact = useCallback(() => setContact(false), []);
  const closeDemo = useCallback(() => setDemo(false), []);
  const validCode = /^[a-zA-Z0-9_-]{1,60}$/.test(code);

  useEffect(() => {
    if (!validCode) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);
    let active = true;
    fetch(`/api/waitlist?code=${encodeURIComponent(code)}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok)
          throw new Error(
            response.status === 404
              ? "We couldn’t find this signup. Check the link in your welcome email, or join with your email again."
              : "We couldn’t load your progress just now. Please try again.",
          );
        return response.json() as Promise<WaitlistMember>;
      })
      .then((data) => {
        if (active) {
          setMember(data);
          setError("");
        }
      })
      .catch((error) => {
        if (active)
          setError(
            error.name === "AbortError"
              ? "This is taking longer than expected. Please try again."
              : error.message,
          );
      })
      .finally(() => {
        window.clearTimeout(timeout);
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [code, attempt, validCode]);

  function refresh() {
    setLoading(true);
    setError("");
    setAttempt((value) => value + 1);
  }
  const { shareUrl: link, shareMessage: message } = waitlistLinks(
    member?.code || code,
  );
  const hasMember = Boolean(member);
  useEffect(() => {
    const input = linkInput.current;
    const measure = linkMeasure.current;
    if (!input || !measure) return;

    // Measure the actual URL in the loaded font, so any referral code can fit.
    const fitLink = () => {
      const width = measure.getBoundingClientRect().width;
      if (!width) return;
      const size = Math.min(
        36,
        Math.max(8, ((input.clientWidth - 2) / width) * 36),
      );
      input.style.fontSize = `${size}px`;
    };
    const observer = new ResizeObserver(fitLink);
    observer.observe(input);
    observer.observe(measure);
    fitLink();
    document.fonts.addEventListener("loadingdone", fitLink);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", fitLink);
    };
  }, [link, hasMember]);
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setFeedback("Invite link copied. Ready to share.");
    } catch {
      linkInput.current?.focus();
      linkInput.current?.select();
      setFeedback("Select and copy the invite link above.");
    }
  }
  async function share() {
    if (!navigator.share) {
      await copyLink();
      return;
    }
    try {
      await navigator.share({ title: "Join me on CribDesk", text: message });
    } catch (error) {
      if (!(error instanceof Error) || error.name !== "AbortError")
        setFeedback(
          "Sharing isn’t available here. Copy your invite link instead.",
        );
    }
  }
  const displayedError = !validCode
    ? "This link is missing a valid signup code. Join with your email to find your place on the list."
    : error;
  const progress =
    member && member.milestoneMax > 0
      ? Math.min(
          100,
          Math.max(0, (member.invitedCount / member.milestoneMax) * 100),
        )
      : 0;

  return (
    <div className={`${studio.studio} ${s.page}`}>
      <a className={studio.skip} href="#joined-main">
        Skip to content
      </a>
      <header className={`${studio.header} ${s.header}`}>
        <Link href="/" aria-label="CribDesk home">
          <span className={studio.wordmark}>
            <BrandMark />
            <span>
              Crib<span>Desk</span>
            </span>
          </span>
        </Link>
        <Link href="/" className={s.back}>
          <ArrowLeft size={17} /> Back to CribDesk
        </Link>
      </header>
      <main id="joined-main" className={s.main}>
        {!member ? (
          <section
            className={s.state}
            aria-live="polite"
            aria-busy={loading && validCode}
          >
            <p className={s.eyebrow}>
              {displayedError ? "LET’S FIND YOUR PLACE" : "YOUR NEXT CHAPTER"}
            </p>
            <h1>
              {displayedError ? (
                <>
                  A little help.
                  <br />
                  <em>Then you’re in.</em>
                </>
              ) : (
                <>
                  One moment.
                  <br />
                  <em>Finding your place.</em>
                </>
              )}
            </h1>
            <p>
              {displayedError ||
                "We’re loading your signup and invitation details."}
            </p>
            {displayedError && (
              <div className={s.actions}>
                {validCode && (
                  <button
                    className={s.primary}
                    type="button"
                    onClick={refresh}
                    disabled={loading}
                  >
                    Try again <RefreshCw size={17} />
                  </button>
                )}
                <Link className={s.textLink} href="/#access">
                  Return to signup <ArrowRight size={17} />
                </Link>
              </div>
            )}
          </section>
        ) : (
          <>
            <section className={s.hero} aria-labelledby="joined-title">
              <div className={s.intro}>
                <p className={s.eyebrow}>
                  <Check size={18} /> EARLY ACCESS · SIGNUP CONFIRMED
                </p>
                <h1 id="joined-title">
                  You’re on
                  <br />
                  <em>the list.</em>
                </h1>
                <p className={s.lead}>
                  A little less busywork.
                  <br />A little more room for your clients.
                </p>
                <p className={s.body}>
                  Thanks for joining CribDesk. We’ll email you when your early
                  access is ready.
                </p>
                <div className={s.next}>
                  <span className={s.eyebrow}>WHAT HAPPENS NEXT</span>
                  <p>
                    Your signup is saved. While you wait, invite agents you’d
                    like to bring along, or take a closer look with Stella.
                  </p>
                  <button
                    className={s.textLink}
                    type="button"
                    onClick={() => setDemo(true)}
                    aria-haspopup="dialog"
                    aria-expanded={demo}
                  >
                    Request a demo <ArrowRight size={18} />
                  </button>
                </div>
              </div>
              <div className={s.invite} id="share">
                <span className={s.eyebrow}>GOOD WORK TRAVELS</span>
                <h2>
                  Bring your people.
                  <br />
                  <em>Move forward together.</em>
                </h2>
                <p>
                  Know an agent who’d find CribDesk useful? Send them your
                  personal invitation.
                </p>
                <div className={`${s.copyRow} ${inviteFont.variable}`}>
                  <label htmlFor="invite-link">Your personal invite link</label>
                  <span className={s.linkMeasureWrap} aria-hidden="true">
                    <span ref={linkMeasure} className={s.linkMeasure}>
                      {link}
                    </span>
                  </span>
                  <input
                    ref={linkInput}
                    id="invite-link"
                    type="text"
                    spellCheck={false}
                    readOnly
                    value={link}
                    onFocus={(event) => event.currentTarget.select()}
                  />
                  <button
                    type="button"
                    onClick={copyLink}
                    aria-label="Copy invite link"
                  >
                    {feedback === "Invite link copied. Ready to share." ? (
                      <Check size={21} />
                    ) : (
                      <Copy size={21} />
                    )}
                    <span>
                      {feedback === "Invite link copied. Ready to share."
                        ? "Link copied"
                        : "Copy invite link"}
                    </span>
                  </button>
                </div>
                <p className={s.linkHelp}>
                  When they sign up through this link, the invitation counts
                  toward your rewards.
                </p>
                <div className={s.shareActions}>
                  <a
                    href={`mailto:?subject=${encodeURIComponent("Join me on CribDesk")}&body=${encodeURIComponent(message)}`}
                  >
                    <Mail size={17} /> Invite by email
                  </a>
                  <button type="button" onClick={share}>
                    <Share2 size={17} /> Share invitation
                  </button>
                </div>
                <p className={s.feedback} role="status">
                  {feedback}
                </p>
                <div className={s.note}>
                  <span>AN INVITATION, IN YOUR WORDS</span>
                  <p>
                    “I thought of you when I found CribDesk. It turns showing
                    notes into client context and follow-up drafts. Want to try
                    it with me?”
                  </p>
                </div>
              </div>
            </section>
            <section className={s.progress} aria-labelledby="progress-title">
              <div className={s.progressIntro}>
                <span className={s.eyebrow}>GROW YOUR CIRCLE</span>
                <h2 id="progress-title">
                  A few good
                  <br />
                  <em>connections.</em>
                </h2>
                <p>
                  Each agent who joins with your link brings your next reward
                  closer.
                </p>
                <button
                  className={s.textLink}
                  type="button"
                  onClick={refresh}
                  disabled={loading}
                >
                  <RefreshCw
                    size={16}
                    className={loading ? s.spin : undefined}
                  />
                  {loading ? "Updating…" : "Refresh progress"}
                </button>
                {error && (
                  <p className={s.error} role="alert">
                    {error}
                  </p>
                )}
              </div>
              <div className={s.progressDetails} aria-busy={loading}>
                <div className={s.progressHeading}>
                  <p>
                    <strong>{member.invitedCount}</strong>
                    <span> / {member.milestoneMax}</span>
                  </p>
                  <span>
                    agents joined
                    <br />
                    through your link
                  </span>
                </div>
                <div
                  className={s.track}
                  role="progressbar"
                  aria-label="Invitation rewards progress"
                  aria-valuemin={0}
                  aria-valuemax={Math.max(1, member.milestoneMax)}
                  aria-valuenow={Math.min(
                    member.invitedCount,
                    Math.max(1, member.milestoneMax),
                  )}
                  aria-valuetext={`${member.invitedCount} agents joined`}
                >
                  <span style={{ width: `${progress}%` }} />
                </div>
                <ol className={s.milestones}>
                  {member.milestones.map((milestone) => (
                    <li
                      key={milestone.threshold}
                      data-unlocked={milestone.unlocked}
                    >
                      <span className={s.marker}>
                        {milestone.unlocked ? (
                          <Check size={18} aria-label="Unlocked" />
                        ) : (
                          String(milestone.threshold).padStart(2, "0")
                        )}
                      </span>
                      <div>
                        <h3>{milestone.reward}</h3>
                        <p>
                          {milestone.unlocked
                            ? "Unlocked — it’s yours."
                            : `${Math.max(0, milestone.threshold - member.invitedCount)} more ${milestone.threshold - member.invitedCount === 1 ? "agent" : "agents"} to join`}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </section>
            <div className={s.returnNote}>
              <p>Come back to this page any time to see your progress.</p>
              <Link href="/#access" className={s.textLink}>
                Use a different email <ArrowRight size={16} />
              </Link>
            </div>
          </>
        )}
      </main>
      <footer className={`${studio.footer} ${s.footer}`}>
        <div className={studio.footerTop}>
          <p>
            Built around the agent.
            <br />
            Made for the relationship.
          </p>
          <nav aria-label="Footer navigation">
            <Link href="/privacy" className={studio.footerAction}>
              <FooterLabel>Privacy</FooterLabel>
            </Link>
            <Link href="/terms" className={studio.footerAction}>
              <FooterLabel>Terms</FooterLabel>
            </Link>
            <button
              className={studio.footerAction}
              type="button"
              onClick={() => setContact(true)}
              aria-haspopup="dialog"
              aria-expanded={contact}
            >
              Get in touch
            </button>
          </nav>
        </div>
        <div className={studio.footerBottom}>
          © {new Date().getFullYear()} CribDesk
        </div>
      </footer>
      <ContactDrawer open={contact} onClose={closeContact} />
      <ContactDrawer open={demo} onClose={closeDemo} intent="demo" />
    </div>
  );
}
