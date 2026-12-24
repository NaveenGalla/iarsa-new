import { parseScore, sanitizeName, type LeaderboardEntry } from "./leaderboard.ts";

/** Everything the server keeps for one anonymous player. */
export interface SavedPlayer {
  /** Public. Shown with shared scores. */
  id: string;
  name: string;
  /** Goes up with every save, so one device cannot overwrite another's. */
  revision: number;
  progress: Record<string, unknown>;
  scores: LeaderboardEntry[];
}

export interface PlayerSave {
  name: string;
  /** The revision this save builds on. 0 creates the player. */
  revision: number;
  progress: Record<string, unknown>;
  scores: LeaderboardEntry[];
}

export interface PlayerRepository {
  load(codeHash: string): Promise<SavedPlayer | null>;
  /** Null when the player has moved on from `save.revision`. */
  save(codeHash: string, save: PlayerSave): Promise<{ id: string; revision: number } | null>;
  remove(codeHash: string): Promise<void>;
}

export type PlayerStatus = "shown" | "nameless" | "hidden";

export interface ModeratedPlayer {
  id: string;
  /** The real name, even when the boards do not show it. */
  name: string;
  status: PlayerStatus;
  updatedAt: string;
  remixBest: number;
  slalomBest: number;
}

export interface ModerationRepository {
  /** Top players whose name contains `search`. */
  list(search: string): Promise<ModeratedPlayer[]>;
  /** False when there is no such player. */
  setStatus(id: string, status: PlayerStatus): Promise<boolean>;
}

export function isPlayerStatus(value: unknown): value is PlayerStatus {
  return value === "shown" || value === "nameless" || value === "hidden";
}

export const MAX_SAVE_BYTES = 64 * 1024;
const MAX_SCORES = 12;

/** No I, L, O or U, which are easy to misread. 20 characters hold 100 random bits. */
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const CODE_LENGTH = 20;
const PREFIX = "SKATE";

export function createCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  return Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join("");
}

export function formatCode(code: string): string {
  return [PREFIX, ...(code.match(/.{4}/g) ?? [])].join("-");
}

/** Accepts a code however it was typed. Null when it cannot be one. */
export function normalizeCode(input: string): string | null {
  let code = input.slice(0, 100).toUpperCase().replace(/[^0-9A-Z]/g, "");
  if (code.length === PREFIX.length + CODE_LENGTH && code.startsWith(PREFIX)) {
    code = code.slice(PREFIX.length);
  }
  code = code.replace(/[IL]/g, "1").replace(/O/g, "0");
  return code.length === CODE_LENGTH && [...code].every((char) => ALPHABET.includes(char))
    ? code
    : null;
}

export function parsePlayerSave(raw: unknown): PlayerSave | null {
  if (!raw || typeof raw !== "object") return null;
  const { name, revision, progress, scores } = raw as Record<string, unknown>;
  if (
    typeof name !== "string" ||
    typeof revision !== "number" || !Number.isSafeInteger(revision) || revision < 0 ||
    !progress || typeof progress !== "object" || Array.isArray(progress) ||
    !Array.isArray(scores) || scores.length > MAX_SCORES
  ) {
    return null;
  }
  return {
    name: sanitizeName(name),
    revision,
    progress: progress as Record<string, unknown>,
    // A bad run is left out on its own, so it cannot stop the rest of a player's progress saving.
    scores: scores.flatMap((score) => parseScore(score) ?? []),
  };
}
