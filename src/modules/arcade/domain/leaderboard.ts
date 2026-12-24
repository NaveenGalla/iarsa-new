export type GameId = "0" | "1";

export type Difficulty = "rookie" | "club" | "national";

export type Medal = "none" | "bronze" | "silver" | "gold" | "crown";

export interface LeaderboardEntry {
  id: string;
  gameId: GameId;
  playerName: string;
  score: number;
  medal: Medal;
  difficulty: Difficulty;
  modeLabel: string;
  maxStreak: number;
  createdAt: string;
  source: "player" | "academy" | "global";
  /** The public id of the player, on shared scores only. */
  playerId?: string;
}

export type Period = "month" | "all";

export interface BoardQuery {
  /** Leave out for the best of both games combined. */
  gameId?: GameId;
  difficulty?: Difficulty;
  period: Period;
}

/** How many players the shared board returns. */
export const BOARD_SIZE = 40;

export interface LeaderboardRepository {
  /** Each top player's best run, one per game. */
  list(query: BoardQuery): Promise<LeaderboardEntry[]>;
}

const INDIA_OFFSET_MS = 330 * 60_000;

/** The month a run counts towards, as YYYY-MM in Indian time. */
export function monthKey(time: string | number): string {
  const at = typeof time === "number" ? time : Date.parse(time);
  return Number.isNaN(at) ? "" : new Date(at + INDIA_OFFSET_MS).toISOString().slice(0, 7);
}

export function medalRank(medal: Medal): number {
  return ["none", "bronze", "silver", "gold", "crown"].indexOf(medal);
}

/** The score that earns each medal. */
export const MEDAL_SCORES: Record<GameId, Record<Exclude<Medal, "none">, number>> = {
  "0": { bronze: 900, silver: 1800, gold: 2800, crown: 3800 },
  "1": { bronze: 1500, silver: 2800, gold: 4200, crown: 5600 },
};

export function computeMedal(gameId: GameId, score: number): Medal {
  const { bronze, silver, gold, crown } = MEDAL_SCORES[gameId];
  if (score >= crown) return "crown";
  if (score >= gold) return "gold";
  if (score >= silver) return "silver";
  return score >= bronze ? "bronze" : "none";
}

const SONG_NAMES = [
  "First Lap", "Warm-Up Bounce", "Coach’s Call",
  "Beach Road", "Night Market", "City Lights",
  "Short Program", "Judges’ Choice", "Podium Finish",
];

const TWIST_NAMES = ["Vanishing Notes", "Fast Forward", "Mirror Rink", "Tough Crowd", "Fever Night"];

const LEVEL_NAMES = [
  "1-1 First Stride", "1-2 Cone Line", "1-3 Close Edge", "1-4 Two Paths", "1-5 Coach's Test",
  "2-1 Lift Off", "2-2 Ramp Up", "2-3 Hop and Weave", "2-4 Long Air", "2-5 Beat the Sunset",
  "3-1 Floodlights", "3-2 Rolling Cones", "3-3 Needle", "3-4 Shared Track", "3-5 Night Rival",
  "4-1 Qualifier", "4-2 Speed Heat", "4-3 Style Heat", "4-4 Semi-final", "4-5 Medal Final",
];

/**
 * The most each mode can pay, and the names that may follow its label. Boards show the label to
 * everyone, so players must not be able to put their own words in it. tests/arcade-limits.test.mjs works these
 * out from the games themselves, so it fails if new content needs a higher limit. Endless has no
 * true maximum: its limit is about what 20 minutes without one mistake would score.
 */
export const SCORE_LIMITS: { gameId: GameId; label: string; names: string[]; most: Record<Difficulty, number> }[] = [
  { gameId: "0", label: "Tour: ", names: SONG_NAMES, most: { rookie: 5100, club: 6450, national: 7950 } },
  { gameId: "0", label: "Daily: ", names: TWIST_NAMES, most: { rookie: 5100, club: 6450, national: 7950 } },
  { gameId: "0", label: "Choreo Memory", names: [""], most: { rookie: 4500, club: 6000, national: 8100 } },
  { gameId: "1", label: "Level ", names: LEVEL_NAMES, most: { rookie: 5700, club: 5900, national: 13_800 } },
  { gameId: "1", label: "Endless Slalom", names: [""], most: { rookie: 80_000, club: 100_000, national: 120_000 } },
];

/** Every move in a streak pays at least this much. */
export const LEAST_PER_MOVE = 3;

/** Whether the game could have produced this run. */
export function isPossibleRun({
  gameId,
  modeLabel,
  difficulty,
  score,
  maxStreak,
}: Pick<LeaderboardEntry, "gameId" | "modeLabel" | "difficulty" | "score" | "maxStreak">): boolean {
  const mode = SCORE_LIMITS.find(
    (m) => m.gameId === gameId && m.names.some((name) => modeLabel === m.label + name),
  );
  return !!mode && score <= mode.most[difficulty] && maxStreak * LEAST_PER_MOVE <= score;
}

/** The best run for each game and difficulty. */
export function bestRuns(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  const best = new Map<string, LeaderboardEntry>();
  for (const entry of entries) {
    const key = `${entry.gameId}:${entry.difficulty}`;
    if (entry.score > (best.get(key)?.score ?? 0)) best.set(key, entry);
  }
  return [...best.values()];
}

/** The runs that can appear on a board now: the all-time bests and this month's. */
export function boardRuns(runs: LeaderboardEntry[], now = Date.now()): LeaderboardEntry[] {
  const entries = runs.filter(isPossibleRun);
  const month = monthKey(now);
  const thisMonth = entries.filter((entry) => monthKey(entry.createdAt) === month);
  return [...new Set([...bestRuns(entries), ...bestRuns(thisMonth)])];
}

export function sanitizeName(name: string): string {
  const cleaned = name.trim().slice(0, 20);
  return cleaned.length > 0 ? cleaned : "Skater";
}

export function isDifficulty(value: unknown): value is Difficulty {
  return value === "rookie" || value === "club" || value === "national";
}

export function isGameId(value: unknown): value is GameId {
  return value === "0" || value === "1";
}

export function sanitizeEntry(raw: unknown): LeaderboardEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const gameId = obj.gameId;
  if (!isGameId(gameId)) {
    return null;
  }
  const medal: Medal =
    obj.medal === "crown" ||
    obj.medal === "gold" ||
    obj.medal === "silver" ||
    obj.medal === "bronze"
      ? obj.medal
      : "none";
  const difficulty: Difficulty =
    obj.difficulty === "rookie" ||
    obj.difficulty === "club" ||
    obj.difficulty === "national"
      ? obj.difficulty
      : "club";
  const score =
    typeof obj.score === "number" && Number.isFinite(obj.score) && obj.score >= 0
      ? Math.round(obj.score)
      : 0;
  return {
    id: typeof obj.id === "string" && obj.id ? obj.id : `entry-${Date.now()}`,
    gameId,
    playerName:
      typeof obj.playerName === "string" ? sanitizeName(obj.playerName) : "Skater",
    score,
    medal,
    difficulty,
    modeLabel:
      typeof obj.modeLabel === "string" && obj.modeLabel
        ? obj.modeLabel
        : "Standard",
    maxStreak:
      typeof obj.maxStreak === "number" && obj.maxStreak > 0
        ? Math.floor(obj.maxStreak)
        : 0,
    createdAt:
      typeof obj.createdAt === "string"
        ? obj.createdAt
        : new Date().toISOString(),
    source:
      obj.source === "global"
        ? "global"
        : obj.source === "academy"
          ? "academy"
          : "player",
    ...(typeof obj.playerId === "string" ? { playerId: obj.playerId } : {}),
  };
}

const FIRST_MONTH = "2026-01";

/**
 * Checks a submitted run. Null if it is malformed or the game could not have produced it. The
 * medal is worked out here, and runs dated in the future count as played now.
 */
export function parseScore(raw: unknown, now = Date.now()): LeaderboardEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const { gameId, score, difficulty, modeLabel, maxStreak, createdAt } =
    raw as Record<string, unknown>;
  const playedAt = typeof createdAt === "string" ? Math.min(Date.parse(createdAt), now) : NaN;
  if (
    !isGameId(gameId) ||
    typeof score !== "number" || !Number.isSafeInteger(score) || score < 1 ||
    typeof maxStreak !== "number" || !Number.isSafeInteger(maxStreak) || maxStreak < 0 ||
    typeof modeLabel !== "string" ||
    !isDifficulty(difficulty) ||
    !isPossibleRun({ gameId, modeLabel, difficulty, score, maxStreak }) ||
    Number.isNaN(playedAt) || monthKey(playedAt) < FIRST_MONTH
  ) {
    return null;
  }

  return {
    id: "",
    gameId,
    playerName: "",
    score,
    medal: computeMedal(gameId, score),
    difficulty,
    modeLabel,
    maxStreak,
    createdAt: new Date(playedAt).toISOString(),
    source: "global",
  };
}
