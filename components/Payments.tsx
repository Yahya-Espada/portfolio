"use client";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, useState } from "react";
import type { Content } from "@/lib/content";
import type { GoalWorld } from "@/three/goal";
import Stage from "./Stage";

// The numbers of the real test: 20 identical payments, 10 accepted without the row lock, 1 with it.
const TOTAL = 20;

export default function Payments({ t }: { t: Content["zc"] }) {
  const [lock, setLock] = useState(true);
  const [count, setCount] = useState(1);
  const [busy, setBusy] = useState(false);
  const [beat, setBeat] = useState(0);
  const world = useRef<GoalWorld>(null);
  const root = useRef<HTMLElement>(null);
  const shown = useRef(true);

  const send = (on: boolean) => {
    setLock(on);
    shown.current = on;
    if (!world.current) return setCount(on ? 1 : TOTAL / 2);
    setBusy(true); // the old number stays, dimmed, until the first ball is in
    world.current.send(on, (n) => { setCount(n); setBusy(false); });
  };

  useEffect(() => {
    // The picture changes when a note reaches this height. On a phone the notes sit under the picture, so that is lower.
    // The dark sky comes earlier, before the 531 balls fly in.
    const line = (i: number) => getComputedStyle(root.current!).getPropertyValue("--side") === "1" ? (i > 3 ? 78 : 55) : i > 3 ? 92 : 80;
    const triggers = [...root.current!.querySelectorAll<HTMLElement>(".beat")].map((el, i) => ScrollTrigger.create({
      trigger: el, start: () => `top ${line(i)}%`, end: () => `bottom ${line(i + 1)}%`,
      onToggle: (s) => {
        if (!s.isActive) return;
        setBeat(i);
        if (i === 1 && shown.current) send(false);
        if ((i === 2 || i === 4) && !shown.current) send(true);
      },
    }));
    return () => triggers.forEach((x) => x.kill());
  }, []);

  return (
    <article className="scene goal" ref={root} data-scene data-beat={beat} id="zc-invoice">
      <Stage scene="goal" poster="keeper" onReady={(w) => { world.current = w as GoalWorld; if (!shown.current) send(false); }}>
        <p className="hud" data-busy={busy || undefined} aria-hidden="true"><strong key={count}>{count}</strong><span>/ {TOTAL} {t.accepted}</span></p>
      </Stage>
      <div className="beats">
        <div className="beat"><div className="note"><h3>{t.name}</h3><p>{t.what}</p></div></div>
        <div className="beat"><div className="note"><h4>{t.problem[0]}</h4><p>{t.problem[1]}</p></div></div>
        <div className="beat"><div className="note"><h4>{t.fix[0]}</h4><p>{t.fix[1]}</p></div></div>
        <div className="beat"><div className="note">
          <h4>{t.result[0]}</h4><p>{t.result[1]}</p>
          <div className="try">
            <button type="button" role="switch" aria-checked={lock} className="switch" onClick={() => send(!lock)}>
              <span>{t.lock}</span><i aria-hidden="true" /><span className="state">{lock ? t.on : t.off}</span>
            </button>
            <button type="button" className="btn btn-ink" onClick={() => send(lock)}>{t.send}</button>
          </div>
          <p className="sr" role="status">{lock ? 1 : TOTAL / 2} / {TOTAL} {t.accepted}</p>
        </div></div>
        <div className="beat"><div className="note"><h4><strong className="big">531</strong> {t.tests[0]}</h4><p>{t.tests[1]}</p></div></div>
      </div>
    </article>
  );
}
