"use client";
import { useEffect, useState, type RefObject } from "react";
import { Pause, Play } from "lucide-react";

export function ReelPlayback({
  reel,
  solo,
}: {
  reel: RefObject<HTMLElement | null>;
  solo: boolean;
}) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const el = reel.current;
    if (!playing || !el) return;
    const height = el.offsetHeight - el.firstElementChild!.clientHeight;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const offset = window.scrollY - top;
    let cursor = offset >= height - 2 ? 0 : Math.max(0, offset);
    let frame = 0,
      last = 0;
    const stop = () => setPlaying(false);
    const cancelInput = (e: Event) => {
      if (
        e.target instanceof Element &&
        e.target.closest(".playReel") &&
        (!(e instanceof KeyboardEvent) || [" ", "Enter"].includes(e.key))
      )
        return;
      stop();
    };
    const advance = (now: number) => {
      if (last)
        cursor += (height * Math.min(60, now - last)) / (solo ? 6900 : 7600);
      last = now;
      window.scrollTo({
        top: top + Math.min(cursor, height),
        behavior: "instant",
      });
      if (cursor >= height) stop();
      else frame = requestAnimationFrame(advance);
    };
    frame = requestAnimationFrame(advance);
    const events = ["wheel", "resize", "visibilitychange", "blur"] as const;
    for (const name of events)
      window.addEventListener(name, stop, { passive: true });
    window.addEventListener("pointerdown", cancelInput);
    window.addEventListener("keydown", cancelInput);
    return () => {
      cancelAnimationFrame(frame);
      for (const name of events) window.removeEventListener(name, stop);
      window.removeEventListener("pointerdown", cancelInput);
      window.removeEventListener("keydown", cancelInput);
    };
  }, [playing, reel, solo]);
  const Icon = playing ? Pause : Play;
  return (
    <button
      type="button"
      className="playReel"
      aria-label={playing ? "Pause skating reel" : "Play skating reel"}
      onClick={() => setPlaying((v) => !v)}
    >
      <Icon size={15} fill="currentColor" />
      <span>{playing ? "Pause" : "Play reel"}</span>
    </button>
  );
}
