"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Clock, Flag, Heart, Lock, Map as MapIcon, Play, RotateCcw, Star } from "lucide-react";
import { arcadeAudio } from "../audio";
import { submitLeaderboardScore } from "../leaderboard";
import { computeMedal } from "@/modules/arcade/domain/leaderboard";
import { recordRun, useArcadeProfile } from "../storage";
import { getGameMeta, type Achievement, type DailyGoal, type Difficulty, type Medal } from "../types";
import {
  ArcadeTopBar,
  GameGuideModal,
  MedalPill,
  ModePills,
} from "../ui/ArcadeShell";
import { SaveProgressButton } from "../ui/SaveProgress";
import { useFullStage } from "../ui/fullStage";
import { createRun, type Run } from "./engine";
import { LEVELS, WORLDS, buildCourse, type Level } from "./levels";
import {
  ASSIST_AFTER,
  isUnlocked,
  isWorldOpen,
  starCount,
  starsFor,
  targetValue,
  totalStars,
} from "./progress";
import { Stage } from "./Stage";
import "./slalom.css";

const WORLD_DIFFICULTY: Difficulty[] = ["rookie", "club", "club", "national"];

const PLACES = ["", "1st", "2nd", "3rd"];

/** Who came in ahead when a race is lost. */
function lostTo(run: Run): string | null {
  const { rivals, place } = run.course;
  if (!rivals.length) return null;
  if (place > 1) return "Both rivals got there first";
  return `${rivals[run.rivalZ.indexOf(Math.max(...run.rivalZ))].name} got there first`;
}

const EASIER = { hearts: 5, extraTime: 10, rivalPace: 0.95 };

type OnBadges = (badges: Achievement[]) => void;

function StarRow({ bits, size = 18 }: { bits: number; size?: number }) {
  return (
    <span className="lvStars" role="img" aria-label={`${starCount(bits)} of 3 stars`}>
      {[1, 2, 4].map((bit) => (
        <Star key={bit} size={size} className={bits & bit ? "on" : ""} aria-hidden="true" />
      ))}
    </span>
  );
}

export default function SlalomLevels({ onBadgesUnlocked }: { onBadgesUnlocked: OnBadges }) {
  const router = useRouter();
  const profile = useArcadeProfile();
  const { levels } = profile;
  const meta = getGameMeta("1");
  const [playing, setPlaying] = useState<Level | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  useFullStage(playing !== null);

  const next =
    LEVELS.find((level) => isUnlocked(levels, level.id) && !levels[level.id]?.stars) ??
    LEVELS.find((level) => isUnlocked(levels, level.id) && levels[level.id]?.stars !== 7);
  const main = next ?? LEVELS[0];
  const following = playing ? LEVELS[LEVELS.indexOf(playing) + 1] : undefined;

  return (
    <div className="arcadeGameShell" data-native-cursor>
      <ArcadeTopBar
        gameId="1"
        helpOpen={helpOpen}
        onToggleHelp={() => setHelpOpen((open) => !open)}
        onOpenRanks={() => {}}
      />
      <div className="arcadeSubHeader">
        <div>
          <span className="arcadeGameKicker" style={{ color: meta.accent }}>
            {meta.discipline}
          </span>
          <h1>{meta.title}</h1>
        </div>
        <div className="arcadeConfigRow">
          <ModePills
            modes={meta.modes}
            value={0}
            onChange={(mode) => {
              if (mode === 1) router.push("/games?play=1&mode=1");
            }}
          />
        </div>
      </div>
      <GameGuideModal open={helpOpen} gameId="1" onClose={() => setHelpOpen(false)} />

      <section className="lvHero">
        <div>
          <span>{main.boss ? "Boss level" : `Level ${main.id}`}</span>
          <h2>{main.name}</h2>
          <p>{main.about}</p>
        </div>
        <button type="button" className="arcadeBtnPrimary lvPlay" onClick={() => setPlaying(main)}>
          <Play size={20} fill="currentColor" />
          {levels[main.id]?.stars ? "Play again" : totalStars(levels) ? "Continue" : "Start"}
        </button>
      </section>

      <div className="lvWorlds">
        {WORLDS.map((world) => {
          const worldLevels = LEVELS.filter((level) => level.world === world.id);
          const open = isWorldOpen(levels, world.id);
          const earned = worldLevels.reduce(
            (sum, level) => sum + starCount(levels[level.id]?.stars ?? 0),
            0,
          );
          return (
            <section key={world.id} className={`lvWorld world${world.id}`}>
              <header>
                <div>
                  <small>World {world.id}</small>
                  <h3>{world.name}</h3>
                  <p>{world.about}</p>
                </div>
                {worldLevels.length > 0 ? (
                  <strong>
                    <Star size={16} className="on" /> {earned} / {worldLevels.length * 3}
                  </strong>
                ) : (
                  <strong>Coming next</strong>
                )}
              </header>
              {worldLevels.length > 0 && (
                <ol>
                  {worldLevels.map((level) => {
                    const unlocked = open && isUnlocked(levels, level.id);
                    const record = levels[level.id];
                    const before = LEVELS[LEVELS.indexOf(level) - 1];
                    return (
                      <li key={level.id}>
                        <button
                          type="button"
                          className={`lvCard${level.boss ? " boss" : ""}${level === next ? " next" : ""}`}
                          disabled={!unlocked}
                          onClick={() => setPlaying(level)}
                        >
                          <span className="lvNumber">
                            {unlocked ? level.id : <Lock size={18} aria-hidden="true" />}
                          </span>
                          <span className="lvName">
                            {level.name}
                            {level.boss && <em>Boss</em>}
                          </span>
                          <span className="lvAbout">
                            {unlocked ? level.about : `Finish ${before?.name ?? "the last boss"} first`}
                          </span>
                          {unlocked && <StarRow bits={record?.stars ?? 0} />}
                          {record?.bestScore ? (
                            <small>Best {record.bestScore.toLocaleString()}</small>
                          ) : null}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          );
        })}
      </div>

      {playing && (
        <PlayStage
          key={playing.id}
          level={playing}
          onQuit={() => setPlaying(null)}
          onNext={following ? () => setPlaying(following) : undefined}
          onBadgesUnlocked={onBadgesUnlocked}
        />
      )}
    </div>
  );
}

interface Outcome {
  passed: boolean;
  stars: number;
  score: number;
  time: number;
  reached: number;
  target: number;
  medal: Medal;
  isNewBest: boolean;
  rank?: number;
  goals: DailyGoal[];
  assisted: boolean;
  /** Why the run ended. */
  failText: string;
  place: number;
}

function PlayStage({
  level,
  onQuit,
  onNext,
  onBadgesUnlocked,
}: {
  level: Level;
  onQuit: () => void;
  onNext?: () => void;
  onBadgesUnlocked: OnBadges;
}) {
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const finish = (run: Run, assisted: boolean) => {
    const passed = run.status === "passed";
    const stars = starsFor(level, run, assisted);
    const time = Math.round(run.time * 10) / 10;
    const medal = passed ? computeMedal("1", run.score) : "none";
    const saved = recordRun("1", {
      score: run.score,
      medal,
      maxStreak: run.bestGateStreak,
      extraBadges: [
        ...(run.bestGateStreak >= 12 ? ["cone_whisperer" as const] : []),
        ...(run.jumps >= 3 ? ["air_time" as const] : []),
      ],
      telemetry: { mode: 0, edgeGrazes: run.grazes, gatesCleared: run.gates, airTricks: run.jumps },
      level: { id: level.id, passed, stars, score: run.score, time },
    });
    if (saved.newBadges.length) onBadgesUnlocked(saved.newBadges);
    const board = passed
      ? submitLeaderboardScore({
          gameId: "1",
          score: run.score,
          medal,
          difficulty: WORLD_DIFFICULTY[level.world - 1],
          modeLabel: `Level ${level.id} ${level.name}`,
          maxStreak: run.bestGateStreak,
        })
      : null;
    if (passed) arcadeAudio.playVictory(medal);
    else arcadeAudio.playFail();
    setOutcome({
      passed,
      stars,
      score: run.score,
      time,
      reached: Math.round((run.z / run.course.length) * 100),
      target: targetValue(level, run),
      medal,
      isNewBest: passed && saved.isNewBest,
      rank: board?.rank,
      goals: saved.completedGoals,
      assisted,
      failText: run.hearts <= 0 ? "Out of hearts" : (lostTo(run) ?? "Out of time"),
      place: run.place,
    });
  };

  const fails = useArcadeProfile().levels[level.id]?.fails ?? 0;
  const failed = outcome && !outcome.passed;

  return (
    <Stage
      label={`Level ${level.id} ${level.name}`}
      world={level.world}
      create={(assisted) => createRun(buildCourse(level), assisted ? EASIER : {})}
      intro={`${level.name} · ${level.target.text}`}
      measure={(run) => targetValue(level, run)}
      penalty={level.time ? "−2 seconds" : undefined}
      onEnd={finish}
      onQuit={onQuit}
      quitLabel="Level map"
      chip={(hud) =>
        level.time ? (
          <span className={`lvChip lvClock${hud.clock < 6 ? " low" : ""}`}>
            <Clock size={18} aria-hidden="true" />
            <b>{Math.ceil(hud.clock)}s</b>
            <small>{hud.clock < 6 ? "Hurry!" : "left"}</small>
          </span>
        ) : level.rivals ? (
          <span className={`lvChip lvRival${hud.lead < 0 ? " low" : ""}`}>
            <Flag size={17} aria-hidden="true" />
            <b>
              {level.rivals.length > 1 && `${PLACES[hud.place]} · `}
              {hud.lead < 0 ? "Behind" : "Ahead"} {Math.abs(hud.lead).toFixed(1)}s
            </b>
          </span>
        ) : (
          <span className="lvChip">
            {hud.target >= level.target.count ? <Check size={17} /> : <Star size={17} />}
            <b>
              {Math.min(hud.target, level.target.count)}/{level.target.count}
            </b>
            <small>{level.target.text}</small>
          </span>
        )
      }
    >
      {(restart) => outcome && (
        <div className="arcadeOverlay">
          <div className="arcadeOverlayCard lvResult" role="status">
            <span className="arcadeOverlayKicker">
              Level {level.id} · {level.name}
            </span>
            <h3>
              {failed
                ? outcome.failText
                : outcome.stars === 7 && onNext
                  ? "Perfect run!"
                  : (level.win ?? "Level complete!")}
            </h3>
            {failed ? (
              <p>You made it {outcome.reached}% of the way.</p>
            ) : (
              <ul className="lvGoals">
                {[
                  { bit: 1, text: "Finish the level" },
                  { bit: 2, text: "Finish without a hit" },
                  { bit: 4, text: level.target.text },
                ].map(({ bit, text }) => (
                  <li key={bit} className={outcome.stars & bit ? "on" : ""}>
                    <Star size={26} aria-hidden="true" />
                    <span>{text}</span>
                    <small>
                      {outcome.stars & bit
                        ? "Earned"
                        : outcome.assisted
                          ? "Not on an easier try"
                          : bit === 4 && level.target.kind === "first"
                            ? `You came ${PLACES[outcome.place]}`
                            : bit === 4
                              ? `${Math.min(outcome.target, level.target.count)}/${level.target.count}`
                              : "Missed"}
                    </small>
                  </li>
                ))}
              </ul>
            )}
            <div className="lvFacts">
              <strong>{outcome.score.toLocaleString()} pts</strong>
              <span>{outcome.time.toFixed(1)}s</span>
              {outcome.medal !== "none" && <MedalPill medal={outcome.medal} />}
              {outcome.isNewBest && <span className="arcadeNewBest">New best</span>}
              {outcome.isNewBest && <SaveProgressButton />}
              {outcome.rank !== undefined && <span>#{outcome.rank} on the board</span>}
            </div>
            {outcome.goals.length > 0 && (
              <p>Daily goal done: {outcome.goals.map((goal) => goal.title).join(", ")}</p>
            )}
            <div className="arcadeOverlayActions">
              {outcome.passed && onNext && (
                <button type="button" className="arcadeBtnPrimary" onClick={onNext}>
                  Next level <ArrowRight size={17} />
                </button>
              )}
              <button
                type="button"
                className={outcome.passed && onNext ? "arcadeBtnGhost" : "arcadeBtnPrimary"}
                onClick={() => restart(false)}
              >
                <RotateCcw size={16} /> {failed ? "Try again" : "Retry"}
              </button>
              {failed && fails >= ASSIST_AFTER && (
                <button type="button" className="arcadeBtnGhost" onClick={() => restart(true)}>
                  <Heart size={16} /> Easier try: 5 hearts{level.time ? ", +10 seconds" : level.rivals ? `, slower rival${level.rivals.length > 1 ? "s" : ""}` : ""}
                </button>
              )}
              <button type="button" className="arcadeBtnGhost" onClick={onQuit}>
                <MapIcon size={16} /> Map
              </button>
            </div>
          </div>
        </div>
      )}
    </Stage>
  );
}
