import { MEDAL_SCORES } from "@/modules/arcade/domain/leaderboard";
import type { Difficulty, GameId, Medal } from "@/modules/arcade/domain/leaderboard";
import type { DailyRecord } from "./remix/daily";
import type { SongProgress } from "./remix/progress";
import type { LevelProgress } from "./slalom/progress";

export type { Difficulty, GameId, LeaderboardEntry, Medal } from "@/modules/arcade/domain/leaderboard";

export type BadgeId =
  | "first_skate"
  | "perfect_routine"
  | "rhythm_fever"
  | "beat_master"
  | "cone_whisperer"
  | "air_time"
  | "edge_grazer"
  | "streak_legend"
  | "daily_sweeper"
  | "all_rounder"
  | "gold_collector";

export interface Achievement {
  id: BadgeId;
  title: string;
  description: string;
  gameId?: GameId;
  accent: string;
}

export interface GameThresholds {
  bronze: number;
  silver: number;
  gold: number;
  crown: number;
}

export interface GameMeta {
  id: GameId;
  title: string;
  discipline: string;
  subtitle: string;
  description: string;
  modes: [string, string];
  controls: string;
  accent: string;
  accentSoft: string;
  surface: string;
  thresholds: GameThresholds;
}

export interface GameRecord {
  bestScore: number;
  bestMedal: Medal;
  bestStreak: number;
  plays: number;
  lastPlayedAt: string | null;
}

export interface ProfileStats {
  bestAirTricks: number;
  bestEdgeGrazes: number;
  bestPerfectCues: number;
  bestFlowAccuracy: number;
  dailySweeps: number;
}

export interface DailyGoal {
  id: string;
  title: string;
  description: string;
  gameId?: GameId;
  mode?: 0 | 1;
  progress: number;
  target: number;
  completed: boolean;
  xpReward: number;
  accent: string;
}

export interface RunTelemetry {
  mode?: 0 | 1;
  difficulty?: Difficulty;
  perfectCues?: number;
  accuracy?: number;
  airTricks?: number;
  edgeGrazes?: number;
  gatesCleared?: number;
}

export interface ArcadeProfile {
  records: Record<GameId, GameRecord>;
  badges: BadgeId[];
  muted: boolean;
  totalRuns: number;
  playerName: string;
  bonusXp: number;
  stats: ProfileStats;
  /** Shivaji Park level results, keyed by level id such as "1-2". */
  levels: LevelProgress;
  /** Routine Remix tour results, keyed by song id such as "r1-2". */
  songs: SongProgress;
  /** The last Routine Remix daily finished. */
  daily: DailyRecord | null;
  /** Earned in games that have since been removed. Only counts towards XP. */
  retired: { record: GameRecord; badges: string[] };
}

export interface RunStat {
  label: string;
  value: string;
}

export interface RunSummary {
  score: number;
  medal: Medal;
  grade: "S" | "A" | "B" | "C";
  isNewBest: boolean;
  newBadges: Achievement[];
  stats: RunStat[];
  headline: string;
  entryId?: string;
  rank?: number;
  beatName?: string | null;
  playerName?: string;
  completedGoals?: DailyGoal[];
  xpEarned?: number;
  nextMedalTarget?: {
    medal: Medal;
    threshold: number;
    remaining: number;
  } | null;
}

export const DIFFICULTIES: { id: Difficulty; label: string; note: string }[] = [
  { id: "rookie", label: "Rookie", note: "Relaxed pace & extra margin" },
  { id: "club", label: "Club", note: "Balanced academy standard" },
  { id: "national", label: "National", note: "Pro tempo & medal bonus" },
];

export const GAMES_CATALOG: GameMeta[] = [
  {
    id: "0",
    title: "Routine Remix",
    discipline: "Artistic Quad",
    subtitle: "A tour of songs, stars to earn & Choreo Memory",
    description:
      "Play the tune with your skates. Hit Glide, Spin, Jump and Pose on the beat, win the crowd, fire Fever and earn three stars on every song.",
    modes: ["Tour", "Choreo Memory"],
    controls: "A S D F, 1–4 or arrows · Space for Fever · Tap on phones",
    accent: "#f43f5e",
    accentSoft: "#ffe4ea",
    surface: "#22101a",
    thresholds: MEDAL_SCORES["0"],
  },
  {
    id: "1",
    title: "Shivaji Park Slalom 3D",
    discipline: "Freestyle Slalom · 3D",
    subtitle: "Designed levels, stars to earn & endless mode",
    description:
      "Carve through designed levels at Shivaji Park. Weave the cone lines, skim the edges, earn three stars on each level, and pass the Coach’s Test.",
    modes: ["Levels", "Endless Slalom"],
    controls: "← → or drag to carve · Space or flick up to jump",
    accent: "#0ea5a0",
    accentSoft: "#d4f7f0",
    surface: "#082220",
    thresholds: MEDAL_SCORES["1"],
  },
];

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: "first_skate",
    title: "First Stride",
    description: "Complete your very first run in the IARSA Skating Arcade.",
    accent: "#ffbd18",
  },
  {
    id: "perfect_routine",
    title: "Spotlight Encore",
    description: "Clear all 8 rounds of Routine Remix Choreo Memory.",
    gameId: "0",
    accent: "#f43f5e",
  },
  {
    id: "rhythm_fever",
    title: "Beat Fever",
    description: "Reach a 10× streak in Routine Remix.",
    gameId: "0",
    accent: "#fb7185",
  },
  {
    id: "beat_master",
    title: "Beat Master",
    description: "Finish a Routine Remix tour song with 90%+ accuracy.",
    gameId: "0",
    accent: "#fb7185",
  },
  {
    id: "cone_whisperer",
    title: "Cone Whisperer",
    description: "Chain a 12× clean weave streak in Shivaji Park Slalom 3D.",
    gameId: "1",
    accent: "#0ea5a0",
  },
  {
    id: "air_time",
    title: "Air Slalom",
    description: "Land 3 or more air tricks over hurdles in one 3D Slalom run.",
    gameId: "1",
    accent: "#14b8a6",
  },
  {
    id: "edge_grazer",
    title: "Edge Grazer",
    description: "Nail 5 near-miss Edge Grazes in Shivaji Park Slalom 3D.",
    gameId: "1",
    accent: "#06b6d4",
  },
  {
    id: "streak_legend",
    title: "Unstoppable Flow",
    description: "Reach a 15× streak in any arcade game.",
    accent: "#0ea5a0",
  },
  {
    id: "daily_sweeper",
    title: "Daily Rink Sweep",
    description: "Complete all 3 Daily Skate Goals in a single day.",
    accent: "#10b981",
  },
  {
    id: "all_rounder",
    title: "All-Round Skater",
    description: "Play and finish at least one run in both arcade games.",
    accent: "#10b981",
  },
  {
    id: "gold_collector",
    title: "Gold Standard",
    description: "Earn Gold or Crown medals in both arcade games.",
    accent: "#ffbd18",
  },
];

export function getGameMeta(id: GameId): GameMeta {
  return GAMES_CATALOG.find((g) => g.id === id) ?? GAMES_CATALOG[0];
}
