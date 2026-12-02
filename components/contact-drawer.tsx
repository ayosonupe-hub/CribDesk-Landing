"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Check, Copy, Mail, X } from "lucide-react";
import s from "./contact-drawer.module.css";

const emailAddress = "stella@cribdesk.ai";

export function ContactDrawer({
  open,
  onClose,
  intent = "contact",
}: {
  open: boolean;
  onClose: () => void;
  intent?: "contact" | "demo";
}) {
  const isDemo = intent === "demo";
  const headingId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const submitting = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<
    "idle" | "sending" | "success" | "error"
  >("idle");
  const [error, setError] = useState("");
  const [copyStatus, setCopyStatus] = useState("");

  const close = useCallback(() => {
    dialog.current?.close();
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const node = dialog.current;
    if (!node) return;
    returnFocus.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const overflow = document.body.style.overflow;
    node.showModal();
    document.body.style.overflow = "hidden";
    heading.current?.focus({ preventScroll: true });
    return () => {
      node.close();
      document.body.style.overflow = overflow;
      returnFocus.current?.focus({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    if (open && status === "success")
      heading.current?.focus({ preventScroll: true });
  }, [open, status]);

  useEffect(() => () => controller.current?.abort(), []);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    if (!isDemo && !message.trim()) {
      const field = form.elements.namedItem("message") as HTMLTextAreaElement;
      field.setCustomValidity("Please add a message for Stella.");
      field.reportValidity();
      return;
    }
    submitting.current = true;
    setStatus("sending");
    setError("");
    const abort = new AbortController();
    controller.current = abort;
    const timeout = setTimeout(() => abort.abort(), 20_000);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          name: name.trim(),
          message: message.trim(),
          intent,
          website: new FormData(form).get("website") || "",
        }),
        signal: abort.signal,
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.success !== true) {
        setError(
          typeof result?.error === "string"
            ? result.error
            : "We couldn’t send your message. Please try again, or email Stella below.",
        );
        setStatus("error");
        return;
      }
      setStatus("success");
    } catch {
      setError(
        "We couldn’t confirm your message was sent. Your draft is still here. Try again, or email Stella below.",
      );
      setStatus("error");
    } finally {
      clearTimeout(timeout);
      submitting.current = false;
    }
  }

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(emailAddress);
      setCopyStatus("Email address copied.");
    } catch {
      setCopyStatus("Select and copy the email address above.");
    }
  }

  return (
    <dialog
      ref={dialog}
      className={s.drawer}
      aria-labelledby={headingId}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target !== e.currentTarget) return;
        const r = e.currentTarget.getBoundingClientRect();
        if (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        )
          close();
      }}
    >
      <div className={s.content}>
        <div className={s.top}>
          <span>
            {isDemo ? "YOUR CRIBDESK WALKTHROUGH" : "THE CRIBDESK TEAM"}
          </span>
          <button
            type="button"
            className={s.close}
            aria-label={isDemo ? "Close demo request" : "Close contact"}
            onClick={close}
          >
            <X size={22} aria-hidden="true" />
          </button>
        </div>
        {status === "success" ? (
          <div className={s.success}>
            <span className={s.check}>
              <Check size={30} aria-hidden="true" />
            </span>
            <h2 id={headingId} ref={heading} tabIndex={-1}>
              {isDemo ? "Your demo request." : "Your message."}
              <br />
              <em>On its way.</em>
            </h2>
            <p>
              {isDemo
                ? "Stella will contact you at "
                : "Thanks for getting in touch. Stella will reply to "}
              <strong>{email}</strong>
              {isDemo ? " to arrange your walkthrough." : "."}
            </p>
            <div className={s.receipt}>
              <Mail size={20} aria-hidden="true" />
              <span>
                {isDemo ? "Demo request" : "Your message"}
                <small>{message || "I’d like a demo of CribDesk."}</small>
              </span>
            </div>
            <button type="button" className={s.primary} onClick={close}>
              Back to exploring
            </button>
            <button
              type="button"
              className={s.again}
              onClick={() => {
                setStatus("idle");
                setMessage("");
                setError("");
              }}
            >
              {isDemo ? "Request another demo" : "Write another message"}
            </button>
          </div>
        ) : (
          <>
            <h2 id={headingId} ref={heading} tabIndex={-1}>
              {isDemo ? "See CribDesk." : "What’s"}
              <br />
              <em>{isDemo ? "With Stella." : "on your mind?"}</em>
            </h2>
            <p className={s.intro}>
              {isDemo
                ? "Leave your email and Stella will get in touch to arrange a personal walkthrough."
                : "Tell us a little about what you need. Stella will reply by email."}
            </p>
            <form
              className={s.form}
              onSubmit={send}
              aria-busy={status === "sending"}
            >
              <div className={s.fields}>
                <label>
                  Your email
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="you@yourbrokerage.com"
                    maxLength={254}
                    required
                    value={email}
                    readOnly={status === "sending"}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </label>
                <label>
                  Your name <span>Optional</span>
                  <input
                    name="name"
                    autoComplete="name"
                    placeholder="How should we address you?"
                    maxLength={100}
                    value={name}
                    readOnly={status === "sending"}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
              </div>
              <label>
                {isDemo
                  ? "What would you like to explore?"
                  : "How can we help?"}
                {isDemo && <span>Optional</span>}
                <textarea
                  name="message"
                  rows={4}
                  required={!isDemo}
                  maxLength={2000}
                  readOnly={status === "sending"}
                  placeholder={
                    isDemo
                      ? "Follow-ups, listing content, tour planning… You can also share a good time and your time zone."
                      : "Your question, idea, or what you’re trying to do…"
                  }
                  value={message}
                  onChange={(e) => {
                    e.target.setCustomValidity("");
                    setMessage(e.target.value);
                  }}
                />
              </label>
              <div className={s.honeypot} aria-hidden="true">
                <label>
                  Leave this empty
                  <input name="website" tabIndex={-1} autoComplete="off" />
                </label>
              </div>
              {error && (
                <div className={s.error} role="alert">
                  {error}
                </div>
              )}
              <button
                className={s.primary}
                type="submit"
                disabled={status === "sending"}
              >
                {status === "sending"
                  ? "Sending…"
                  : status === "error"
                    ? "Try again"
                    : isDemo
                      ? "Request a demo"
                      : "Send message"}
              </button>
              <p className={s.privacy}>
                We’ll use your details to respond to this request.{" "}
                <a href="/privacy" target="_blank" rel="noopener noreferrer">
                  Privacy policy
                  <span className={s.srOnly}> (opens in a new tab)</span>
                </a>
              </p>
            </form>
          </>
        )}
        <div className={s.direct}>
          <p>Want to email Stella directly?</p>
          <div>
            <a
              href={`mailto:${emailAddress}${isDemo ? "?subject=CribDesk%20demo%20request" : ""}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Send an email to Stella (opens your email app)"
            >
              {emailAddress}
            </a>
            <button
              type="button"
              onClick={copyEmail}
              aria-label="Copy Stella’s email address"
            >
              {copyStatus === "Email address copied." ? (
                <Check size={16} aria-hidden="true" />
              ) : (
                <Copy size={16} aria-hidden="true" />
              )}
              {copyStatus === "Email address copied." ? "Copied" : "Copy"}
            </button>
          </div>
          <span className={s.copyStatus} role="status">
            {copyStatus}
          </span>
        </div>
      </div>
    </dialog>
  );
}
