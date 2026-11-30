"use client";

import dynamic from "next/dynamic";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { showingFrames } from "./showing-tour-data";
import styles from "./showing-tour.module.css";

const InteriorScene = dynamic(() => import("./showing-tour-scene"), {
  ssr: false,
});

export default function ShowingTour({
  motionOff,
  onClose,
}: {
  motionOff: boolean;
  onClose: () => void;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const [{ frame, completed }, setTour] = useState({
    frame: 0,
    completed: false,
  });
  const [ready, setReady] = useState(false);
  const still = motionOff;
  const current = showingFrames[frame];
  const lastFrame = showingFrames.length - 1;

  useEffect(() => {
    const element = modal.current;
    if (!element) return;
    const focus = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    element.showModal();
    document.body.style.overflow = "hidden";
    element.focus({ preventScroll: true });
    return () => {
      element.close();
      document.body.style.overflow = overflow;
      focus?.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    if (still || !ready || frame === lastFrame) return;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      clearTimeout(timer);
      if (document.hidden) return;
      timer = setTimeout(
        () =>
          setTour((value) => {
            const next = Math.min(value.frame + 1, lastFrame);
            return {
              frame: next,
              completed: value.completed || next === lastFrame,
            };
          }),
        8500,
      );
    };
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [frame, still, ready, lastFrame]);

  // Frames can only advance sequentially, so reaching the last one means
  // every slide has been shown. Keep the exit available if they loop around.
  const advance = () => {
    if (!ready) return;
    setTour((value) => {
      const next = (value.frame + 1) % showingFrames.length;
      return { frame: next, completed: value.completed || next === lastFrame };
    });
  };

  useEffect(() => {
    const element = modal.current;
    if (!element) return;
    let touch: { x: number; y: number } | null = null;
    const wheel = (event: WheelEvent) => {
      // Respond to intent, not actual page movement: the modal locks scrolling.
      // Trackpads can emit tiny or diagonal deltas, so do not threshold them.
      if (!element.open || event.ctrlKey || event.deltaY <= 0) return;
      event.preventDefault();
      onClose();
    };
    const touchStart = (event: TouchEvent) => {
      touch =
        event.touches.length === 1
          ? { x: event.touches[0].clientX, y: event.touches[0].clientY }
          : null;
    };
    const touchMove = (event: TouchEvent) => {
      if (!element.open || !touch || event.touches.length !== 1) return;
      const dx = event.touches[0].clientX - touch.x;
      const dy = event.touches[0].clientY - touch.y;
      // Swiping upward is the touch equivalent of scrolling down the page.
      if (dy < -16 && -dy > Math.abs(dx)) {
        event.preventDefault();
        touch = null;
        onClose();
      }
    };
    // Capture before the full-screen button, image, or dialogue receives it.
    // Register only while the showing is mounted; never intercept the main page.
    window.addEventListener("wheel", wheel, { passive: false, capture: true });
    element.addEventListener("touchstart", touchStart, {
      passive: true,
      capture: true,
    });
    element.addEventListener("touchmove", touchMove, {
      passive: false,
      capture: true,
    });
    return () => {
      window.removeEventListener("wheel", wheel, true);
      element.removeEventListener("touchstart", touchStart, true);
      element.removeEventListener("touchmove", touchMove, true);
    };
  }, [onClose]);
  return (
    <dialog
      ref={modal}
      className={styles.dialog}
      data-still={still}
      aria-label="Inside a CribDesk showing"
      tabIndex={-1}
      onKeyDown={(event) => {
        if (["ArrowDown", "PageDown", "End"].includes(event.key)) {
          event.preventDefault();
          onClose();
        } else if (
          event.target === event.currentTarget &&
          ["Enter", " "].includes(event.key)
        ) {
          event.preventDefault();
          advance();
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className={styles.stage}>
        <div className={styles.scene}>
          <InteriorScene
            imageIndex={current.photo}
            onReady={() => setReady(true)}
          />
        </div>
        {!ready && (
          <div className={styles.loading}>
            <span>⌂</span>Opening the front door…
          </div>
        )}
        <div className={styles.entryWash} aria-hidden="true" />
        <button
          className={styles.advanceSurface}
          onClick={advance}
          aria-label="Next showing frame"
          disabled={!ready}
        />
        {completed && (
          <button
            onClick={onClose}
            className={styles.exit}
            aria-label="Return to the website"
            title="Return to the website"
          >
            <ArrowUpRight aria-hidden="true" />
          </button>
        )}
        <div
          className={styles.conversation}
          key={frame}
          data-tail={current.tail}
          data-mobile-tail={current.mobileTail}
          style={
            {
              "--card-left": current.left,
              "--card-top": current.top,
              "--mobile-left": current.mobileLeft,
              "--mobile-top": current.mobileTop,
              "--pointer": current.pointer,
              "--mobile-pointer": current.mobilePointer,
            } as CSSProperties
          }
        >
          <div className={styles.captionMeta}>
            <span>
              {current.name} · {current.role}
            </span>
            <span>
              {frame + 1} / {showingFrames.length}
            </span>
          </div>
          <p>“{current.words}”</p>
          <span className={styles.advanceHint}>
            Click the picture to continue
            <ChevronRight size={14} />
          </span>
        </div>
      </div>
    </dialog>
  );
}
