import { useSyncExternalStore } from "react";
import { globalLeaderboard } from "@/modules/arcade/client";
import {
  boardRuns,
  medalRank,
  monthKey,
  sanitizeEntry,
  sanitizeName,
  type BoardQuery,
  type Period,
} from "@/modules/arcade/domain/leaderboard";
import { getPlayerName, setPlayerName } from "./storage";
import { GAMES_CATALOG, type Difficulty, type GameId, type LeaderboardEntry, type Medal } from "./types";

const LB_STORAGE_KEY = "iarsa_arcade_leaderboard_v1";
const LB_PREF_KEY = "iarsa_arcade_lb_prefs_v1";

const SERVER_SNAPSHOT: LeaderboardEntry[] = [];
let cachedRaw: string | null | undefined = undefined;
let cachedEntries: LeaderboardEntry[] = SERVER_SNAPSHOT;
const listeners = new Set<() => void>();

let cachedPrefRaw: string | null | undefined = undefined;
let cachedShowBenchmarks = true;
const prefListeners = new Set<() => void>();

function getPrefClientSnapshot(): boolean {
  if (typeof window === "undefined") return true;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(LB_PREF_KEY);
  } catch {
    return cachedShowBenchmarks;
  }
  if (raw !== cachedPrefRaw) {
    cachedPrefRaw = raw;
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as { includeBenchmarks?: boolean };
        cachedShowBenchmarks =
          typeof parsed.includeBenchmarks === "boolean"
            ? parsed.includeBenchmarks
            : true;
      } catch {
        cachedShowBenchmarks = true;
      }
    } else {
      cachedShowBenchmarks = true;
    }
  }
  return cachedShowBenchmarks;
}

function getPrefServerSnapshot(): boolean {
  return true;
}

function subscribePref(listener: () => void): () => void {
  prefListeners.add(listener);
  return () => {
    prefListeners.delete(listener);
  };
}

export function usePracticeTargetsPref(): boolean {
  return useSyncExternalStore(
    subscribePref,
    getPrefClientSnapshot,
    getPrefServerSnapshot,
  );
}

export function togglePracticeTargetsPref() {
  const next = !getPrefClientSnapshot();
  const serialized = JSON.stringify({ includeBenchmarks: next });
  cachedPrefRaw = serialized;
  cachedShowBenchmarks = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LB_PREF_KEY, serialized);
    } catch {
      // Ignore storage errors.
    }
  }
  prefListeners.forEach((fn) => fn());
}

export const ACADEMY_BENCHMARKS: LeaderboardEntry[] = [
  // Game 0: Routine Remix (Bronze 900, Silver 1800, Gold 2800, Crown 3800)
  {
    id: "bench-0-1",
    gameId: "0",
    playerName: "Coach Ravi",
    score: 4120,
    medal: "crown",
    difficulty: "national",
    modeLabel: "Tour: Short Program",
    maxStreak: 22,
    createdAt: "2026-10-01T10:00:00.000Z",
    source: "academy",
  },
  {
    id: "bench-0-2",
    gameId: "0",
    playerName: "Ananya K.",
    score: 3340,
    medal: "gold",
    difficulty: "national",
    modeLabel: "Choreo Memory",
    maxStreak: 16,
    createdAt: "2026-10-02T10:00:00.000Z",
    source: "academy",
  },
  {
    id: "bench-0-3",
    gameId: "0",
    playerName: "Diya P.",
    score: 2650,
    medal: "silver",
    difficulty: "club",
    modeLabel: "Tour: Beach Road",
    maxStreak: 13,
    createdAt: "2026-10-03T10:00:00.000Z",
    source: "academy",
  },
  {
    id: "bench-0-4",
    gameId: "0",
    playerName: "Rohan V.",
    score: 2040,
    medal: "silver",
    difficulty: "club",
    modeLabel: "Choreo Memory",
    maxStreak: 10,
    createdAt: "2026-10-04T10:00:00.000Z",
    source: "academy",
  },
  {
    id: "bench-0-5",
    gameId: "0",
    playerName: "Meera N.",
    score: 1480,
    medal: "bronze",
    difficulty: "rookie",
    modeLabel: "Choreo Memory",
    maxStreak: 8,
    createdAt: "2026-10-05T10:00:00.000Z",
    source: "academy",
  },
  {
    id: "bench-0-6",
    gameId: "0",
    playerName: "Karthik D.",
    score: 1020,
    medal: "bronze",
    difficulty: "rookie",
    modeLabel: "Tour: First Lap",
    maxStreak: 6,
    createdAt: "2026-10-06T10:00:00.000Z",
    source: "academy",
  },

  // Game 1: Cone Dash (Bronze 1400, Silver 2600, Gold 3900, Crown 5200)
  {
    id: "bench-1-1",
    gameId: "1",
    playerName: "Karthik D.",
    score: 5480,
    medal: "crown",
    difficulty: "national",
    modeLabel: "Endless Slalom",
    maxStreak: 26,
    createdAt: "2026-10-01T11:00:00.000Z",
    source: "academy",
  },
  {
    id: "bench-1-2",
    gameId: "1",
    playerName: "Coach Ravi",
    score: 4320,
    medal: "gold",
    difficulty: "national",
    modeLabel: "Levels",
    maxStreak: 19,
    createdAt: "2026-10-02T11:00:00.000Z",
    source: "academy",
  },
  {
    id: "bench-1-3",
    gameId: "1",
    playerName: "Rohan V.",
    score: 3450,
    medal: "silver",
    difficulty: "club",
    modeLabel: "Endless Slalom",
    maxStreak: 14,
    createdAt: "2026-10-03T11:00:00.000Z",
    source: "academy",
  },
  {
    id: "bench-1-4",
    gameId: "1",
    playerName: "Ananya K.",
    score: 2780,
    medal: "silver",
    difficulty: "club",
    modeLabel: "Levels",
    maxStreak: 11,
    createdAt: "2026-10-04T11:00:00.000Z",
    source: "academy",
  },
  {
    id: "bench-1-5",
    gameId: "1",
    playerName: "Diya P.",
    score: 1960,
    medal: "bronze",
    difficulty: "rookie",
    modeLabel: "Levels",
    maxStreak: 8,
    createdAt: "2026-10-05T11:00:00.000Z",
    source: "academy",
  },
  {
    id: "bench-1-6",
    gameId: "1",
    playerName: "Meera N.",
    score: 1520,
    medal: "bronze",
    difficulty: "rookie",
    modeLabel: "Endless Slalom",
    maxStreak: 6,
    createdAt: "2026-10-06T11:00:00.000Z",
    source: "academy",
  },
];

function parseEntries(raw: string | null): LeaderboardEntry[] {
  if (!raw) return SERVER_SNAPSHOT;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return SERVER_SNAPSHOT;
    const cleaned: LeaderboardEntry[] = [];
    for (const item of parsed) {
      const entry = sanitizeEntry(item);
      if (entry) cleaned.push(entry);
    }
    return cleaned;
  } catch {
    return SERVER_SNAPSHOT;
  }
}

export function getLocalLeaderboard(): LeaderboardEntry[] {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(LB_STORAGE_KEY);
  } catch {
    return cachedEntries;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedEntries = parseEntries(raw);
  }
  return cachedEntries;
}

function getServerSnapshot(): LeaderboardEntry[] {
  return SERVER_SNAPSHOT;
}

export function subscribeLocalLeaderboard(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === LB_STORAGE_KEY) {
      cachedRaw = undefined;
      listener();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

const KEPT_RUNS = 50;

/** Keeps each game's top runs, plus any that still count on a board. */
function trimEntries(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  const counting = new Set(boardRuns(entries));
  const kept = { "0": 0, "1": 0 };
  return [...entries]
    .sort((a, b) => b.score - a.score)
    .filter((entry) => ++kept[entry.gameId] <= KEPT_RUNS || counting.has(entry));
}

export function saveLocalLeaderboard(entries: LeaderboardEntry[]) {
  const next = trimEntries(entries);
  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedEntries = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LB_STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota errors.
    }
  }
  listeners.forEach((fn) => fn());
}

export function useLocalLeaderboard(): LeaderboardEntry[] {
  return useSyncExternalStore(subscribeLocalLeaderboard, getLocalLeaderboard, getServerSnapshot);
}

export interface RankedGameRow {
  entry: LeaderboardEntry;
  rank: number;
}

export interface BoardOptions {
  includeBenchmarks?: boolean;
  remoteEntries?: LeaderboardEntry[];
  /** This device's player, to recognise their own shared scores. */
  playerId?: string;
  period?: Period;
}

const ME = "me";

/** Each player's best run per game. Players are told apart by id, never by name. */
function bestByPlayer(
  localEntries: LeaderboardEntry[],
  { includeBenchmarks = true, remoteEntries = [], playerId, period = "all" }: BoardOptions,
  counts: (entry: LeaderboardEntry) => boolean = () => true,
): Map<string, Partial<Record<GameId, LeaderboardEntry>>> {
  const month = monthKey(Date.now());
  const runs = [...localEntries, ...remoteEntries].filter(
    (entry) => period === "all" || monthKey(entry.createdAt) === month,
  );
  const myName = getPlayerName();
  const players = new Map<string, Partial<Record<GameId, LeaderboardEntry>>>();

  for (const entry of [...runs, ...(includeBenchmarks ? ACADEMY_BENCHMARKS : [])]) {
    if (!counts(entry)) continue;
    const mine = entry.source === "player" || (!!playerId && entry.playerId === playerId);
    const key = mine
      ? ME
      : entry.source === "academy"
        ? `academy:${entry.playerName}`
        : `player:${entry.playerId}`;
    const best = players.get(key) ?? {};
    players.set(key, best);
    if (entry.score > (best[entry.gameId]?.score ?? -1)) {
      best[entry.gameId] = mine
        ? { ...entry, source: "player", playerName: myName || entry.playerName }
        : entry;
    }
  }
  return players;
}

export function getGameLeaderboard(
  gameId: GameId,
  localEntries: LeaderboardEntry[],
  { difficulty = "all", ...options }: BoardOptions & { difficulty?: Difficulty | "all" } = {},
): RankedGameRow[] {
  const players = bestByPlayer(
    localEntries,
    options,
    (entry) => entry.gameId === gameId && (difficulty === "all" || entry.difficulty === difficulty),
  );
  return [...players.values()]
    .flatMap((best) => best[gameId] ?? [])
    .sort((a, b) => b.score - a.score || b.maxStreak - a.maxStreak)
    .map((entry, idx) => ({ entry, rank: idx + 1 }));
}

export interface OverallRankedRow {
  key: string;
  rank: number;
  playerName: string;
  totalScore: number;
  gamesPlayed: number;
  medals: number;
  source: "player" | "academy" | "global";
  breakdown: Record<GameId, number>;
}

export function getOverallLeaderboard(
  localEntries: LeaderboardEntry[],
  options: BoardOptions = {},
): OverallRankedRow[] {
  const rows: Omit<OverallRankedRow, "rank">[] = [];
  for (const [key, best] of bestByPlayer(localEntries, options)) {
    const runs = Object.values(best);
    const breakdown = { "0": best["0"]?.score ?? 0, "1": best["1"]?.score ?? 0 };
    rows.push({
      key,
      playerName: runs[0].playerName,
      totalScore: breakdown["0"] + breakdown["1"],
      gamesPlayed: runs.length,
      medals: runs.filter((run) => medalRank(run.medal) > 0).length,
      source: runs[0].source,
      breakdown,
    });
  }
  return rows
    .sort(
      (a, b) =>
        b.totalScore - a.totalScore || b.gamesPlayed - a.gamesPlayed || b.medals - a.medals,
    )
    .map((row, idx) => ({ ...row, rank: idx + 1 }));
}

let othersRuns: LeaderboardEntry[] = [];

/** Fetches other players' bests, so a finished run can be ranked among them straight away. */
export async function refreshOthersRuns(playerId?: string) {
  if (!globalLeaderboard) return;
  const boards = await Promise.all(
    GAMES_CATALOG.map(({ id }) => fetchGlobalLeaderboard({ gameId: id, period: "all" })),
  );
  othersRuns = boards.flat().filter((run) => !playerId || run.playerId !== playerId);
}

export function hasGlobalLeaderboardConfig(): boolean {
  return globalLeaderboard !== null;
}

export async function fetchGlobalLeaderboard(query: BoardQuery): Promise<LeaderboardEntry[]> {
  return (await globalLeaderboard?.list(query)) ?? [];
}

export function submitLeaderboardScore(params: {
  gameId: GameId;
  score: number;
  medal: Medal;
  difficulty: Difficulty;
  modeLabel: string;
  maxStreak: number;
  playerName?: string;
}): {
  entry: LeaderboardEntry;
  rank: number;
  beatName: string | null;
} {
  const resolvedName = sanitizeName(params.playerName || getPlayerName() || "Skater");
  const entry: LeaderboardEntry = {
    id: `p-${params.gameId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    gameId: params.gameId,
    playerName: resolvedName,
    score: Math.max(0, Math.round(params.score)),
    medal: params.medal,
    difficulty: params.difficulty,
    modeLabel: params.modeLabel,
    maxStreak: Math.max(0, Math.floor(params.maxStreak)),
    createdAt: new Date().toISOString(),
    source: "player",
  };

  saveLocalLeaderboard([...getLocalLeaderboard(), entry]);

  // Where this run lands among everyone else, even when it is not the player's best.
  const others = getGameLeaderboard(params.gameId, [], { remoteEntries: othersRuns });
  const ahead = others.filter((row) => row.entry.score > entry.score).length;
  const rank = ahead + 1;
  const beatName = others[ahead]?.entry.playerName ?? null;

  return { entry, rank, beatName };
}

export function updateLeaderboardEntryName(entryId: string, newName: string): string {
  const prevName = getPlayerName();
  const sanitized = sanitizeName(newName);
  setPlayerName(sanitized);
  const current = getLocalLeaderboard();
  const updated = current.map((e) => {
    if (e.id === entryId) {
      return { ...e, playerName: sanitized };
    }
    if (
      e.source === "player" &&
      (e.playerName === "Skater" || (prevName && e.playerName === prevName))
    ) {
      return { ...e, playerName: sanitized };
    }
    return e;
  });
  saveLocalLeaderboard(updated);
  return sanitized;
}

export function renameLocalPlayerEntries(newName: string): string {
  const prevName = getPlayerName();
  const sanitized = sanitizeName(newName);
  setPlayerName(sanitized);
  const current = getLocalLeaderboard();
  let changed = false;
  const updated = current.map((e) => {
    if (
      e.source === "player" &&
      (e.playerName === "Skater" || (prevName && e.playerName === prevName))
    ) {
      changed = true;
      return { ...e, playerName: sanitized };
    }
    return e;
  });
  if (changed) saveLocalLeaderboard(updated);
  return sanitized;
}

export function clearLocalLeaderboard() {
  saveLocalLeaderboard([]);
}
