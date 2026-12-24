import type { D1Database, RateLimit } from "@cloudflare/workers-types";
import { isDifficulty, isGameId } from "./domain/leaderboard.ts";
import { MAX_SAVE_BYTES, isPlayerStatus, normalizeCode, parsePlayerSave } from "./domain/player.ts";
import { createD1Leaderboard } from "./infrastructure/d1-leaderboard.ts";
import { createD1Moderation } from "./infrastructure/d1-moderation.ts";
import { createD1Players } from "./infrastructure/d1-players.ts";

interface Env {
  ARCADE_DB: D1Database;
  /** All requests, per network. */
  ARCADE_REQUESTS: RateLimit;
  /** Recovery code attempts, per network. */
  ARCADE_CODES: RateLimit;
  /** New players, per network. */
  ARCADE_PLAYERS: RateLimit;
  /** Saves, per player. */
  ARCADE_SAVES: RateLimit;
  /** Secret that unlocks moderation. Moderation is off without one of at least 20 characters. */
  ARCADE_ADMIN_KEY?: string;
}

const MIN_ADMIN_KEY = 20;

const noStore = { "Cache-Control": "no-store" };

function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return Response.json(data, { status, headers: { ...noStore, ...headers } });
}

const tooMany = () => json({ error: "Too many requests" }, 429, { "Retry-After": "60" });
const notAllowed = (allow: string) => json({ error: "Method not allowed" }, 405, { Allow: allow });

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function leaderboard(request: Request, url: URL, env: Env): Promise<Response> {
  if (request.method !== "GET") return notAllowed("GET");
  const game = url.searchParams.get("game") ?? undefined;
  const difficulty = url.searchParams.get("difficulty") ?? undefined;
  const period = url.searchParams.get("period") ?? "all";
  if (game !== undefined && !isGameId(game)) return json({ error: "Unknown game" }, 400);
  if (difficulty !== undefined && !isDifficulty(difficulty)) {
    return json({ error: "Unknown difficulty" }, 400);
  }
  if (period !== "all" && period !== "month") return json({ error: "Unknown period" }, 400);
  return json(await createD1Leaderboard(env.ARCADE_DB).list({ gameId: game, difficulty, period }));
}

async function moderation(request: Request, url: URL, env: Env): Promise<Response> {
  const { method } = request;
  if (method !== "GET" && method !== "PUT") return notAllowed("GET, PUT");
  if (method === "PUT" && request.headers.get("Origin") !== url.origin) {
    return json({ error: "Same-origin request required" }, 403);
  }
  const key = env.ARCADE_ADMIN_KEY ?? "";
  if (key.length < MIN_ADMIN_KEY) return json({ error: "Moderation is off" }, 501);
  // Hashes are compared so that timing says nothing about the key.
  const given = await sha256(request.headers.get("Authorization") ?? "");
  if (given !== (await sha256(`Bearer ${key}`))) return json({ error: "Wrong key" }, 401);

  const players = createD1Moderation(env.ARCADE_DB);
  if (method === "GET") {
    return json(await players.list((url.searchParams.get("name") ?? "").slice(0, 20)));
  }
  const { id, status } = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  if (typeof id !== "string" || !isPlayerStatus(status)) return json({ error: "Invalid change" }, 400);
  return (await players.setStatus(id, status))
    ? new Response(null, { status: 204, headers: noStore })
    : json({ error: "Unknown player" }, 404);
}

async function player(request: Request, url: URL, env: Env, network: string): Promise<Response> {
  const { method } = request;
  if (method !== "GET" && method !== "PUT" && method !== "DELETE") {
    return notAllowed("GET, PUT, DELETE");
  }
  if (method !== "GET" && request.headers.get("Origin") !== url.origin) {
    return json({ error: "Same-origin request required" }, 403);
  }

  const [scheme, token = ""] = (request.headers.get("Authorization") ?? "").split(" ");
  const code = scheme === "Bearer" ? normalizeCode(token) : null;
  if (!code) return json({ error: "Recovery code required" }, 401);
  const codeHash = await sha256(code);
  const players = createD1Players(env.ARCADE_DB);

  if (method === "GET") {
    if (!(await env.ARCADE_CODES.limit({ key: network })).success) return tooMany();
    const found = await players.load(codeHash);
    return found ? json(found) : json({ error: "Unknown recovery code" }, 404);
  }

  if (!(await env.ARCADE_SAVES.limit({ key: codeHash })).success) return tooMany();
  if (method === "DELETE") {
    await players.remove(codeHash);
    return new Response(null, { status: 204, headers: noStore });
  }

  if (request.headers.get("Content-Type")?.split(";")[0].trim() !== "application/json") {
    return json({ error: "JSON body required" }, 415);
  }
  if (Number(request.headers.get("Content-Length")) > MAX_SAVE_BYTES) {
    return json({ error: "Save too large" }, 413);
  }
  const body = await request.arrayBuffer();
  if (body.byteLength > MAX_SAVE_BYTES) return json({ error: "Save too large" }, 413);
  let raw: unknown = null;
  try {
    raw = JSON.parse(new TextDecoder().decode(body));
  } catch {
    // Reported as an invalid save below.
  }
  const save = parsePlayerSave(raw);
  if (!save) return json({ error: "Invalid save" }, 400);
  if (save.revision === 0 && !(await env.ARCADE_PLAYERS.limit({ key: network })).success) {
    return tooMany();
  }

  const saved = await players.save(codeHash, save);
  return saved ? json(saved) : json({ player: await players.load(codeHash) }, 409);
}

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const network = request.headers.get("CF-Connecting-IP") ?? "unknown";
    try {
      if (!(await env.ARCADE_REQUESTS.limit({ key: network })).success) return tooMany();
      if (url.pathname === "/api/arcade/leaderboard") return await leaderboard(request, url, env);
      if (url.pathname === "/api/arcade/player") return await player(request, url, env, network);
      if (url.pathname === "/api/arcade/moderation") return await moderation(request, url, env);
      return json({ error: "Not found" }, 404);
    } catch (error) {
      console.error("Arcade request failed", error);
      return json({ error: "Arcade temporarily unavailable" }, 503);
    }
  },
};

export default worker;
