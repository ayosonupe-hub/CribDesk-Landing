import Image from "next/image";
import { ArrowRight, Check, Mic, ShieldCheck } from "lucide-react";
import s from "./product-stories.module.css";

const bars = [
  24, 42, 68, 36, 80, 52, 96, 62, 40, 78, 54, 30, 66, 88, 46, 72, 34, 58, 90,
  50, 28, 44,
];

export function WorkflowPreview({ chapter }: { chapter: number }) {
  return (
    <div className={s.focusPreview} data-signal>
      <div className={s.focusTop}>
        <span>JORDAN’S SHOWING</span>
        <span>742 Alder Lane</span>
      </div>
      <div key={chapter} className={s.focusBody}>
        {chapter === 0 && (
          <>
            <div className={s.resultLabel}>
              <Mic size={18} aria-hidden="true" /> Your voice note
            </div>
            <div className={s.wave} aria-hidden="true">
              {bars.map((height, i) => (
                <i
                  key={i}
                  style={{
                    height: `${height}%`,
                    animationDelay: `${i * -0.12}s`,
                  }}
                />
              ))}
            </div>
            <blockquote className={s.bigQuote}>
              “Loved the <mark>kitchen.</mark> Needs a <mark>home office.</mark>{" "}
              Let’s go back <mark>Saturday.</mark>”
            </blockquote>
            <div className={s.resultFoot}>
              <Check size={18} aria-hidden="true" /> Details captured in your
              own words.
            </div>
          </>
        )}
        {chapter === 1 && (
          <>
            <div className={s.resultLabel}>A clear buyer brief</div>
            <dl className={s.buyerBrief}>
              <div>
                <dt>Loved</dt>
                <dd>
                  <mark>The kitchen</mark>
                </dd>
              </div>
              <div>
                <dt>Needs</dt>
                <dd>
                  <mark>A home office</mark>
                </dd>
              </div>
              <div>
                <dt>Next step</dt>
                <dd>
                  <mark>Return Saturday</mark>
                </dd>
              </div>
            </dl>
            <div className={s.resultFoot}>
              <Check size={18} aria-hidden="true" /> Connected to Jordan’s buyer
              profile.
            </div>
          </>
        )}
        {chapter === 2 && (
          <>
            <div className={s.resultLabel}>
              Follow-up draft <span>For your review</span>
            </div>
            <p className={s.draftGreeting}>Hi Jordan,</p>
            <p className={s.bigQuote}>
              Let’s take another look at the <mark>office at Alder Lane.</mark>{" "}
              Would <mark>Saturday</mark> work?
            </p>
            <div className={s.resultFoot}>
              <ShieldCheck size={18} aria-hidden="true" /> You review. Then you
              send.
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function ProductStories() {
  return (
    <section
      id="more-of-your-day"
      className={s.section}
      aria-labelledby="practice-title"
    >
      <div className={s.intro}>
        <span className={s.eyebrow}>MORE OF YOUR DAY, MOVING FORWARD</span>
        <h2 id="practice-title">
          Follow-ups. Listings. Tours.
          <br />
          <em>Get a head start.</em>
        </h2>
        <p>CribDesk prepares the work. You bring the judgment.</p>
        <nav
          className={s.storyIndex}
          aria-label="Explore CribDesk capabilities"
        >
          <a href="#client-follow-ups">
            <span>01</span> Follow-ups <ArrowRight size={18} />
          </a>
          <a href="#listing-marketing">
            <span>02</span> Listing content <ArrowRight size={18} />
          </a>
          <a href="#tour-planning">
            <span>03</span> Tour plans <ArrowRight size={18} />
          </a>
        </nav>
      </div>

      <article id="client-follow-ups" className={s.storyRow} data-signal>
        <div className={s.storyCopy}>
          <span className={s.eyebrow}>01 / CLIENT FOLLOW-UPS</span>
          <h3>
            Follow up.
            <br />
            <em>With context.</em>
          </h3>
          <p>
            Draft replies that remember the person, the property, and what
            matters to them.
          </p>
          <div className={s.source}>
            <span>Jordan’s message</span>
            <q>Can we see the office again?</q>
          </div>
        </div>
        <div className={s.proof} data-signal>
          <div className={s.proofLabel}>
            <span className={s.liveDot} /> CribDesk drafts your reply
          </div>
          <blockquote>
            “Hi Jordan — I’ll check <mark>Saturday availability</mark> at Alder
            Lane so we can revisit <mark>the office.</mark>”
          </blockquote>
          <p className={s.proofFoot}>
            <Check size={18} aria-hidden="true" /> A useful starting point.
            Ready for your edit.
          </p>
        </div>
      </article>

      <article
        id="listing-marketing"
        className={`${s.storyRow} ${s.marketing}`}
        data-signal
      >
        <div className={s.storyCopy}>
          <span className={s.eyebrow}>02 / LISTING MARKETING</span>
          <h3>
            One listing.
            <br />
            <em>Three drafts.</em>
          </h3>
          <p>
            Turn property details into listing copy, a social post, and an
            email.
          </p>
          <div className={s.propertySource}>
            <div className={s.propertyPhoto}>
              <Image
                src="/images/modern-home.jpg"
                alt="Contemporary home used for the Alder Lane example"
                fill
                sizes="100px"
              />
            </div>
            <div>
              <span>742 Alder Lane</span>
              <p>
                Light-filled kitchen.
                <br />A dedicated home office.
              </p>
            </div>
          </div>
        </div>
        <div className={s.proof} data-signal>
          <div className={s.proofLabel}>
            <span className={s.liveDot} /> CribDesk prepares your content
          </div>
          <ol className={s.draftList}>
            <li>
              <span>Listing description</span>
              <p>
                Space to gather.
                <br />
                <mark>Room to focus.</mark>
              </p>
            </li>
            <li>
              <span>Social post</span>
              <p>
                <mark>Work from home.</mark>
                <br />
                Love where you live.
              </p>
            </li>
            <li>
              <span>Email</span>
              <p>
                Your home office search?
                <br />
                <mark>Meet Alder Lane.</mark>
              </p>
            </li>
          </ol>
          <p className={s.proofFoot}>
            <ShieldCheck size={18} aria-hidden="true" /> Your final edit before
            anything goes out.
          </p>
        </div>
      </article>

      <article id="tour-planning" className={s.storyRow} data-signal>
        <div className={s.storyCopy}>
          <span className={s.eyebrow}>03 / TOUR PLANNING</span>
          <h3>
            Pick the homes.
            <br />
            <em>Get a tour plan.</em>
          </h3>
          <p>
            Bring your selected homes, timing, and buyer invite into one
            proposed plan.
          </p>
          <div className={s.source}>
            <span>Your selection</span>
            <p>Alder Lane · Elm Street · Oak Drive</p>
          </div>
        </div>
        <div className={s.proof} data-signal>
          <div className={s.proofLabel}>
            <span className={s.liveDot} /> CribDesk organizes the tour
          </div>
          <div className={s.planHeading}>Saturday with Jordan</div>
          <ol className={s.tourStops}>
            <li>
              <time>10:00</time>
              <span>742 Alder Lane</span>
            </li>
            <li>
              <time>10:45</time>
              <span>18 Elm Street</span>
            </li>
            <li>
              <time>11:30</time>
              <span>26 Oak Drive</span>
            </li>
          </ol>
          <p className={s.proofFoot}>
            <Check size={18} aria-hidden="true" /> Buyer invite ready for your
            review.
          </p>
        </div>
      </article>
      <div className={s.sectionFoot}>
        <p>
          <ShieldCheck size={22} aria-hidden="true" /> AI prepares.{" "}
          <strong>You approve.</strong>
        </p>
      </div>
    </section>
  );
}
