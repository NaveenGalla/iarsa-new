"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight, ArrowUp, Check, Flame, Heart, Map as MapIcon, Music2, RotateCcw, RotateCw, Star, Users, Waves,
} from "lucide-react";
import spinSprite from "../../../../public/journey/spin.webp";
import { arcadeAudio } from "../audio";
import { submitLeaderboardScore } from "../leaderboard";
import { computeMedal } from "@/modules/arcade/domain/leaderboard";
import { recordRun, useArcadeProfile } from "../storage";
import type { Achievement, DailyGoal, Difficulty, Medal } from "../types";
import { MedalPill, PauseButton, PauseOverlay, useReducedMotion } from "../ui/ArcadeShell";
import { SaveProgressButton } from "../ui/SaveProgress";
import {
  accuracy,
  finalMarks,
  createShow,
  fireFever,
  inFever,
  press,
  release,
  step,
  targetValue,
  type Show,
  type ShowEvent,
} from "./engine";
import { dailyStreak } from "./daily";
import { Music } from "./music";
import { ACCURACY_STAR, ASSIST_AFTER, starsFor } from "./progress";
import type { Lane, Song } from "./songs";
import { LANES, RinkStage, laneAt } from "./stage";

const VENUE_DIFFICULTY: Difficulty[] = ["rookie", "club", "national"];

/** Stand-ins for the move names when a phrase is too long to spell out. */
const MOVE_ICONS = [Waves, RotateCw, ArrowUp, Star];
const SPELLED_OUT = 6;

const KEYS: Record<string, Lane> = {
  a: 0, s: 1, d: 2, f: 3,
  "1": 0, "2": 1, "3": 2, "4": 3,
  arrowleft: 0, arrowup: 1, arrowright: 2, arrowdown: 3,
};

/** Seconds of cheering, or of silence, before the results. */
const OUTRO = { passed: 2.4, failed: 1.3 };

interface Outcome {
  passed: boolean;
  stars: number;
  score: number;
  accuracy: number;
  target: number;
  bestCombo: number;
  reached: number;
  medal: Medal;
  isNewBest: boolean;
  rank?: number;
  goals: DailyGoal[];
  /** Each judge's average mark. Empty when nobody is judging. */
  marks: number[];
  /** The round it ended on, in Choreo Memory. */
  round: number;
}

interface Hud {
  score: number;
  crowd: number;
  hearts: number | null;
  /** Coach phrase being shown or copied, from 1. */
  round: number;
  charge: number;
  /** Share of Fever left, or 0 when it is off. */
  fever: number;
  progress: number;
  target: number;
  coach: { yourTurn: boolean; moves: { lane: Lane; state: "hidden" | "shown" | "right" | "wrong" }[] } | null;
}

const roundOf = (show: Show) => Math.min(show.next.coach + 1, show.chart.coaches.length);

function readHud(show: Show): Hud {
  const { chart, time } = show;
  const phrase = chart.coaches.filter((c) => time >= c.start - 0.1 && time < c.end + 0.3).at(-1);
  let coach: Hud["coach"] = null;
  if (phrase) {
    const yourTurn = time >= phrase.turn - chart.beat / 2;
    const answers = chart.notes.filter((n) => n.time >= phrase.turn && n.time < phrase.end);
    coach = {
      yourTurn,
      moves: phrase.demos.map((demo, i) => {
        const state = show.notes[answers[i].id];
        return {
          lane: demo.lane,
          state: yourTurn
            ? state === "hit" ? "right" : state === "miss" ? "wrong" : "hidden"
            : time >= demo.time ? "shown" : "hidden",
        };
      }),
    };
  }
  return {
    score: Math.round(show.score),
    crowd: Math.round(show.crowd),
    hearts: show.hearts,
    round: roundOf(show),
    charge: Math.round(show.charge),
    fever: inFever(show) ? (show.feverUntil - time) / (16 * chart.beat) : 0,
    progress: Math.max(0, Math.min(1, time / chart.duration)),
    target: targetValue(show),
    coach,
  };
}

export function RemixShow({
  song,
  kind = "tour",
  level,
  day,
  onAgain,
  onQuit,
  onNext,
  onBadgesUnlocked,
}: {
  song: Song;
  kind?: "tour" | "daily" | "choreo";
  /** Leaderboard level. Defaults to the venue's. */
  level?: Difficulty;
  /** The daily remix's date and twist. */
  day?: { date: string; twist: string };
  /** Start over with something new, in place of the same song again. */
  onAgain?: () => void;
  onQuit: () => void;
  onNext?: () => void;
  onBadgesUnlocked: (badges: Achievement[]) => void;
}) {
  const calm = useReducedMotion();
  const { songs, daily } = useArcadeProfile();
  const fails = songs[song.id]?.fails ?? 0;
  const choreo = kind === "choreo";
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [attempt, setAttempt] = useState({ id: 0, assisted: false });
  const [phase, setPhase] = useState<"play" | "paused" | "done">("play");
  const [resuming, setResuming] = useState(0);
  const [hud, setHud] = useState<Hud>(() => readHud(createShow(song)));
  const [banner, setBanner] = useState<{ id: number; text: string; hot?: boolean } | null>(null);
  const [marks, setMarks] = useState<{ id: number; marks: number[] } | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const controls = useRef<{ fever: () => void; pause: () => void; resume: () => void } | null>(null);

  const again = useRef(onAgain);
  useEffect(() => {
    again.current = onAgain;
  });

  const restart = useCallback((assisted: boolean) => {
    if (again.current) return again.current();
    setOutcome(null);
    setBanner(null);
    setMarks(null);
    setResuming(0);
    setPhase("play");
    setAttempt((prev) => ({ id: prev.id + 1, assisted }));
  }, []);

  const finish = useCallback(
    (show: Show) => {
      const passed = show.status === "passed";
      const score = Math.round(show.score);
      const stars = starsFor(show);
      const percent = accuracy(show);
      // A memory run usually ends in a slip, so any points it made still count.
      const counts = passed || (choreo && score > 0);
      const medal = counts ? computeMedal("0", score) : "none";
      const saved = recordRun("0", {
        score,
        medal,
        maxStreak: show.bestCombo,
        extraBadges: [
          ...(show.bestCombo >= 10 ? (["rhythm_fever"] as const) : []),
          ...(choreo && passed ? (["perfect_routine"] as const) : []),
        ],
        telemetry: {
          mode: choreo ? 1 : 0,
          difficulty: level,
          perfectCues: show.counts.perfect,
          accuracy: passed ? percent : undefined,
        },
        song: kind === "tour" ? { id: song.id, passed, stars, score, accuracy: percent } : undefined,
        daily: day && { date: day.date, passed, score },
      });
      if (saved.newBadges.length) onBadgesUnlocked(saved.newBadges);
      const board = counts
        ? submitLeaderboardScore({
            gameId: "0",
            score,
            medal,
            difficulty: level ?? VENUE_DIFFICULTY[song.venue - 1],
            modeLabel: choreo ? "Choreo Memory" : day ? `Daily: ${day.twist}` : `Tour: ${song.name}`,
            maxStreak: show.bestCombo,
          })
        : null;
      setOutcome({
        passed,
        stars,
        score,
        accuracy: percent,
        target: targetValue(show),
        bestCombo: show.bestCombo,
        reached: Math.round((show.time / show.chart.duration) * 100),
        medal,
        isNewBest: counts && saved.isNewBest,
        rank: board?.rank,
        goals: saved.completedGoals,
        marks: finalMarks(show),
        round: roundOf(show),
      });
      setPhase("done");
    },
    [onBadgesUnlocked, song, kind, choreo, level, day],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Leave the button that opened the show, so Space and Enter cannot press it again.
    (document.activeElement as HTMLElement | null)?.blur();
    const show = createShow(song, attempt.assisted);
    const music = new Music(show.chart, song.venue);
    const sprite = new Image();
    sprite.src = spinSprite.src;
    const stage = new RinkStage(canvas, sprite, calm, song.venue);
    const sizer = new ResizeObserver(() => stage.resize(canvas.clientWidth, canvas.clientHeight));
    sizer.observe(canvas);

    /** Which key or finger is holding each pad. */
    const holding = new Map<string | number, Lane>();
    let raf = 0;
    let last = performance.now();
    let clock = show.time;
    let paused = false;
    let countdown = 0;
    let outro = 0;
    let done = false;
    let hudAge = 1;
    let banners = 0;

    const say = (text: string, hot = false) => setBanner({ id: ++banners, text, hot });

    const handle = (event: ShowEvent) => {
      stage.react(event, show);
      switch (event.type) {
        case "hit":
          music.lead(event.note, event.quality !== "good");
          break;
        case "held":
        case "dropped":
          music.endHold(event.note.id);
          break;
        case "miss":
        case "wrong":
          music.miss();
          break;
        case "demo":
          music.coach(event.midi);
          break;
        case "milestone":
          music.cheer(Math.min(1, event.combo / 75));
          if (event.combo >= 25) say(`${event.combo} combo!`, true);
          break;
        case "coached":
          music.cheer(0.8);
          say("Copied it!", true);
          break;
        case "judged":
          setMarks({ id: ++banners, marks: event.marks });
          if (event.marks[1] >= 9) music.cheer(0.7);
          break;
        case "feverReady":
          say("Fever ready!", true);
          break;
        case "fever":
          music.fever();
          music.cheer(1);
          say("Fever! Double points", true);
          break;
        case "tip":
          say(event.text);
          break;
      }
    };
    const flush = () => show.events.splice(0).forEach(handle);
    const live = () => !paused && !countdown && show.status === "playing";
    /** The game clock at this instant, not at the last frame. */
    const instant = () => show.time + Math.min(0.05, (performance.now() - last) / 1000);

    const down = (id: string | number, lane: Lane) => {
      if (!live()) return;
      // Phones can suspend sound after a tab switch. A press is allowed to wake it.
      arcadeAudio.context();
      holding.set(id, lane);
      stage.setLit(lane, true);
      press(show, lane, instant());
      flush();
    };
    const up = (id: string | number) => {
      const lane = holding.get(id);
      if (lane === undefined) return;
      holding.delete(id);
      if (!live() || [...holding.values()].includes(lane)) return;
      release(show, lane, instant());
      flush();
    };
    const fever = () => {
      if (live() && fireFever(show)) flush();
    };
    const pause = () => {
      if (paused || show.status !== "playing") return;
      paused = true;
      countdown = 0;
      holding.clear();
      music.silence();
      setResuming(0);
      setPhase("paused");
    };
    const resume = () => {
      if (!paused) return;
      paused = false;
      countdown = 3 * show.chart.beat;
      last = performance.now();
      setPhase("play");
    };
    controls.current = { fever, pause, resume };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if (done) {
        if (key === "r") restart(attempt.assisted);
        return;
      }
      if (key === "p" || key === "escape") {
        event.preventDefault();
        if (event.repeat) return;
        if (paused) resume();
        else pause();
      } else if (paused) {
        if (key === "r") restart(attempt.assisted);
      } else if (key === " ") {
        event.preventDefault();
        if (!event.repeat) fever();
      } else if (key in KEYS) {
        event.preventDefault();
        if (!event.repeat) down(key, KEYS[key]);
      }
    };
    const onKeyUp = (event: KeyboardEvent) => up(event.key.toLowerCase());
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      event.preventDefault();
      const box = canvas.getBoundingClientRect();
      canvas.setPointerCapture(event.pointerId);
      down(event.pointerId, laneAt(event.clientX - box.left, box.width, box.height));
    };
    const onPointerUp = (event: PointerEvent) => up(event.pointerId);
    const onHide = () => {
      if (document.hidden) pause();
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", onHide);
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
      last = now;
      if (paused) return;
      if (countdown > 0) {
        const before = Math.ceil(countdown / show.chart.beat);
        countdown = Math.max(0, countdown - dt);
        const count = Math.ceil(countdown / show.chart.beat);
        if (count !== before || before === 3) setResuming(count);
        if (!countdown) music.resync();
        stage.draw(show, clock, 0, [false, false, false, false]);
        return;
      }

      if (show.status === "playing") {
        step(show, dt);
        clock = show.time;
        flush();
      } else {
        clock += dt;
      }
      if (show.status !== "failed") {
        music.update(clock, { fever: inFever(show) && show.status === "playing", crowd: show.crowd });
      }
      const pads = [0, 1, 2, 3].map((lane) => [...holding.values()].includes(lane as Lane));
      stage.draw(show, clock, dt, pads);

      hudAge += dt;
      if (hudAge > 0.08 && !done) {
        hudAge = 0;
        setHud(readHud(show));
      }

      if (show.status !== "playing" && !done) {
        if (!outro) {
          holding.clear();
          music.silence();
          setHud(readHud(show));
          if (show.status === "passed") {
            stage.celebrate();
            music.cheer(1);
            say(show.counts.miss ? "What a show!" : "Flawless!", true);
          } else {
            music.miss();
            music.stop();
            say(choreo ? "Out of hearts" : "The crowd has gone home");
          }
        }
        outro += dt;
        if (outro > OUTRO[show.status]) {
          done = true;
          finish(show);
        }
      }
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      sizer.disconnect();
      music.stop();
      controls.current = null;
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", onHide);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
    };
  }, [song, attempt, calm, finish, restart, choreo]);

  const ready = hud.charge >= 100 && !hud.fever;
  const { target } = song;

  return (
    <div className="arcadeStage isFull rxStage">
      <div className="arcadeCanvasWrap">
        <canvas
          ref={canvasRef}
          className="rxCanvas"
          aria-label={`${song.name}. Press A, S, D and F as notes reach the pads. Space fires Fever.`}
        />

        {phase === "play" && (
          <div className="rxHud">
            <div className="rxProgress"><i style={{ transform: `scaleX(${hud.progress})` }} /></div>
            <div className="rxRow">
              <span className="rxScore">
                <b>{hud.score.toLocaleString()}</b>
                {hud.fever > 0 && <em>×2</em>}
              </span>
              {hud.hearts !== null ? (
                <span className="rxHearts" role="img" aria-label={`${hud.hearts} hearts left`}>
                  {Array.from({ length: song.hearts ?? 0 }, (_, i) => (
                    <Heart key={i} size={19} className={i < hud.hearts! ? "rxHeart" : ""} aria-hidden="true" />
                  ))}
                </span>
              ) : (
              <span
                className={`rxCrowd${hud.crowd < 30 ? " low" : hud.crowd >= 85 ? " high" : ""}`}
                role="meter"
                aria-label="Crowd"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={hud.crowd}
              >
                <Users size={17} aria-hidden="true" />
                <i><i style={{ transform: `scaleX(${hud.crowd / 100})` }} /></i>
              </span>
              )}
              <span className="rxGoal">
                {choreo ? (
                  <>Round {hud.round}/{target.count}</>
                ) : (
                  <>
                    {hud.target >= target.count ? <Check size={16} /> : <Star size={16} />}
                    {Math.min(hud.target, target.count)}/{target.count}
                    <small>{target.text}</small>
                  </>
                )}
              </span>
            </div>

            {hud.coach ? (
              <div className={`rxCoach${hud.coach.yourTurn ? " turn" : ""}${hud.coach.moves.length > SPELLED_OUT ? " long" : ""}`}>
                <strong>{hud.coach.yourTurn ? "Your turn" : "Watch the coach"}</strong>
                <span>
                  {hud.coach.moves.map(({ lane, state }, i, { length }) => {
                    const Icon = MOVE_ICONS[lane];
                    const name = length > SPELLED_OUT ? <Icon size={17} aria-label={LANES[lane].name} /> : LANES[lane].name;
                    return (
                      <i key={i} className={state} style={state === "hidden" ? undefined : { background: LANES[lane].color }}>
                        {state === "hidden" ? "?" : state === "wrong" ? "✕" : name}
                      </i>
                    );
                  })}
                </span>
              </div>
            ) : (
              banner && (
                <p key={banner.id} className={`rxBanner${banner.hot ? " hot" : ""}`} role="status">
                  {banner.text}
                </p>
              )
            )}

            {marks && (
              <div key={marks.id} className="rxJudges" role="status" aria-label={`Judges: ${marks.marks.join(", ")}`}>
                {marks.marks.map((mark, i) => (
                  <b key={i} className={mark >= 9 ? "high" : ""}>{mark.toFixed(1)}</b>
                ))}
              </div>
            )}

            <button
              type="button"
              className={`rxFever${ready ? " ready" : ""}${hud.fever ? " on" : ""}`}
              style={{ "--fill": hud.fever || hud.charge / 100 } as React.CSSProperties}
              disabled={!ready}
              tabIndex={-1}
              onPointerDown={() => controls.current?.fever()}
              aria-label={ready ? "Fire Fever" : `Fever ${hud.charge}% charged`}
            >
              <span>
                <Music2 size={20} aria-hidden="true" />
                Fever
                {ready && <small>Space</small>}
              </span>
            </button>
          </div>
        )}
        {phase === "play" && resuming > 0 && (
          <div key={resuming} className="rxCount" role="status">{resuming}</div>
        )}
        {phase === "play" && <PauseButton onClick={() => controls.current?.pause()} />}
        {phase === "paused" && (
          <PauseOverlay
            onResume={() => controls.current?.resume()}
            onRestart={() => restart(attempt.assisted)}
            onQuit={onQuit}
            quitLabel={choreo ? "Choreo Memory" : "Tour map"}
          />
        )}

        {phase === "done" && outcome && (
          <div className="arcadeOverlay">
            <div className="arcadeOverlayCard lvResult rxResult" role="status">
              <span className="arcadeOverlayKicker">
                {day ? `Daily remix · ${song.name} · ${day.twist}` : song.name}
              </span>
              <h3>
                {!outcome.passed
                  ? choreo ? "Out of hearts" : "The crowd left early"
                  : outcome.stars === 7
                    ? "Standing ovation!"
                    : "Great show!"}
              </h3>
              {outcome.passed ? (
                <ul className="lvGoals">
                  {[
                    { bit: 1, text: choreo ? `Finish all ${target.count} rounds` : "Finish the show", near: "" },
                    { bit: 2, text: `${ACCURACY_STAR}% accuracy`, near: `${ACCURACY_STAR - outcome.accuracy}% short` },
                    { bit: 4, text: target.text, near: `${target.count - outcome.target} short` },
                  ].map(({ bit, text, near }, i) => (
                    <li
                      key={bit}
                      className={outcome.stars & bit ? "on" : ""}
                      style={{ animationDelay: `${0.15 + i * 0.28}s` }}
                    >
                      <Star size={26} aria-hidden="true" />
                      <span>{text}</span>
                      <small>{outcome.stars & bit ? "Earned" : near}</small>
                    </li>
                  ))}
                </ul>
              ) : (
                <>
                  <p>
                    {choreo
                      ? `You reached round ${outcome.round} of ${target.count}. The next routine will be a new one.`
                      : `You made it ${outcome.reached}% of the way. Hits win the crowd back, misses lose it.`}
                  </p>
                  <div className="rxReached"><i style={{ width: `${outcome.reached}%` }} /></div>
                </>
              )}
              {outcome.passed && outcome.marks.length > 0 && (
                <div className="rxFinalMarks">
                  <span>The judges</span>
                  {outcome.marks.map((mark, i) => (
                    <b key={i} className={mark >= 9 ? "high" : ""}>{mark.toFixed(1)}</b>
                  ))}
                </div>
              )}
              <div className="lvFacts">
                <strong>{outcome.score.toLocaleString()} pts</strong>
                {outcome.passed && <span>{outcome.accuracy}% accuracy</span>}
                <span>Best combo {outcome.bestCombo}</span>
                {outcome.medal !== "none" && <MedalPill medal={outcome.medal} />}
                {outcome.isNewBest && <span className="arcadeNewBest">New best</span>}
                {outcome.isNewBest && <SaveProgressButton />}
                {outcome.rank !== undefined && <span>#{outcome.rank} on the board</span>}
              </div>
              {day && outcome.passed && (
                <p className="rxStreak">
                  <Flame size={18} aria-hidden="true" />
                  {dailyStreak(daily, day.date)} day streak. A new remix arrives tomorrow.
                </p>
              )}
              {outcome.goals.length > 0 && (
                <p>Daily goal done: {outcome.goals.map((goal) => goal.title).join(", ")}</p>
              )}
              <div className="arcadeOverlayActions">
                {outcome.passed && onNext && (
                  <button type="button" className="arcadeBtnPrimary" onClick={onNext}>
                    Next song <ArrowRight size={17} />
                  </button>
                )}
                <button
                  type="button"
                  className={outcome.passed && onNext ? "arcadeBtnGhost" : "arcadeBtnPrimary"}
                  onClick={() => restart(false)}
                >
                  <RotateCcw size={16} /> {choreo ? "New routine" : outcome.passed ? "Play again" : "Try again"}
                </button>
                {!outcome.passed && fails >= ASSIST_AFTER && (
                  <button type="button" className="arcadeBtnGhost" onClick={() => restart(true)}>
                    <Heart size={16} /> Friendlier crowd
                  </button>
                )}
                <button type="button" className="arcadeBtnGhost" onClick={onQuit}>
                  <MapIcon size={16} /> {choreo ? "Levels" : "Map"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
