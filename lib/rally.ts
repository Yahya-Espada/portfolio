// Ping-pong rules, without any drawing. x goes from -1 (left) to 1 (right).
// The ball flies in legs: `t` runs from 0 to 1 towards the mascot (dir 1) or the visitor (dir -1).
export type Side = "me" | "foe";
export type Shot = "drive" | "smash" | "lob" | "top";
export type Event = "serve" | "bounce" | "hit" | "point" | "over";
export type Rally = {
  phase: "serve" | "play" | "point" | "over";
  server: Side;
  from: number; to: number; curve: number; t: number; time: number; dir: 1 | -1; shot: Shot;
  me: number; speed: number; swing: number; rest: number;
  foe: number; foeAim: number; foePlan: Shot;
  score: Record<Side, number>; last: Side;
  hits: number; best: number; wait: number;
  /** What happened in this step, for sound and effects. */
  event: Event | null;
};
export type Input = { x: number; press?: boolean; /** The bat is moving forward, up the back of the ball. */ lift?: boolean };

export const WIN = 5;
export const REACH = 0.27;
/** Press this long before the ball arrives and the shot becomes a smash. */
export const WINDOW = 0.24;
/** A ball that curves more than this has visible spin. */
export const SPIN = 0.22;
export const spins = (r: Rally) => r.phase !== "serve" && Math.abs(r.curve) > SPIN;
const ARC: Record<Shot, number> = { drive: 0.9, smash: 0.5, lob: 1.9, top: 0.95 };
/** Topspin dips late, then jumps off the table faster than it came. */
const KICK = 1.4;
const clamp = (v: number, m = 0.88) => Math.max(-m, Math.min(m, v));

const turn = (server: Side, score: Rally["score"], me = 0, foe = 0, best = 0): Rally => ({
  phase: "serve", server, from: 0, to: 0, curve: 0, t: 0, time: 1.2, dir: server === "me" ? 1 : -1, shot: "drive",
  me, speed: 0, swing: 0, rest: 0, foe, foeAim: 0, foePlan: "drive", score, last: server, hits: 0, best, wait: 1.1, event: null,
});
export const newRally = (best = 0) => turn("me", { me: 0, foe: 0 }, 0, 0, best); // the visitor serves first
export const isOver = (r: Rally) => r.phase === "over";
export const matchPoint = (r: Rally) => Math.max(r.score.me, r.score.foe) === WIN - 1;

const across = (from: number, to: number, curve: number, t: number) => from + (to - from) * t + curve * 4 * t * (1 - t);
/** A curved ball must stay over the table. */
function bend(from: number, to: number, curve: number) {
  while (Math.abs(curve) > 0.02) {
    if ([0.2, 0.35, 0.5, 0.65, 0.8].every((t) => Math.abs(across(from, to, curve, t)) < 0.97)) return curve;
    curve *= 0.7;
  }
  return 0;
}

/** The ball leaves a bat. */
function strike(r: Rally, by: Side, from: number, aim: number, spin: number, shot: Shot, random: () => number): Rally {
  const hits = r.phase === "serve" ? 0 : r.hits + 1, to = clamp(aim), pace = Math.max(0.74, 1.25 - hits * 0.045);
  const next: Rally = {
    ...r, phase: "play", from, to, curve: bend(from, to, spin), t: 0, dir: by === "me" ? 1 : -1, shot,
    time: shot === "smash" ? Math.max(0.5, pace * 0.6) : shot === "lob" ? pace * 1.35 : pace,
    hits, best: Math.max(r.best, hits), event: r.phase === "serve" ? "serve" : "hit",
  };
  if (by === "foe") return next;
  // He decides now, so his body can show it before he plays. He gets better as he falls behind, and kinder when he leads.
  const level = Math.max(0, r.score.me - r.score.foe * 0.6), luck = random();
  const miss = 0.2 + hits * 0.022 + (shot === "smash" ? 0.13 : shot === "top" ? 0.025 : 0) + Math.abs(next.curve) * 0.22 - level * 0.025;
  return { ...next, foeAim: clamp(to + (random() * 2 - 1) * miss * 1.35, 1), foePlan: luck < 0.1 + level * 0.04 ? "smash" : luck > 0.84 ? "lob" : luck > 0.8 - level * 0.05 ? "top" : "drive" };
}

export function step(r: Rally, dt: number, input: Input, random = Math.random): Rally {
  if (dt <= 0) return { ...r, event: null };
  const me = r.me + (clamp(input.x, 1) - r.me) * (1 - Math.exp(-dt * 26)); // quick, but with some weight
  const speed = r.speed + ((me - r.me) / dt - r.speed) * (1 - Math.exp(-dt * 18));
  const pressed = Boolean(input.press) && r.rest <= 0; // no smashing by clicking all the time
  r = { ...r, me, speed, event: null, swing: pressed ? WINDOW : Math.max(0, r.swing - dt), rest: pressed ? 0.6 : Math.max(0, r.rest - dt) };
  if (r.phase === "over") return r;

  if (r.phase === "serve") {
    r.foe += clamp(-r.foe, 1.4 * dt);
    r.wait -= dt;
    if (r.server === "me") return input.press && r.wait < 0.8 ? { ...strike(r, "me", me, me * 0.3 + clamp(speed * 0.22, 0.6), 0, "drive", random), swing: 0, rest: 0 } : r;
    return r.wait > 0 ? r : strike(r, "foe", r.foe, (random() * 2 - 1) * 0.6, 0, "drive", random);
  }

  const t = r.t + (dt / r.time) * (r.shot === "top" && r.t > 0.7 ? KICK : 1);
  if (r.phase === "point") {
    r.wait -= dt;
    if (r.wait > 0) return { ...r, t };
    if (Math.max(r.score.me, r.score.foe) >= WIN) return { ...r, phase: "over", event: "over" };
    return turn(r.server === "me" ? "foe" : "me", r.score, me, r.foe, r.best);
  }

  const pace = 1.45 + r.score.me * 0.07;
  r.foe += clamp((r.dir === 1 ? r.foeAim : 0) - r.foe, pace * dt);
  if (t < 1) return { ...r, t, event: r.t < 0.7 && t >= 0.7 ? "bounce" : null };

  const mine = r.dir === -1, offset = r.to - (mine ? me : r.foe);
  if (Math.abs(offset) > REACH) {
    const last: Side = mine ? "foe" : "me";
    return { ...r, t, phase: "point", wait: 1.15, last, score: { ...r.score, [last]: r.score[last] + 1 }, event: "point" };
  }
  if (mine) {
    // Aim with the side of the bat, spin the ball by swiping across it
    const v = clamp(r.speed, 3);
    return { ...strike(r, "me", r.to, (offset / REACH) * 0.72 + v * 0.13, -v * 0.24, r.swing > 0 ? "smash" : input.lift ? "top" : "drive", random), swing: 0, rest: 0 };
  }
  const corner = (r.to > 0 ? -1 : 1) * (0.35 + random() * 0.5);
  return strike(r, "foe", r.to, r.foePlan === "smash" ? corner : (random() * 2 - 1) * 0.85, r.foePlan === "lob" ? 0 : (random() - 0.5) * 0.4, r.foePlan, random);
}

/** Where the ball is: x across, y along the table (0 = visitor, 1 = mascot), z above it. Past t = 1 nobody hit it and it falls. */
export function ballAt(r: Rally) {
  const { from, to, curve, t, dir, shot } = r;
  if (r.phase === "serve") return { x: r.server === "me" ? r.me : r.foe, y: r.server === "me" ? 0 : 1, z: 0.2 };
  const u = t / 0.7, v = (t - 0.7) / 0.3, after = Math.max(0, t - 1), top = shot === "top";
  return {
    x: across(from, to, curve, Math.min(1, t)) + (to - from - 4 * curve) * after,
    y: dir === 1 ? t : 1 - t,
    z: t < 0.7 ? (1 - u) * 0.2 + u * (1 - u) * ARC[shot] * (top ? 0.6 + 0.8 * u : 1) : v < 1 ? v * 0.2 + v * (1 - v) * (top ? 0.1 : 0.25) : 0.2 - after * 0.2 - after * after * 5,
  };
}
