import { medalRank } from "../../modules/arcade/domain/leaderboard.ts";
import type { ArcadeProfile, GameRecord } from "./types";

function mergeRecord(a: GameRecord, b: GameRecord): GameRecord {
  return {
    bestScore: Math.max(a.bestScore, b.bestScore),
    bestMedal: medalRank(b.bestMedal) > medalRank(a.bestMedal) ? b.bestMedal : a.bestMedal,
    bestStreak: Math.max(a.bestStreak, b.bestStreak),
    plays: Math.max(a.plays, b.plays),
    lastPlayedAt: (a.lastPlayedAt ?? "") > (b.lastPlayedAt ?? "") ? a.lastPlayedAt : b.lastPlayedAt,
  };
}

function mergeKeyed<T>(a: Record<string, T>, b: Record<string, T>, merge: (a: T, b: T) => T) {
  const merged = { ...a };
  for (const [key, value] of Object.entries(b)) {
    merged[key] = key in a ? merge(a[key], value) : value;
  }
  return merged;
}

function mergeDailyRecord(a: ArcadeProfile["daily"], b: ArcadeProfile["daily"]) {
  if (!a || !b) return a ?? b;
  if (a.date !== b.date) return a.date > b.date ? a : b;
  return { date: a.date, best: Math.max(a.best, b.best), streak: Math.max(a.streak, b.streak) };
}

/**
 * Keeps the best of one player's progress on two devices. Totals take the larger side instead
 * of adding up, because both sides usually share the same history. Name and sound stay `local`.
 */
export function mergeProfiles(local: ArcadeProfile, saved: ArcadeProfile): ArcadeProfile {
  return {
    records: {
      "0": mergeRecord(local.records["0"], saved.records["0"]),
      "1": mergeRecord(local.records["1"], saved.records["1"]),
    },
    badges: [...new Set([...local.badges, ...saved.badges])],
    muted: local.muted,
    totalRuns: Math.max(local.totalRuns, saved.totalRuns),
    playerName: local.playerName,
    bonusXp: Math.max(local.bonusXp, saved.bonusXp),
    stats: {
      bestAirTricks: Math.max(local.stats.bestAirTricks, saved.stats.bestAirTricks),
      bestEdgeGrazes: Math.max(local.stats.bestEdgeGrazes, saved.stats.bestEdgeGrazes),
      bestPerfectCues: Math.max(local.stats.bestPerfectCues, saved.stats.bestPerfectCues),
      bestFlowAccuracy: Math.max(local.stats.bestFlowAccuracy, saved.stats.bestFlowAccuracy),
      dailySweeps: Math.max(local.stats.dailySweeps, saved.stats.dailySweeps),
    },
    levels: mergeKeyed(local.levels, saved.levels, (a, b) => ({
      stars: a.stars | b.stars,
      bestScore: Math.max(a.bestScore, b.bestScore),
      // 0 means no time yet.
      bestTime: a.bestTime && b.bestTime ? Math.min(a.bestTime, b.bestTime) : a.bestTime || b.bestTime,
      fails: Math.max(a.fails, b.fails),
    })),
    songs: mergeKeyed(local.songs, saved.songs, (a, b) => ({
      stars: a.stars | b.stars,
      bestScore: Math.max(a.bestScore, b.bestScore),
      bestAccuracy: Math.max(a.bestAccuracy, b.bestAccuracy),
      fails: Math.max(a.fails, b.fails),
    })),
    daily: mergeDailyRecord(local.daily, saved.daily),
    retired: {
      record: mergeRecord(local.retired.record, saved.retired.record),
      badges: [...new Set([...local.retired.badges, ...saved.retired.badges])],
    },
  };
}
