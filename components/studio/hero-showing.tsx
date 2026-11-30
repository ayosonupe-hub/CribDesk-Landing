"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { showingFrames, showingPhotos } from "../showing-tour-data";
import s from "./studio-landing.module.css";

// Begin with the apartment featured in the hero, then visit the other showings.
const sequence = [2, 3, 0, 1, 4, 5] as const;

export function HeroShowing({ motionOff }: { motionOff: boolean }) {
  const container = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const frame = showingFrames[sequence[index]];

  useEffect(() => {
    if (motionOff || !container.current) return;
    let visible = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    const schedule = () => {
      clearInterval(timer);
      if (!visible || document.hidden) return;
      timer = setInterval(
        () => setIndex((value) => (value + 1) % sequence.length),
        8500,
      );
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        schedule();
      },
      { threshold: 0.15 },
    );
    observer.observe(container.current);
    document.addEventListener("visibilitychange", schedule);
    return () => {
      clearInterval(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [motionOff]);

  return (
    <div
      ref={container}
      className={s.heroPhoto}
      aria-label="A showing with CribDesk"
      data-frame={index + 1}
    >
      {showingPhotos.map((photo, photoIndex) => (
        <div
          key={photo.src.src}
          className={s.heroSlide}
          data-current={frame.photo === photoIndex}
          aria-hidden={frame.photo !== photoIndex}
        >
          <Image
            src={photo.src}
            alt={photo.alt}
            fill
            sizes="(max-width: 760px) 100vw, 56vw"
            preload={photoIndex === 2}
            className={s.heroSlideImage}
            style={{ objectPosition: photo.position }}
          />
        </div>
      ))}
      <div className={s.photoTop}>
        <span>INSIDE A SHOWING</span>
        <span aria-hidden="true">0{index + 1} / 06</span>
      </div>
      <div key={index} className={s.heroDialogue}>
        <span>
          {frame.name} · {frame.role}
        </span>
        <p>“{frame.words}”</p>
      </div>
      <span className={s.photoCredit}>
        Photography · {frame.photo < 2 ? "RDNE Stock project" : "Gustavo Fring"}
      </span>
    </div>
  );
}
