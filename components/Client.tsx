"use client";
import { useState } from "react";
import { links } from "@/lib/content";

export function CopyEmail({ copy, copied }: { copy: string; copied: string }) {
  const [done, setDone] = useState(false);
  async function onClick() {
    try {
      await navigator.clipboard.writeText(links.email);
      setDone(true);
      setTimeout(() => setDone(false), 2500);
    } catch {
      location.href = `mailto:${links.email}`; // no clipboard access: open the mail app instead
    }
  }
  return (
    <>
      <button type="button" className="btn btn-ink" onClick={onClick}>{done ? copied : copy}</button>
      <span className="sr" role="status">{done ? copied : ""}</span>
    </>
  );
}
