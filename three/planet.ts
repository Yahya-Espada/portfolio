import { CylinderGeometry, LatheGeometry, Matrix4, Mesh, Quaternion, SphereGeometry, Vector2, Vector3, type BufferGeometry } from "three";
import { calm } from "@/lib/calm";
import { frame, makeWorld, type Steps, type World } from "./engine";
import { makeMascot } from "./mascot";
import { bake, bar, box, C, can, ConeGeometry, Group, orb, paint, part, pill, ring } from "./toys";

const R = 11, CRANK = 0.34, LEG = 1.62;

function makeBike() {
  const g = new Group(), body = new Group(), wheels: Group[] = [], z = 0;
  const [back, front, crank, seat, head] = [[-1.25, 0.72, z], [1.25, 0.72, z], [-0.12, 0.7, z], [-0.5, 1.62, z], [0.95, 1.7, z]];
  for (const c of [back, front]) {
    const w = new Group();
    w.position.set(c[0], c[1], 0);
    w.add(part(ring(0.62, 0.1), C.ink), part([0, 1, 2, 3].map((i) => bar([Math.cos(i * 0.785) * 0.6, Math.sin(i * 0.785) * 0.6, 0], [-Math.cos(i * 0.785) * 0.6, -Math.sin(i * 0.785) * 0.6, 0], 0.018)), C.steel), part(can(0.1, 0.2, [0, 0, 0], [Math.PI / 2, 0, 0]), C.ball));
    wheels.push(bake(w)); g.add(w);
  }
  body.add(part([bar(back, seat, 0.07), bar(back, crank, 0.07), bar(crank, seat, 0.075), bar(crank, head, 0.085), bar(seat, head, 0.085), bar(front, [0.78, 2.2, 0], 0.075)], C.red));
  body.add(part([bar([0.78, 2.2, -0.5], [0.78, 2.2, 0.5], 0.05), bar([0.78, 2.2, 0.5], [0.58, 2.18, 0.55], 0.055), bar([0.78, 2.2, -0.5], [0.58, 2.18, -0.55], 0.055)], C.ink));
  body.add(part(bar(seat, [-0.6, 2, 0], 0.05), C.steel));
  body.add(part(pill(0.14, 0.36, [-0.62, 2.02, 0], [0, 0, Math.PI / 2], [1, 0.5, 1.2]), C.ink));
  const pedals = new Group();
  pedals.position.set(crank[0], crank[1], 0);
  pedals.add(part([can(0.24, 0.06, [0, 0, 0.12], [Math.PI / 2, 0, 0]), ...[1, -1].flatMap((s) => [bar([0, 0, s * 0.2], [s * CRANK, 0, s * 0.2], 0.045), bar([s * CRANK, 0, s * 0.2], [s * CRANK, 0, s * 0.62], 0.03)])], C.steel));
  const treads = [1, -1].map((s) => { const t = part(box(0.34, 0.08, 0.32, [0, 0, 0], undefined, 0.03), C.ink); t.position.set(s * CRANK, 0, s * 0.46); pedals.add(t); return t; });
  g.add(bake(body), pedals);
  return { g, wheels, pedals, treads, crank };
}

/** He rides, the little planet turns. */
export default function* planet(): Steps<World> {
  const { scene, camera } = makeWorld(12, [-7, 12, 10], 0xd9cfa0);
  const world = new Group();
  world.position.y = -R;
  scene.add(world);
  const land = new Mesh(new SphereGeometry(R, 72, 48), paint(C.grass, 0.95));
  land.receiveShadow = true;
  world.add(land);
  const road = new Mesh(new CylinderGeometry(R + 0.03, R + 0.03, 1.5, 96, 1, true).rotateX(Math.PI / 2), paint("#e9c98e", 0.95));
  road.receiveShadow = true;
  world.add(road);
  yield;

  // Everything on the planet is collected by colour, then merged into a few meshes
  const pile = new Map<string, BufferGeometry[]>();
  const m = new Matrix4(), up = new Vector3(0, 1, 0), n = new Vector3(), q = new Quaternion(), one = new Vector3();
  const plant = (color: string, g: BufferGeometry, a: number, z: number, s = 1, sink = 0.05) => {
    const lat = z / R;
    n.set(Math.sin(a) * Math.cos(lat), Math.cos(a) * Math.cos(lat), Math.sin(lat));
    m.compose(n.clone().multiplyScalar(R - sink), q.setFromUnitVectors(up, n), one.setScalar(s));
    pile.set(color, [...(pile.get(color) ?? []), g.applyMatrix4(m)]);
  };
  const cone = (r: number, h: number, y: number, seg = 28) => new ConeGeometry(r, h, seg).translate(0, y + h / 2, 0);
  const skirt = (r: number, h: number, y: number) => new LatheGeometry([[0, 0.12], [0.8, 0.02], [0.97, 0.04], [1, 0.12], [0.9, 0.24], [0.45, 0.62], [0.12, 0.95], [0, 1]].map(([x, v]) => new Vector2(x * r, v * h + y)), 12); // round at the hem
  /** Facets with hard edges. `drip` pulls every second corner of the hem down, like snow. */
  const peak = (r: number, h: number, y: number, seg: number, drip = 0) => {
    const g = cone(r, h, y, seg), at = g.getAttribute("position");
    for (let i = 0; i < at.count; i++) {
      const low = at.getY(i) < y + 0.01, a = Math.atan2(at.getX(i), at.getZ(i)), k = Math.round((a / (Math.PI * 2)) * seg);
      if (low && drip && Math.hypot(at.getX(i), at.getZ(i)) > 0.1 && k % 2) at.setXYZ(i, at.getX(i) * (1 + drip / h), y - drip, at.getZ(i) * (1 + drip / h));
    }
    const f = g.toNonIndexed(); f.computeVertexNormals();
    return f;
  };
  const rnd = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2 + rnd(i, 1) * 0.1, back = i % 3 !== 0, z = back ? -1.7 - rnd(i, 2) * 3.4 : 4 + rnd(i, 3) * 1.6, s = (back ? 0.85 : 0.3) + rnd(i, 4) * 0.35;
    plant(C.wood, can(0.16, 0.7, [0, 0.35, 0]), a, z, s);
    [[C.green, 0.98, 1.25, 0.5], ["#25885f", 0.78, 1.1, 1.15], ["#33a274", 0.56, 0.95, 1.75]].forEach(([c, r, h, y]) => plant(c as string, skirt(+r, +h, +y), a, z, s));
    yield;
  }
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + 0.22, s = 0.85 + rnd(i, 9) * 0.6;
    plant(C.rock, peak(2.1, 3.6, 0, 8), a, -4.8, s, 0.3); plant(C.white, peak(0.78, 1.3, 2.36, 8, 0.42), a, -4.8, s, 0.3);
    yield;
  }
  const things = new Group();
  for (const [color, g] of pile) { things.add(part(g, color)); yield; }
  world.add(bake(things));
  yield;

  const sun = part(new SphereGeometry(2, 64, 40), C.red);
  sun.castShadow = false;
  sun.position.z = -13;
  scene.add(sun);
  const clouds = [[-7, 6.6, -7, 1], [9, 5.6, -7, 0.85]].map(([x, y, z, s]) => {
    const c = part([orb(0.8), orb(0.6, [0.9, -0.12, 0]), orb(0.55, [-0.9, -0.15, 0]), orb(0.55, [0.35, 0.42, 0])], C.white);
    c.castShadow = false;
    c.position.set(x, y, z); c.scale.setScalar(s);
    scene.add(c);
    return c;
  });

  const rider = new Group(), man = yield* makeMascot(), p = man.pose, bike = makeBike();
  rider.add(bike.g, man.root);
  scene.add(rider);
  p.ropen = p.lopen = false;
  p.lyaw = p.ryaw = Math.PI / 2;
  man.skin.add(part(orb(0.13, [-0.9, -0.28, 0.2]), C.ink)); // a round shoulder where the near arm starts
  let to = 0, now = 0, way = 0, last = 0, drop = 1, wide = true, c = -0.5, pace = 0;
  /** Sole on the pedal, heel up on the way back, and a knee that bends as the foot comes closer. Returns how far the toes point down. */
  const pedal = (a: number, z: number, foot: Vector3, knee: Vector3, hip: number[]) => {
    const down = 0.14 - Math.cos(a) * 0.24, s = Math.sin(down), k = Math.cos(down);
    foot.set(bike.crank[0] + Math.cos(a) * CRANK - 0.2 * k + 0.34 * s, bike.crank[1] + Math.sin(a) * CRANK + 0.2 * s + 0.34 * k, z);
    const dx = p.body.x + hip[0] - foot.x, dy = p.body.y + hip[1] - foot.y, far = Math.hypot(dx, dy);
    const bend = Math.sqrt(Math.max(0.04, LEG * LEG - far * far)) / far;
    knee.set(dy * bend, -dx * bend, Math.sign(z) * 0.12);
    return down;
  };

  return {
    scene, camera,
    enter() { drop = calm() ? 0 : 1; },
    resize(v) { wide = v.wide; sun.position.x = wide ? 5.6 : 3.8; frame(camera, v, { height: 10.6, width: wide ? 13 : 9.6, d: 24, x: v.side ? 0.15 : 0, y: v.side ? 0.05 : 0 }); },
    scroll(v) { to = v; },
    tick(t, dt) {
      now = calm() ? to : now + (to - now) * (1 - Math.exp(-dt * 5));
      if (drop > 0) drop = Math.max(0, drop - dt * 1.6);
      way = calm() ? 0.35 : now * 2.6 + t * 0.1;
      const going = dt ? (way - last) / dt : 0, speed = Math.min(3, Math.abs(going));
      last = way;
      world.rotation.z = way;
      const spin = way * (R / 0.72);
      bike.wheels.forEach((w) => { w.rotation.z = -spin; });
      pace += (Math.tanh(going * 3.2) * 8 - pace) * (1 - Math.exp(-dt * 6)); // his legs follow the road, but never faster than legs can
      c -= pace * dt;
      bike.pedals.rotation.z = c;
      camera.position.set(-1.6 + now * 3.4, 3.3 - now * 0.6, 24);
      camera.lookAt(0, wide ? 2.4 : 2.1, 0);
      clouds.forEach((k, i) => { k.position.x -= dt * (0.12 + i * 0.05 + speed * 0.5); if (k.position.x < -12) k.position.x = 12; });

      const bump = Math.sin(spin * 1.3) * 0.03 * Math.min(1, speed * 4);
      rider.position.y = 0.03 + drop * drop * 9;
      rider.rotation.z = Math.min(0.16, speed * 0.05) * -1 + drop * 0.5;
      p.body.set(-0.36, 3.02 + bump + Math.sin(c * 2) * 0.025, 0); p.turn = 0.62; p.nod = -0.05; p.lean = -0.1 + Math.sin(c) * 0.03;
      p.squash = 1 + bump;
      p.look.set(0.75, 0.05);
      p.open = 0.62 + Math.min(0.3, speed * 0.3); p.squint = Math.min(0.16, speed * 0.2); p.brow = 0.3; p.raise = 0.3 + bump * 4;
      // He faces right, so his left side (the l numbers) is the one towards the camera
      p.lstep = pedal(c, 0.46, p.lf, p.lk, [-0.33, -0.86]); p.rstep = pedal(c + Math.PI, -0.46, p.rf, p.rk, [0.18, -0.92]);
      bike.treads[0].rotation.z = -c - p.lstep; bike.treads[1].rotation.z = -c - p.rstep;
      p.lh.set(0.56, 2.2, 0.62); p.rh.set(0.62, 2.2, -0.55);
      p.lb.set(-1.1, 0.05, 1); p.rb.set(0.2, -0.2, -0.3);
      man.update(t);
      sun.position.y = (wide ? 6.3 : 5.1) - now * 2.6; // clear of the menu, then it sets
    },
  };
}
