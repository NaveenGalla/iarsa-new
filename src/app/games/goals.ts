import { useSyncExternalStore } from "react";
import {
  GAMES_CATALOG,
  getGameMeta,
  type Achievement,
  type ArcadeProfile,
  type DailyGoal,
  type GameId,
  type Medal,
  type RunTelemetry,
} from "./types";

const DAILY_STORAGE_KEY = "iarsa_arcade_daily_v1";
export const DAILY_SWEEP_BONUS_XP = 300;

interface DailyGoalTemplate {
  id: string;
  title: string;
  description: string;
  gameId?: GameId;
  mode?: 0 | 1;
  target: number;
  xpReward: number;
  accent: string;
  kind:
    | "any_runs"
    | "any_medal_silver"
    | "any_streak_10"
    | "rr_score"
    | "rr_perfects"
    | "cd_gates"
    | "cd_air"
    | "cd_graze";
}

const DAILY_GOAL_POOL: DailyGoalTemplate[] = [
  {
    id: "daily_warmup_2",
    title: "Rink Warm-Up",
    description: "Complete 2 runs in any skating game today.",
    target: 2,
    xpReward: 120,
    accent: "#ffbd18",
    kind: "any_runs",
  },
  {
    id: "daily_silver_podium",
    title: "Podium Contender",
    description: "Earn a Silver medal or higher in any discipline.",
    target: 1,
    xpReward: 150,
    accent: "#10b981",
    kind: "any_medal_silver",
  },
  {
    id: "daily_streak_10",
    title: "Flow State 10×",
    description: "Hit a 10× streak in any arcade game.",
    target: 10,
    xpReward: 150,
    accent: "#0ea5a0",
    kind: "any_streak_10",
  },
  {
    id: "daily_rr_1600",
    title: "Spotlight Encore",
    description: "Score 1,600+ points in Routine Remix.",
    gameId: "0",
    target: 1600,
    xpReward: 150,
    accent: "#f43f5e",
    kind: "rr_score",
  },
  {
    id: "daily_rr_perfects",
    title: "On-Beat Footwork",
    description: "Land 8 Perfect cues in one Routine Remix run.",
    gameId: "0",
    target: 8,
    xpReward: 140,
    accent: "#fb7185",
    kind: "rr_perfects",
  },
  {
    id: "daily_cd_25",
    title: "Cone Weaver",
    description: "Clear 25 gates in Shivaji Park Slalom 3D today.",
    gameId: "1",
    target: 25,
    xpReward: 150,
    accent: "#0ea5a0",
    kind: "cd_gates",
  },
  {
    id: "daily_cd_air",
    title: "Hurdle Hopper",
    description: "Land 3 Air Tricks over hurdles in Slalom 3D today.",
    gameId: "1",
    target: 3,
    xpReward: 140,
    accent: "#14b8a6",
    kind: "cd_air",
  },
  {
    id: "daily_cd_graze",
    title: "Close Carve",
    description: "Trigger 4 Edge Grazes past cones in Slalom 3D today.",
    gameId: "1",
    target: 4,
    xpReward: 150,
    accent: "#06b6d4",
    kind: "cd_graze",
  },
];

export interface DailyGoalsState {
  dateKey: string;
  goals: DailyGoal[];
  sweepClaimed: boolean;
  sweepBonusXp: number;
}

function getLocalDateKey(): string {
  if (typeof window === "undefined") return "2026-01-01";
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function hashDate(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function selectTemplatesForDate(dateKey: string): DailyGoalTemplate[] {
  const seed = hashDate(dateKey);
  const crossPool = DAILY_GOAL_POOL.filter((g) => !g.gameId);
  const gamePool = DAILY_GOAL_POOL.filter((g) => Boolean(g.gameId));

  const first = crossPool[seed % crossPool.length];
  const picked: DailyGoalTemplate[] = [first];
  const usedGames = new Set<GameId>();

  const len = gamePool.length;
  let cursor = (seed >>> 3) % len;
  let attempts = 0;
  while (picked.length < 3 && attempts < len * 2) {
    const idx = ((cursor % len) + len) % len;
    const cand = gamePool[idx];
    if (cand && cand.gameId && !usedGames.has(cand.gameId)) {
      picked.push(cand);
      usedGames.add(cand.gameId);
    }
    cursor += 4;
    attempts += 1;
  }

  return picked;
}

function createDailyState(dateKey: string): DailyGoalsState {
  const templates = selectTemplatesForDate(dateKey);
  return {
    dateKey,
    goals: templates.map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      gameId: t.gameId,
      mode: t.mode,
      progress: 0,
      target: t.target,
      completed: false,
      xpReward: t.xpReward,
      accent: t.accent,
    })),
    sweepClaimed: false,
    sweepBonusXp: DAILY_SWEEP_BONUS_XP,
  };
}

const SERVER_SNAPSHOT: DailyGoalsState = createDailyState("2026-01-01");
let cachedRaw: string | null | undefined = undefined;
let cachedDateKey = "";
let cachedState: DailyGoalsState = SERVER_SNAPSHOT;
const listeners = new Set<() => void>();

function parseDailyState(raw: string | null, todayKey: string): DailyGoalsState {
  if (!raw) return createDailyState(todayKey);
  try {
    const parsed = JSON.parse(raw) as Partial<DailyGoalsState>;
    if (parsed.dateKey !== todayKey || !Array.isArray(parsed.goals)) {
      return createDailyState(todayKey);
    }
    const base = createDailyState(todayKey);
    const mergedGoals = base.goals.map((tmpl) => {
      const saved = parsed.goals?.find((g) => g && g.id === tmpl.id);
      if (!saved) return tmpl;
      const progress =
        typeof saved.progress === "number" && saved.progress > 0
          ? Math.min(tmpl.target, Math.floor(saved.progress))
          : 0;
      const completed = Boolean(saved.completed) || progress >= tmpl.target;
      return {
        ...tmpl,
        progress: completed ? tmpl.target : progress,
        completed,
      };
    });
    return {
      dateKey: todayKey,
      goals: mergedGoals,
      sweepClaimed: Boolean(parsed.sweepClaimed),
      sweepBonusXp: DAILY_SWEEP_BONUS_XP,
    };
  } catch {
    return createDailyState(todayKey);
  }
}

function getClientSnapshot(): DailyGoalsState {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  const todayKey = getLocalDateKey();
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(DAILY_STORAGE_KEY);
  } catch {
    if (cachedDateKey !== todayKey) {
      cachedDateKey = todayKey;
      cachedState = createDailyState(todayKey);
    }
    return cachedState;
  }
  if (raw !== cachedRaw || cachedDateKey !== todayKey) {
    cachedRaw = raw;
    cachedDateKey = todayKey;
    cachedState = parseDailyState(raw, todayKey);
  }
  return cachedState;
}

function getServerSnapshot(): DailyGoalsState {
  return SERVER_SNAPSHOT;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === DAILY_STORAGE_KEY) {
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

function saveDailyState(next: DailyGoalsState) {
  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedDateKey = next.dateKey;
  cachedState = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(DAILY_STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota issues.
    }
  }
  listeners.forEach((fn) => fn());
}

export function useDailyGoals(): DailyGoalsState {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
}

export function resetDailyGoals() {
  const fresh = createDailyState(getLocalDateKey());
  saveDailyState(fresh);
}

function medalValue(medal: Medal): number {
  switch (medal) {
    case "crown":
      return 4;
    case "gold":
      return 3;
    case "silver":
      return 2;
    case "bronze":
      return 1;
    default:
      return 0;
  }
}

export function evaluateDailyGoals(
  gameId: GameId,
  score: number,
  medal: Medal,
  maxStreak: number,
  telemetry?: RunTelemetry,
): {
  newlyCompleted: DailyGoal[];
  sweepJustCompleted: boolean;
  xpEarned: number;
} {
  const current = getClientSnapshot();
  const newlyCompleted: DailyGoal[] = [];
  let xpEarned = 0;

  const updatedGoals = current.goals.map((goal) => {
    if (goal.completed) return goal;
    const tmpl = DAILY_GOAL_POOL.find((t) => t.id === goal.id);
    if (!tmpl) return goal;

    let nextProgress = goal.progress;
    switch (tmpl.kind) {
      case "any_runs":
        nextProgress += 1;
        break;
      case "any_medal_silver":
        if (medalValue(medal) >= 2) nextProgress = 1;
        break;
      case "any_streak_10":
        nextProgress = Math.max(nextProgress, maxStreak);
        break;
      case "rr_score":
        if (gameId === "0") nextProgress = Math.max(nextProgress, score);
        break;
      case "rr_perfects":
        if (gameId === "0" && telemetry?.perfectCues !== undefined) {
          nextProgress = Math.max(nextProgress, telemetry.perfectCues);
        }
        break;
      case "cd_gates":
        if (gameId === "1" && telemetry?.gatesCleared !== undefined) {
          nextProgress += Math.max(0, telemetry.gatesCleared);
        }
        break;
      case "cd_air":
        if (gameId === "1" && telemetry?.airTricks !== undefined) {
          nextProgress += Math.max(0, telemetry.airTricks);
        }
        break;
      case "cd_graze":
        if (gameId === "1" && telemetry?.edgeGrazes !== undefined) {
          nextProgress += Math.max(0, telemetry.edgeGrazes);
        }
        break;
    }

    const clamped = Math.min(goal.target, nextProgress);
    const completed = clamped >= goal.target;
    const nextGoal: DailyGoal = {
      ...goal,
      progress: clamped,
      completed,
    };

    if (completed && !goal.completed) {
      newlyCompleted.push(nextGoal);
      xpEarned += goal.xpReward;
    }

    return nextGoal;
  });

  const allCompleted = updatedGoals.every((g) => g.completed);
  let sweepJustCompleted = false;
  let sweepClaimed = current.sweepClaimed;

  if (allCompleted && !current.sweepClaimed) {
    sweepJustCompleted = true;
    sweepClaimed = true;
    xpEarned += DAILY_SWEEP_BONUS_XP;
  }

  saveDailyState({
    ...current,
    goals: updatedGoals,
    sweepClaimed,
  });

  return { newlyCompleted, sweepJustCompleted, xpEarned };
}

export function getNextMedalInfo(
  gameId: GameId,
  score: number,
): {
  currentMedal: Medal;
  nextMedal: Medal | null;
  nextThreshold: number;
  remaining: number;
  progressPct: number;
} {
  const t = getGameMeta(gameId).thresholds;
  if (score >= t.crown) {
    return {
      currentMedal: "crown",
      nextMedal: null,
      nextThreshold: t.crown,
      remaining: 0,
      progressPct: 100,
    };
  }
  if (score >= t.gold) {
    const span = t.crown - t.gold;
    return {
      currentMedal: "gold",
      nextMedal: "crown",
      nextThreshold: t.crown,
      remaining: t.crown - score,
      progressPct: Math.min(100, Math.round(((score - t.gold) / span) * 100)),
    };
  }
  if (score >= t.silver) {
    const span = t.gold - t.silver;
    return {
      currentMedal: "silver",
      nextMedal: "gold",
      nextThreshold: t.gold,
      remaining: t.gold - score,
      progressPct: Math.min(100, Math.round(((score - t.silver) / span) * 100)),
    };
  }
  if (score >= t.bronze) {
    const span = t.silver - t.bronze;
    return {
      currentMedal: "bronze",
      nextMedal: "silver",
      nextThreshold: t.silver,
      remaining: t.silver - score,
      progressPct: Math.min(100, Math.round(((score - t.bronze) / span) * 100)),
    };
  }
  return {
    currentMedal: "none",
    nextMedal: "bronze",
    nextThreshold: t.bronze,
    remaining: Math.max(0, t.bronze - score),
    progressPct: Math.min(100, Math.round((score / Math.max(1, t.bronze)) * 100)),
  };
}

export function getAchievementProgress(
  ach: Achievement,
  profile: ArcadeProfile,
): { current: number; target: number; label: string; pct: number } {
  const unlocked = profile.badges.includes(ach.id);
  if (unlocked) {
    return { current: 1, target: 1, label: "Unlocked", pct: 100 };
  }

  const stats = profile.stats;
  switch (ach.id) {
    case "first_skate": {
      const c = Math.min(1, profile.totalRuns);
      return { current: c, target: 1, label: `${c} / 1 run`, pct: c * 100 };
    }
    case "perfect_routine": {
      const plays = profile.records["0"].plays;
      return {
        current: 0,
        target: 1,
        label: plays > 0 ? "Clear 8 rounds" : "0 / 8 rounds",
        pct: 0,
      };
    }
    case "rhythm_fever": {
      const c = Math.min(10, profile.records["0"].bestStreak);
      return { current: c, target: 10, label: `${c} / 10 streak`, pct: Math.round((c / 10) * 100) };
    }
    case "beat_master": {
      const c = Math.min(90, stats?.bestFlowAccuracy ?? 0);
      return { current: c, target: 90, label: `${c}% / 90% acc`, pct: Math.round((c / 90) * 100) };
    }
    case "cone_whisperer": {
      const c = Math.min(12, profile.records["1"].bestStreak);
      return { current: c, target: 12, label: `${c} / 12 streak`, pct: Math.round((c / 12) * 100) };
    }
    case "air_time": {
      const c = Math.min(3, stats?.bestAirTricks ?? 0);
      return { current: c, target: 3, label: `${c} / 3 tricks`, pct: Math.round((c / 3) * 100) };
    }
    case "edge_grazer": {
      const c = Math.min(5, stats?.bestEdgeGrazes ?? 0);
      return { current: c, target: 5, label: `${c} / 5 grazes`, pct: Math.round((c / 5) * 100) };
    }
    case "streak_legend": {
      const bestAll = Math.max(
        profile.records["0"].bestStreak,
        profile.records["1"].bestStreak,
      );
      const c = Math.min(15, bestAll);
      return { current: c, target: 15, label: `${c} / 15 streak`, pct: Math.round((c / 15) * 100) };
    }
    case "daily_sweeper": {
      const c = Math.min(1, stats?.dailySweeps ?? 0);
      return { current: c, target: 1, label: "Sweep 3 Daily Goals", pct: 0 };
    }
    case "all_rounder": {
      const total = GAMES_CATALOG.length;
      const c = GAMES_CATALOG.filter((g) => profile.records[g.id].plays > 0).length;
      return { current: c, target: total, label: `${c} / ${total} games`, pct: Math.round((c / total) * 100) };
    }
    case "gold_collector": {
      const total = GAMES_CATALOG.length;
      const c = GAMES_CATALOG.filter(
        (g) => medalValue(profile.records[g.id].bestMedal) >= 3,
      ).length;
      return { current: c, target: total, label: `${c} / ${total} golds`, pct: Math.round((c / total) * 100) };
    }
  }
}
