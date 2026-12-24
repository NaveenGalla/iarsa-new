import { useEffect, useSyncExternalStore } from "react";
import { playerApi } from "@/modules/arcade/client";
import { boardRuns, type LeaderboardEntry } from "@/modules/arcade/domain/leaderboard";
import { createCode, normalizeCode, type SavedPlayer } from "@/modules/arcade/domain/player";
import {
  clearLocalLeaderboard,
  getLocalLeaderboard,
  refreshOthersRuns,
  saveLocalLeaderboard,
  subscribeLocalLeaderboard,
} from "./leaderboard";
import { resetDailyGoals } from "./goals";
import { mergeProfiles } from "./merge";
import {
  getArcadeProfile,
  resetArcadeProfile,
  sanitizeProfile,
  saveProfile,
  subscribeProfile,
} from "./storage";
import type { ArcadeProfile } from "./types";

const PLAYER_KEY = "iarsa_arcade_player_v1";
const SYNC_DELAY_MS = 1500;
const RETRY_DELAY_MS = 60_000;
/** What the server calls a player who has not picked a name. */
const UNNAMED = "Skater";

export interface PlayerIdentity {
  /** The recovery code. Whoever holds it is this player. */
  code: string;
  /** The public id. Empty until the first save reaches the server. */
  id: string;
  revision: number;
  /** The name at the last save, to tell which side changed it. */
  name: string;
  /** The code of a player folded into this one, until the server has removed it. */
  retiring?: string;
}

let cachedRaw: string | null = null;
let cachedIdentity: PlayerIdentity | null = null;
let lastSaved = "";
let running: Promise<boolean> | null = null;
const listeners = new Set<() => void>();

function parseIdentity(raw: string | null): PlayerIdentity | null {
  try {
    const { code, id, revision, name, retiring } = JSON.parse(raw ?? "{}") as Partial<PlayerIdentity>;
    if (typeof code !== "string" || normalizeCode(code) !== code) return null;
    return {
      code,
      id: typeof id === "string" ? id : "",
      revision: Number.isSafeInteger(revision) ? Number(revision) : 0,
      name: typeof name === "string" ? name : "",
      ...(typeof retiring === "string" ? { retiring } : {}),
    };
  } catch {
    return null;
  }
}

function getIdentity(): PlayerIdentity | null {
  try {
    const raw = window.localStorage.getItem(PLAYER_KEY);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedIdentity = parseIdentity(raw);
    }
    return cachedIdentity;
  } catch {
    return null;
  }
}

/** False when the browser will not store it. Without storage every visit would be a new player. */
function setIdentity(identity: PlayerIdentity | null): boolean {
  try {
    if (identity) window.localStorage.setItem(PLAYER_KEY, JSON.stringify(identity));
    else window.localStorage.removeItem(PLAYER_KEY);
  } catch {
    return false;
  }
  listeners.forEach((listener) => listener());
  return true;
}

function subscribe(listener: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === PLAYER_KEY) listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function usePlayerIdentity(): PlayerIdentity | null {
  return useSyncExternalStore(subscribe, getIdentity, () => null);
}

const savedName = (player: SavedPlayer) => (player.name === UNNAMED ? "" : player.name);

function savedProfile(player: SavedPlayer): ArcadeProfile {
  return {
    ...sanitizeProfile(player.progress),
    muted: getArcadeProfile().muted,
    playerName: savedName(player),
  };
}

const ownRuns = (player: SavedPlayer): LeaderboardEntry[] =>
  player.scores.map((run) => ({ ...run, source: "player" }));

function addSavedRuns(player: SavedPlayer) {
  const local = getLocalLeaderboard();
  const added = ownRuns(player).filter(
    (run) =>
      !local.some(
        (own) =>
          own.gameId === run.gameId && own.score === run.score && own.createdAt === run.createdAt,
      ),
  );
  if (added.length) saveLocalLeaderboard([...local, ...added]);
}

async function runSync(): Promise<boolean> {
  if (!playerApi) return false;
  let identity = getIdentity();
  if (!identity) {
    if (getArcadeProfile().totalRuns === 0) return true;
    identity = { code: createCode(), id: "", revision: 0, name: "" };
    if (!setIdentity(identity)) return false;
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    const profile = getArcadeProfile();
    const { playerName } = profile;
    // The name has its own field, and sound is a choice for each device.
    const progress = { ...profile, playerName: undefined, muted: undefined };
    const content = {
      name: playerName || UNNAMED,
      progress,
      scores: boardRuns(getLocalLeaderboard()).filter((run) => run.score > 0),
    };
    const snapshot = JSON.stringify([identity.code, content]);
    if (snapshot === lastSaved) return true;

    const result = await playerApi.save(identity.code, { ...content, revision: identity.revision });
    // The player may have been switched or reset while the request was out.
    if (getIdentity()?.code !== identity.code) return false;

    if (result.status === "saved") {
      identity = { ...identity, id: result.id, revision: result.revision, name: playerName };
      setIdentity(identity);
      // Only now is it safe to drop the player that was folded in. A failure is retried later.
      if (identity.retiring) {
        if (!(await playerApi.remove(identity.retiring))) return false;
        if (getIdentity()?.code !== identity.code) return false;
        setIdentity({ ...identity, retiring: undefined });
      }
      lastSaved = snapshot;
      return true;
    }
    if (result.status !== "conflict") return false;

    const { player } = result;
    if (!player) {
      identity = { ...identity, id: "", revision: 0 };
      continue;
    }
    const local = getArcadeProfile();
    const renamedHere = local.playerName !== "" && local.playerName !== identity.name;
    const name = renamedHere ? local.playerName : savedName(player);
    saveProfile({ ...mergeProfiles(local, savedProfile(player)), playerName: name });
    addSavedRuns(player);
    identity = { ...identity, id: player.id, revision: player.revision };
    setIdentity(identity);
  }
  return false;
}

/** Saves this device's progress and brings in anything newer. False if it could not. */
export function syncPlayer(): Promise<boolean> {
  if (running) return running.then(syncPlayer);
  running = runSync().finally(() => {
    running = null;
  });
  return running;
}

/** Keeps the server copy up to date while the arcade is open. */
export function useArcadeSync() {
  useEffect(() => {
    if (!playerApi) return;
    let timer = 0;
    let stopped = false;
    const schedule = (delay = SYNC_DELAY_MS) => {
      if (stopped) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(async () => {
        if (!(await syncPlayer())) schedule(RETRY_DELAY_MS);
      }, delay);
    };
    const onChange = () => schedule();
    const unsubscribe = [subscribeProfile(onChange), subscribeLocalLeaderboard(onChange)];
    window.addEventListener("online", onChange);
    schedule(0);
    void refreshOthersRuns(getIdentity()?.id);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      unsubscribe.forEach((stop) => stop());
      window.removeEventListener("online", onChange);
      // Leaving the arcade within the delay should not hold the last run back.
      void syncPlayer();
    };
  }, []);
}

export type FindResult =
  | { status: "found"; code: string; player: SavedPlayer }
  | { status: "invalid" | "current" | "missing" | "limited" | "failed" };

export async function findPlayer(input: string): Promise<FindResult> {
  const code = normalizeCode(input);
  if (!code) return { status: "invalid" };
  if (code === getIdentity()?.code) return { status: "current" };
  const result = (await playerApi?.load(code)) ?? { status: "failed" as const };
  return result.status === "found" ? { ...result, code } : result;
}

/**
 * Makes this device play as a found player. "combine" folds this device's own progress in and
 * retires its old player. "replace" saves the old player under its own code first, and returns
 * that code so it can be written down.
 */
export async function switchPlayer(
  { code, player }: { code: string; player: SavedPlayer },
  mode: "combine" | "replace",
): Promise<{ switched: boolean; previousCode?: string }> {
  if (mode === "replace" && !(await syncPlayer())) return { switched: false };

  const previous = getIdentity();
  const saved = savedProfile(player);
  const next = {
    code,
    id: player.id,
    revision: player.revision,
    name: saved.playerName,
    retiring: mode === "combine" ? previous?.code : undefined,
  };
  if (!setIdentity(next)) return { switched: false };
  void refreshOthersRuns(player.id);

  if (mode === "replace") {
    saveProfile(saved);
    saveLocalLeaderboard(ownRuns(player));
    resetDailyGoals();
    return { switched: true, previousCode: previous?.code };
  }

  const local = getArcadeProfile();
  saveProfile({
    ...mergeProfiles(local, saved),
    playerName: saved.playerName || local.playerName,
  });
  addSavedRuns(player);
  await syncPlayer();
  return { switched: true };
}

/** Starts this device over as a new player. The old one stays saved under its code. */
export function startFresh() {
  setIdentity(null);
  resetArcadeProfile();
  clearLocalLeaderboard();
}
