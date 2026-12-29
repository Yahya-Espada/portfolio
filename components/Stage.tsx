"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef } from "react";
import type { World } from "@/three/engine";
import Mascot, { type Pose } from "./Mascot";

gsap.registerPlugin(ScrollTrigger);
const scenes = {
  hero: () => import("@/three/hero"),
  goal: () => import("@/three/goal"),
  planet: () => import("@/three/planet"),
  finale: () => import("@/three/finale"),
};

type Job = { el: Element; run(): Promise<void> };
const waiting = new Set<Job>();
let busy = false;
/** One scene at a time, always the nearest to the screen: the hero is up before anything below it starts. */
async function prepare(job: Job) {
  waiting.add(job);
  if (busy) return;
  busy = true;
  await null; // the other scenes sign up first
  const far = ({ el }: Job) => { const r = el.getBoundingClientRect(); return Math.abs(r.top + r.bottom - innerHeight); };
  while (waiting.size) {
    const next = [...waiting].reduce((a, b) => (far(b) < far(a) ? b : a));
    waiting.delete(next);
    await next.run();
  }
  busy = false;
}

/** A 3D scene behind a section. The drawn mascot stays in its place until the scene is ready, or for good without WebGL. */
export default function Stage({ scene, poster, onReady, children }: { scene: keyof typeof scenes; poster: Pose; onReady?: (w: World) => void; children?: React.ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const ready = useRef(onReady);
  useEffect(() => { ready.current = onReady; });

  useEffect(() => {
    const el = canvas.current!, section = el.closest<HTMLElement>("[data-scene]")!;
    let gone = false, stop = () => {};
    const run = async () => {
      if (gone) return;
      try {
        const [{ inSteps, mount }, { default: build }] = await Promise.all([import("@/three/engine"), scenes[scene]()]);
        const world = await inSteps<World>(build(), scene === "hero");
        if (gone) return;
        const m = mount(el, world, false, scene === "hero");
        const trigger = ScrollTrigger.create({
          trigger: section, start: "top top", end: scene === "hero" ? "bottom top" : "bottom bottom",
          onUpdate: (s) => {
            m.world.scroll?.(s.progress); m.wake();
            const part = `${Math.min(2, Math.floor(s.progress * 3))}`; // the sky of the bike ride
            if (section.dataset.part !== part) section.dataset.part = part;
          }, onRefresh: (s) => m.world.scroll?.(s.progress),
        });
        stop = () => { trigger.kill(); m.destroy(); };
        await m.ready;
        if (gone) return;
        ready.current?.(m.world);
        section.dataset.live = "";
      } catch (e) {
        console.warn("3D scene not available, showing the drawing instead", e);
      }
    };
    // Text first, then 3D
    const job = { el, run }, begin = () => { prepare(job); };
    if (document.readyState === "complete") begin(); else addEventListener("load", begin, { once: true });
    return () => { gone = true; waiting.delete(job); removeEventListener("load", begin); stop(); delete section.dataset.live; };
  }, [scene]);

  return (
    <div className="stage">
      <div className="poster"><Mascot pose={poster} /></div>
      <canvas ref={canvas} aria-hidden="true" />
      {children}
    </div>
  );
}
