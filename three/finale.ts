import gsap from "gsap";
import { Mesh, Plane, PlaneGeometry, Quaternion, Raycaster, ShadowMaterial, Vector2, Vector3 } from "three";
import { calm } from "@/lib/calm";
import { frame, makeWorld, type Steps, type World } from "./engine";
import { glance, makeMascot } from "./mascot";
import { balls, C, footballPaint, makeDumbbell, makeMug, paint, part, pill } from "./toys";

const BIG = 6, SMALL = 9, SPAN = { x: 9, near: 3.4, far: -4 };

/** Football, gym, ping pong, then coffee. Push the balls with the pointer. */
export default function* finale(): Steps<World> {
  const { scene, camera } = makeWorld(12, [-6, 13, 10], 0xa9cdb9);
  const floor = new Mesh(new PlaneGeometry(80, 60).rotateX(-Math.PI / 2), new ShadowMaterial({ color: 0x06281b, opacity: 0.42 }));
  floor.receiveShadow = true;
  scene.add(floor);

  const man = yield* makeMascot(), p = man.pose, iron = makeDumbbell(), mug = makeMug();
  scene.add(man.root); man.root.add(iron, mug);
  const steam = [0, 1].map((i) => {
    const s = part(pill(0.045, 0.26), paint(C.white));
    s.castShadow = false;
    man.root.add(s);
    return { s, i };
  });

  yield;
  const feet = balls(BIG, footballPaint(), 28), pong = balls(SMALL, paint(C.white), 16);
  scene.add(feet.mesh, pong.mesh);
  const bodies = Array.from({ length: BIG + SMALL }, (_, i) => {
    const r = i < BIG ? 0.72 + (i % 3) * 0.1 : 0.27, a = i * 2.4;
    return { r, mass: r ** 3, at: new Vector3(Math.cos(a) * (3 + (i % 5) * 1.3), 7 + i * 0.75, Math.sin(a) * 2.6 - 0.2), v: new Vector3(), turn: new Quaternion() };
  });
  const d = new Vector3(), spin = new Quaternion(), axis = new Vector3();
  const hand = { at: new Vector3(0, -20, 0), old: new Vector3(0, -20, 0), v: new Vector3(), idle: 1 };

  // ponytail: every pair is checked, fine for 15 balls; use a grid if there are ever hundreds
  function physics(dt: number, me: Vector3) {
    for (const b of bodies) {
      b.v.y -= 26 * dt;
      b.v.multiplyScalar(1 - 0.5 * dt);
      b.at.addScaledVector(b.v, dt);
      if (b.at.y < b.r) { b.at.y = b.r; b.v.y = b.v.y < -1.2 ? -b.v.y * 0.58 : 0; b.v.x *= 1 - 0.9 * dt; b.v.z *= 1 - 0.9 * dt; }
      if (Math.abs(b.at.x) > SPAN.x - b.r) { b.at.x = Math.sign(b.at.x) * (SPAN.x - b.r); b.v.x *= -0.6; }
      if (b.at.z > SPAN.near - b.r) { b.at.z = SPAN.near - b.r; b.v.z *= -0.6; }
      if (b.at.z < SPAN.far + b.r) { b.at.z = SPAN.far + b.r; b.v.z *= -0.6; }
      // The mascot is a post, the pointer is a hand
      d.set(b.at.x - me.x, 0, b.at.z - me.z);
      const near = d.length() || 0.01, gap = b.r + 1.15 - near;
      if (gap > 0 && b.at.y < 4) { d.divideScalar(near); b.at.addScaledVector(d, gap); const s = b.v.dot(d); if (s < 0) b.v.addScaledVector(d, -1.6 * s); }
      if (hand.idle < 0.25) {
        d.subVectors(b.at, hand.at);
        const l = d.length() || 0.01, over = b.r + 0.9 - l;
        if (over > 0) { d.divideScalar(l); b.at.addScaledVector(d, over); b.v.addScaledVector(d, 2 + Math.min(16, Math.max(0, hand.v.dot(d))) * 0.75); b.v.y += 1; }
      }
    }
    for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i], b = bodies[j];
      d.subVectors(b.at, a.at);
      const l = d.length() || 0.01, over = a.r + b.r - l;
      if (over <= 0) continue;
      d.divideScalar(l);
      const all = a.mass + b.mass, s = (b.v.dot(d) - a.v.dot(d)) * 1.5;
      a.at.addScaledVector(d, (-over * b.mass) / all); b.at.addScaledVector(d, (over * a.mass) / all);
      if (s < 0) { a.v.addScaledVector(d, (s * b.mass) / all); b.v.addScaledVector(d, (-s * a.mass) / all); }
    }
  }

  const ray = new Raycaster(), front = new Plane(new Vector3(0, 0, 1), -0.8), mouse = new Vector2();
  const act = { coffee: 0, tuck: 1, drop: 12 };
  let coffee = false, live = false;
  const switchTo = (on: boolean) => {
    if (on === coffee) return;
    coffee = on;
    if (calm()) act.coffee = +on; else gsap.to(act, { coffee: +on, duration: 0.7, ease: "power2.inOut", overwrite: "auto" });
  };

  return {
    scene, camera,
    enter() {
      live = true;
      if (calm()) { act.tuck = act.drop = 0; for (let i = 0; i < 400; i++) physics(1 / 60, man.root.position); return; }
      gsap.to(act, { drop: 0, duration: 0.9, ease: "bounce.out" });
      gsap.to(act, { tuck: 0, duration: 0.5, delay: 0.85, ease: "back.out(2)" });
    },
    resize(v) {
      frame(camera, v, { height: 9.8, width: v.wide ? 13.4 : 9.4, d: 22, x: v.side ? -0.19 : 0, y: v.side ? 0.04 : 0.03 });
      SPAN.x = v.wide ? 9.5 : 5;
    },
    scroll(v) { switchTo(v > 0.55); },
    move(m) {
      mouse.copy(m);
      ray.setFromCamera(m, camera);
      if (ray.ray.intersectPlane(front, d)) { d.y = Math.max(0.5, d.y); hand.at.copy(d); if (hand.idle > 0.25) hand.old.copy(d); hand.idle = 0; }
    },
    press() { for (const b of bodies) { d.subVectors(b.at, hand.at); const l = d.length(); if (l < 3.6) b.v.addScaledVector(d.divideScalar(l || 1), 13 * (1 - l / 4)).y += 7; } },
    tick(t, dt) {
      camera.position.set(Math.sin(t * 0.2) * 0.4, 5.2, 22);
      camera.lookAt(0, 3.4, 0);
      if (dt && live) {
        hand.idle += dt;
        hand.v.subVectors(hand.at, hand.old).divideScalar(dt); hand.old.copy(hand.at);
        for (let i = 0; i < 2; i++) physics(dt / 2, man.root.position);
      }
      bodies.forEach((b, i) => {
        const far = Math.hypot(b.v.x, b.v.z) * dt;
        if (far > 1e-4) b.turn.premultiply(spin.setFromAxisAngle(axis.set(b.v.z, 0, -b.v.x).normalize(), far / b.r));
        if (i < BIG) feet.set(i, b.at, b.turn, b.r); else pong.set(i - BIG, b.at, b.turn, b.r);
      });
      feet.done(); pong.done();

      // One set: up quickly, down slowly
      const k = act.coffee, q = (t * 0.42) % 1, lift = q < 0.35 ? 1 - (1 - q / 0.35) ** 3 : 1 - ((q - 0.35) / 0.65) ** 2;
      man.root.position.set(0, act.drop, 0); man.root.scale.setScalar(1.45);
      p.tuck = act.tuck;
      const y = 3.05 + lift * 0.62, wave = Math.sin(t * 6) * 0.2;
      p.body.set(0, 1.98 - (1 - lift) * 0.08 * (1 - k) + Math.sin(t * 3) * 0.02 * k, 0);
      p.squash = 1 - (1 - lift) * 0.05 * (1 - k);
      const mix = (a: number, b: number) => a + (b - a) * k;
      p.lh.set(mix(-0.5, -1.72 + wave), mix(y, 2.9 - Math.abs(wave) * 0.3), mix(0.35, 0.4)); p.rh.set(mix(0.5, 1.5), mix(y, 1.85), mix(0.35, 0.75));
      p.lb.set(mix(-1.15 + lift * 0.45, -0.45), mix(-0.25, -0.35), 0.1); p.rb.set(mix(1.15 - lift * 0.45, 0.35), mix(-0.25, -0.55), 0.1);
      p.lopen = k > 0.5; p.ropen = false; p.lspin = 0;
      p.nod = -0.1; p.lean = Math.sin(t * 2) * 0.03 * k;
      const [gx, gy] = hand.idle < 2 && t > 2 ? [mouse.x * 0.8, mouse.y * 0.7] : glance(t), dart = 1 - Math.exp(-dt * 24);
      p.look.x += (gx - p.look.x) * dart; p.look.y += (gy - p.look.y) * dart;
      // Teeth together on the way up, a breath on the way down, and coffee is coffee
      const push = q < 0.35 ? Math.sin((q / 0.35) * Math.PI) : 0;
      p.smile = mix(0.75 - push * 0.6, 1); p.open = mix(0.6 - push * 0.32, 0.8); p.wide = mix(1, 1.04);
      p.brow = mix(0.2 + push * 0.8, -0.1); p.raise = mix(0, 0.7); p.squint = mix(push * 0.24, 0); p.lid = 0;
      man.update(t);
      const out = act.tuck < 0.92, grown = 1 - act.tuck; // what he holds comes out with his hands
      iron.visible = k < 0.5 && out; iron.scale.setScalar(grown);
      iron.position.set(0, y + 0.3, 0.42).lerp(p.body, act.tuck); iron.rotation.z = Math.sin(t * 9) * 0.02 * lift;
      mug.visible = k >= 0.5 && out; mug.scale.setScalar(grown);
      mug.position.set(1.62, 2.2, 0.98).lerp(p.body, act.tuck); mug.rotation.set(0.1, -0.2, 0);
      steam.forEach(({ s, i }) => {
        const a = (t * 0.45 + i * 0.5) % 1;
        s.visible = mug.visible && act.tuck < 0.1;
        s.position.set(1.52 + i * 0.2 + Math.sin(a * 7) * 0.05, 2.62 + a * 0.7, 0.98); s.scale.setScalar(Math.max(0.02, Math.sin(a * Math.PI)));
      });
    },
  };
}
