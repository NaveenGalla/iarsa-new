"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import quad from "../../public/routines/artistic/scroll/still.webp";
import inline from "../../public/routines/slalom/scroll/still.webp";

type Stage = Awaited<ReturnType<typeof import("./skating/frames").frames>>;

export function Routine({
  artistic,
  children,
}: {
  artistic: boolean;
  children?: ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const actions = useRef<{ toggle(): void; trick(): void } | null>(null);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const name = artistic ? "artistic" : "slalom";
  const title = artistic ? "Artistic" : "Slalom";
  useEffect(() => {
    const area = panel.current!,
      stage = canvas.current!;
    const butterfly = area
      .closest("#disciplines")
      ?.querySelector<SVGSVGElement>("[data-skate-butterfly]");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let stopped = motion.matches,
      near = false,
      visible = false,
      destroyed = false;
    let player: Stage | undefined, controller: AbortController | undefined;
    let raf = 0,
      retry = 0,
      release = 0,
      last = 0,
      elapsed = 0;
    let progress = 0,
      direction = 1,
      speed = 1,
      boost = 0,
      trickLeft = 0;
    let x = 0,
      y = 0,
      pointer: { x: number; y: number } | undefined;
    let tracking = false;
    let previousScroll = scrollY;
    const duration = artistic ? 5.4 : 4.65;
    function schedule() {
      if (
        !raf &&
        player &&
        visible &&
        !stopped &&
        !destroyed &&
        !document.hidden
      )
        raf = requestAnimationFrame(draw);
    }
    function paint() {
      const blink = Math.max(
        0,
        1 - Math.abs((elapsed % (artistic ? 4.1 : 3.45)) - 2.75) / 0.115,
      );
      if (!player?.draw(progress, x, y, blink, direction, tracking))
        return false;
      setReady(true);
      return true;
    }
    function draw(now: number) {
      raf = 0;
      if (!player || !visible || stopped || document.hidden || destroyed)
        return;
      if (last && now - last < (player.compact ? 30 : 15)) {
        schedule();
        return;
      }
      const dt = last ? Math.min(0.065, (now - last) / 1000) : 0;
      last = now;
      elapsed += dt;
      boost *= Math.exp(-dt * 3);
      // Accelerate into the next spin or crossover without cutting to another pose.
      const target =
        trickLeft > 0 ? (trickLeft > 0.29 ? 2.55 : 1.48) : 1 + boost;
      speed += (target - speed) * (1 - Math.exp(-dt * 7));
      const step = (dt * speed) / duration;
      const previous = progress;
      progress = (progress + direction * step + 1) % 1;
      const ease = 1 - Math.exp(-dt * 10);
      const targetPoint = butterfly?.getBoundingClientRect();
      tracking = !!targetPoint?.width;
      const aim = targetPoint?.width
        ? player.follow(progress, targetPoint)
        : pointer;
      x += ((aim?.x ?? 0.22 * Math.sin(progress * Math.PI * 2)) - x) * ease;
      y += ((aim?.y ?? 0.14 * Math.cos(elapsed * 1.8)) - y) * ease;
      if (paint()) trickLeft = Math.max(0, trickLeft - step);
      else progress = previous;
      schedule();
    }
    function resize() {
      player?.resize();
      if (stopped && player) paint();
      schedule();
    }
    async function load() {
      if (controller || !near || stopped || destroyed || document.hidden)
        return;
      const active = (controller = new AbortController());
      try {
        const { frames } = await import("./skating/frames");
        if (active.signal.aborted) return;
        const result = await frames(stage, artistic, active.signal, schedule);
        if (active.signal.aborted) return;
        player = result;
        resize();
      } catch {
        if (active.signal.aborted) return;
        controller = undefined;
        retry = window.setTimeout(load, 1800);
      }
    }
    function unload() {
      clearTimeout(retry);
      controller?.abort();
      controller = undefined;
      player = undefined;
    }
    function sync() {
      cancelAnimationFrame(raf);
      raf = last = 0;
      previousScroll = scrollY;
      if (!stopped && !document.hidden) {
        void load();
        schedule();
      }
    }
    function pause(value: boolean) {
      stopped = value;
      setPaused(value);
      boost = trickLeft = 0;
      speed = 1;
      sync();
    }
    function preference() {
      pause(motion.matches);
    }
    actions.current = {
      toggle() {
        pause(!stopped);
      },
      trick() {
        if (stopped || !visible || trickLeft > 0) return;
        // Finish just beyond the featured move in the current direction.
        const end = direction > 0 ? 0.87 : 0.54;
        trickLeft = ((end - progress) * direction + 1) % 1;
        if (trickLeft < 0.12) trickLeft += 1;
      },
    };
    function scroll() {
      const delta = scrollY - previousScroll;
      previousScroll = scrollY;
      if (!visible || stopped || document.hidden || !delta) return;
      const next = Math.sign(delta);
      if (next !== direction) trickLeft = 0;
      direction = next;
      boost = Math.min(1.25, boost + Math.abs(delta) / 145);
    }
    function follow(event: PointerEvent) {
      if (stopped || !visible || event.pointerType === "touch") return;
      const rect = stage.getBoundingClientRect();
      pointer = {
        x: Math.tanh(
          (event.clientX - rect.left - rect.width * 0.5) / (rect.width * 0.45),
        ),
        y: Math.tanh(
          (event.clientY - rect.top - rect.height * 0.32) / (rect.height * 0.5),
        ),
      };
    }
    function reset() {
      pointer = undefined;
    }
    const preload = new IntersectionObserver(
      ([entry]) => {
        near = entry.isIntersecting;
        clearTimeout(release);
        if (near) void load();
        else release = window.setTimeout(unload, 8000);
      },
      { rootMargin: "350px 0px" },
    );
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) {
        reset();
        boost = trickLeft = 0;
        speed = 1;
      }
      sync();
    });
    const size = new ResizeObserver(resize);
    size.observe(stage);
    preload.observe(area);
    observer.observe(area);
    preference();
    window.addEventListener("scroll", scroll, { passive: true });
    area.addEventListener("pointermove", follow);
    area.addEventListener("pointerleave", reset);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", preference);
    return () => {
      destroyed = true;
      unload();
      cancelAnimationFrame(raf);
      clearTimeout(release);
      size.disconnect();
      observer.disconnect();
      preload.disconnect();
      window.removeEventListener("scroll", scroll);
      area.removeEventListener("pointermove", follow);
      area.removeEventListener("pointerleave", reset);
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", preference);
    };
  }, [artistic]);
  const trick = artistic ? "Perform a spin" : "Perform a crossover";
  return (
    <div
      ref={panel}
      className={"routineTrack " + name + (children ? "" : " demonstration")}
    >
      <div className="sportPoster">
        {children && (
          <Link className="routineLink" href={"/" + name}>
            {children}
          </Link>
        )}
        <button
          type="button"
          className="performer"
          aria-label={trick}
          disabled={paused}
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") actions.current?.trick();
          }}
          onClick={() => actions.current?.trick()}
        >
          {!ready && (
            <Image
              className="stillFrame"
              src={artistic ? quad : inline}
              alt=""
            />
          )}
          <canvas ref={canvas} className="routine" aria-hidden="true" />
        </button>
        <button
          type="button"
          className="routineToggle"
          aria-label={
            (paused ? "Resume " : "Pause ") + title + " demonstration"
          }
          onClick={() => actions.current?.toggle()}
        >
          {paused ? (
            <Play size={15} fill="currentColor" />
          ) : (
            <Pause size={15} fill="currentColor" />
          )}
        </button>
      </div>
    </div>
  );
}
