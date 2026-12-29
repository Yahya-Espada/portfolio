import gsap from "gsap";
import {
  type Object3D, DirectionalLight, HemisphereLight, Mesh, NoToneMapping, PCFShadowMap, PerspectiveCamera, Scene, Vector2, WebGLRenderer,
} from "three";
import { calm, onPause } from "@/lib/calm";

// One WebGL renderer draws every scene, then copies each picture to a plain 2D canvas on the page.
// The canvases scroll with the page, so nothing lags behind, and only one GPU context is ever open.

/** `side`: the notes stand beside the picture. Otherwise they scroll under it. */
export type View = { w: number; h: number; wide: boolean; side: boolean };
export type World = {
  scene: Scene;
  camera: PerspectiveCamera;
  /** t: seconds since the start. dt is 0 when the visitor has asked for less motion. */
  tick(t: number, dt: number): void;
  resize(v: View): void;
  /** Scroll position inside the section, 0 to 1. */
  scroll?(p: number): void;
  /** The section came on screen for the first time. */
  enter?(): void;
  /** Pointer in -1..1, with y up. */
  move?(p: Vector2, e: PointerEvent): void;
  press?(p: Vector2, e: PointerEvent): void;
};

/** A scene is made in steps. At every `yield` the page may answer a finger or draw a picture first. */
export type Steps<T> = Generator<void, T>;
/** `hurry`: somebody is waiting for this scene, so pauses are short. Otherwise it only uses time the page has left over. */
export async function inSteps<T>(steps: Steps<T>, hurry = false) {
  for (;;) {
    const from = performance.now();
    do { const s = steps.next(); if (s.done) return s.value; } while (performance.now() - from < (hurry ? 16 : 8));
    await new Promise<unknown>((r) => { if (!hurry && "requestIdleCallback" in window) requestIdleCallback(r, { timeout: 80 }); else setTimeout(r); }); // Safari has no idle callback
  }
}

/** Shaders first, then every object is drawn once where nobody sees it: all of it reaches the graphics card now, bit by bit, not while scrolling. */
const sent = new WeakSet<object>();
async function warmUp({ scene, camera }: World, hurry: boolean) {
  const gl = shared(), all: { o: Mesh; visible: boolean; culled: boolean }[] = [], shut: Object3D[] = [];
  scene.traverse((o) => { if (o instanceof Mesh) all.push({ o, visible: o.visible, culled: o.frustumCulled }); else if (!o.visible) shut.push(o); });
  await inSteps((function* () { for (const { o } of all) { gl.compile(o, camera, scene); yield; } })(), hurry);
  await gl.compileAsync(scene, camera);
  shut.forEach((o) => { o.visible = true; });
  all.forEach(({ o }) => { o.visible = o.frustumCulled = false; });
  await inSteps((function* () {
    for (const { o } of all) {
      if (sent.has(o.geometry)) continue; // an earlier scene did it
      sent.add(o.geometry);
      o.visible = true;
      gl.setViewport(0, 0, 8, 8); gl.setScissor(0, 0, 8, 8); gl.setScissorTest(true);
      gl.shadowMap.needsUpdate = true;
      gl.render(scene, camera);
      o.visible = false;
      yield;
    }
  })(), hurry);
  shut.forEach((o) => { o.visible = false; });
  all.forEach(({ o, visible, culled }) => { o.visible = visible; o.frustumCulled = culled; });
}

let renderer: WebGLRenderer | undefined;
let quality = 1, slow = 0, fast = 0, patience = 240;
const full = new Vector2(), PIXELS = 2e6; // more pixels than this cost time and nobody sees them
let phone = false;

function shared() {
  if (renderer) return renderer;
  renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = NoToneMapping; // keep the palette exact
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // see draw()
  phone = matchMedia("(pointer: coarse)").matches;
  renderer.setPixelRatio(1);
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production"; // asking for errors makes the page wait
  return renderer;
}

/** A lit scene with one soft shadow. `area` is half the width of the zone that receives it. */
export function makeWorld(area: number, sun: [number, number, number] = [-5, 11, 9], bounce = 0xb5d8c4) {
  shared();
  const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 1, 120);
  scene.add(new HemisphereLight(0xeaf2ff, bounce, 2.1)); // cool sky from above, the colour of the floor from below
  const light = new DirectionalLight(0xfff3e2, 2.5);
  light.position.set(...sun);
  light.castShadow = true;
  light.shadow.mapSize.setScalar(phone ? 512 : 1024);
  light.shadow.radius = 5;
  light.shadow.intensity = 0.8;
  light.shadow.normalBias = 0.03;
  Object.assign(light.shadow.camera, { left: -area, right: area, top: area, bottom: -area, near: 1, far: 60 });
  const rim = new DirectionalLight(0xfff4e0, 0.9); // from behind, so shapes stand out from the background
  rim.position.set(-sun[0] * 1.6, 3, -9); // low, so floors keep their colour
  scene.add(light, light.target, rim);
  return { scene, camera, light };
}

/** Keeps `width` units visible at distance `d`, whatever the shape of the screen, and moves the picture by a part of it. */
export function frame(camera: PerspectiveCamera, v: View, o: { height: number; width: number; d: number; x?: number; y?: number }) {
  const h = Math.max(o.height, o.width / (v.w / v.h));
  camera.fov = (2 * Math.atan(h / 2 / o.d) * 180) / Math.PI;
  camera.aspect = v.w / v.h;
  camera.setViewOffset(v.w, v.h, -(o.x ?? 0) * v.w, (o.y ?? 0) * v.h, v.w, v.h);
  camera.updateProjectionMatrix();
}

type Stage = { draw(time: number, dt: number): void; wake(): void; front: boolean };
const stages = new Set<Stage>();

const loop = (time: number, delta: number) => {
  const open = [...stages], game = open.filter((s) => s.front), visible = game.length ? game : open; // nothing moves behind the game
  const dt = Math.min(delta, 50) / 1000;
  visible.forEach((s) => s.draw(time, dt));
  // Slow device: draw fewer pixels rather than fewer frames
  if (!visible.length || document.hidden) return;
  slow = delta > 26 && delta < 400 ? slow + 1 : Math.max(0, slow - 0.5);
  if (slow > 30 && quality > 0.7) { quality -= 0.2; slow = fast = 0; } // the floor is in draw(): blurry is worse than a little slow, except in the game
  fast = delta < 20 ? fast + 1 : Math.max(0, fast - 20);
  if (fast > patience && quality < 1) { quality = Math.min(1, quality + 0.2); patience = Math.min(3600, patience * 1.5); fast = 0; } // it was only a busy moment. Waits longer each time, so it never flickers
};

export function mount(canvas: HTMLCanvasElement, world: World, always = false, hurry = always) {
  const ctx = canvas.getContext("2d")!, gl = shared();
  let w = 0, h = 0, awake = 0, elapsed = 0, seen = false, visible = false, warm = false, live = false, turn = 0, done = () => {}, fail = (_: unknown) => {};
  const ready = new Promise<void>((r, j) => { done = r; fail = j; });
  const wake = () => { awake = performance.now() + 250; };
  const enter = () => { if (visible && live && !seen) { seen = true; world.enter?.(); } };

  const stage: Stage = {
    wake, front: always,
    draw(_, dt) { // if a phone takes the graphics card away for a while, the last picture stays
      if (!w || !live || gl.getContext().isContextLost() || (!always && calm() && performance.now() > awake)) return;
      const step = calm() && !always ? 0 : dt;
      elapsed += step;
      world.tick(elapsed, step);
      const best = Math.min(devicePixelRatio, phone ? 1.75 : 2, Math.max(1, Math.sqrt(PIXELS / (w * h))));
      const ratio = Math.max(always ? 0.7 : 0.8, best * quality), pw = Math.round(w * ratio), ph = Math.round(h * ratio);
      gl.getSize(full);
      if (always && (full.x !== pw || full.y !== ph)) gl.setSize(pw, ph, false); // the game is alone on screen: nothing larger than needed
      else if (full.x < pw || full.y < ph) gl.setSize(Math.max(full.x, pw), Math.max(full.y, ph), false);
      if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
      gl.setViewport(0, 0, pw, ph);
      gl.setScissor(0, 0, pw, ph);
      gl.setScissorTest(true);
      gl.setClearAlpha(0);
      gl.clear();
      gl.shadowMap.needsUpdate = !phone || turn++ % 2 === 0; // on a phone, shadows are redrawn every second frame
      gl.render(world.scene, world.camera);
      ctx.clearRect(0, 0, pw, ph);
      ctx.drawImage(gl.domElement, 0, gl.domElement.height - ph, pw, ph, 0, 0, pw, ph);
    },
  };

  const sizes = new ResizeObserver(() => {
    w = canvas.clientWidth; h = canvas.clientHeight;
    if (w && h) { world.resize({ w, h, wide: w / h > 1, side: getComputedStyle(canvas).getPropertyValue("--side") === "1" }); wake(); }
    if (w && h && !warm) {
      warm = true; world.tick(0, 0);
      warmUp(world, hurry).then(() => { live = true; wake(); enter(); done(); }, fail);
    }
  });
  sizes.observe(canvas);
  const unpause = onPause(wake);
  const sight = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) {
      if (!stages.size) gsap.ticker.add(loop);
      stages.add(stage); wake();
      enter();
    } else {
      stages.delete(stage);
      if (!stages.size) gsap.ticker.remove(loop);
    }
  });
  sight.observe(canvas);

  const at = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  };
  const move = (e: PointerEvent) => { if (visible && (always || !calm())) world.move?.(at(e), e); };
  const press = (e: PointerEvent) => { if (always || !calm()) world.press?.(at(e), e); };
  addEventListener("pointermove", move, { passive: true });
  canvas.addEventListener("pointerdown", press);

  return {
    world, wake, ready,
    destroy() {
      done();
      sizes.disconnect(); sight.disconnect(); unpause(); stages.delete(stage);
      if (!stages.size) gsap.ticker.remove(loop);
      removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerdown", press);
      world.scene.traverse((o) => {
        if (o instanceof Mesh && !o.geometry.userData.shared) o.geometry.dispose();
      });
    },
  };
}
