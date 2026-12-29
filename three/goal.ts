import gsap from "gsap";
import { Color, DoubleSide, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, RepeatWrapping, Vector3 } from "three";
import { calm } from "@/lib/calm";
import { frame, makeWorld, type Steps, type World } from "./engine";
import { tests, testSpacing } from "./glyphs";
import { makeMascot } from "./mascot";
import { bake, balls, box, C, can, canvasTexture, footballPaint, Group, orb, paint, part, pill, put, ring } from "./toys";

const TOTAL = 20, R = 0.4, W = 9.4, H = 4.1, FRONT = -2, BACK = -4.8;
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
type Leg = { from: Vector3; to: Vector3; arc: number; time: number; land?: () => void };

export type GoalWorld = World & { send(lock: boolean, onScore: (n: number) => void): void };

/** Twenty identical payments shot at one invoice. Without the row lock ten go in, with it only the first. */
export default function* goal(): Steps<GoalWorld> {
  const { scene, camera, light } = makeWorld(11, [-6, 13, 11], 0xbfe0cd);

  const grass = new Mesh(new PlaneGeometry(90, 40).rotateX(-Math.PI / 2), paint(C.grass, 0.95));
  grass.position.z = 6; grass.receiveShadow = true;
  scene.add(grass);
  const chalk = new MeshBasicMaterial({ color: "#fff" }), still = new Group(); // nothing in it moves
  for (const [w, d, x, z] of [[90, 0.16, 0, FRONT], [0.16, 6, -8, FRONT + 3], [0.16, 6, 8, FRONT + 3], [16.16, 0.16, 0, FRONT + 6]]) still.add(new Mesh(new PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, 0.01, z), chalk));
  const post = 0.17;
  still.add(part([can(post, H, [-W / 2, H / 2, FRONT]), can(post, H, [W / 2, H / 2, FRONT]), can(post, W + 2 * post, [0, H, FRONT], [0, 0, Math.PI / 2])], C.white));
  scene.add(bake(still));
  yield;

  // The net moves when a ball hits it
  const mesh = canvasTexture(64, 64, (c) => { c.strokeStyle = "#fff"; c.lineWidth = 7; c.strokeRect(0, 0, 64, 64); });
  mesh.wrapS = mesh.wrapT = RepeatWrapping;
  mesh.repeat.set(22, 10);
  const thread = new MeshBasicMaterial({ map: mesh, transparent: true, side: DoubleSide, depthWrite: false, opacity: 0.8 });
  const net = new Mesh(new PlaneGeometry(W, H, 36, 16), thread);
  net.position.set(0, H / 2, BACK);
  scene.add(net);
  for (const s of [-1, 1]) {
    const m = new Mesh(new PlaneGeometry(FRONT - BACK, H).rotateY((s * Math.PI) / 2), thread);
    m.position.set((s * W) / 2, H / 2, (FRONT + BACK) / 2);
    scene.add(m);
  }
  const knots = net.geometry.getAttribute("position"), hits: { x: number; y: number; t: number }[] = [];

  // The lock: bars that slam down once the first payment is in
  const gate = new Group();
  const bars = Array.from({ length: 15 }, (_, i) => can(0.075, H, [(i - 7) * 0.61, -H / 2, 0]));
  gate.add(part([...bars, ...[0.35, H - 0.25].map((y) => can(0.075, W - 0.5, [0, -y, 0], [0, 0, Math.PI / 2]))], C.ink));
  gate.position.set(0, H - 0.1, FRONT + 0.32);
  const lock = new Group();
  lock.add(part(put(ring(0.52, 0.13), [0, 0.62, 0], undefined, [1, 1.25, 1]), C.steel));
  lock.add(part(box(1.75, 1.4, 0.6, [0, 0, 0], undefined, 0.2), C.ball), part([orb(0.2, [0, 0.12, 0.3], [1, 1, 0.3]), pill(0.09, 0.3, [0, -0.15, 0.3], undefined, [1, 1, 0.4])], C.ink));
  lock.position.set(0, 1.9, FRONT + 0.75);
  bake(lock);
  scene.add(gate, lock);
  yield;

  const man = yield* makeMascot(), p = man.pose;
  scene.add(man.root);
  const act = { shut: 1, y: 0, drop: 14, tuck: 1, shrug: 0, land: 0 };

  const shots = balls(TOTAL, footballPaint());
  scene.add(shots.mesh);
  yield;
  const seat = (i: number) => V((i % 10 - 4.75 + Math.floor(i / 10) * 0.5) * 0.98, R, 4 + Math.floor(i / 10) * 1.1);
  const state = Array.from({ length: TOTAL }, (_, i) => ({ at: seat(i), legs: [] as Leg[], t: 0, turn: new Quaternion() }));

  // 531 balls, one per automated test
  const wide531 = 9.6, k = wide531 / 2.99, TOP = 17;
  const dots = balls(tests.length, new MeshStandardMaterial({ roughness: 0.5 }), 10);
  dots.mesh.castShadow = false;
  const yellow = new Color(C.ball), red = new Color(C.red);
  // The single test that existed is the red one, at the foot of the 1
  const first = tests.reduce((a, q, i) => (q[0] + q[1] * -2 > tests[a][0] + tests[a][1] * -2 ? i : a), 0);
  tests.forEach((_, i) => (dots.mesh as InstancedMesh).setColorAt(i, i === first ? red : yellow));
  scene.add(dots.mesh);
  const slots = tests.map(([x, y], i) => ({
    to: V(x * k, TOP + y * k, 0), from: V(x * k * 0.4 + ((i * 37) % 23 - 11) * 0.35, 5 - ((i * 13) % 17) * 0.4, 2 + ((i * 7) % 11) * 0.4),
    wait: i === first ? 0 : 0.12 + 0.5 * (((i * 61) % 531) / 531),
  }));

  const view = { y: 4.6, look: 2.7, z: 23 };
  const track = gsap.timeline({ paused: true, defaults: { ease: "none", duration: 1 } })
    .fromTo(view, { y: 7.5, look: 2.9, z: 25 }, { y: 4.6, look: 2.75, z: 23 }, 0)
    .to(view, { y: 3.4, look: 2.75, z: 22 }, 1).to(view, { y: 4.2, look: 2.75, z: 23 }, 2)
    .to(view, { y: TOP + 0.6, look: TOP, z: 23, ease: "power2.inOut" }, 3).to(view, { duration: 0 }, 4);
  let goalP = 0, pNow = 0, run = 0;
  const none = new Quaternion(), pos = new Vector3(), axis = new Vector3(), roll = new Quaternion(), size = 0.86;

  const slam = () => {
    gsap.killTweensOf(act, "shut,y,land");
    gsap.timeline()
      .to(act, { y: 1.7, duration: 0.24, ease: "power2.out" })
      .to(act, { y: 0, duration: 0.17, ease: "power2.in" })
      .to(act, { shut: 1, duration: 0.42, ease: "bounce.out" }, ">-0.03")
      .fromTo(act, { land: 1 }, { land: 0, duration: 0.7, ease: "elastic.out(1, .35)" }, "<");
  };

  function send(locked: boolean, onScore: (n: number) => void) {
    const id = ++run, accepted = locked ? 1 : 10;
    let count = 0;
    gsap.to(act, { shrug: locked ? 0 : 1, duration: 0.3 });
    if (calm()) {
      act.shut = locked ? 1 : 0;
      state.forEach((s, i) => { s.legs = []; s.at.copy(i < accepted ? V(((i % 5) - 2) * 1.5, R, BACK + 0.7 + Math.floor(i / 5) * 0.85) : seat(i - accepted)); });
      return onScore(accepted);
    }
    gsap.to(act, { shut: 0, duration: 0.25, ease: "power2.in" });
    if (locked) gsap.delayedCall(0.62, () => id === run && slam());
    state.forEach((s, i) => {
      const start = seat(i), inside = i < accepted;
      const legs: Leg[] = [{ from: s.at.clone(), to: start, arc: 0.8, time: 0.4 }];
      const wait = locked ? (i ? 0.62 + i * 0.028 : 0.05) : 0.05 + i * 0.045;
      legs.push({ from: start, to: start, arc: 0, time: wait });
      if (inside) {
        const x = locked ? 2.6 : ((i * 4) % 10 - 4.5) * 0.86, y = locked ? 2.9 : 1 + ((i * 7) % 5) * 0.62;
        const into = V(x, y, BACK - 0.25);
        legs.push({ from: start, to: into, arc: 0.7, time: 0.5, land: () => { if (id !== run) return; hits.push({ x, y: y - H / 2, t: 0 }); onScore(++count); } });
        const down = V(x * 0.92, R, BACK + 0.75 + (i % 3) * 0.5);
        legs.push({ from: into, to: down, arc: 0.1, time: 0.45 }, { from: down, to: down, arc: 0.4, time: 0.32 });
      } else {
        const x = Math.max(-4.1, Math.min(4.1, start.x * 0.8)), hit = V(x, 0.8 + ((i * 7) % 6) * 0.5, FRONT + 0.75);
        const back = seat(i - accepted), near = V(back.x, R, back.z - 1);
        legs.push({ from: start, to: hit, arc: 0.6, time: 0.42 }, { from: hit, to: near, arc: 1.5, time: 0.62 }, { from: near, to: back, arc: 0.45, time: 0.34 });
      }
      s.legs = legs; s.t = 0;
    });
  }

  return {
    scene, camera, send,
    enter() {
      if (calm()) { act.drop = 0; act.tuck = 0; return; }
      gsap.to(act, { drop: 0, duration: 1, ease: "bounce.out", delay: 0.15 });
      gsap.to(act, { tuck: 0, duration: 0.5, ease: "back.out(2)", delay: 0.95 });
    },
    resize(v) { frame(camera, v, { height: 11.4, width: 12.8, d: 23, x: v.side ? -0.165 : 0, y: v.side ? 0 : 0.02 }); },
    scroll(v) { goalP = v; },
    tick(t, dt) {
      pNow = calm() ? goalP : pNow + (goalP - pNow) * (1 - Math.exp(-dt * 7));
      track.progress(pNow);
      camera.position.set(Math.sin(t * 0.25) * 0.5, view.y, view.z);
      camera.lookAt(0, view.look, 0);
      light.position.z = 11 + 22 * Math.max(0, Math.min(1, (view.y - 9) / 6)); // the 531 are lit from the front

      state.forEach((s, i) => {
        pos.copy(s.at);
        if (s.legs.length) {
          const leg = s.legs[0];
          s.t += dt;
          const a = Math.min(1, s.t / leg.time);
          s.at.lerpVectors(leg.from, leg.to, a); s.at.y += 4 * a * (1 - a) * leg.arc;
          if (a === 1) { leg.land?.(); s.legs.shift(); s.t = 0; }
        }
        pos.subVectors(s.at, pos);
        const far = Math.hypot(pos.x, pos.z);
        if (far > 1e-4) s.turn.premultiply(roll.setFromAxisAngle(axis.set(pos.z, 0, -pos.x).normalize(), far / R));
        shots.set(i, s.at, s.turn, R);
      });
      shots.done();

      if (hits.length) {
        hits.forEach((h) => { h.t += dt; });
        while (hits.length && hits[0].t > 1.4) hits.shift();
        for (let i = 0; i < knots.count; i++) {
          let z = 0;
          for (const h of hits) z -= Math.exp(-((knots.getX(i) - h.x) ** 2 + (knots.getY(i) - h.y) ** 2) / 1.1) * Math.exp(-h.t * 3.2) * Math.cos(h.t * 11) * 0.8;
          knots.setZ(i, z);
        }
        knots.needsUpdate = true;
      }

      gate.scale.y = Math.max(0.03, act.shut);
      gate.visible = act.shut > 0.03;
      lock.visible = act.shut > 0.55;
      lock.scale.setScalar(Math.max(0.01, (act.shut - 0.55) / 0.45));
      lock.rotation.z = Math.sin(t * 2) * 0.05;

      // He stands on the crossbar and works the lock
      const s = act.shrug;
      man.root.position.set(0, H + post + 0.04 + act.y + act.drop, FRONT);
      man.root.scale.setScalar(size);
      p.tuck = act.tuck;
      p.squash = 1 - act.land * 0.22 + Math.sin(t * 5) * 0.012;
      p.body.set(0, 1.98 - act.land * 0.35, 0);
      const wave = Math.sin(t * 7) * 0.06, high = act.y * 0.5;
      p.lh.set(-1.42 - s * 0.35, 1.3 + s * 0.75 + high + wave * s, 0.4); p.rh.set(1.42 + s * 0.35, 1.3 + s * 0.75 + high + wave * s, 0.4);
      p.lb.set(-0.35, -0.3 * s, 0.1); p.rb.set(0.35, -0.3 * s, 0.1);
      p.lopen = p.ropen = s > 0.5;
      p.lspin = s * 0.6; p.rspin = -s * 0.6;
      p.nod = 0.2; p.lean = Math.sin(t * 2.2) * 0.04 * s;
      const chase = state.find((b) => b.legs.length > 0)?.at;
      p.look.set(chase ? Math.max(-1, Math.min(1, chase.x / 4)) : Math.sin(t * 0.8) * 0.5, -0.75);
      p.lf.set(-0.36, 0.28, 0.05); p.rf.set(0.36, 0.28, 0.05);
      // Ten payments in: "oh no". One and a closed gate: proud.
      p.smile = 1 - s * 1.35; p.wide = 1 - s * 0.38; p.open = 0.62 + s * 0.1; p.brow = 0.35 - s * 1.35; p.raise = s;
      man.update(t);

      const grow = Math.max(0, (pNow - 0.78) / 0.2);
      dots.mesh.visible = grow > 0.001;
      if (dots.mesh.visible) {
        slots.forEach((d, i) => {
          const a = Math.max(0, Math.min(1, (grow - d.wait) / 0.36)), b = 1 - (1 - a) ** 3;
          pos.lerpVectors(d.from, d.to, b); pos.z += Math.sin(a * Math.PI) * 5;
          if (a === 1) pos.y += Math.sin(t * 2 + d.to.x * 0.7) * 0.06;
          dots.set(i, pos, none, a ? testSpacing * k * (i === first ? 0.72 : 0.47) : 0.0001);
        });
        dots.done();
      }
    },
  };
}
