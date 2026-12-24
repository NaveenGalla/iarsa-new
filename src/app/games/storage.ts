import { useSyncExternalStore } from "react";
import { computeMedal, medalRank } from "@/modules/arcade/domain/leaderboard";
import { arcadeAudio } from "./audio";
import { evaluateDailyGoals, getNextMedalInfo, resetDailyGoals } from "./goals";
import {
  ACHIEVEMENTS,
  GAMES_CATALOG,
  type Achievement,
  type ArcadeProfile,
  type BadgeId,
  type DailyGoal,
  type GameId,
  type GameRecord,
  type Medal,
  type ProfileStats,
  type RunTelemetry,
} from "./types";
import { mergeDaily, sanitizeDaily, type DailyResult } from "./remix/daily";
import { mergeSong, sanitizeSongs, type SongResult } from "./remix/progress";
import { mergeLevel, sanitizeLevels, type LevelResult } from "./slalom/progress";

const STORAGE_KEY = "iarsa_arcade_v2";
/** Badges from Nationals Free Skate, removed in December 2026. */
const RETIRED_BADGES = ["triple_axel", "edge_wizard"];

function emptyRecord(): GameRecord {
  return {
    bestScore: 0,
    bestMedal: "none",
    bestStreak: 0,
    plays: 0,
    lastPlayedAt: null,
  };
}

function emptyStats(): ProfileStats {
  return {
    bestAirTricks: 0,
    bestEdgeGrazes: 0,
    bestPerfectCues: 0,
    bestFlowAccuracy: 0,
    dailySweeps: 0,
  };
}

function createDefaultProfile(): ArcadeProfile {
  return {
    records: {
      "0": emptyRecord(),
      "1": emptyRecord(),
    },
    badges: [],
    muted: false,
    totalRuns: 0,
    playerName: "",
    bonusXp: 0,
    stats: emptyStats(),
    levels: {},
    songs: {},
    daily: null,
    retired: { record: emptyRecord(), badges: [] },
  };
}

const SERVER_SNAPSHOT: ArcadeProfile = createDefaultProfile();

let cachedRaw: string | null | undefined = undefined;
let cachedProfile: ArcadeProfile = SERVER_SNAPSHOT;
const listeners = new Set<() => void>();

export function computeGrade(
  medal: Medal,
  score: number,
  bronze: number,
): "S" | "A" | "B" | "C" {
  if (medal === "crown" || medal === "gold") return "S";
  if (medal === "silver") return "A";
  if (medal === "bronze" || score >= bronze * 0.55) return "B";
  return "C";
}

function sanitizeRecord(raw: unknown): GameRecord {
  if (!raw || typeof raw !== "object") return emptyRecord();
  const obj = raw as Record<string, unknown>;
  const medal: Medal =
    obj.bestMedal === "crown" ||
    obj.bestMedal === "gold" ||
    obj.bestMedal === "silver" ||
    obj.bestMedal === "bronze"
      ? obj.bestMedal
      : "none";
  return {
    bestScore:
      typeof obj.bestScore === "number" && obj.bestScore > 0
        ? Math.floor(obj.bestScore)
        : 0,
    bestMedal: medal,
    bestStreak:
      typeof obj.bestStreak === "number" && obj.bestStreak > 0
        ? Math.floor(obj.bestStreak)
        : 0,
    plays:
      typeof obj.plays === "number" && obj.plays > 0
        ? Math.floor(obj.plays)
        : 0,
    lastPlayedAt:
      typeof obj.lastPlayedAt === "string" ? obj.lastPlayedAt : null,
  };
}

function sanitizeStats(raw: unknown): ProfileStats {
  const base = emptyStats();
  if (!raw || typeof raw !== "object") return base;
  const obj = raw as Record<string, unknown>;
  return {
    bestAirTricks:
      typeof obj.bestAirTricks === "number" && obj.bestAirTricks > 0
        ? Math.floor(obj.bestAirTricks)
        : 0,
    bestEdgeGrazes:
      typeof obj.bestEdgeGrazes === "number" && obj.bestEdgeGrazes > 0
        ? Math.floor(obj.bestEdgeGrazes)
        : 0,
    bestPerfectCues:
      typeof obj.bestPerfectCues === "number" && obj.bestPerfectCues > 0
        ? Math.floor(obj.bestPerfectCues)
        : 0,
    bestFlowAccuracy:
      typeof obj.bestFlowAccuracy === "number" && obj.bestFlowAccuracy > 0
        ? Math.min(100, Math.floor(obj.bestFlowAccuracy))
        : 0,
    dailySweeps:
      typeof obj.dailySweeps === "number" && obj.dailySweeps > 0
        ? Math.floor(obj.dailySweeps)
        : 0,
  };
}

function sanitizeRetired(raw: unknown): ArcadeProfile["retired"] {
  const { record, badges } = (raw ?? {}) as { record?: unknown; badges?: unknown };
  return {
    record: sanitizeRecord(record),
    badges: RETIRED_BADGES.filter((id) => Array.isArray(badges) && badges.includes(id)),
  };
}

function recordPoints(record: GameRecord): number {
  return medalRank(record.bestMedal) * 250 + Math.min(300, Math.floor(record.bestScore / 20));
}

/** Keeps only the valid parts of a stored or downloaded profile. */
export function sanitizeProfile(parsed: Record<string, unknown>): ArcadeProfile {
  const recObj =
    parsed.records && typeof parsed.records === "object"
      ? (parsed.records as Record<string, unknown>)
      : {};
  const validBadgeIds = new Set<string>(ACHIEVEMENTS.map((a) => a.id));
  const badges = Array.isArray(parsed.badges)
    ? Array.from(
        new Set(
          parsed.badges.filter(
            (b): b is BadgeId => typeof b === "string" && validBadgeIds.has(b),
          ),
        ),
      )
    : [];
  return {
    records: {
      "0": sanitizeRecord(recObj["0"]),
      "1": sanitizeRecord(recObj["1"]),
    },
    badges,
    muted: Boolean(parsed.muted),
    totalRuns:
      typeof parsed.totalRuns === "number" && parsed.totalRuns > 0
        ? Math.floor(parsed.totalRuns)
        : 0,
    playerName:
      typeof parsed.playerName === "string"
        ? parsed.playerName.trim().slice(0, 20)
        : "",
    bonusXp:
      typeof parsed.bonusXp === "number" && parsed.bonusXp > 0
        ? Math.floor(parsed.bonusXp)
        : 0,
    stats: sanitizeStats(parsed.stats),
    levels: sanitizeLevels(parsed.levels),
    songs: sanitizeSongs(parsed.songs),
    daily: sanitizeDaily(parsed.daily),
    // Older saves still hold Free Skate, game "2", among the other games.
    retired: sanitizeRetired(parsed.retired ?? { record: recObj["2"], badges: parsed.badges }),
  };
}

function parseProfile(raw: string | null): ArcadeProfile {
  if (!raw) return SERVER_SNAPSHOT;
  try {
    const profile = sanitizeProfile(JSON.parse(raw) as Record<string, unknown>);
    arcadeAudio.setMuted(profile.muted);
    return profile;
  } catch {
    return SERVER_SNAPSHOT;
  }
}

export function getArcadeProfile(): ArcadeProfile {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return cachedProfile;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedProfile = parseProfile(raw);
  }
  return cachedProfile;
}

function getServerSnapshot(): ArcadeProfile {
  return SERVER_SNAPSHOT;
}

export function subscribeProfile(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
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

export function saveProfile(next: ArcadeProfile) {
  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedProfile = next;
  arcadeAudio.setMuted(next.muted);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota errors in private browsing.
    }
  }
  listeners.forEach((fn) => fn());
}

export function useArcadeProfile(): ArcadeProfile {
  return useSyncExternalStore(subscribeProfile, getArcadeProfile, getServerSnapshot);
}

export function setMuted(muted: boolean) {
  const current = getArcadeProfile();
  if (current.muted === muted) {
    arcadeAudio.setMuted(muted);
    return;
  }
  saveProfile({ ...current, muted });
}

export function toggleMuted(): boolean {
  const current = getArcadeProfile();
  const nextMuted = !current.muted;
  saveProfile({ ...current, muted: nextMuted });
  return nextMuted;
}

export function getPlayerName(): string {
  return getArcadeProfile().playerName;
}

export function setPlayerName(name: string): string {
  const sanitized = name.trim().slice(0, 20);
  const current = getArcadeProfile();
  if (current.playerName === sanitized) return sanitized;
  saveProfile({ ...current, playerName: sanitized });
  return sanitized;
}

export function resetArcadeProfile() {
  const fresh = createDefaultProfile();
  saveProfile(fresh);
  resetDailyGoals();
}

export function recordRun(
  gameId: GameId,
  payload: {
    score: number;
    medal?: Medal;
    maxStreak?: number;
    extraBadges?: BadgeId[];
    telemetry?: RunTelemetry;
    level?: LevelResult & { id: string };
    song?: SongResult & { id: string };
    daily?: DailyResult;
  },
): {
  isNewBest: boolean;
  newBadges: Achievement[];
  finalMedal: Medal;
  completedGoals: DailyGoal[];
  xpEarned: number;
  nextMedalTarget: {
    medal: Medal;
    threshold: number;
    remaining: number;
  } | null;
} {
  const current = getArcadeProfile();
  const prevRec = current.records[gameId];
  const score = Math.max(0, Math.round(payload.score));
  const computed = payload.medal ?? computeMedal(gameId, score);
  const isNewBest = score > prevRec.bestScore && score > 0;
  const maxStreak = payload.maxStreak ?? 0;
  const telemetry = payload.telemetry;

  const bestMedal =
    medalRank(computed) > medalRank(prevRec.bestMedal)
      ? computed
      : prevRec.bestMedal;

  const nextRecords: Record<GameId, GameRecord> = {
    ...current.records,
    [gameId]: {
      bestScore: Math.max(prevRec.bestScore, score),
      bestMedal,
      bestStreak: Math.max(prevRec.bestStreak, maxStreak),
      plays: prevRec.plays + 1,
      lastPlayedAt: new Date().toISOString(),
    },
  };

  // Update lifetime telemetry stats
  const prevStats = current.stats ?? emptyStats();
  const nextStats: ProfileStats = {
    bestAirTricks: Math.max(prevStats.bestAirTricks, telemetry?.airTricks ?? 0),
    bestEdgeGrazes: Math.max(prevStats.bestEdgeGrazes, telemetry?.edgeGrazes ?? 0),
    bestPerfectCues: Math.max(
      prevStats.bestPerfectCues,
      telemetry?.perfectCues ?? 0,
    ),
    bestFlowAccuracy:
      gameId === "0" && telemetry?.mode === 0 && telemetry.accuracy !== undefined
        ? Math.max(prevStats.bestFlowAccuracy, telemetry.accuracy)
        : prevStats.bestFlowAccuracy,
    dailySweeps: prevStats.dailySweeps,
  };

  // Evaluate daily goals
  const dailyResult = evaluateDailyGoals(
    gameId,
    score,
    computed,
    maxStreak,
    telemetry,
  );
  if (dailyResult.sweepJustCompleted) {
    nextStats.dailySweeps += 1;
  }

  const earnedSet = new Set<BadgeId>(current.badges);
  const candidateBadges: BadgeId[] = [
    "first_skate",
    ...(payload.extraBadges ?? []),
  ];

  if (maxStreak >= 15) candidateBadges.push("streak_legend");
  if (
    gameId === "0" &&
    telemetry?.mode === 0 &&
    (telemetry.accuracy ?? 0) >= 90
  ) {
    candidateBadges.push("beat_master");
  }
  if (gameId === "1" && (telemetry?.edgeGrazes ?? 0) >= 5) {
    candidateBadges.push("edge_grazer");
  }
  if (dailyResult.sweepJustCompleted) {
    candidateBadges.push("daily_sweeper");
  }

  const allPlayed = GAMES_CATALOG.every((g) => nextRecords[g.id].plays > 0);
  if (allPlayed) candidateBadges.push("all_rounder");

  const goldCount = GAMES_CATALOG.filter(
    (g) => medalRank(nextRecords[g.id].bestMedal) >= 3,
  ).length;
  if (goldCount === GAMES_CATALOG.length) candidateBadges.push("gold_collector");

  const newlyUnlocked: Achievement[] = [];
  for (const id of candidateBadges) {
    if (!earnedSet.has(id)) {
      earnedSet.add(id);
      const found = ACHIEVEMENTS.find((a) => a.id === id);
      if (found) newlyUnlocked.push(found);
    }
  }

  saveProfile({
    ...current,
    records: nextRecords,
    badges: Array.from(earnedSet),
    totalRuns: current.totalRuns + 1,
    bonusXp: (current.bonusXp ?? 0) + dailyResult.xpEarned,
    stats: nextStats,
    levels: payload.level
      ? {
          ...current.levels,
          [payload.level.id]: mergeLevel(current.levels[payload.level.id], payload.level),
        }
      : current.levels,
    songs: payload.song
      ? {
          ...current.songs,
          [payload.song.id]: mergeSong(current.songs[payload.song.id], payload.song),
        }
      : current.songs,
    daily: payload.daily ? mergeDaily(current.daily, payload.daily) : current.daily,
  });

  if (newlyUnlocked.length > 0) {
    arcadeAudio.playBadgeUnlock();
  }

  const medalInfo = getNextMedalInfo(gameId, score);
  const nextMedalTarget = medalInfo.nextMedal
    ? {
        medal: medalInfo.nextMedal,
        threshold: medalInfo.nextThreshold,
        remaining: medalInfo.remaining,
      }
    : null;

  return {
    isNewBest,
    newBadges: newlyUnlocked,
    finalMedal: computed,
    completedGoals: dailyResult.newlyCompleted,
    xpEarned: dailyResult.xpEarned,
    nextMedalTarget,
  };
}

export function getSkaterRank(profile: ArcadeProfile): {
  title: string;
  tier: number;
  points: number;
  nextTarget: number;
  progress: number;
  medalsCount: number;
} {
  const { retired } = profile;
  let points = (profile.bonusXp ?? 0) + recordPoints(retired.record);
  let medalsCount = 0;
  for (const game of GAMES_CATALOG) {
    const rec = profile.records[game.id];
    if (rec.bestMedal !== "none") medalsCount++;
    points += recordPoints(rec);
  }
  points += (profile.badges.length + retired.badges.length) * 100;

  const tiers = [
    { min: 0, title: "Rink Rookie" },
    { min: 350, title: "Park Regular" },
    { min: 900, title: "District Contender" },
    { min: 1650, title: "State Medalist" },
    { min: 2500, title: "National Champion" },
    { min: 3500, title: "IARSA Legend" },
  ];

  let tierIdx = 0;
  for (let i = tiers.length - 1; i >= 0; i--) {
    if (points >= tiers[i].min) {
      tierIdx = i;
      break;
    }
  }

  const currentFloor = tiers[tierIdx].min;
  const nextTarget = tiers[tierIdx + 1]?.min ?? tiers[tierIdx].min;
  const progress =
    nextTarget > currentFloor
      ? Math.min(1, (points - currentFloor) / (nextTarget - currentFloor))
      : 1;

  return {
    title: tiers[tierIdx].title,
    tier: tierIdx + 1,
    points,
    nextTarget,
    progress,
    medalsCount,
  };
}
