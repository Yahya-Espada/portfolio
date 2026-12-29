import assert from "node:assert/strict";
import { test } from "node:test";
import { ballAt, isOver, newRally, spins, step, WIN, type Input, type Rally } from "./rally.ts";

const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const serving = (r: Rally) => r.phase === "serve" && r.server === "me" && r.wait < 0.5;
function play(player: (r: Rally, random: () => number) => Input, seed: number) {
  const random = seeded(seed * 7919), own = seeded(seed * 104729);
  let r = newRally();
  for (let i = 0; i < 60 * 900 && !isOver(r); i++) {
    const before = r;
    r = step(r, 1 / 60, player(r, own), random);
    const b = ballAt(r);
    if (r.phase === "serve" || r.phase === "play") assert.ok(Math.abs(b.x) <= 1 && b.z >= -1e-9, `ball left the table: ${JSON.stringify(b)}`);
    if (r.phase === "play" && before.phase === "play" && (ballAt(before).y - 0.5) * (b.y - 0.5) < 0) assert.ok(b.z > 0.13, `ball went through the net: ${b.z}`);
  }
  assert.ok(isOver(r), "every game ends");
  return r;
}
const wins = (player: Parameters<typeof play>[0], games = 300) => Array.from({ length: games }, (_, i) => play(player, i + 1)).filter((r) => r.score.me === WIN).length / games;

test("standing in the corner loses", () => assert.equal(wins((r) => ({ x: -1, press: serving(r) })), 0));

/** A person: sees the ball late, is a little off, and forgets to smash. */
const person = (skill: number) => {
  let hits = -1, off = 0;
  return (r: Rally, random: () => number): Input => {
    if (r.hits !== hits) { hits = r.hits; off = (random() + random() - 1) * (0.62 - skill * 0.35); }
    const coming = r.phase === "play" && r.dir === -1;
    return { x: coming && r.t > 0.35 - skill * 0.15 ? r.to + off : r.me, press: serving(r) || (coming && random() < skill * 0.02 && r.t > 0.7) };
  };
};
test("a first-time visitor has a fair chance, a good one usually wins", () => {
  const first = wins(person(0.3)), good = wins(person(1));
  console.log({ first, good });
  assert.ok(first > 0.3 && first < 0.7, `first-time ${first}`);
  assert.ok(good > 0.8, `good ${good}`);
});
test("clicking all the time does not smash every ball", () => {
  let smashes = 0, all = 0;
  for (let s = 1; s <= 60; s++) play((r) => { if (r.event === "hit" && r.dir === 1) { all++; if (r.shot === "smash") smashes++; } return { x: r.dir === -1 ? r.to : 0, press: true }; }, s);
  console.log({ smashes: smashes / all });
  assert.ok(smashes / all < 0.6);
});
test("a press just before the ball arrives is a smash", () => {
  let r = newRally(), n = 0;
  for (let i = 0; i < 6000 && n < 3; i++) {
    const near = r.phase === "play" && r.dir === -1 && (1 - r.t) * r.time < 0.12;
    r = step(r, 1 / 60, { x: r.to, press: serving(r) || near }, seeded(i + 3));
    if (r.event === "hit" && r.dir === 1) { assert.equal(r.shot, "smash"); n++; }
  }
  assert.equal(n, 3);
});
test("topspin: moving the bat forward dips the ball and makes it jump off the table", () => {
  const hit = (lift: boolean) => {
    let r: Rally = { ...newRally(), phase: "play", dir: -1, t: 0.9, time: 1 };
    while (r.dir === -1) r = step(r, 1 / 60, { x: 0, lift }, () => 0.5);
    const shot = r.shot, times = [0, 0];
    while (r.phase === "play" && r.dir === 1) { times[r.t < 0.7 ? 0 : 1]++; r = step(r, 1 / 60, { x: 0 }, () => 0.5); }
    return { shot, kick: times[0] / times[1] };
  };
  assert.equal(hit(true).shot, "top"); assert.equal(hit(false).shot, "drive");
  assert.ok(hit(true).kick > hit(false).kick * 1.2);
});
test("topspin helps, but it does not win by itself", () => {
  const plain = wins(person(0.3)), top = wins((() => { const p = person(0.3); return (r, random) => ({ ...p(r, random), lift: true }); })());
  console.log({ plain, top });
  assert.ok(top >= plain - 0.05 && top < 0.65, `topspin ${top}`);
});
test("swiping across the ball spins it, a still bat does not", () => {
  const hit = (swipe: number) => {
    let r: Rally = { ...newRally(), phase: "play", dir: -1, t: 0.8, time: 1, to: 0, me: -swipe * 0.4 };
    for (let i = 0; i < 60 && r.dir === -1; i++) r = step(r, 1 / 60, { x: r.me + swipe * 0.12 }, () => 0.5);
    return r;
  };
  assert.ok(spins(hit(1)) && spins(hit(-1)) && hit(1).curve < 0 && hit(-1).curve > 0);
  assert.ok(!spins(hit(0)));
});
