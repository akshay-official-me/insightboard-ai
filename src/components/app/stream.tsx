"use client";
/* eslint-disable react-hooks/set-state-in-effect -- client-only demo state: time reads and effect-driven resets are intentional (static export, no SSR data) */
import { useEffect, useState } from "react";

/** Reveals text word by word (a typing effect) and calls onDone. Screen readers get the full text at once; reduced-motion users see it instantly. */
export function Streamed({ text, onDone, speed = 22 }: { text: string; onDone?: () => void; speed?: number }) {
  const words = text.split(/(\s+)/);
  const [n, setN] = useState(0);
  const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  useEffect(() => {
    if (reduce) { setN(words.length); onDone?.(); return; }
    setN(0);
    let i = 0;
    const t = setInterval(() => { i += 2; setN(i); if (i >= words.length) { clearInterval(t); onDone?.(); } }, speed);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);
  const done = n >= words.length;
  return (<><span className="sr-only">{text}</span><span aria-hidden="true" className={done ? "" : "caret"}>{words.slice(0, n).join("")}</span></>);
}
