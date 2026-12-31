import { BufferAttribute, Color, Euler, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, Shape, SphereGeometry, TorusGeometry, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { C, canvasTexture, cast, makeHoses, orb, paint, part, pill, put, tint } from "./toys";

const R = 1;
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const BROWN = "#4a2a1c";

let vinyl: MeshStandardMaterial | undefined;
/** Satin vinyl: lighter on top, warm underneath, soft cheeks. Every scene shares it. */
function skinPaint() {
  return (vinyl ??= new MeshStandardMaterial({ roughness: 0.46, emissive: "#ff9d1f", emissiveIntensity: 0.07, map: canvasTexture(512, 256, (c) => {
    const down = c.createLinearGradient(0, 0, 0, 256);
    down.addColorStop(0, "#ffd873"); down.addColorStop(0.45, "#ffc63f"); down.addColorStop(0.72, "#ffb42c"); down.addColorStop(1, "#f79b22");
    c.fillStyle = down; c.fillRect(0, 0, 512, 256);
    for (const x of [-0.7, 0.7]) {
      c.save(); c.translate(128 + x * 81.500, 128 + 0.27 * 81.500); c.scale(1, 0.78);
      const blush = c.createRadialGradient(0, 0, 1, 0, 0, 19);
      blush.addColorStop(0, "rgba(243,112,84,.7)"); blush.addColorStop(0.5, "rgba(243,112,84,.42)"); blush.addColorStop(1, "rgba(243,112,84,0)");
      c.fillStyle = blush; c.fillRect(-20, -20, 40, 40); c.restore();
    }
  }) }));
}

/** A point on the ball: `lon` to the side, `lat` up, both in radians. */
const onBall = (v: Vector3, lon: number, lat: number, r: number) => v.set(Math.sin(lon) * Math.cos(lat), Math.sin(lat), Math.cos(lon) * Math.cos(lat)).multiplyScalar(r);

/** The mouth is three patches lying on the ball, in one mesh. Their edges are formulas, so any expression is a few numbers. */
function makeMouth() {
  const n = V(), COLS = 22, ROWS = 4, each = (COLS + 1) * (ROWS + 1);
  const geo = mergeGeometries(["#7a1f24", "#f07f73", C.white].map((c) => { const g = new PlaneGeometry(1, 1, COLS, ROWS); g.deleteAttribute("uv"); return tint(g, new Color(c)); }));
  const pos = geo.getAttribute("position") as BufferAttribute, nor = geo.getAttribute("normal") as BufferAttribute;
  const mesh = new Mesh(geo, new MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }));
  mesh.frustumCulled = false;
  const patch = (which: number, w: number, top: (u: number) => number, bottom: (u: number) => number) => {
    for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= COLS; i++) {
      const u = Math.sin(((i / COLS) * 2 - 1) * Math.PI / 2), a = top(u), k = which * each + j * (COLS + 1) + i, r = 1.006 + which * 0.005; // more columns near the corners
      onBall(n, u * w, a + (Math.min(a, bottom(u)) - a) * (j / ROWS), 1);
      nor.setXYZ(k, n.x, n.y, n.z); pos.setXYZ(k, n.x * r, n.y * r, n.z * r);
    }
  };
  let key = "";
  return {
    mesh,
    set(smile: number, open: number, wide: number) {
      const now = `${smile.toFixed(2)},${open.toFixed(2)},${wide.toFixed(2)}`;
      if (now === key) return;
      key = now;
      const w = 0.46 * wide, deep = 0.02 + 0.44 * Math.max(0, open), base = -0.47 + 0.09 * smile, o = Math.max(0, 0.85 - wide) * 0.32;
      const arc = (u: number) => Math.sqrt(Math.max(0, 1 - u * u));
      const top = (u: number) => base - smile * 0.13 * (1 - u * u) + o * arc(u), bottom = (u: number) => top(u) - o * arc(u) - deep * arc(u) ** 1.15;
      patch(0, w, top, bottom);
      const lick = deep * 0.42;
      patch(1, w * 0.66, (u) => Math.min(top(u * 0.66), bottom(u * 0.66) + lick * arc(u)), (u) => bottom(u * 0.66));
      const bite = Math.min(0.1, deep * 0.3) * (1 - Math.min(1, o * 8));
      patch(2, w * 0.86, (u) => top(u * 0.86), (u) => Math.max(bottom(u * 0.86), top(u * 0.86) - bite * arc(u) ** 0.4));
      pos.needsUpdate = nor.needsUpdate = true;
    },
  };
}

function makeHand(side: 1 | -1) {
  const g = new Group(), open = new Group(), fist = new Group();
  const cuff = () => [put(new TorusGeometry(0.15, 0.08, 8, 20), [0, 0, 0], [Math.PI / 2, 0, 0]), orb(0.17, [0, 0.08, 0], [1, 0.8, 0.9])];
  open.add(cast(`open ${side}`, () => part([
    orb(0.25, [0, 0.28, 0], [1.06, 1, 0.68]), ...cuff(),
    pill(0.094, 0.2, [-0.2, 0.55, 0], [0, 0, 0.36]), pill(0.098, 0.25, [0, 0.62, 0]), pill(0.094, 0.2, [0.2, 0.55, 0], [0, 0, -0.36]),
    pill(0.092, 0.17, [-side * 0.3, 0.28, 0.02], [0, 0, side * 0.95]),
  ], C.white)));
  fist.add(cast(`fist ${side}`, () => part([
    orb(0.25, [0, 0.24, -0.01], [1.05, 0.98, 0.9]), ...cuff(),
    ...[0.36, 0.23, 0.11].map((y, i) => pill(0.08, 0.2 - i * 0.015, [side * 0.02, y, 0.17 - Math.abs(y - 0.23) * 0.25], [0, 0, Math.PI / 2])),
    pill(0.082, 0.14, [-side * 0.17, 0.3, 0.17], [0.2, 0, side * 0.5]),
  ], C.white)));
  g.add(open, fist);
  return { g, open, fist };
}

/** A red high-top with a white toe cap, sole and laces. */
const makeShoe = (side: 1 | -1) => cast(`shoe ${side}`, () => {
  const g = new Group(); // ankle at the origin, toes to +z
  g.add(part([orb(0.25, [0, 0.03, -0.02], [0.96, 1, 1.02]), orb(0.245, [0, -0.06, 0.22], [1, 0.82, 1.2])], C.red));
  g.add(part([
    orb(0.225, [0, -0.09, 0.41], [1.06, 0.8, 0.86]), put(new TorusGeometry(0.16, 0.07, 8, 20), [0, 0.2, -0.02], [Math.PI / 2 - 0.12, 0, 0]),
    pill(0.25, 0.4, [0, -0.215, 0.17], [Math.PI / 2, 0, 0], [1.1, 1, 0.36]),
    ...[[0.2, 0.09, 0.3], [0.145, 0.19, 0.3], [0.08, 0.28, 0.28]].map(([y, z, l]) => pill(0.028, l * 0.6, [0, y, z + 0.02], [0, 0, Math.PI / 2])),
    orb(0.09, [side * 0.235, 0, 0], [0.3, 1, 1]),
  ], C.white));
  g.add(part([pill(0.255, 0.4, [0, -0.2, 0.17], [Math.PI / 2, 0, 0], [1.13, 1.04, 0.08])], C.red));
  return g;
});

const GLANCES = [[0, 0.12], [-0.85, 0.3], [0.05, 0.05], [0.8, 0.45], [0, 0.15], [-0.45, -0.75], [0.35, 0.1]];
/** Where he looks when nothing happens: mostly at you, then quickly at something else. */
export function glance(t: number) { return GLANCES[Math.floor(t / 1.7 + Math.sin(t * 0.9) * 0.3 + 0.3) % GLANCES.length]; }

/** Everything a scene can move. Positions are measured from the floor under the mascot. */
const rest = () => ({
  body: V(0, 1.98), squash: 1, turn: 0, nod: -0.12, lean: 0,
  lh: V(-1.35, 1.25, 0.35), rh: V(1.35, 1.25, 0.35), lf: V(-0.36, 0.3, 0.05), rf: V(0.36, 0.3, 0.05),
  lb: V(-0.55, 0.1, 0), rb: V(0.55, 0.1, 0), lk: V(-0.12, 0, 0.1), rk: V(0.12, 0, 0.1),
  /** Shoes: which way they point, and toes down */
  lyaw: -0.65, ryaw: 0.65, lstep: 0, rstep: 0, lspin: 0, rspin: 0,
  /** 1 = arms and legs folded away: only the ball is left */
  tuck: 0,
  lopen: true, ropen: true, look: V(0, 0),
  /** Face. smile -1..1, open 0..1, wide 0.4 (an O) to 1.15, lid 0 open to 1 shut, squint: cheeks up, brow: 1 determined, -1 worried */
  smile: 1, open: 0.85, wide: 1, lid: 0, squint: 0, brow: 0, raise: 0,
});
export type Pose = ReturnType<typeof rest>;

/** Made in steps (each `yield` is a chance for the page to answer). After the first scene the shapes are ready. */
export function* makeMascot() {
  const root = new Group(), body = new Group(), head = new Group();
  const skin = cast("skin", () => { const m = new Mesh(new SphereGeometry(R, 48, 32), skinPaint()); m.castShadow = true; return m; });
  yield;

  const tilt = new Euler(0.03, 0, -0.06), white = (s: number) => { // the white of an eye, on the ball and looking outwards
    const g = new Group(), n = onBall(V(), s * 0.27, -0.01, 1);
    g.position.copy(n).multiplyScalar(0.985);
    g.lookAt(n.multiplyScalar(4));
    return g;
  };
  // Headband and the whites of the eyes never move on their own
  const still = cast("still", () => {
  const still = new Group(), band = new Group(), LOW = 0.9, HIGH = 0.57;
  const strip = (r: number, from: number, to: number, color: string) => new Mesh(new SphereGeometry(r, 48, 5, 0, Math.PI * 2, from, to - from), paint(color));
  const edge = (a: number) => new Mesh(new TorusGeometry(Math.sin(a) * 1.03, 0.035, 6, 48).rotateX(Math.PI / 2).translate(0, Math.cos(a) * 1.03, 0), paint(C.red));
  band.add(strip(1.06, HIGH, LOW, C.red), strip(1.068, 0.68, 0.79, C.cream), edge(HIGH), edge(LOW));
  band.add(part(orb(0.13, [0.72, 0.75, -0.32], [1, 1.15, 0.9]), C.red));
  band.rotation.copy(tilt);
  still.add(band);
  for (const s of [-1, 1]) { const w = white(s); w.add(part(orb(1, [0, 0, 0], [0.232, 0.31, 0.12]), C.white)); still.add(w); }
  return still;
  });
  still.castShadow = false;
  yield;
  const knot = new Group(), tails = new Group();
  knot.rotation.copy(tilt);
  tails.position.set(0.72, 0.75, -0.34);
  tails.add(cast("tails", () => {
  const tails = new Group(), cloth = new Shape();
  cloth.moveTo(0, -0.05); cloth.quadraticCurveTo(0.28, -0.08, 0.56, -0.2); cloth.quadraticCurveTo(0.62, -0.02, 0.56, 0.15); cloth.quadraticCurveTo(0.28, 0.1, 0, 0.05);
  for (const [long, turn] of [[1, 0.35], [0.85, -0.5]]) {
    const geo = new ExtrudeGeometry(cloth, { depth: 0.03, bevelSize: 0.03, bevelThickness: 0.026, bevelSegments: 2, curveSegments: 6 }), pos = geo.getAttribute("position");
    for (let i = 0; i < pos.count; i++) pos.setZ(i, pos.getZ(i) + Math.sin(pos.getX(i) * 7) * 0.05); // a fold in the cloth
    geo.computeVertexNormals();
    tails.add(part(geo.scale(long, 1, 1).rotateZ(turn), C.red));
  }
  return tails;
  }));
  knot.add(tails);
  yield;

  const mouth = makeMouth();
  yield;

  // Eyes sit on the ball and look outwards. The lids are half shells that turn over them.
  const half = (up: boolean) => new SphereGeometry(1, 20, 8, 0, Math.PI * 2, up ? 0 : Math.PI / 2, Math.PI / 2), pupils: Group[] = [];
  const eyes = [-1, 1].map((s) => {
    const g = white(s), p = new Group(), pupil = cast("pupil", () => {
    const p = new Group(), dot = (x: number, y: number, z: number, w: number, h: number, d: number, c: string) => part(orb(1, [x, y, z], [w, h, d]), c);
    p.add(dot(0, 0, 0, 0.142, 0.185, 0.036, BROWN), dot(0, 0, 0.008, 0.095, 0.13, 0.036, "#170d0a"), dot(0.05, 0.075, 0.03, 0.044, 0.052, 0.02, C.white), dot(-0.045, -0.08, 0.03, 0.022, 0.026, 0.014, C.white));
    return p;
    });
    pupil.castShadow = false;
    p.add(pupil);
    p.position.z = 0.092;
    pupils.push(p);
    g.add(p);
    const lids = [true, false].map((up) => {
      const shell = new Group(), pivot = new Group();
      shell.scale.set(0.24, 0.32, 0.158);
      pivot.rotation.order = "ZXY";
      pivot.add(cast(`lid ${up}`, () => new Group().add(new Mesh(half(up), paint("#ffbd3a")), new Mesh(new TorusGeometry(1, up ? 0.06 : 0.035, 5, 24).rotateX(Math.PI / 2), paint(BROWN)))));
      shell.add(pivot); g.add(shell);
      return { shell, pivot };
    });
    head.add(g);
    const brow = cast("brow", () => part(pill(0.046, 0.2, [0, 0, 0], [0, 0, Math.PI / 2], [1, 1, 0.7]), BROWN));
    brow.castShadow = false;
    head.add(brow);
    return { s, lids, brow };
  });
  yield;
  head.add(skin, still, knot, mouth.mesh);
  body.add(head);
  root.add(body);

  const hoses = makeHoses([0.105, 0.105, 0.112, 0.112]);
  const lh = makeHand(-1); yield;
  const rh = makeHand(1); yield;
  const ls = makeShoe(-1); yield;
  const rs = makeShoe(1); yield;
  root.add(hoses.mesh, lh.g, rh.g, ls, rs);

  const p = rest(), up = V(0, 1, 0);
  const from = V(), to = V(), bend = V(), dir = V(), q = new Quaternion(), spin = new Quaternion(), e = new Euler();
  const anchors = [V(-0.9, -0.28, 0.2), V(0.9, -0.28, 0.2), V(-0.32, -0.9, 0), V(0.32, -0.9, 0)];
  const limb = (which: number, end: Group | Mesh, target: Vector3, elbow: Vector3, roll = 0) => {
    end.visible = hoses.mesh.visible;
    if (!end.visible) return;
    from.copy(anchors[which]).applyMatrix4(body.matrix);
    to.copy(target).lerp(p.body, p.tuck);
    bend.copy(elbow).multiplyScalar(1 - p.tuck);
    hoses.set(which, from, to, bend);
    end.position.copy(to);
    end.scale.setScalar(Math.max(0.05, 1 - p.tuck));
    if (which < 2) {
      dir.copy(target).sub(from).multiplyScalar(0.5).sub(elbow).normalize(); // as if unfolded, so a hand never turns over on its way out
      end.quaternion.copy(q.setFromUnitVectors(up, dir)).multiply(spin.setFromAxisAngle(up, roll));
    }
  };

  const ahead = V(0, 0, 1), was = V(), sway = V(), pull = V(), look = V();
  let before = 0;
  function update(t: number) {
    const dt = Math.min(0.05, Math.max(0, t - before));
    before = t;
    const s = p.squash, side = 1 / Math.sqrt(s);
    body.position.copy(p.body);
    body.scale.set(side, s, side);
    body.rotation.set(p.nod, p.turn, p.lean);
    const nap = t % 4.3, blink = nap > 4.12 ? Math.sin(((nap - 4.12) / 0.18) * Math.PI) : 0;
    const lid = Math.max(p.lid, blink), squint = Math.max(p.squint, blink * 0.25);
    eyes.forEach(({ s: side, lids: [upper, lower], brow }) => {
      upper.shell.visible = lid > 0.14; lower.shell.visible = squint > 0.14;
      upper.pivot.rotation.set(-Math.PI / 2 + Math.PI * Math.min(0.93, lid), 0, blink > 0.1 ? 0 : side * p.brow * 0.3);
      lower.pivot.rotation.set(Math.PI / 2 - Math.PI * Math.min(0.9, squint), 0, 0);
      const lat = 0.43 + p.raise * 0.1 - Math.max(0, p.brow) * 0.03;
      onBall(look, side * 0.29, lat, 1.08 + p.raise * 0.03);
      brow.position.copy(look); brow.quaternion.setFromUnitVectors(ahead, look.normalize()); brow.rotateZ(side * (p.brow * 0.42 - 0.1));
    });
    pupils.forEach((g) => { g.position.x = p.look.x * 0.07; g.position.y = p.look.y * 0.095; });
    mouth.set(p.smile, p.open, p.wide);
    // The cloth is late: it trails behind every move
    look.copy(root.position).addScaledVector(p.body, 0.6);
    if (dt) { pull.subVectors(look, was).divideScalar(dt).clampLength(0, 9); sway.lerp(pull, 1 - Math.exp(-dt * 9)); }
    was.copy(look);
    tails.rotation.set(0, 0.25 + sway.x * 0.13 + sway.z * 0.06 + Math.sin(t * 3.7) * 0.16, -sway.y * 0.13 + Math.sin(t * 5) * 0.1);
    body.updateMatrix();
    hoses.mesh.visible = p.tuck < 0.92;
    limb(0, lh.g, p.lh, p.lb, p.lspin);
    limb(1, rh.g, p.rh, p.rb, p.rspin);
    limb(2, ls, p.lf, p.lk);
    limb(3, rs, p.rf, p.rk);
    ls.quaternion.setFromEuler(e.set(p.lstep, p.lyaw, 0, "YXZ"));
    rs.quaternion.setFromEuler(e.set(p.rstep, p.ryaw, 0, "YXZ"));
    lh.open.visible = p.lopen; lh.fist.visible = !p.lopen;
    rh.open.visible = p.ropen; rh.fist.visible = !p.ropen;
  }
  update(0);
  return { root, skin, pose: p, update };
}
