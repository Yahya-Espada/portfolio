import gsap from "gsap";
import { Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, Raycaster, RepeatWrapping, ShadowMaterial, Vector2, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { calm } from "@/lib/calm";
import { frame, makeWorld, type Steps, type World } from "./engine";
import { makeMascot } from "./mascot";
import { balls, bake, box, C, can, canvasTexture, Group, makeBat, makeLetter, paint, part } from "./toys";

const BAT = 0.61, TALL = 2.05, DEPTH = 1;
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The name, built from blocks on a green court. Click a letter and the mascot serves at it. */
export default function* hero(): Steps<World> {
  const { scene, camera } = makeWorld(12, [-7, 13, 12], 0xc6cfb9);
  yield;

  const floor = new Mesh(new PlaneGeometry(120, 120), new ShadowMaterial({ color: 0x06281b, opacity: 0.42 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const line = (w: number, d: number, x: number, z: number) => new PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, 0.005, z);
  const court = new Mesh(mergeGeometries([line(60, 0.3, 0, -5), line(60, 0.34, 0, -13), line(60, 0.4, 0, -21), ...[-12.5, 12.5].map((x) => line(0.24, 46, x, 0))]), new MeshBasicMaterial({ color: "#fff", transparent: true, opacity: 0.55, depthWrite: false }));
  scene.add(court);
  const weave = canvasTexture(32, 32, (c) => { c.strokeStyle = "#1d3b33"; c.lineWidth = 5; c.strokeRect(0, 0, 32, 32); });
  weave.wrapS = weave.wrapT = RepeatWrapping; weave.repeat.set(22, 5);
  const net = new Group(), posts = new Group();
  posts.add(part([-2.6, 2.6].map((x) => can(0.09, 1.5, [x, 0.75, 0])), "#3c5a54"), part(box(5.2, 0.14, 0.05, [0, 1.36, 0]), C.white));
  net.add(bake(posts), new Mesh(new PlaneGeometry(5.2, 1.1).translate(0, 0.78, 0), new MeshBasicMaterial({ map: weave, transparent: true, depthWrite: false })));
  net.rotation.y = -0.5;
  scene.add(net);
  yield;

  const wall = new Group();
  scene.add(wall);
  for (const ch of "YAHIWF") { makeLetter(ch, DEPTH / TALL, C.cream, C.coral); yield; }
  const blocks = ["YAHIA", "WAFI"].flatMap((word, row) => {
    let x = 0;
    return [...word].map((ch, i) => {
      const { w, mesh } = makeLetter(ch, DEPTH / TALL, C.cream, C.coral);
      const g = new Group(), y = row ? 0 : TALL * 1.035;
      mesh.scale.setScalar(TALL);
      g.add(mesh);
      g.position.set((x + w / 2 - 2.83) * TALL, y, 0);
      x += w - 0.035;
      wall.add(g);
      return { g, mesh, y, order: row ? i : 4 + i, hop: 0, vHop: 0, tip: 0, vTip: 0, yaw: 0, vYaw: 0, half: (w * TALL) / 2 };
    });
  });

  const man = yield* makeMascot(), p = man.pose, bat = makeBat(), ball = balls(5, paint(C.white));
  man.root.add(bat);
  scene.add(man.root, ball.mesh);
  p.lopen = true; p.ropen = false;

  const spot = new Vector3(3.9, 0, 3.4), state = { intro: 1, fall: 0, out: 0, outTo: 0, swing: 0, poke: 0, grin: 0 };
  let watching = 0, happy = 0; // seconds left to follow the pointer; how much he smiles at you
  let size = 1.2, wide = true, serve: { t: number; hit: typeof blocks[number]; to: Vector3; from: Vector3; struck: boolean } | null = null, next = 5.5;
  let beat = 0; // 0..1 from one touch of the ball on his bat to the next
  const mouse = new Vector2(), eased = new Vector2(), ray = new Raycaster(), at = new Vector3(), home = new Vector3(), played = new Vector3(), turn = new Quaternion();
  const pick = (m: Vector2) => {
    ray.setFromCamera(m, camera);
    const hit = ray.intersectObjects(blocks.map((b) => b.mesh), false)[0];
    return hit && { block: blocks.find((b) => b.mesh === hit.object)!, point: hit.point };
  };
  const throwAt = (hit: typeof blocks[number], to?: Vector3) => {
    if (serve || state.out > 0.2 || state.intro > 0.05) return;
    to ??= hit.g.getWorldPosition(new Vector3()).add(new Vector3(0, TALL * 0.55, DEPTH / 2));
    beat = 0.5;
    serve = { t: 0, hit, to: to.clone(), from: played.clone(), struck: false };
    gsap.fromTo(state, { swing: 0 }, { swing: 1, duration: 0.16, yoyo: true, repeat: 1, ease: "power2.out" });
  };
  let hovered: typeof blocks[number] | undefined;

  return {
    scene, camera,
    enter() {
      if (calm()) { state.intro = 0; return; }
      blocks.forEach((b) => gsap.delayedCall(0.25 + b.order * 0.05, () => { b.vHop += 5; })); // the name is there at once, a small wave runs through it
      gsap.fromTo(state, { fall: 13 }, { fall: 0, duration: 0.8, ease: "bounce.out" });
      gsap.to(state, { intro: 0, duration: 0.5, delay: 0.7, ease: "back.out(2.2)" });
    },
    resize(v) {
      wide = v.side;
      if (wide) {
        frame(camera, v, { height: 9.6, width: 19, d: 24, y: 0.075 }); // --u in globals.css follows these numbers
        wall.position.set(-2.8, 0, 0);
        spot.set(4.7, 0, 2.6); size = 1.25; net.position.set(11, 0, -9);
      } else {
        const small = v.h < 380; // the menu takes a bigger share of a small screen
        frame(camera, v, { height: small ? 14.8 : 13.6, width: 12.4, d: 24, y: small ? -0.15 : -0.12 });
        wall.position.set(0, 5.6, 0); spot.set(-0.7, 0, 3); size = 1.45; net.position.set(6, 0, -9);
      }
    },
    scroll(v) { state.outTo = v; },
    move(m) {
      mouse.copy(m); watching = 2;
      const b = Math.abs(m.x) < 1 && Math.abs(m.y) < 1 ? pick(m)?.block : undefined;
      if (b && b !== hovered) b.vHop += 5;
      hovered = b;
    },
    press(m) {
      ray.setFromCamera(m, camera);
      if (ray.intersectObject(man.skin, false).length) { // poked: he jumps
        gsap.fromTo(state, { poke: 0 }, { poke: 1, duration: 0.7, ease: "none", onComplete: () => { state.poke = 0; } });
        return;
      }
      const hit = pick(m);
      if (hit) return throwAt(hit.block, hit.point);
      const x = m.x * 7;
      throwAt(blocks.reduce((a, b) => (Math.abs(b.g.position.x + wall.position.x - x) < Math.abs(a.g.position.x + wall.position.x - x) ? b : a)));
    },
    tick(t, dt) {
      state.out = calm() ? 0 : state.out + (state.outTo - state.out) * (1 - Math.exp(-dt * 9));
      eased.lerp(mouse, 1 - Math.exp(-dt * 4));
      camera.position.set(eased.x * 1.6, (wide ? 4.3 : 5.2) + eased.y * 0.7, 24);
      camera.lookAt(0, wide ? 2.25 : 3.9, 0);

      for (const b of blocks) {
        b.vHop += (-130 * b.hop - 9 * b.vHop) * dt; b.hop += b.vHop * dt;
        b.vTip += (-90 * b.tip - 5.5 * b.vTip) * dt; b.tip += b.vTip * dt;
        b.vYaw += (-80 * b.yaw - 5 * b.vYaw) * dt; b.yaw += b.vYaw * dt;
        const away = smooth(0.12 + b.order * 0.035, 0.6 + b.order * 0.035, state.out);
        b.g.position.y = b.y + Math.max(0, b.hop) + away * 2.4;
        b.g.position.z = -away * 7;
        b.g.rotation.set(b.tip - away * 1.4, b.yaw + away * 0.5, 0);
      }

      // On his way out he folds into a ball and drops into the next section
      const go = smooth(0.1, 0.34, state.out), air = Math.max(0, (state.out - 0.16) / 0.6);
      p.tuck = Math.max(state.intro, go);
      man.root.position.set(spot.x, state.fall + (air ? 9 * air - 34 * air * air : 0), spot.z + air * 5);
      man.root.scale.setScalar(size);
      man.root.rotation.set(air * 5, wide ? -0.16 : 0.1, 0);

      if (!serve && p.tuck < 0.05 && !calm()) beat = (beat + dt * 1.2) % 1;
      const up = 4 * beat * (1 - beat), dip = Math.exp(-beat * 9) * 0.1; // he gives a little with every touch
      const s = Math.sin(t * 6.6) * 0.012;
      const jump = Math.sin(state.poke * Math.PI), land = state.poke > 0.8 ? Math.sin((state.poke - 0.8) * 5 * Math.PI) : 0;
      man.root.position.y += jump * 1.5 * size;
      state.grin *= Math.exp(-dt * 1.1);
      p.squash = 1 + s - dip * 0.35 + jump * 0.1 - land * 0.16;
      p.body.set(Math.sin(t * 1.65) * 0.05, 1.98 - dip * 0.6 - land * 0.2, 0);
      // Eyes and mouth follow what happens: aim, hit, surprise
      const aim = serve && !serve.struck ? 1 : 0, ease = 1 - Math.exp(-dt * 14), to2 = (a: number, b: number) => a + (b - a) * ease;
      p.brow = to2(p.brow, aim ? 1 : state.poke ? -0.7 : 0); p.raise = to2(p.raise, state.poke ? 1 : aim ? 0 : happy * 0.8);
      p.wide = to2(p.wide, state.poke ? 0.5 : 1); p.open = to2(p.open, state.poke ? 0.8 : aim ? 0.22 : 0.62 + state.grin * 0.25 + happy * 0.3);
      p.squint = to2(p.squint, state.poke ? 0 : aim ? 0.12 : state.grin * 0.2); p.lid = to2(p.lid, aim ? 0.16 : 0);
      const swing = state.swing;
      p.rh.set(1.48 - swing * 0.6, 1.92 - dip + swing * 0.35, 0.5 + swing * 0.5);
      p.rb.set(0.3, -0.55, 0.05);
      const wave = Math.sin(t * 5) * (0.5 + 0.5 * Math.sin(t * 0.9)); // he waves, rests a moment, waves again
      p.lh.set(-1.47 + wave * 0.11, 2.42 - dip, 0.45); p.lb.set(-0.34 + wave * 0.1, -0.3, 0.1); p.lspin = 0.1;
      p.lean = -0.03 + Math.sin(t * 1.65) * 0.025;
      // Eyes jump first, the head follows. He watches the ball; while he waves he looks at you and smiles more.
      watching -= dt;
      const hello = Math.sin(t * 0.9) > 0.35, near = (v: number) => Math.max(-1, Math.min(1, v)), [gx, gy] = hello ? [0, 0.12] : [0.85, up * 0.9 - 0.15];
      const lx = serve ? -0.9 : watching > 0 ? near((mouse.x - (wide ? 0.5 : -0.1)) * 2) : gx, ly = serve ? 0.4 : watching > 0 ? near(mouse.y * 1.4) : gy, dart = 1 - Math.exp(-dt * 24), turnTo = 1 - Math.exp(-dt * 4);
      p.look.x += (lx - p.look.x) * dart; p.look.y += (ly - p.look.y) * dart;
      p.turn += (lx * 0.2 - p.turn) * turnTo; p.nod += (-0.14 - ly * 0.09 - p.nod) * turnTo;
      happy += ((hello && !serve ? 1 : 0) - happy) * turnTo;
      man.update(t);
      bat.visible = p.tuck < 0.92;
      const lean = -0.2 + swing, tilt = 0.62 + swing * 0.95, grown = 1 - p.tuck, reach = Math.sin(tilt) * (BAT + 0.1); // flat enough for the ball, upright for a serve; it comes out with the hand
      bat.position.set(0.06 - Math.sin(lean) * reach, 0.26 + Math.cos(lean) * reach, 0.02 - Math.cos(tilt) * (BAT + 0.1)).multiplyScalar(grown).add(at.copy(p.rh).lerp(p.body, p.tuck));
      bat.rotation.set(tilt, 0, lean, "ZXY"); bat.scale.setScalar(BAT * grown);

      man.root.updateMatrixWorld();
      home.copy(bat.position).applyMatrix4(man.root.matrixWorld).add(at.set(0, 0.27, 0.16)); // where the ball touches the bat
      at.copy(home); at.y += up * 1.5;
      if (serve) {
        serve.t += dt;
        const a = serve.t / 0.34, b = (serve.t - 0.34) / 0.62;
        if (a < 1) at.lerpVectors(serve.from, serve.to, a).setY(at.y + Math.sin(a * Math.PI) * 0.8);
        else {
          if (!serve.struck) {
            serve.struck = true;
            const off = (serve.to.x - serve.hit.g.getWorldPosition(turnless).x) / serve.hit.half;
            serve.hit.vTip -= 4.6; serve.hit.vYaw += off * 6; serve.hit.vHop += 7; state.grin = 1;
          }
          at.lerpVectors(serve.to, home, Math.min(1, b)); at.y += Math.sin(Math.min(1, b) * Math.PI) * 3;
          if (b >= 1) { serve = null; beat = 0; next = t + 6; }
        }
      } else if (t > next && !calm()) { next = t + 6; throwAt(blocks[Math.floor(Math.random() * blocks.length)]); }
      played.copy(at);
      ball.set(0, at, turn, 0.26 * Math.max(0.0001, Math.min(1, grown)));
      loose.forEach((q, i) => ball.set(i + 1, at.set(spot.x + q[0], 0.3, spot.z + q[1]), turn, 0.3));
      ball.done();
    },
  };
}
const turnless = new Vector3();
const loose = [[-2.7, 1.2], [-1.9, -2.6], [1.9, -1.4], [2.6, 1.1]]; // balls lying around his feet
