import {
  BufferAttribute, BufferGeometry, CanvasTexture, CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, IcosahedronGeometry, InstancedMesh,
  Matrix4, Mesh, MeshStandardMaterial, Quaternion, Shape, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2, Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { letters } from "./glyphs";

export const C = {
  ink: "#26232b", red: "#e2463a", ball: "#ffc235", wood: "#dfa468", cream: "#fbf5e9", coral: "#dd5d4c",
  green: "#1f7a55", grass: "#37a375", sky: "#c8e9f5", rock: "#8fc0cc", white: "#ffffff", steel: "#c3c9d2", coffee: "#6b3d22",
};

const mats = new Map<string, MeshStandardMaterial>();
/** Satin vinyl, like a designer toy. */
export function paint(color: string, roughness = 0.5) {
  const key = color + roughness;
  if (!mats.has(key)) mats.set(key, new MeshStandardMaterial({ color, roughness, metalness: 0 }));
  return mats.get(key)!;
}

const plain = (g: BufferGeometry) => {
  for (const name of Object.keys(g.attributes)) if (!["position", "normal"].includes(name)) g.deleteAttribute(name);
  if (!g.index) g.setIndex([...Array(g.getAttribute("position").count).keys()]);
  return g;
};

/** One painted part. */
export function part(geometry: BufferGeometry | BufferGeometry[], color: string | MeshStandardMaterial) {
  const mesh = new Mesh(Array.isArray(geometry) ? mergeGeometries(geometry.map(plain)) : geometry, typeof color === "string" ? paint(color) : color);
  mesh.castShadow = true; // only floors receive shadows: it looks cleaner and draws faster
  return mesh;
}

const mixed = new MeshStandardMaterial({ vertexColors: true, roughness: 0.5 });
export function tint(g: BufferGeometry, color: Color) {
  const rgb = color.toArray();
  const all = new Float32Array(g.getAttribute("position").count * 3);
  for (let i = 0; i < all.length; i++) all[i] = rgb[i % 3];
  return g.setAttribute("color", new BufferAttribute(all, 3));
}
/** Everything in the group that never moves on its own becomes one mesh: one draw call, whatever the number of parts and colours. */
export function bake<T extends Group>(group: T) {
  group.updateMatrixWorld(true);
  const home = group.matrixWorld.clone().invert(), parts: BufferGeometry[] = [];
  group.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    parts.push(tint(plain(o.geometry).applyMatrix4(home.clone().multiply(o.matrixWorld)), (o.material as MeshStandardMaterial).color));
  });
  const mesh = new Mesh(mergeGeometries(parts), mixed);
  mesh.castShadow = true;
  group.clear().add(mesh);
  return group;
}

const moulds = new Map<string, Mesh>();
/** Shapes that come back in several scenes are made once, then shared: making them is the slow part. */
export function cast(name: string, make: () => Group | Mesh) {
  if (!moulds.has(name)) {
    const made = make(), mesh = made instanceof Mesh ? made : (bake(made).children[0] as Mesh);
    mesh.geometry.userData.shared = true;
    moulds.set(name, mesh);
  }
  return moulds.get(name)!.clone();
}

/** Geometry helpers: move, turn and scale without extra objects in the scene. */
export const put = (g: BufferGeometry, at: number[] = [0, 0, 0], turn: number[] = [0, 0, 0], size: number[] = [1, 1, 1]) => {
  g.scale(size[0], size[1], size[2]);
  g.rotateX(turn[0]); g.rotateY(turn[1]); g.rotateZ(turn[2]);
  g.translate(at[0], at[1], at[2]);
  return g;
};
export const orb = (r: number, at?: number[], size?: number[]) => put(new SphereGeometry(r, 20, 14), at, undefined, size);
export const pill = (r: number, l: number, at?: number[], turn?: number[], size?: number[]) => put(new CapsuleGeometry(r, l, 4, 10), at, turn, size);
export const can = (r: number, h: number, at?: number[], turn?: number[], r2 = r) => put(new CylinderGeometry(r2, r, h, 28), at, turn);
export const box = (w: number, h: number, d: number, at?: number[], turn?: number[], r = 0.05) => put(new RoundedBoxGeometry(w, h, d, 2, r), at, turn);
export const ring = (r: number, tube: number, at?: number[], turn?: number[]) => put(new TorusGeometry(r, tube, 8, 32), at, turn);
/** A round bar from a to b. */
export function bar(a: number[], b: number[], r: number) {
  const A = new Vector3(...a), B = new Vector3(...b), d = B.clone().sub(A);
  const g = new CapsuleGeometry(r, d.length(), 3, 8);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize()));
  return g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
}

export function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement("canvas");
  el.width = w; el.height = h;
  draw(el.getContext("2d")!);
  const t = new CanvasTexture(el);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

let football: MeshStandardMaterial | undefined;
/** A real football pattern: each point takes the colour of the nearest of the 12 pentagons and 20 hexagons. */
export function footballPaint() {
  if (football) return football;
  // Opposite faces share one axis, and opposite points one colour: a quarter of the work
  const g = new IcosahedronGeometry(1, 0).getAttribute("position"), pent: Vector3[] = [], hex: Vector3[] = [], W = 512, H = 256;
  const add = (list: Vector3[], p: Vector3) => { if (!list.some((q) => Math.abs(q.dot(p)) > 0.99)) list.push(p); };
  for (let i = 0; i < g.count; i += 3) {
    const v = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(g, i + k));
    v.forEach((p) => add(pent, p));
    add(hex, v[0].clone().add(v[1]).add(v[2]).normalize());
  }
  const faces = new Float64Array([...pent.map((p) => p.divideScalar(0.9393)), ...hex.map((p) => p.divideScalar(0.915))].flatMap((p) => p.toArray())), black = pent.length * 3;
  const map = canvasTexture(W, H, (c) => {
    const img = c.createImageData(W, H), px = new Uint32Array(img.data.buffer); // colours as 0xAABBGGRR
    for (let y = 0; y < H / 2; y++) for (let x = 0; x < W; x++) {
      const phi = ((x + 0.5) / W) * Math.PI * 2, theta = ((y + 0.5) / H) * Math.PI;
      const dx = -Math.cos(phi) * Math.sin(theta), dy = Math.cos(theta), dz = Math.sin(phi) * Math.sin(theta);
      let best = 0, second = 0, face = 0;
      for (let i = 0; i < faces.length; i += 3) { const s = Math.abs(dx * faces[i] + dy * faces[i + 1] + dz * faces[i + 2]); if (s > best) { second = best; best = s; face = i; } else if (s > second) second = s; }
      px[y * W + x] = px[(H - 1 - y) * W + ((x + W / 2) % W)] = face < black || best - second < 0.018 ? 0xff1a1517 : 0xffffffff;
    }
    c.putImageData(img, 0, 0);
  });
  return (football = new MeshStandardMaterial({ map, roughness: 0.4 }));
}

/** Many copies of one ball. */
export function balls(count: number, material: MeshStandardMaterial, detail = 22) {
  const g = new SphereGeometry(1, detail, Math.round(detail * 0.7));
  const mesh = new InstancedMesh(g, material, count);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  const m = new Matrix4(), size = new Vector3();
  return {
    mesh,
    set(i: number, at: Vector3, turn: Quaternion, r: number) { mesh.setMatrixAt(i, m.compose(at, turn, size.setScalar(r))); },
    done() { mesh.instanceMatrix.needsUpdate = true; },
  };
}

export const makeBat = (color = C.red) => cast(`bat ${color}`, () => {
  const g = new Group();
  const blade = (h: number, y: number, r = 0.62) => put(new CylinderGeometry(r, r, h, 36), [0, y, 0], undefined, [1, 1, 1.08]);
  g.add(part(blade(0.07, 0, 0.65), C.wood), part(blade(0.05, 0.05), color), part(blade(0.05, -0.05), color === C.ink ? C.red : C.ink));
  g.add(part([box(0.2, 0.13, 0.66, [0, 0, 0.88], undefined, 0.055), box(0.34, 0.12, 0.2, [0, 0, 0.7], undefined, 0.05)], C.wood));
  return g; // flat on the ground, handle towards +z
});

export function makeDumbbell() {
  const g = new Group(), side = [0, 0, Math.PI / 2];
  g.add(part(can(0.09, 2.5, [0, 0, 0], side), C.steel));
  g.add(part([-1, 1].map((s) => can(0.62, 0.26, [s * 0.86, 0, 0], side)), C.ink));
  g.add(part([-1, 1].map((s) => can(0.44, 0.24, [s * 1.11, 0, 0], side)), C.red));
  return bake(g);
}

export function makeMug() {
  const g = new Group();
  g.add(part(can(0.3, 0.62), C.white), part(can(0.307, 0.2), C.red), part(can(0.265, 0.02, [0, 0.31, 0]), C.coffee));
  g.add(part(ring(0.17, 0.05, [0.34, 0, 0]), C.white));
  return bake(g);
}

/** The outline moved inwards by `d`, with its corners rounded off. */
function rounded(points: number[][], d: number, r = 0.035) {
  const n = points.length, raw = points.map(([x, y]) => new Vector2(x, y)), shape = new Shape();
  const P = raw.map((p, i) => {
    const a = p.clone().sub(raw[(i + n - 1) % n]).normalize(), b = raw[(i + 1) % n].clone().sub(p).normalize();
    return new Vector2(-a.y - b.y, a.x + b.x).multiplyScalar(d / (1 + a.dot(b))).add(p); // letters turn left, holes turn right: both move into the letter
  });
  P.forEach((p, i) => {
    const a = P[(i + n - 1) % n].clone().sub(p), b = P[(i + 1) % n].clone().sub(p);
    a.setLength(Math.min(r, a.length() / 2.2)).add(p); b.setLength(Math.min(r, b.length() / 2.2)).add(p);
    if (i) shape.lineTo(a.x, a.y); else shape.moveTo(a.x, a.y);
    shape.quadraticCurveTo(p.x, p.y, b.x, b.y);
  });
  return shape.closePath();
}

/** A chunky block letter: a coloured body with a cream plate on its front. */
export function makeLetter(ch: string, depth: number, face: string, side: string) {
  const { w, c } = letters[ch];
  const slab = (deep: number, bevel: number, inset: number, z: number) => {
    const [outline, ...holes] = c.map((points) => rounded(points, bevel + inset));
    outline.holes.push(...holes);
    return new ExtrudeGeometry(outline, { depth: deep - 2 * bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 3 }).translate(-w / 2, 0, z + bevel);
  };
  return { w, mesh: cast(`letter ${ch}`, () => {
    const g = new Group();
    g.add(part(slab(depth, 0.03, 0, -depth / 2), side), part(slab(0.09, 0.022, 0.03, depth / 2 - 0.045), face));
    return g;
  }) };
}

const rubber = new MeshStandardMaterial({ color: C.ink, roughness: 0.6 });
/** Black rubber limbs in one mesh, each between two points and bent towards `bend`. */
export function makeHoses(radii: number[]) {
  const seg = 12, around = 9, each = (seg + 1) * (around + 1);
  const g = mergeGeometries(radii.map(() => plain(new CylinderGeometry(1, 1, 1, around, seg, true))));
  const pos = g.getAttribute("position"), nor = g.getAttribute("normal");
  const mesh = new Mesh(g, rubber);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  const p = new Vector3(), d = new Vector3(), u = new Vector3(), v = new Vector3(), ctl = new Vector3();
  return {
    mesh,
    set(which: number, a: Vector3, b: Vector3, bend: Vector3) {
      const r = radii[which];
      ctl.addVectors(a, b).multiplyScalar(0.5).add(bend);
      for (let j = 0; j <= seg; j++) {
        const t = j / seg, q = 1 - t;
        p.set(0, 0, 0).addScaledVector(a, q * q).addScaledVector(ctl, 2 * q * t).addScaledVector(b, t * t);
        d.set(0, 0, 0).addScaledVector(a, -q).addScaledVector(ctl, q - t).addScaledVector(b, t).normalize();
        u.set(0.13, 0.21, 0.97).cross(d).normalize();
        v.crossVectors(d, u);
        for (let i = 0; i <= around; i++) {
          const k = (i / around) * Math.PI * 2, x = Math.cos(k), y = Math.sin(k), n = which * each + j * (around + 1) + i;
          nor.setXYZ(n, u.x * x + v.x * y, u.y * x + v.y * y, u.z * x + v.z * y);
          pos.setXYZ(n, p.x + nor.getX(n) * r, p.y + nor.getY(n) * r, p.z + nor.getZ(n) * r);
        }
      }
      pos.needsUpdate = nor.needsUpdate = true;
    },
  };
}

export { BufferGeometry, Color, ConeGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, Quaternion, SphereGeometry, Vector2, Vector3 };
