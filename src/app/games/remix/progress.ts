import { accuracy, targetValue, type Show } from "./engine.ts";
import { SONGS } from "./songs.ts";

/** Star bits: 1 finished, 2 finished with enough accuracy, 4 finished and met the target. */
export interface SongRecord {
  stars: number;
  bestScore: number;
  bestAccuracy: number;
  /** Failed shows since the last pass. */
  fails: number;
}
export type SongProgress = Record<string, SongRecord>;
export interface SongResult {
  passed: boolean;
  stars: number;
  score: number;
  accuracy: number;
}

export const ACCURACY_STAR = 80;
export const ASSIST_AFTER = 3;

export function starsFor(show: Show): number {
  if (show.status !== "passed") return 0;
  return (
    1 +
    (accuracy(show) >= ACCURACY_STAR ? 2 : 0) +
    (targetValue(show) >= show.song.target.count ? 4 : 0)
  );
}

export function isSongOpen(songs: SongProgress, id: string): boolean {
  const index = SONGS.findIndex((song) => song.id === id);
  return index === 0 || Boolean(songs[SONGS[index - 1]?.id]?.stars);
}

export function mergeSong(prev: SongRecord | undefined, result: SongResult): SongRecord {
  const base = prev ?? { stars: 0, bestScore: 0, bestAccuracy: 0, fails: 0 };
  if (!result.passed) return { ...base, fails: base.fails + 1 };
  return {
    stars: base.stars | result.stars,
    bestScore: Math.max(base.bestScore, result.score),
    bestAccuracy: Math.max(base.bestAccuracy, result.accuracy),
    fails: 0,
  };
}

const whole = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;

export function sanitizeSongs(raw: unknown): SongProgress {
  if (!raw || typeof raw !== "object") return {};
  const clean: SongProgress = {};
  for (const { id } of SONGS) {
    const record = (raw as Record<string, unknown>)[id];
    if (!record || typeof record !== "object") continue;
    const { stars, bestScore, bestAccuracy, fails } = record as Record<string, unknown>;
    clean[id] = {
      stars: whole(stars) & 7,
      bestScore: whole(bestScore),
      bestAccuracy: Math.min(100, whole(bestAccuracy)),
      fails: whole(fails),
    };
  }
  return clean;
}
