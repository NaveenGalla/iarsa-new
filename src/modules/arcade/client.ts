import { basePath } from "@/shared/site-url";
import { sanitizeEntry, type LeaderboardEntry, type LeaderboardRepository } from "./domain/leaderboard";
import type { ModeratedPlayer, PlayerSave, PlayerStatus, SavedPlayer } from "./domain/player";

const api = `${basePath}/api/arcade`;
const enabled = process.env.NEXT_PUBLIC_ARCADE_LEADERBOARD === "1";

function readEntries(data: unknown): LeaderboardEntry[] {
  if (!Array.isArray(data)) return [];
  return data.flatMap((item: unknown) => sanitizeEntry(item) ?? []);
}

export const globalLeaderboard: LeaderboardRepository | null = enabled
  ? {
      async list({ gameId, difficulty, period }) {
        const params = new URLSearchParams({ period });
        if (gameId) params.set("game", gameId);
        if (difficulty) params.set("difficulty", difficulty);
        try {
          const response = await fetch(`${api}/leaderboard?${params}`);
          return response.ok ? readEntries(await response.json()) : [];
        } catch {
          return [];
        }
      },
    }
  : null;

export type LoadResult =
  | { status: "found"; player: SavedPlayer }
  | { status: "missing" | "limited" | "failed" };

export type SaveResult =
  | { status: "saved"; id: string; revision: number }
  /** Another device saved first. `player` is null if the player no longer exists. */
  | { status: "conflict"; player: SavedPlayer | null }
  | { status: "limited" | "failed" };

const readPlayer = (player: SavedPlayer): SavedPlayer => ({
  ...player,
  scores: readEntries(player.scores),
});

/** Null when this build has no Worker behind it, such as a plain static host. */
export const playerApi = enabled
  ? {
      async load(code: string): Promise<LoadResult> {
        try {
          const response = await fetch(`${api}/player`, {
            headers: { Authorization: `Bearer ${code}` },
          });
          if (response.status === 404) return { status: "missing" };
          if (response.status === 429) return { status: "limited" };
          if (!response.ok) return { status: "failed" };
          return { status: "found", player: readPlayer(await response.json()) };
        } catch {
          return { status: "failed" };
        }
      },

      async save(code: string, save: PlayerSave): Promise<SaveResult> {
        try {
          const response = await fetch(`${api}/player`, {
            method: "PUT",
            headers: { Authorization: `Bearer ${code}`, "Content-Type": "application/json" },
            body: JSON.stringify(save),
          });
          if (response.status === 429) return { status: "limited" };
          if (response.status === 409) {
            const { player } = (await response.json()) as { player: SavedPlayer | null };
            return { status: "conflict", player: player && readPlayer(player) };
          }
          if (!response.ok) return { status: "failed" };
          return { status: "saved", ...((await response.json()) as { id: string; revision: number }) };
        } catch {
          return { status: "failed" };
        }
      },

      async remove(code: string): Promise<boolean> {
        try {
          const response = await fetch(`${api}/player`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${code}` },
          });
          return response.ok;
        } catch {
          return false;
        }
      },
    }
  : null;

type ModerationProblem = "denied" | "off" | "limited" | "failed";

async function moderate(key: string, query: string, init?: RequestInit) {
  try {
    const response = await fetch(`${api}/moderation${query}`, {
      ...init,
      headers: { ...init?.headers, Authorization: `Bearer ${key}` },
    });
    const problems: Record<number, ModerationProblem> = { 401: "denied", 429: "limited", 501: "off" };
    return response.ok ? response : (problems[response.status] ?? "failed");
  } catch {
    // Also covers a key with characters a header cannot carry.
    return "failed";
  }
}

export const moderationApi = enabled
  ? {
      async list(
        key: string,
        search: string,
      ): Promise<{ status: "ok"; players: ModeratedPlayer[] } | { status: ModerationProblem }> {
        const result = await moderate(key, `?${new URLSearchParams({ name: search })}`);
        if (typeof result === "string") return { status: result };
        return { status: "ok", players: (await result.json()) as ModeratedPlayer[] };
      },

      async setStatus(key: string, id: string, status: PlayerStatus): Promise<"ok" | ModerationProblem> {
        const result = await moderate(key, "", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, status }),
        });
        return typeof result === "string" ? result : "ok";
      },
    }
  : null;
