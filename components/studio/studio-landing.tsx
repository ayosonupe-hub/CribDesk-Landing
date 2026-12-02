"use client";

import Image from "next/image";
import Link, { useLinkStatus } from "next/link";
import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Menu,
  Play,
  Plus,
  X,
} from "lucide-react";
import { BrandMark } from "../brand-mark";
import { SignupForm } from "../signup-form";
import s from "./studio-landing.module.css";
import { ProductStories, WorkflowPreview } from "./product-stories";
import { HeroShowing } from "./hero-showing";
import { ContactDrawer } from "../contact-drawer";

const ShowingTour = dynamic(() => import("../showing-tour"), { ssr: false });
const subscribeMotion = (callback: () => void) => {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
};
const motionSnapshot = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const chapters = [
  {
    label: "Capture",
    title: "Speak your notes.\nKeep the details.",
    copy: "A quick voice debrief captures what mattered at the showing.",
    note: "01 / FROM CONVERSATION TO NOTES",
  },
  {
    label: "Connect",
    title: "Turn those notes\ninto buyer context.",
    copy: "Preferences and next steps, connected to the right person.",
    note: "02 / FROM NOTES TO CLIENT CONTEXT",
  },
  {
    label: "Follow through",
    title: "Your follow-up.\nAlready drafted.",
    copy: "CribDesk writes the first draft. You decide what gets sent.",
    note: "03 / FROM CONTEXT TO FOLLOW-UP",
  },
];

function Wordmark() {
  return (
    <span className={s.wordmark}>
      <BrandMark />
      <span>
        Crib<span>Desk</span>
      </span>
    </span>
  );
}

function FooterLinkLabel({ children }: { children: string }) {
  const { pending } = useLinkStatus();
  return (
    <span data-pending={pending || undefined} aria-busy={pending}>
      {children}
    </span>
  );
}

export function StudioLanding({ referralCode }: { referralCode?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const story = useRef<HTMLElement>(null);
  const currentChapter = useRef(0);
  const [chapter, setChapter] = useState(0);
  const [menu, setMenu] = useState(false);
  const [tour, setTour] = useState(false);
  const [contact, setContact] = useState(false);
  const [demo, setDemo] = useState(false);
  const reduced = useSyncExternalStore(
    subscribeMotion,
    motionSnapshot,
    () => true,
  );
  const still = reduced;
  const closeTour = useCallback(() => setTour(false), []);
  const closeContact = useCallback(() => setContact(false), []);
  const closeDemo = useCallback(() => setDemo(false), []);
  const changeChapter = useCallback((index: number) => {
    if (index === currentChapter.current) return;
    story.current?.style.setProperty(
      "--chapter-offset",
      index > currentChapter.current ? "64px" : "-64px",
    );
    currentChapter.current = index;
    setChapter(index);
  }, []);

  useEffect(() => {
    const element = root.current;
    if (!element || still) return;
    const observe = (
      selector: string,
      attribute: "entered" | "active",
      threshold: number,
    ) => {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && entry.intersectionRatio >= threshold) {
              (entry.target as HTMLElement).dataset[attribute] = "true";
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold },
      );
      element
        .querySelectorAll(selector)
        .forEach((node) => observer.observe(node));
      return observer;
    };
    const reveals = observe("[data-reveal]", "entered", 0.12);
    const signals = observe("[data-signal]", "active", 0.35);
    return () => {
      reveals.disconnect();
      signals.disconnect();
    };
  }, [still, chapter]);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      if (!story.current || !root.current) return;
      root.current.style.setProperty(
        "--hero-shift",
        `${still ? 0 : Math.min(window.scrollY * 0.12, 65)}px`,
      );
      if (window.innerWidth < 900 || window.innerHeight < 700 || still) return;
      const rect = story.current.getBoundingClientRect();
      const range = Math.max(
        1,
        story.current.offsetHeight - window.innerHeight,
      );
      const progress = Math.max(0, Math.min(1, (80 - rect.top) / range));
      root.current.style.setProperty("--story-progress", `${progress * 100}%`);
      const nextChapter = Math.min(2, Math.floor(progress * 3));
      root.current.style.setProperty(
        "--chapter-progress",
        String(Math.min(1, progress * 3 - nextChapter)),
      );
      if (rect.top < window.innerHeight && rect.bottom > 0)
        changeChapter(nextChapter);
    };
    const scroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", scroll);
    update();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", scroll);
    };
  }, [still, changeChapter]);

  const selectChapter = (index: number) => {
    changeChapter(index);
    if (
      window.innerWidth >= 900 &&
      window.innerHeight >= 700 &&
      !still &&
      story.current
    ) {
      const rect = story.current.getBoundingClientRect();
      const range = Math.max(
        1,
        story.current.offsetHeight - window.innerHeight,
      );
      window.scrollTo({
        top: window.scrollY + rect.top - 80 + range * ((index + 0.2) / 3),
        behavior: "instant",
      });
    }
  };

  return (
    <div ref={root} className={s.studio} data-still={still} id="studio-top">
      <a href="#studio-main" className={s.skip}>
        Skip to content
      </a>
      <header className={s.header}>
        <a href="#studio-top" aria-label="CribDesk home">
          <Wordmark />
        </a>
        <nav
          id="studio-navigation"
          className={menu ? s.navOpen : s.nav}
          aria-label="Main navigation"
        >
          <a href="#approach" onClick={() => setMenu(false)}>
            The approach
          </a>
          <a href="#workflow" onClick={() => setMenu(false)}>
            How it works
          </a>
          <a href="#questions" onClick={() => setMenu(false)}>
            FAQs
          </a>
        </nav>
        <a href="#access" className={s.headerCta}>
          Get early access
        </a>
        <button
          className={s.menuButton}
          onClick={() => setMenu(!menu)}
          aria-label={menu ? "Close menu" : "Open menu"}
          aria-expanded={menu}
          aria-controls="studio-navigation"
        >
          {menu ? <X /> : <Menu />}
        </button>
      </header>

      <main id="studio-main">
        <section className={s.hero} aria-labelledby="studio-headline">
          <div className={s.heroCopy} data-signal>
            <p className={s.eyebrow}>THE AI CO-AGENT FOR REAL ESTATE AGENTS</p>
            <h1 id="studio-headline">
              <span>Show the home.</span>
              <span>Leave with</span>
              <em className={s.inkLine}>a head start.</em>
            </h1>
            <p className={s.heroDescription}>
              CribDesk turns <strong>showing notes</strong> into client context
              and <strong>follow-up drafts.</strong>
            </p>
            <p className={s.heroDetail}>
              You build the relationship. You approve what comes next.
            </p>
            <div className={s.heroActions}>
              <a className={s.primary} href="#access">
                Get early access <ArrowRight size={18} aria-hidden="true" />
              </a>
              <button
                type="button"
                className={s.demoButton}
                aria-haspopup="dialog"
                aria-expanded={demo}
                onClick={() => setDemo(true)}
              >
                Request a demo <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
            <span className={s.launchNote}>
              Join the waitlist. Be first to know when access opens.
            </span>
          </div>
          <HeroShowing motionOff={still} />
        </section>
        <div className={s.heroFoot}>
          <span>YOUR WORDS. CLIENT CONTEXT. A NEXT STEP.</span>
          <a href="#approach">
            Discover the difference <ChevronDown size={16} />
          </a>
        </div>

        <section id="approach" className={s.approach}>
          <div className={s.sectionIntro}>
            <span className={s.eyebrow}>FROM A DETAIL TO A NEXT STEP</span>
            <h2>
              A good conversation
              <br />
              <em>should go further.</em>
            </h2>
          </div>
          <div className={s.approachBody} data-signal>
            <blockquote>
              “They need a <mark className={s.inkHighlight}>home office.</mark>”
            </blockquote>
            <p>
              Keep that detail connected to the buyer. Pick up the next
              conversation with the context already there.
            </p>
            <div
              className={s.approachTags}
              aria-label="From your words to client context to a next step"
            >
              <span>Your words</span>
              <ArrowRight size={18} aria-hidden="true" />
              <span>Client context</span>
              <ArrowRight size={18} aria-hidden="true" />
              <span>Next step</span>
            </div>
            <a className={s.inlineLink} href="#workflow">
              See how it comes together{" "}
              <ArrowRight size={18} aria-hidden="true" />
            </a>
          </div>
        </section>

        <section
          id="workflow"
          ref={story}
          className={s.story}
          aria-label="From showing to follow-through"
        >
          <div className={s.storySticky}>
            <div className={s.storyTop}>
              <span className={s.eyebrow}>A SHOWING IS JUST THE BEGINNING</span>
              <span className={s.stepCount}>
                0{chapter + 1} / 03 · {chapters[chapter].label}
              </span>
            </div>
            <div className={s.storyGrid}>
              <div className={s.storyCopy}>
                <div className={s.chapterButtons} aria-label="Workflow steps">
                  {chapters.map((item, index) => (
                    <button
                      key={item.label}
                      data-status={
                        index < chapter
                          ? "complete"
                          : index === chapter
                            ? "current"
                            : "upcoming"
                      }
                      aria-pressed={chapter === index}
                      onClick={() => selectChapter(index)}
                    >
                      <span className={s.stepNumber}>0{index + 1}</span>{" "}
                      {item.label}
                    </button>
                  ))}
                </div>
                <div key={chapter} className={s.chapterText}>
                  <h2>
                    {chapters[chapter].title.split("\n")[0]}
                    <br />
                    <em>{chapters[chapter].title.split("\n")[1]}</em>
                  </h2>
                  <p>{chapters[chapter].copy}</p>
                  <span className={s.storyNote}>{chapters[chapter].note}</span>
                </div>
              </div>
              <div key={chapter} className={s.previewTransition}>
                <WorkflowPreview chapter={chapter} />
              </div>
            </div>
            <div className={s.storyProgress} aria-hidden="true">
              <span />
            </div>
            <div className={s.storyBottom}>
              <span>FROM A CONVERSATION TO A CLEAR NEXT STEP.</span>
              <span>Your judgment stays at the center.</span>
            </div>
          </div>
        </section>

        <section className={s.people} aria-labelledby="people-title">
          <div className={s.peoplePhoto}>
            <Image
              src="/images/showing-real-people-close.jpg"
              alt="An agent and buyer looking closely at details of a home"
              fill
              sizes="(max-width: 760px) 100vw, 55vw"
            />
          </div>
          <div className={s.peopleCopy} data-signal>
            <span className={s.eyebrow}>THE PART THAT’S ALWAYS YOURS</span>
            <h2 id="people-title">
              Your relationships.
              <br />
              Your voice.
              <br />
              <em>Your final say.</em>
            </h2>
            <p>
              CribDesk prepares the brief and first draft.{" "}
              <mark className={s.inkHighlight}>You shape the message</mark> and
              choose what gets sent.
            </p>
            <button className={s.outlineButton} onClick={() => setTour(true)}>
              <Play size={15} /> Step into a showing
            </button>
          </div>
        </section>

        <ProductStories />

        <section id="access" className={s.access}>
          <div className={s.accessCopy} data-signal>
            <span className={s.eyebrow}>BE PART OF WHAT’S NEXT</span>
            <h2>
              Your next move.
              <br />
              <em className={s.inkLine}>With CribDesk.</em>
            </h2>
            <p>
              Join the waitlist for an AI co-agent built around your working
              day.
            </p>
            <div className={s.signup}>
              <SignupForm referralCode={referralCode} />
            </div>
            <span className={s.accessNote}>
              Pre-launch. We’ll email you when your access is ready.
            </span>
            <button
              type="button"
              className={s.demoContact}
              aria-haspopup="dialog"
              aria-expanded={demo}
              onClick={() => setDemo(true)}
            >
              Prefer a walkthrough? <strong>Request a demo</strong>{" "}
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
          <div className={s.founding} data-signal>
            <span className={s.eyebrow}>THE FOUNDING CIRCLE</span>
            <div className={s.price}>
              $99<span>/ month</span>
            </div>
            <p>
              Invite <mark className={s.inkHighlight}>five agents</mark> to
              unlock founding-member pricing.
            </p>
            <ul>
              <li>
                <Check size={17} /> 14-day free trial on every plan
              </li>
              <li>
                <Check size={17} /> A personal referral link after signup
              </li>
              <li>
                <Check size={17} /> Your work. Your voice. Your final say.
              </li>
            </ul>
          </div>
        </section>

        <section id="questions" className={s.faq}>
          <div>
            <span className={s.eyebrow}>A FEW GOOD QUESTIONS</span>
            <h2>
              Good questions.
              <br />
              <em>Clear answers.</em>
            </h2>
          </div>
          <div className={s.faqList}>
            {[
              [
                "Will it send messages without asking me?",
                "You approve every send.",
                "CribDesk prepares briefs and follow-up drafts. You review the words and decide what gets sent.",
              ],
              [
                "Does it work with my CRM?",
                "Keep the tools you work with.",
                "CribDesk is designed for CRM connections through Zapier. We’ll share supported integrations as access opens.",
              ],
              [
                "Can I use it on my phone?",
                "Yes. Built for your phone’s browser.",
                "Add CribDesk to your home screen. Native iOS and Android apps are on the way.",
              ],
              [
                "How do I get founding-member pricing?",
                "Invite five agents. Unlock $99/month.",
                "Join the waitlist and share your personal referral link. Every plan starts with a 14-day free trial.",
              ],
            ].map(([question, lead, answer]) => (
              <details key={question}>
                <summary>
                  {question}
                  <Plus size={18} />
                </summary>
                <p>
                  <strong>{lead}</strong>
                  {answer}
                </p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className={s.footer}>
        <div className={s.footerTop}>
          <a href="#studio-top" aria-label="CribDesk home">
            <Wordmark />
          </a>
          <p>
            Built around the agent.
            <br />
            Made for the relationship.
          </p>
          <nav aria-label="Footer navigation">
            <Link href="/privacy" className={s.footerAction}>
              <FooterLinkLabel>Privacy</FooterLinkLabel>
            </Link>
            <Link href="/terms" className={s.footerAction}>
              <FooterLinkLabel>Terms</FooterLinkLabel>
            </Link>
            <button
              type="button"
              className={s.footerAction}
              aria-haspopup="dialog"
              aria-expanded={contact}
              onClick={() => setContact(true)}
            >
              Get in touch
            </button>
          </nav>
        </div>
        <div className={s.footerBottom}>
          <span>© {new Date().getFullYear()} CribDesk</span>
        </div>
      </footer>
      {tour && <ShowingTour motionOff={still} onClose={closeTour} />}
      <ContactDrawer open={contact} onClose={closeContact} />
      <ContactDrawer open={demo} onClose={closeDemo} intent="demo" />
    </div>
  );
}
