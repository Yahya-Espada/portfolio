// Every sound is made on the spot, so there is nothing to download.
let ctx: AudioContext | undefined;
let muted = false;
const KEY = "ping-pong-muted";
export const isMuted = () => { try { muted = localStorage.getItem(KEY) === "1"; } catch { /* private mode: keep the value in memory */ } return muted; };
export const setMuted = (v: boolean) => { muted = v; try { localStorage.setItem(KEY, v ? "1" : "0"); } catch { /* same */ } };

function tone(from: number, to: number, length: number, volume: number, delay = 0, type: OscillatorType = "sine") {
  if (muted || !ctx) return;
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + length);
  g.gain.setValueAtTime(volume, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + length);
}

export const sound = {
  /** Browsers allow sound only after a click: opening the game is one. */
  wake() { try { ctx ??= new AudioContext(); void ctx.resume(); } catch { /* no audio on this device */ } },
  sleep() { void ctx?.suspend(); },
  bat(power: number) { tone(1150 + power * 250, 620, 0.07, 0.2 + power * 0.12, 0, "triangle"); tone(260, 110, 0.06, 0.14 + power * 0.2); },
  table() { tone(820, 520, 0.045, 0.11, 0, "triangle"); },
  point(won: boolean) { const n = won ? [523, 784] : [392, 294]; n.forEach((f, i) => tone(f, f, 0.16, 0.1, i * 0.1, "triangle")); },
  end(won: boolean) { const n = won ? [523, 659, 784, 1047] : [392, 349, 294, 262]; n.forEach((f, i) => tone(f, f, i === 3 ? 0.5 : 0.17, 0.12, i * 0.13, "triangle")); },
};
