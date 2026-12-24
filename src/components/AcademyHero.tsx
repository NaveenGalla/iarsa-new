"use client";
import { useRef, useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, MapPin } from "lucide-react";
import {
  motion,
  useMotionValue,
  useTransform,
  useReducedMotion,
} from "framer-motion";

import { ReelPlayback } from "./ReelPlayback";
import twilight from "../../public/twilight.webp";
import portrait from "../../public/twilight-mobile.webp";
import cross from "../../public/cross.webp";
import spiral from "../../public/spiral.webp";

const scenes = [
  {
    word: "IARSA",
    name: "Artistic & Slalom",
    href: "#programs",
    caption: "Indian Amateur Roller Skating Academy",
  },
  {
    word: "Artistic",
    name: "Artistic skating",
    href: "/artistic",
    caption: "Quad roller skating",
  },
  {
    word: "Slalom",
    name: "Freestyle slalom",
    href: "/slalom",
    caption: "Inline roller skating",
  },
];
export function AcademyHero({ discipline }: { discipline: number }) {
  const ref = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [started, setStarted] = useState(false);
  const reduce = useReducedMotion();

  const p = useMotionValue(0);
  const [short, setShort] = useState(false);

  const manual = !!reduce || short || unavailable;
  const index = discipline;
  useEffect(() => {
    const target = canvas.current;
    if (!target || reduce || short) return;
    let cancelled = false;
    let stage:
      ReturnType<typeof import("./skating/stage").makeStage> | undefined;
    function paint() {
      if (!stage) return;
      const value = p.get();
      stage.draw(discipline, value);
    }
    const resize = new ResizeObserver(paint);
    const stop = p.on("change", paint);
    const lost = () => setReady(false);
    const restore = () => {
      paint();
      setReady(true);
    };
    target.addEventListener("webglcontextlost", lost);
    target.addEventListener("webglcontextrestored", restore);
    import("./skating/stage")
      .then(({ makeStage }) => {
        if (cancelled) return;
        stage = makeStage(target);
        resize.observe(target);
        restore();
      })
      .catch(() => {
        if (!cancelled) setUnavailable(true);
      });
    return () => {
      cancelled = true;
      stop();
      resize.disconnect();
      target.removeEventListener("webglcontextlost", lost);
      target.removeEventListener("webglcontextrestored", restore);
      stage?.dispose();
    };
  }, [discipline, p, reduce, short]);
  useEffect(() => {
    const reel = ref.current;
    if (!reel || reduce || unavailable) return;
    let frame = 0,
      last = 0,
      goal = 0;
    function advance(now: number) {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      const delta = goal - p.get();
      const value =
        Math.abs(delta) < 0.0001 ? goal : goal - delta * Math.exp(-dt * 15);
      p.set(value);
      setStarted(value > 0.022);

      frame = value === goal ? 0 : requestAnimationFrame(advance);
    }
    function measure() {
      if (!reel) return;
      const distance = reel.offsetHeight - reel.firstElementChild!.clientHeight;
      setShort(distance <= 0);
      if (distance <= 0) return;
      goal = Math.min(
        1,
        Math.max(0, -reel.getBoundingClientRect().top / distance),
      );
      if (!frame && goal !== p.get()) {
        last = 0;
        frame = requestAnimationFrame(advance);
      }
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(reel);
    window.addEventListener("scroll", measure, { passive: true });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", measure);
    };
  }, [discipline, reduce, p, unavailable]);
  const film = ready && !manual;
  const zoom = useTransform(p, [0, 1], [1, 1.06]);

  const pose = film ? discipline : index;
  function jump(n: number) {
    if (manual) {
      return;
    }
    const el = ref.current;
    if (el)
      window.scrollTo({
        top:
          window.scrollY +
          el.getBoundingClientRect().top +
          (el.offsetHeight - el.firstElementChild!.clientHeight) * n,
        behavior: "smooth",
      });
  }
  const scene = scenes[index];
  return (
    <section
      ref={ref}
      className={
        "reel " + (discipline ? "solo " : "") + (unavailable ? "noStage" : "")
      }
      aria-label="Roller skating disciplines"
    >
      <div className={"frame shot" + index}>
        <motion.div className="sky" style={{ scale: manual ? 1 : zoom }}>
          <picture>
            <source media="(max-aspect-ratio: 4/5)" srcSet={portrait.src} />
            <Image src={twilight} fetchPriority="high" loading="eager" alt="" />
          </picture>
        </motion.div>
        <div className="super">
          <p>{scene.caption}</p>
          <h1>{scene.word}</h1>
        </div>
        <motion.div
          className="athletes"
          aria-hidden
          style={{ opacity: film && started ? 0 : 1 }}
        >
          <motion.div
            className="athlete boy"
            style={{ x: pose ? "2%" : "-48%", opacity: Number(pose !== 1) }}
          >
            <Image src={cross} alt="" priority={discipline === 2} />
          </motion.div>
          <motion.div
            className="athlete girl"
            style={{ x: pose ? "0%" : "32%", opacity: Number(pose !== 2) }}
          >
            <Image src={spiral} alt="" priority={discipline === 1} />
          </motion.div>
        </motion.div>
        <motion.canvas
          className="skatingFilm"
          ref={canvas}
          aria-hidden
          style={{ opacity: film && started ? 1 : 0 }}
        />
        <div className="filmControls">
          <div className="legend">
            <span>
              <MapPin size={15} /> Visakhapatnam, India
            </span>
            <a href="#technique">
              Explore the moves
              <ArrowUpRight />
            </a>
          </div>
          <button
            className="scrollCue"
            onClick={() => {
              if (film && p.get() < 0.85) jump(1);
              else document.getElementById("technique")?.scrollIntoView();
            }}
          >
            <ArrowDown size={18} /> Scroll to explore
          </button>
          <div className="transport">
            {film && <ReelPlayback reel={ref} solo={!!discipline} />}
            <Link
              className="btn"
              href={discipline === 1 ? "/programs" : "/contact?program=Slalom"}
            >
              {discipline === 1 ? "View classes" : "Enquire"}
              <ArrowRight />
            </Link>{" "}
          </div>
        </div>
      </div>
    </section>
  );
}
