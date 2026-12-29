"use client";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import type { Content } from "@/lib/content";

const Game = dynamic(() => import("./Game"), { ssr: false }); // downloaded only when somebody plays

export default function PlayButton({ label, t }: { label: string; t: Content["game"] }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={button} type="button" className="bubble" onClick={() => setOpen(true)}>{label}</button>
      {open && <Game t={t} onClose={() => { setOpen(false); button.current?.focus({ preventScroll: true }); }} />}
    </>
  );
}
