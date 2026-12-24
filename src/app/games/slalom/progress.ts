import type { Run } from "./engine";
import { LEVELS, WORLDS, type Level } from "./levels.ts";

/** Star bits: 1 passed, 2 passed without a hit, 4 passed and met the target. */
export interface LevelRecord {
  stars: number;
  bestScore: number;
  bestTime: number;
  /** Failed tries since the last pass. */
  fails: number;
}
export type LevelProgress = Record<string, LevelRecord>;
export interface LevelResult {
  passed: boolean;
  stars: number;
  score: number;
  time: number;
}

export const ASSIST_AFTER = 3;

export function starCount(bits: number): number {
  return (bits & 1) + ((bits >> 1) & 1) + ((bits >> 2) & 1);
}

export function totalStars(levels: LevelProgress): number {
  return Object.values(levels).reduce((sum, rec) => sum + starCount(rec.stars), 0);
}

export function targetValue(level: Level, run: Run): number {
  switch (level.target.kind) {
    case "stars":
      return run.stars;
    case "gateStreak":
      return run.bestGateStreak;
    case "grazes":
      return run.grazes;
    case "routes":
      return run.routes;
    case "calls":
      return run.calls;
    case "jumps":
      return run.jumps;
    case "airStars":
      return run.airStars;
    case "links":
      return run.links;
    case "timeLeft":
      return Math.floor(run.clock);
    case "movingGrazes":
      return run.movingGrazes;
    case "passes":
      return run.passes;
    case "boosts":
      return run.boosts;
    case "combo":
      return run.bestCombo;
    case "first":
      return run.place === 1 ? 1 : 0;
    case "winBy":
      return Math.max(0, Math.floor(run.lead));
  }
}

export function starsFor(level: Level, run: Run, assisted: boolean): number {
  if (run.status !== "passed") return 0;
  if (assisted) return 1;
  return (
    1 +
    (run.hits === 0 ? 2 : 0) +
    (targetValue(level, run) >= level.target.count ? 4 : 0)
  );
}

export function isWorldOpen(levels: LevelProgress, world: number): boolean {
  if (world === 1) return true;
  const { starsToOpen } = WORLDS[world - 1];
  return Boolean(levels[`${world - 1}-5`]?.stars) || totalStars(levels) >= starsToOpen;
}

export function isUnlocked(levels: LevelProgress, id: string): boolean {
  const index = LEVELS.findIndex((level) => level.id === id);
  if (index < 0) return false;
  const level = LEVELS[index];
  const previous = LEVELS[index - 1];
  if (!previous || previous.world !== level.world) return isWorldOpen(levels, level.world);
  return Boolean(levels[previous.id]?.stars);
}

export function mergeLevel(prev: LevelRecord | undefined, result: LevelResult): LevelRecord {
  const base = prev ?? { stars: 0, bestScore: 0, bestTime: 0, fails: 0 };
  if (!result.passed) return { ...base, fails: base.fails + 1 };
  return {
    stars: base.stars | result.stars,
    bestScore: Math.max(base.bestScore, result.score),
    bestTime: base.bestTime > 0 ? Math.min(base.bestTime, result.time) : result.time,
    fails: 0,
  };
}

const positive = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value > 0 ? value : 0;

export function sanitizeLevels(raw: unknown): LevelProgress {
  if (!raw || typeof raw !== "object") return {};
  const clean: LevelProgress = {};
  for (const { id } of LEVELS) {
    const rec = (raw as Record<string, unknown>)[id];
    if (!rec || typeof rec !== "object") continue;
    const { stars, bestScore, bestTime, fails } = rec as Record<string, unknown>;
    clean[id] = {
      stars: Math.floor(positive(stars)) & 7,
      bestScore: Math.floor(positive(bestScore)),
      bestTime: positive(bestTime),
      fails: Math.floor(positive(fails)),
    };
  }
  return clean;
}
