"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Heart } from "lucide-react";
import { arcadeAudio } from "../audio";
import { GameGuideModal, PauseButton, PauseOverlay, useReducedMotion } from "../ui/ArcadeShell";
import { COMBO_TIME, TRACK_HALF, stepRun, type EventType, type Run } from "./engine";
import { createScene } from "./scene";
import "./slalom.css";

interface Pop {
  id: number;
  type: EventType;
  text: string;
  points: number;
}
const POP_TEXT: Partial<Record<EventType, string>> = {
  graze: "Edge graze",
  hit: "Ouch!",
  trip: "Ouch!",
  clear: "Clean jump",
  link: "Linked!",
  bump: "Ouch!",
  pass: "Clean pass",
  boost: "Boost!",
  stage: "Stage clear",
  heart: "Clean stage: heart back!",
  clock: "+5 seconds",
  route: "Busy side!",
  call: "Pattern!",
};

/** How far along the level, or the current stage of an endless run: 0 to 1. */
function progress(run: Run) {
  const { stages, length } = run.course;
  if (!stages) return Math.min(1, run.z / length);
  const from = stages[run.stage - 1] ?? 0;
  return Math.min(1, (run.z - from) / (stages[run.stage] - from));
}

const START = {
  score: 0,
  hearts: 3,
  maxHearts: 3,
  /** Whatever `measure` counts. */
  target: 0,
  streak: 0,
  clock: 0,
  lead: 0,
  place: 1,
  combo: 0,
  stage: 1,
};
export type Hud = typeof START;

interface StageProps {
  label: string;
  /** Which world's look to draw. Must not change while mounted. */
  world: number;
  create: (assisted: boolean) => Run;
  /** Adds track ahead of an endless run. True if anything was added. */
  extend?: () => boolean;
  /** Shown as the run starts. */
  intro: string;
  /** The number the middle chip shows. */
  measure: (run: Run) => number;
  chip: (hud: Hud) => ReactNode;
  /** Added to the message after a crash. */
  penalty?: string;
  onEnd: (run: Run, assisted: boolean) => void;
  onQuit: () => void;
  quitLabel: string;
  /** What to show once the run is over. */
  children: (restart: Restart) => ReactNode;
}

type Restart = (assisted: boolean) => void;

const Result = ({ render, restart }: { render: (restart: Restart) => ReactNode; restart: Restart }) =>
  render(restart);

/** The full-screen track with its controls, readouts and pause menu. */
export function Stage(props: StageProps) {
  const { label, world, chip, penalty, onQuit, quitLabel, children } = props;
  const reducedMotion = useReducedMotion();
  const mountRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLElement>(null);
  const comboRef = useRef<HTMLElement>(null);
  const runRef = useRef<Run | null>(null);
  const sceneRef = useRef<ReturnType<typeof createScene> | null>(null);
  const assistedRef = useRef(false);
  const phaseRef = useRef<"run" | "paused" | "done">("run");
  const held = useRef<string[]>([]);
  const jump = useRef(false);
  const drag = useRef<{ id: number; px: number; x: number; target: number; y: number; at: number } | null>(null);

  const [phase, setPhase] = useState<"run" | "paused" | "done">("run");
  const [helpOpen, setHelpOpen] = useState(false);
  const [hud, setHud] = useState<Hud>(START);
  const [pop, setPop] = useState<Pop | null>(null);
  const [banner, setBanner] = useState("");

  // The loop reads this so that a new callback never rebuilds the 3D scene.
  const propsRef = useRef(props);
  useEffect(() => {
    propsRef.current = props;
  });

  const go = useCallback((value: "run" | "paused" | "done") => {
    phaseRef.current = value;
    setPhase(value);
  }, []);

  const release = useCallback(() => {
    held.current = [];
    drag.current = null;
    jump.current = false;
  }, []);

  const start = useCallback(
    (assisted: boolean) => {
      release();
      assistedRef.current = assisted;
      const run = propsRef.current.create(assisted);
      runRef.current = run;
      sceneRef.current?.load(run);
      setHud({ ...START, hearts: run.hearts, maxHearts: run.maxHearts, clock: run.clock });
      setPop(null);
      go("run");
      (document.activeElement as HTMLElement | null)?.blur?.();
      arcadeAudio.playCountdown(true);
    },
    [go, release],
  );

  const pause = useCallback(() => {
    if (phaseRef.current !== "run") return;
    release();
    go("paused");
  }, [go, release]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const scene = createScene(mount, reducedMotion, world);
    sceneRef.current = scene;
    const first = propsRef.current.create(assistedRef.current);
    runRef.current = first;
    scene.load(first);
    setHud({ ...START, hearts: first.hearts, maxHearts: first.maxHearts, clock: first.clock });

    let raf = 0;
    let last = performance.now();
    let popId = 0;
    let popUntil = 0;
    let bannerUntil = 0;
    let shownRun: Run | null = null;
    let shown = 0;

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const run = runRef.current;
      if (!run) return;
      if (run !== shownRun) {
        shownRun = run;
        shown = 0;
        popUntil = 0;
        bannerUntil = now + 2600;
        setBanner(propsRef.current.intro);
      }

      if (phaseRef.current === "run") {
        if (propsRef.current.extend?.()) scene.extend(run);
        const key = held.current.at(-1);
        const events = stepRun(
          run,
          {
            steer: key === "left" ? -1 : key === "right" ? 1 : 0,
            targetX: drag.current ? drag.current.target : null,
            jump: jump.current,
          },
          dt,
        );
        jump.current = false;

        for (const event of events) {
          scene.react(run, event);
          if (event.type === "stage") {
            bannerUntil = now + 2200;
            const last = run.stage === run.course.heartsUntil;
            setBanner(`Stage ${run.stage + 1}${last ? " · No more hearts back" : ""}`);
          }
          if (event.type === "star") arcadeAudio.playStar(Math.min(8, 1 + (run.stars % 8)));
          else if (event.type === "gate") arcadeAudio.playStride(true);
          else if (event.type === "graze") arcadeAudio.playEdgeGraze();
          else if (["hit", "trip", "bump"].includes(event.type)) arcadeAudio.playConeHit();
          else if (event.type === "jump" || event.type === "launch") arcadeAudio.playJump();
          else if (["call", "route", "link", "clock", "boost", "stage", "heart"].includes(event.type)) arcadeAudio.playPowerup();

          const text = POP_TEXT[event.type];
          if (!text) continue;
          const joined = now < popUntil;
          popUntil = now + 900;
          const id = ++popId;
          setPop((prev) =>
            joined && prev?.type === event.type
              ? { ...prev, points: prev.points + event.points }
              : { id, type: event.type, text, points: event.points },
          );
        }

        const cue = [...run.course.hints.map((h) => ({ at: h.z, end: h.z + 26, text: h.text })),
          ...run.course.calls.map((c) => ({ at: c.z - 14, end: c.end, text: c.label }))].find(
          (c) => run.z >= c.at && run.z < c.end,
        );
        if (cue && now > bannerUntil) setBanner(cue.text);
        else if (!cue && now > bannerUntil) setBanner("");
        if (popUntil && now > popUntil) {
          popUntil = 0;
          setPop(null);
        }
        if (events.length > 0 || now - shown > 250) {
          shown = now;
          setHud((prev) => ({
            ...prev,
            score: run.score,
            hearts: run.hearts,
            target: propsRef.current.measure(run),
            stage: run.stage + 1,
            streak: run.gateStreak,
            clock: run.clock,
            lead: run.lead,
            place: run.place,
            combo: run.combo,
          }));
        }
        if (barRef.current) {
          barRef.current.style.transform = `scaleX(${progress(run)})`;
        }
        if (comboRef.current) {
          comboRef.current.style.transform = `scaleX(${run.comboTime / COMBO_TIME})`;
        }
        if (run.status !== "run") {
          release();
          propsRef.current.onEnd(run, assistedRef.current);
          go("done");
        }
      }
      scene.frame(run, phaseRef.current === "paused" ? 0 : dt, now);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      sceneRef.current = null;
      scene.dispose();
    };
  }, [go, reducedMotion, release, world]);

  useEffect(() => {
    const side = (event: KeyboardEvent) =>
      event.key === "ArrowLeft" || event.code === "KeyA"
        ? "left"
        : event.key === "ArrowRight" || event.code === "KeyD"
          ? "right"
          : null;
    const down = (event: KeyboardEvent) => {
      if (document.querySelector("dialog[open]") || event.metaKey || event.ctrlKey) return;
      if (event.target instanceof HTMLInputElement) return;
      const dir = side(event);
      if (event.key === "Escape" || event.code === "KeyP") {
        event.preventDefault();
        if (event.repeat) return;
        if (phaseRef.current === "run") pause();
        else if (phaseRef.current === "paused") go("run");
      } else if (event.code === "KeyR" && phaseRef.current !== "run") {
        start(false);
      } else if (phaseRef.current !== "run") {
        return;
      } else if (dir) {
        event.preventDefault();
        if (!held.current.includes(dir)) held.current.push(dir);
      } else if (event.code === "Space" || event.key === "ArrowUp" || event.code === "KeyW") {
        event.preventDefault();
        if (!event.repeat) jump.current = true;
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
      }
    };
    const up = (event: KeyboardEvent) => {
      const dir = side(event);
      if (dir) held.current = held.current.filter((item) => item !== dir);
    };
    const hidden = () => {
      if (document.hidden) pause();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [go, pause, start]);

  return (
    <div className="arcadeStage isFull" role="dialog" aria-label={label}>
      <div
        className="arcadeCanvasWrap slalom3dWrap lvCanvas"
        ref={mountRef}
        onPointerDown={(event) => {
          if (phaseRef.current !== "run" || event.button !== 0) return;
          if (drag.current) {
            jump.current = true;
            return;
          }
          event.currentTarget.setPointerCapture(event.pointerId);
          const x = runRef.current?.x ?? 0;
          drag.current = {
            id: event.pointerId,
            px: event.clientX,
            x,
            target: x,
            y: event.clientY,
            at: event.timeStamp,
          };
        }}
        onPointerMove={(event) => {
          const d = drag.current;
          if (!d || d.id !== event.pointerId) return;
          const perPixel = (TRACK_HALF * 2.3) / Math.min(event.currentTarget.clientWidth, 440);
          const wanted = d.x + (event.clientX - d.px) * perPixel;
          d.target = Math.max(-3.1, Math.min(3.1, wanted));
          // Past the edge, re-anchor so turning back responds at once.
          if (d.target !== wanted) {
            d.x = d.target;
            d.px = event.clientX;
          }
          if (event.timeStamp - d.at > 160 || event.clientY > d.y) {
            d.y = event.clientY;
            d.at = event.timeStamp;
          } else if (d.y - event.clientY > 42) {
            jump.current = true;
            d.y = -Infinity;
            d.at = event.timeStamp;
          }
        }}
        onPointerUp={(event) => {
          if (drag.current?.id === event.pointerId) drag.current = null;
        }}
        onPointerCancel={(event) => {
          if (drag.current?.id === event.pointerId) drag.current = null;
        }}
      />

      {phase !== "done" && (
        <div className="lvHud">
          <div className="lvProgress" aria-hidden="true">
            <i ref={barRef} />
          </div>
          <div className="lvHudRow">
            <span className="lvChip" role="img" aria-label={`${hud.hearts} hearts left`}>
              {Array.from({ length: hud.maxHearts }, (_, i) => (
                <Heart key={i} size={18} className={i < hud.hearts ? "on" : ""} />
              ))}
            </span>
            {chip(hud)}
            <span className="lvChip lvScore">
              <b>{hud.score.toLocaleString()}</b>
              {hud.combo >= 3 ? (
                <small className="lvCombo">
                  Combo {hud.combo}
                  <i aria-hidden="true">
                    <i ref={comboRef} />
                  </i>
                </small>
              ) : (
                hud.streak >= 3 && <small>{hud.streak} in a row</small>
              )}
            </span>
          </div>
          <div className="lvBanner" aria-live="polite">
            {banner && phase === "run" && <span key={banner}>{banner}</span>}
          </div>
          {pop && phase === "run" && (
            <div key={pop.id} className={`lvPop ${pop.type}`} aria-hidden="true">
              {pop.text} {penalty && (pop.type === "trip" || pop.type === "hit") && <b>{penalty}</b>}
              {pop.points > 0 && <b>+{pop.points}</b>}
            </div>
          )}
        </div>
      )}
      {phase === "run" && <PauseButton onClick={pause} />}

      {phase === "paused" && (
        <PauseOverlay
          onResume={() => go("run")}
          onRestart={() => start(assistedRef.current)}
          onOpenHelp={() => setHelpOpen(true)}
          onQuit={onQuit}
          quitLabel={quitLabel}
        />
      )}
      <GameGuideModal open={helpOpen} gameId="1" onClose={() => setHelpOpen(false)} />
      {phase === "done" && <Result render={children} restart={start} />}
    </div>
  );
}
