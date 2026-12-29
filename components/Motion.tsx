"use client";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { useEffect, useRef, useState } from "react";
import { setPaused } from "@/lib/calm";
import type { Content } from "@/lib/content";

gsap.registerPlugin(useGSAP, ScrollTrigger);
const MOVES = "(prefers-reduced-motion: no-preference)";

/** Wheel, keyboard and menu links glide. Touch stays native, and nothing glides when the visitor asks for less motion. */
export function SmoothScroll() {
  useEffect(() => {
    const lenis = new Lenis({ anchors: true, smoothKeyboard: true });
    const raf = (time: number) => lenis.raf(time * 1000); // GSAP's clock, so page and 3D move in the same frame
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(raf);
    // The browser brings the next button into view itself: end the glide, or it would pull the page away again
    const tab = (e: KeyboardEvent) => { if (e.key === "Tab") lenis.reset(); };
    addEventListener("keydown", tab);
    return () => { gsap.ticker.remove(raf); lenis.destroy(); removeEventListener("keydown", tab); };
  }, []);
  return null;
}

/** The four small projects are dealt from one deck. */
export function Deck({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(`${MOVES} and (min-width: 40.01rem)`, () => {
      const box = ref.current!, cards = gsap.utils.toArray<HTMLElement>(".card");
      gsap.from(cards, {
        x: (_, c: HTMLElement) => box.offsetWidth / 2 - (c.offsetLeft + c.offsetWidth / 2),
        y: (_, c: HTMLElement) => 120 - c.offsetTop, ease: "power1.inOut", stagger: 0.12,
        scrollTrigger: { trigger: box, start: "top 88%", end: "top 22%", scrub: 0.5, invalidateOnRefresh: true },
      });
    });
  }, { scope: ref });
  return <div className="cards" ref={ref}>{children}</div>;
}

/** The ball bounces from one step to the next as you scroll. */
export function Timeline({ steps }: { steps: Content["background"]["steps"] }) {
  const ref = useRef<HTMLOListElement>(null);
  useGSAP(() => {
    gsap.matchMedia().add(MOVES, () => {
      const list = ref.current!, stops = gsap.utils.toArray<HTMLElement>(".step");
      const y = (i: number) => () => stops[i].offsetTop + 14;
      const tl = gsap.timeline({ defaults: { duration: 1, ease: "none" }, scrollTrigger: { trigger: list, start: "top 62%", end: "bottom 62%", scrub: 0.35, invalidateOnRefresh: true } });
      gsap.set(".roll", { y: y(0) });
      stops.slice(1).forEach((s, i) => {
        tl.to(".roll", { y: y(i + 1), ease: "power2.in" }, i)
          .to(".roll", { x: -13, duration: 0.5, ease: "sine.out" }, i).to(".roll", { x: 0, duration: 0.5, ease: "sine.in" }, i + 0.5)
          .to(".roll i", { rotation: 360 * (i + 1) }, i);
      });
      tl.fromTo(".fill", { scaleY: 0 }, { scaleY: 1, duration: stops.length - 1 }, 0);
    });
  }, { scope: ref });
  return (
    <ol className="timeline" ref={ref}>
      <li className="track" aria-hidden="true"><i className="fill" /></li>
      <li className="roll" aria-hidden="true"><i /></li>
      {steps.map(([when, what, where]) => <li className="step" key={when}><span className="when">{when}</span><strong>{what}</strong><span>{where}</span></li>)}
    </ol>
  );
}

export function PauseButton({ pause, play }: { pause: string; play: string }) {
  const [off, setOff] = useState(false);
  return (
    <button type="button" className="pause" aria-label={off ? play : pause} title={off ? play : pause} onClick={() => { setOff(!off); setPaused(!off); }}>
      <svg viewBox="0 0 24 24" aria-hidden="true">{off ? <path d="M8 5v14l11-7Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /> : <path d="M8 5v14M16 5v14" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />}</svg>
    </button>
  );
}
