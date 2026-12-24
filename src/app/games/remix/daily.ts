import { SONGS, type Song } from "./songs.ts";

export interface Twist {
  name: string;
  about: string;
  /** Some twists would push the hardest songs past what fingers can do. */
  fits?: (song: Song) => boolean;
  apply: (song: Song) => Partial<Song>;
}

const FASTER = 1.15;
const FASTEST_BPM = 144;

export const TWISTS: Twist[] = [
  {
    name: "Vanishing Notes",
    about: "Notes fade out before they reach the ring. Trust the beat.",
    apply: () => ({ vanish: true }),
  },
  {
    name: "Fast Forward",
    about: "The band is in a hurry: 15% faster.",
    fits: ({ bpm }) => bpm * FASTER <= FASTEST_BPM,
    apply: ({ bpm }) => ({ bpm: bpm * FASTER }),
  },
  {
    name: "Mirror Rink",
    about: "Left is right. Every note swaps sides.",
    apply: () => ({ mirror: true }),
  },
  {
    name: "Tough Crowd",
    about: "They start unimpressed, and every miss costs more.",
    apply: ({ drain }) => ({ crowd: 40, drain: drain * 1.6 }),
  },
  {
    name: "Fever Night",
    about: "Fever charges twice as fast. Fire it often.",
    apply: ({ par }) => ({ chargeRate: 2, par: Math.round(par * 0.85) }),
  },
];

export interface DailyRemix {
  /** The day it belongs to, as YYYY-MM-DD. */
  date: string;
  base: Song;
  twist: Twist;
  song: Song;
}

const dayNumber = (date: string) => Math.round(Date.parse(`${date}T00:00:00Z`) / 86_400_000);

/**
 * The same song and twist for everyone on that date. The week builds up like a crossword:
 * Monday to Wednesday at Practice Rink, Thursday to Saturday in the city, Sunday at Nationals.
 */
export function dailyRemix(date: string): DailyRemix {
  const day = dayNumber(date);
  // Day 0 was a Thursday.
  const weekday = (day + 3) % 7;
  const week = Math.floor((day + 3) / 7);
  const list = SONGS.filter((song) => song.venue === Math.floor(weekday / 3) + 1);
  const base = list[(weekday + week) % list.length];
  let pick = day % TWISTS.length;
  while (TWISTS[pick].fits?.(base) === false) pick = (pick + 1) % TWISTS.length;
  const twist = TWISTS[pick];
  return { date, base, twist, song: { ...base, ...twist.apply(base), id: `daily-${date}` } };
}

/** The last daily remix finished. */
export interface DailyRecord {
  date: string;
  best: number;
  /** Days finished in a row, up to `date`. */
  streak: number;
}
export interface DailyResult {
  date: string;
  passed: boolean;
  score: number;
}

export function mergeDaily(prev: DailyRecord | null, { date, passed, score }: DailyResult): DailyRecord | null {
  if (!passed) return prev;
  if (prev?.date === date) return { ...prev, best: Math.max(prev.best, score) };
  return { date, best: score, streak: dailyStreak(prev, date) + 1 };
}

/** The streak still alive today: it lasts until a whole day is missed. */
export function dailyStreak(record: DailyRecord | null, today: string): number {
  if (!record) return 0;
  const gap = dayNumber(today) - dayNumber(record.date);
  return gap === 0 || gap === 1 ? record.streak : 0;
}

export function sanitizeDaily(raw: unknown): DailyRecord | null {
  if (!raw || typeof raw !== "object") return null;
  const { date, best, streak } = raw as Record<string, unknown>;
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(dayNumber(date))) return null;
  const whole = (value: unknown, least: number) =>
    typeof value === "number" && Number.isFinite(value) ? Math.max(least, Math.floor(value)) : least;
  return { date, best: whole(best, 0), streak: whole(streak, 1) };
}
