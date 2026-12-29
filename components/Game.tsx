"use client";
import { useEffect, useRef, useState } from "react";
import type { Content } from "@/lib/content";
import { isOver, matchPoint, newRally, spins, WIN, type Rally } from "@/lib/rally";
import { isMuted, setMuted, sound } from "@/lib/sound";
import { inSteps, mount } from "@/three/engine";
import match, { type Match } from "@/three/match";

const any = (list: string[]) => list[Math.floor(Math.random() * list.length)];
/** What gets called out over the table, if anything. */
function call(r: Rally, t: Content["game"]["calls"]) {
  if (r.event === "hit" && r.dir === 1) return r.shot === "smash" ? t.smash : r.shot === "top" ? t.top : spins(r) ? t.spin : null;
  if (r.event === "point") return r.hits > 11 ? t.long : r.last === "foe" ? any(t.lost) : r.shot === "smash" ? t.ace : any(t.won);
  if (r.phase === "serve" && matchPoint(r)) return t.point;
  return null;
}

export default function Game({ t, onClose }: { t: Content["game"]; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<Match>(null);
  const texts = useRef(t.calls);
  const [game, setGame] = useState(newRally);
  const [shout, setShout] = useState({ text: "", id: 0 });
  const [mute, setMute] = useState(false);
  const over = isOver(game), { score } = game;

  useEffect(() => {
    if (!dialog.current!.open) dialog.current!.showModal();
    canvas.current!.focus();
    setMute(isMuted());
    sound.wake();
    let stop = () => {}, gone = false;
    inSteps(match((r) => {
      setGame(r);
      const text = call(r, texts.current);
      if (text) setShout((s) => ({ text, id: s.id + 1 }));
    }), true).then((w) => { if (!gone) { world.current = w; stop = mount(canvas.current!, w, true).destroy; } });
    const keys = new Set<string>();
    const apply = () => { if (world.current) world.current.push = Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft")); };
    const key = (e: KeyboardEvent) => {
      const down = e.type === "keydown";
      if ((e.key === " " || e.key === "Enter") && e.target === canvas.current) {
        e.preventDefault();
        if (down && !e.repeat) world.current?.hit();
      }
      if (e.key === "ArrowUp") { e.preventDefault(); if (down && !e.repeat) world.current?.lift(); }
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      if (down) keys.add(e.key); else keys.delete(e.key);
      apply();
    };
    const release = () => { keys.clear(); apply(); };
    addEventListener("keydown", key); addEventListener("keyup", key); addEventListener("blur", release);
    return () => { gone = true; stop(); sound.sleep(); removeEventListener("keydown", key); removeEventListener("keyup", key); removeEventListener("blur", release); };
  }, []);

  const again = () => { world.current!.restart(); canvas.current!.focus(); };
  const close = () => dialog.current!.close();
  const toggle = () => { setMuted(!mute); setMute(!mute); };

  return (
    <dialog ref={dialog} className="game" data-lenis-prevent aria-label={t.title} onClose={onClose}>
      <canvas ref={canvas} tabIndex={0} role="application" aria-label={`${t.title}. ${t.help.mouse.join(". ")}`} />
      <div className="game-top">
        <p className="game-score" role="status"><span>{t.you} <b key={`m${score.me}`}>{score.me}</b></span><span>{t.me} <b key={`f${score.foe}`}>{score.foe}</b></span></p>
        <div className="game-tools">
          <button type="button" className="close" aria-label={mute ? t.unmute : t.mute} title={mute ? t.unmute : t.mute} onClick={toggle}>
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9.500v5h4l5 4.500V5L7 9.500Z" fill="currentColor" />{mute ? <path d="m16 9.500 5 5m0-5-5 5" /> : <path d="M15.500 9a4 4 0 0 1 0 6M18.500 6a8 8 0 0 1 0 12" />}</svg>
          </button>
          <button type="button" className="close" aria-label={t.close} title={t.close} onClick={close}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /></svg>
          </button>
        </div>
      </div>
      <div className="game-mid" aria-hidden={!over}>
        {over ? (
          <div className="game-over">
            <p className="verdict">{score.me >= WIN ? t.win : t.lose}</p>
            <p className="longest">{t.best} <b>{game.best}</b></p>
            <div className="actions">
              <button type="button" className="btn btn-ball" onClick={again} autoFocus>{t.again}</button>
              <a className="btn btn-white" href="#contact" onClick={close}>{t.contact}</a>
            </div>
          </div>
        ) : (
          <>
            {game.hits > 1 && <p className="rally" data-hot={game.hits > 9 || undefined}>{t.rally} <b key={game.hits}>{game.hits}</b></p>}
            {shout.text && <p className="shout" key={shout.id}>{shout.text}</p>}
          </>
        )}
      </div>
      {!over && game.phase === "serve" && game.server === "me" && (
        <div className="game-help">
          <p className="serve"><span className="for-mouse">{t.serve.mouse}</span><span className="for-touch">{t.serve.touch}</span></p>
          {score.me + score.foe < 2 && (["mouse", "touch"] as const).map((k) => <ul key={k} className={`for-${k}`}>{t.help[k].map((s) => <li key={s}>{s}</li>)}</ul>)}
        </div>
      )}
    </dialog>
  );
}
