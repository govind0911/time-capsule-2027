"use client";
import { useEffect, useState } from "react";

export default function Countdown() {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.floor((new Date(2027, 11, 31).getTime() - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  const s = left ?? 0;
  return (
    <div className="tag relative w-full max-w-xs py-4 pl-8 pr-4 font-head text-lg">
      <p>capsules open in</p>
      <p className="text-5xl font-bold">{left === null ? "…" : `${Math.floor(s / 86400)} days`}</p>
      <p className="font-body text-sm tabular-nums">{Math.floor(s / 3600) % 24} h {Math.floor(s / 60) % 60} min {s % 60} s</p>
    </div>
  );
}
