import { Color, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, RepeatWrapping, RingGeometry, SphereGeometry, Vector2, Vector3 } from "three";
import { calm } from "@/lib/calm";
import { ballAt, isOver, newRally, spins, step, WIN, type Rally } from "@/lib/rally";
import { sound } from "@/lib/sound";
import { frame, makeWorld, type Steps, type World } from "./engine";
import { makeMascot } from "./mascot";
import { bake, balls, box, C, can, canvasTexture, Group, makeBat, paint, part } from "./toys";

const FLOOR = "#d2a67f"; // warm and quiet, so the table and the ball stand out
const HALF = 2.5, LONG = 3.9, TOP = 2.3, MINE = LONG + 0.45, R = 0.17;
export type Match = World & { push: number; hit(): void; lift(): void; restart(): void };
const hue = [C.ball, C.red, C.white, "#5cc79b", "#8fd0ea"];

/** The game: rules in lib/rally, everything you see and hear here. */
export default function* match(tell: (r: Rally) => void): Steps<Match> {
  const { scene, camera } = makeWorld(10, [-5, 13, 7], 0xf0cfa8);
  const white = new MeshBasicMaterial({ color: "#fff" });
  const hall = new Group(); // nothing in it moves
  const flat = (w: number, d: number, x: number, y: number, z: number, m = white) => {
    const mesh = new Mesh(new PlaneGeometry(w, d).rotateX(-Math.PI / 2), m);
    mesh.position.set(x, y, z);
    hall.add(mesh);
  };

  // The hall: a warm floor, white boards and the sky
  const floor = new Mesh(new PlaneGeometry(80, 40).rotateX(-Math.PI / 2), paint(FLOOR, 0.95));
  floor.position.z = 10.8; floor.receiveShadow = true;
  scene.add(floor);
  flat(80, 0.12, 0, 0.01, -7.2); flat(0.12, 30, -6.4, 0.01, 7.8); flat(0.12, 30, 6.4, 0.01, 7.8);
  const boards = Array.from({ length: 9 }, (_, i) => box(4.3, 1.5, 0.25, [(i - 4) * 4.4, 0.75, -9], undefined, 0.08));
  hall.add(part(boards, C.white));
  yield;

  // The table
  hall.add(part(box(HALF * 2 + 0.5, 0.2, LONG * 2 + 0.3, [0, TOP - 0.1, 0]), C.green));
  hall.add(part([[-2.2, 3], [2.2, 3], [-2.2, -3], [2.2, -3]].map(([x, z]) => can(0.12, TOP - 0.2, [x, (TOP - 0.2) / 2, z])), C.ink));
  for (const [w, d, x, z] of [[HALF * 2 + 0.4, 0.08, 0, LONG], [HALF * 2 + 0.4, 0.08, 0, -LONG], [0.08, LONG * 2, HALF + 0.16, 0], [0.08, LONG * 2, -HALF - 0.16, 0], [0.04, LONG * 2, 0, 0]]) flat(w, d, x, TOP + 0.006, z);
  const weave = canvasTexture(32, 32, (c) => { c.strokeStyle = "#fff"; c.lineWidth = 5; c.strokeRect(0, 0, 32, 32); });
  weave.wrapS = weave.wrapT = RepeatWrapping; weave.repeat.set(40, 4);
  const net = new Mesh(new PlaneGeometry(HALF * 2 + 0.9, 0.46, 24, 1), new MeshBasicMaterial({ map: weave, transparent: true, opacity: 0.85, depthWrite: false }));
  net.position.set(0, TOP + 0.23, 0);
  scene.add(net);
  hall.add(part(box(HALF * 2 + 0.9, 0.07, 0.05, [0, TOP + 0.48, 0], undefined, 0.02), C.white), part([-1, 1].map((s) => can(0.06, 0.6, [s * (HALF + 0.45), TOP + 0.25, 0])), C.ink));
  scene.add(bake(hall));
  yield;

  const man = yield* makeMascot(), p = man.pose, his = makeBat(C.ink), mine = makeBat(), ball = balls(1, new MeshStandardMaterial({ roughness: 0.35, map: canvasTexture(64, 64, (c) => { c.fillStyle = "#fff"; c.fillRect(0, 0, 64, 64); c.fillStyle = C.red; c.fillRect(0, 27, 64, 10); }) }));
  man.root.add(his);
  man.root.scale.setScalar(1.1);
  man.root.traverse((o) => { o.castShadow = false; }); // it would fall behind the table, unseen
  scene.add(man.root, mine, ball.mesh);
  mine.scale.setScalar(0.72);

  // Help for the eye: a shadow right under the ball, and a ring where it will bounce
  const under = new Mesh(new RingGeometry(0, 0.2, 20).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: "#0b2f22", transparent: true, opacity: 0.45, depthWrite: false }));
  scene.add(under);
  const ringPaint = new MeshBasicMaterial({ color: C.ball, transparent: true, depthWrite: false });
  const target = new Mesh(new RingGeometry(0.24, 0.33, 32).rotateX(-Math.PI / 2), ringPaint);
  scene.add(target);

  // Trail and bits of paper
  const TRAIL = 18, tailPaint = new MeshBasicMaterial({ color: "#fff", transparent: true, opacity: 0.4, depthWrite: false });
  const tail = new InstancedMesh(new SphereGeometry(1, 12, 8), tailPaint, TRAIL), past = Array.from({ length: TRAIL }, () => new Vector3());
  const tint = new Color(), BITS = 90, bits = new InstancedMesh(new PlaneGeometry(0.16, 0.1), new MeshBasicMaterial({ side: 2 }), BITS);
  const paper = Array.from({ length: BITS }, (_, i) => { bits.setColorAt(i, tint.set(hue[i % hue.length])); return { at: new Vector3(), v: new Vector3(), life: 0, spin: Math.random() * 6 }; });
  tail.frustumCulled = bits.frustumCulled = false;
  scene.add(tail, bits);
  let nextBit = 0;
  const burst = (at: Vector3, count: number, power: number, up = 1) => {
    if (calm()) return;
    for (let i = 0; i < count; i++) {
      const b = paper[nextBit++ % BITS], a = Math.random() * 6.28;
      b.at.copy(at); b.life = 0.7 + Math.random() * (power > 4 ? 1.8 : 0.3);
      b.v.set(Math.cos(a) * power * Math.random(), (0.5 + Math.random()) * power * up, Math.sin(a) * power * Math.random());
    }
  };

  let game = newRally(), aim = 0, press = false, hitMe = 0, hitHim = 0, mood = 0, toss = 0, portrait = false;
  let handY: number | null = null, moved = 0, forward = 0, depth = 0, lifted = 0, foeWas = 0, stride = 0; // my hand moves forward and back too
  const at = new Vector3(), roll = new Quaternion(), none = new Quaternion(), turn = new Quaternion(), m = new Matrix4(), size = new Vector3(), v = new Vector3(), eye = new Vector3();
  const place = (r: Rally) => { const b = ballAt(r); return at.set(b.x * HALF, TOP + R + b.z * 2.5, LONG * (1 - 2 * b.y)); };
  const edge = (x: number) => v.set(x * HALF, TOP + 0.4, MINE).project(camera).x;

  const self: Match = {
    scene, camera, push: 0,
    hit() { press = true; },
    lift() { lifted = 0.25; moved += 0.5; },
    restart() { game = newRally(game.best); mood = 0; tell(game); },
    resize(view) {
      portrait = !view.wide;
      frame(camera, view, portrait ? { height: 11, width: 7.3, d: 14 } : { height: 7.6, width: 8.6, d: 14 });
    },
    // The bat stays under the pointer, whatever the screen
    move(q: Vector2) {
      const a = edge(-1), b = edge(1);
      aim = Math.max(-1, Math.min(1, ((q.x - a) / (b - a)) * 2 - 1));
      if (handY !== null) moved += q.y - handY;
      handY = q.y;
    },
    press(q, e) { if (e.pointerType !== "mouse") handY = null; self.move!(q, e); press = true; }, // a finger lands somewhere new
    tick(t, frameTime) {
      const real = frameTime || 1 / 60; // the visitor chose to play, so the game always runs
      const still = calm(), last = game.phase === "point" && Math.max(game.score.me, game.score.foe) >= WIN;
      const dt = real * (last && !still ? 0.45 : 1); // slow motion on the last ball
      if (self.push) aim = Math.max(-1, Math.min(1, aim + self.push * 2.7 * real));

      forward += (moved / real - forward) * (1 - Math.exp(-real * 22));
      depth = Math.max(-0.45, Math.min(0.75, depth + moved * 1.1)) * Math.exp(-real * 4); moved = 0;
      lifted = forward > 1.7 ? 0.18 : Math.max(0, lifted - real);

      const phase = game.phase;
      game = step(game, dt, { x: aim, press, lift: lifted > 0 }); press = false;
      const event = game.event;
      place(game);
      if (game.phase === "serve") { toss = Math.min(1, toss + real * 4); at.y += toss * (0.55 + Math.abs(Math.sin(t * 4.2)) * 0.7); } else { at.y += toss * 0.9; toss *= Math.exp(-dt * 14); } // he or I bounce it on the bat
      const smash = game.shot === "smash", top = game.shot === "top";
      if (event) {
        if (event === "hit" || event === "serve") {
          if (game.dir === 1) hitMe = 1; else hitHim = 1;
          sound.bat(smash ? 1 : top ? 0.5 : 0);
          if (game.dir === 1) navigator.vibrate?.(smash ? 30 : 10);
        }
        if (event === "bounce") { sound.table(); }
        if (event === "point") {
          const won = game.last === "me";
          sound.point(won); mood = won ? -1 : 1;
        }
        if (event === "over") {
          const won = game.score.me >= WIN;
          sound.end(won);
          if (won) burst(v.set(0, TOP + 1, 0), BITS, 7);
        }
      }
      if (game.phase !== phase || (event && event !== "bounce")) tell(game);
      hitMe *= Math.exp(-dt * 9); hitHim *= Math.exp(-dt * 8);
      if (!isOver(game)) mood *= Math.exp(-dt * 0.7);

      // Camera: behind the visitor, a little higher on a phone so the whole table fits
      eye.set(game.me * 0.55, (portrait ? 10.8 : 7.9), portrait ? 11.6 : 12.6);
      camera.position.copy(eye);
      camera.lookAt(game.me * 0.22, portrait ? 1.7 : 2.05, portrait ? -0.6 : -0.4);

      // Ball, shadow, ring, trail
      const shown = !isOver(game), flying = game.phase === "play";
      ball.mesh.visible = shown;
      roll.premultiply(turn.setFromAxisAngle(size.set(-game.dir, -game.curve * 6, 0.25).normalize(), dt * (4 + Math.abs(game.curve) * 40 + (top ? 22 : 0)))); // the stripe shows the spin
      ball.set(0, at, roll, R); ball.done();
      const onTable = Math.abs(at.z) < LONG + 0.1;
      under.visible = shown && (onTable || at.y > 0.2);
      under.position.set(at.x, onTable ? TOP + 0.012 : 0.02, at.z);
      under.scale.setScalar(Math.max(0.5, 1.25 - (at.y - TOP) * 0.3));
      const coming = flying && game.dir === -1 && game.t < 0.7;
      target.visible = coming;
      if (coming) {
        const b = ballAt({ ...game, t: 0.7 });
        target.position.set(b.x * HALF, TOP + 0.014, LONG * (1 - 2 * b.y));
        target.scale.setScalar(1 + (0.7 - game.t) * 1.3);
        ringPaint.opacity = Math.min(1, game.t * 3);
        ringPaint.color.set(smash ? C.red : C.ball);
      }
      { for (let i = TRAIL - 1; i > 0; i--) past[i].copy(past[i - 1]); past[0].copy(at); }
      tail.visible = flying && !still;
      if (tail.visible) {
        const spun = spins(game);
        tailPaint.color.set(smash ? C.ball : top ? "#ff9d5c" : spun ? C.sky : C.white); tailPaint.opacity = smash || spun || top ? 0.75 : 0.28;
        past.forEach((q, i) => tail.setMatrixAt(i, m.compose(q, none, size.setScalar(R * (smash ? 1.15 : 0.8) * (1 - i / TRAIL)))));
        tail.instanceMatrix.needsUpdate = true;
      }
      bits.visible = paper.some((b) => b.life > 0);
      if (bits.visible) {
        paper.forEach((b, i) => {
          b.life -= dt;
          if (b.life > 0) { b.v.y -= 7 * dt; b.v.multiplyScalar(Math.exp(-dt * 1.4)); b.at.addScaledVector(b.v, dt); }
          turn.setFromAxisAngle(size.set(0.6, 0.5, 0.62).normalize(), b.spin + t * 7);
          bits.setMatrixAt(i, m.compose(b.at, turn, size.setScalar(b.life > 0 ? Math.min(1, b.life * 3) : 0)));
        });
        bits.instanceMatrix.needsUpdate = true;
      }

      // My bat leans into the movement and swings through the ball
      const wind = game.swing > 0 ? 1 : 0;
      mine.position.set(game.me * HALF, TOP + 0.42 + hitMe * (top ? 0.8 : 0.25) + wind * 0.15 + Math.max(0, depth) * 0.25, MINE + wind * 0.4 - hitMe * 0.75 - depth);
      mine.rotation.set(Math.PI / 2 - 0.5 - hitMe * (top ? 1.05 : 0.75) + wind * 0.5 - depth * 0.35, 0, -game.me * 0.35 - Math.max(-0.5, Math.min(0.5, game.speed * 0.09)), "ZXY");

      // The mascot: he steps to the ball, winds up before a smash, and takes points personally
      const plan = game.phase === "play" && game.dir === 1 ? game.foePlan : "drive", near = flying && game.dir === 1 ? Math.max(0, (game.t - 0.35) / 0.65) : 0;
      const up = plan === "smash" ? near : 0, happy = Math.max(0, mood), sad = Math.max(0, -mood), step2 = Math.sin(t * 15);
      stride += ((game.foe - foeWas) / dt - stride) * (1 - Math.exp(-dt * 10)); foeWas = game.foe; // he leans and runs as fast as he really moves
      const run = Math.min(1, Math.abs(stride)), ready = hitMe * 0.16; // a small hop when I hit, like a real player
      const hop = Math.abs(Math.sin(t * 8.5)) * Math.min(1, happy * (isOver(game) ? 1.2 : 1)) * 0.7 + ready;
      man.root.position.set(game.foe * HALF - 1.45, (portrait ? 1.6 : 0.95) + hop, -LONG - 1.15);
      p.squash = 1 + Math.sin(t * 6) * 0.015 - sad * 0.1 + hop * 0.08;
      p.body.set(0, 2.05 - sad * 0.18, 0);
      const bx = 1.32 + up * 0.35, by = 1.72 + up * 1.35 + happy * 0.9 - sad * 0.45, bz = 0.95 + hitHim * 0.75 - up * 0.55;
      p.rh.set(bx, by - 0.12, bz - 0.1); p.rb.set(0.35, -0.35, 0.1);
      p.lh.set(-1.45, 1.35 + happy * 1.6 - sad * 0.5, 0.5); p.lb.set(-0.35, -0.3, 0);
      p.lopen = happy > 0.35; p.ropen = false;
      p.lf.set(-0.42, 0.3 + (flying ? Math.max(0, step2) * (0.08 + run * 0.3) : 0), 0.05); p.rf.set(0.42, 0.3 + (flying ? Math.max(0, -step2) * (0.08 + run * 0.3) : 0), 0.05);
      p.lid = sad * 0.4; p.smile = 1 - sad * 1.8; p.open = 0.45 + happy * 0.4 - sad * 0.3; p.brow = up * 0.9 - sad * 0.6; p.raise = happy * 0.6;
      p.nod = 0.1 + sad * 0.3 - happy * 0.1; p.turn = 0.1 + up * 0.25 - hitHim * 0.3; p.lean = -Math.max(-1, Math.min(1, stride)) * 0.17 - hitHim * 0.14 + up * 0.12 + sad * Math.sin(t * 3) * 0.05;
      p.look.set(Math.max(-1, Math.min(1, (at.x - man.root.position.x) * 0.45)), sad > 0.3 ? -0.9 : Math.max(-0.7, Math.min(0.5, (at.y - 3.4) * 0.5)));
      his.position.set(bx + 0.02, by + 0.62, bz); his.rotation.set(Math.PI / 2 - 0.1 + hitHim * 0.8 - up * 0.5, 0, 0); his.scale.setScalar(0.74);
      man.update(t);

    },
  };
  return self;
}
