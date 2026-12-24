import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { mergeProfiles } from "../src/app/games/merge.ts";
import { boardRuns, monthKey, parseScore } from "../src/modules/arcade/domain/leaderboard.ts";
import { createCode, formatCode, normalizeCode } from "../src/modules/arcade/domain/player.ts";
import worker from "../src/modules/arcade/services.ts";

const ORIGIN = "https://iarsa.example";
const DAY = 86_400_000;

/** The parts of D1 the Worker uses, on real SQLite with the real migrations. */
function createD1() {
  const db = new DatabaseSync(":memory:");
  for (const file of ["0001_arcade_scores.sql", "0002_arcade_players.sql", "0003_arcade_moderation.sql"]) {
    db.exec(readFileSync(`migrations/${file}`, "utf8"));
  }
  const prepare = (sql, values = []) => ({
    bind: (...next) => prepare(sql, next),
    first: async () => db.prepare(sql).get(...values) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...values) }),
    run: async () => db.prepare(sql).run(...values),
  });
  return { db, prepare, batch: async (list) => Promise.all(list.map((item) => item.run())) };
}

function createLimit(max = Infinity) {
  const counts = new Map();
  return {
    limit: async ({ key }) => {
      counts.set(key, (counts.get(key) ?? 0) + 1);
      return { success: counts.get(key) <= max };
    },
  };
}

const KEY = "test-moderator-key-123";

function createApi(limits = {}, adminKey = KEY) {
  const d1 = createD1();
  const env = {
    ARCADE_DB: d1,
    ARCADE_ADMIN_KEY: adminKey,
    ARCADE_REQUESTS: createLimit(limits.requests),
    ARCADE_CODES: createLimit(limits.codes),
    ARCADE_PLAYERS: createLimit(limits.players),
    ARCADE_SAVES: createLimit(limits.saves),
  };
  const send = (path, { method = "GET", code, body, origin = ORIGIN, ip = "1.1.1.1" } = {}) =>
    worker.fetch(
      new Request(`${ORIGIN}/api/arcade/${path}`, {
        method,
        headers: {
          Origin: origin,
          "CF-Connecting-IP": ip,
          ...(code ? { Authorization: `Bearer ${code}` } : {}),
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body && JSON.stringify(body),
      }),
      env,
    );
  const save = (code, body, options) =>
    send("player", {
      method: "PUT",
      code,
      body: { name: "Rahul", revision: 0, progress: {}, scores: [], ...body },
      ...options,
    });
  const board = async (query = "") => (await send(`leaderboard${query}`)).json();
  return { d1, send, save, board };
}

const run = (score, extra = {}) => ({
  gameId: "0",
  score,
  medal: "none",
  difficulty: "club",
  modeLabel: extra.gameId === "1" ? "Endless Slalom" : "Tour: Beach Road",
  maxStreak: 1,
  createdAt: new Date().toISOString(),
  ...extra,
});
const longAgo = new Date(Date.now() - 40 * DAY).toISOString();

test("a recovery code survives being typed by hand", () => {
  const code = createCode();
  assert.equal(normalizeCode(formatCode(code)), code);
  assert.equal(normalizeCode(` ${formatCode(code).toLowerCase().replaceAll("-", " ")} `), code);
  assert.equal(normalizeCode("OIL0-0000-0000-0000-0000"), "01100000000000000000");
  assert.equal(normalizeCode(code.slice(1)), null);
  assert.notEqual(createCode(), code);
});

test("months follow Indian time and future runs count as now", () => {
  assert.equal(monthKey("2026-11-30T18:29:59.000Z"), "2026-11");
  assert.equal(monthKey("2026-11-30T18:30:00.000Z"), "2026-12");
  const now = Date.parse("2026-12-25T00:00:00.000Z");
  assert.equal(parseScore(run(10, { createdAt: "2030-01-01T00:00:00.000Z" }), now).createdAt, new Date(now).toISOString());
  assert.equal(parseScore(run(10, { createdAt: "yesterday" }), now), null);
});

test("a save sends the all-time bests and this month's bests", () => {
  const old = run(900, { createdAt: longAgo });
  const recent = run(400);
  assert.deepEqual(boardRuns([run(100), old, recent]), [old, recent]);
});

test("a player's progress comes back with the code, which is never stored", async () => {
  const { d1, save, send } = createApi();
  const code = createCode();
  const saved = await (await save(code, { progress: { totalRuns: 3 }, scores: [run(500)] })).json();
  const restored = await (await send("player", { code })).json();
  assert.equal(restored.id, saved.id);
  assert.equal(restored.name, "Rahul");
  assert.deepEqual(restored.progress, { totalRuns: 3 });
  assert.equal(restored.scores[0].score, 500);
  assert.ok(!JSON.stringify(d1.db.prepare("SELECT * FROM arcade_players").all()).includes(code));
  assert.equal((await send("player", { code: createCode() })).status, 404);
  assert.equal((await send("player")).status, 401);
});

test("an out-of-date device gets the newer save instead of overwriting it", async () => {
  const { save } = createApi();
  const code = createCode();
  await save(code, { progress: { totalRuns: 1 } });
  assert.equal((await (await save(code, { revision: 1, progress: { totalRuns: 2 } })).json()).revision, 2);
  const stale = await save(code, { revision: 1, progress: { totalRuns: 9 } });
  assert.equal(stale.status, 409);
  const { player } = await stale.json();
  assert.equal(player.revision, 2);
  assert.deepEqual(player.progress, { totalRuns: 2 });
  assert.deepEqual(await (await save(createCode(), { revision: 4 })).json(), { player: null });
});

test("boards show one best run per player and keep same names apart", async () => {
  const { save, board } = createApi();
  const [a, b] = [createCode(), createCode()];
  await save(a, { scores: [run(500), run(300, { difficulty: "rookie" }), run(50, { gameId: "1" })] });
  await save(b, { scores: [run(520)] });

  const game = await board("?game=0");
  assert.deepEqual(game.map((row) => row.score), [520, 500]);
  assert.notEqual(game[0].playerId, game[1].playerId);
  assert.deepEqual((await board("?game=0&difficulty=rookie")).map((row) => row.score), [300]);
  // Overall adds both games, so 550 beats 520.
  assert.deepEqual((await board()).map((row) => row.score), [500, 50, 520]);

  await save(a, { revision: 1, name: "Rahul S", scores: [run(100)] });
  const renamed = (await board("?game=0"))[1];
  assert.deepEqual([renamed.playerName, renamed.score], ["Rahul S", 500]);
});

test("the monthly board leaves out older runs", async () => {
  const { save, board } = createApi();
  await save(createCode(), { scores: [run(900, { createdAt: longAgo }), run(200)] });
  assert.deepEqual((await board("?game=0&period=month")).map((row) => row.score), [200]);
  assert.deepEqual((await board("?game=0")).map((row) => row.score), [900]);
});

test("deleting a player removes their scores too", async () => {
  const { save, send, board } = createApi();
  const code = createCode();
  await save(code, { scores: [run(500)] });
  assert.equal((await send("player", { method: "DELETE", code })).status, 204);
  assert.deepEqual(await board(), []);
});

test("bad requests are refused", async () => {
  const { save, send } = createApi();
  const code = createCode();
  assert.equal((await save(code, {}, { origin: "https://evil.example" })).status, 403);
  assert.equal((await save(code, { progress: [] })).status, 400);
  assert.equal((await save(code, { scores: Array(13).fill(run(1)) })).status, 400);
  assert.equal((await save(code, { progress: { big: "x".repeat(70_000) } })).status, 413);
  assert.equal((await send("leaderboard?period=week")).status, 400);
  assert.equal((await send("leaderboard", { method: "POST", body: run(1) })).status, 405);
});

test("impossible runs are left out while the rest of the save goes through", async () => {
  const { save, board } = createApi();
  const bad = [
    run(-1),
    run(6451),
    run(500, { modeLabel: "Made Up Mode" }),
    run(500, { modeLabel: "Tour: Rude Word" }),
    run(500, { modeLabel: "Choreo Memory Rude Word" }),
    run(500, { gameId: "1", modeLabel: "Tour: Beach Road" }),
    run(500, { maxStreak: 400 }),
    run(100_001, { gameId: "1" }),
    null,
  ];
  const saved = await save(createCode(), { progress: { totalRuns: 2 }, scores: [...bad, run(1000, { medal: "crown" })] });
  assert.equal(saved.status, 200);
  assert.deepEqual((await board()).map((row) => [row.score, row.medal]), [[1000, "bronze"]]);
});

test("a moderator can hide a name or a player, and undo it", async () => {
  const { save, send, board } = createApi();
  const code = createCode();
  const { id } = await (await save(code, { name: "Rude Word", scores: [run(500)] })).json();
  await save(createCode(), { name: "Asha", scores: [run(400)] });
  const set = (status, options) =>
    send("moderation", { method: "PUT", code: KEY, body: { id, status }, ...options });
  const names = async () => (await board()).map((row) => row.playerName);

  assert.equal((await set("nameless")).status, 204);
  assert.deepEqual(await names(), ["Skater", "Asha"]);
  await save(code, { revision: 1, name: "Ruder Word" });
  assert.deepEqual(await names(), ["Skater", "Asha"]);
  const found = await (await send("moderation?name=ruder", { code: KEY })).json();
  assert.deepEqual(
    found.map(({ name, status, remixBest }) => [name, status, remixBest]),
    [["Ruder Word", "nameless", 500]],
  );

  await set("hidden");
  assert.deepEqual(await names(), ["Asha"]);
  assert.equal((await send("player", { code })).status, 200);
  await set("shown");
  assert.deepEqual(await names(), ["Ruder Word", "Asha"]);

  assert.equal((await set("gone")).status, 400);
  assert.equal((await set("hidden", { body: { id: "nobody", status: "hidden" } })).status, 404);
  assert.equal((await set("hidden", { origin: "https://evil.example" })).status, 403);
  assert.equal((await set("hidden", { code: "wrong-moderator-key-123" })).status, 401);
  assert.equal((await send("moderation")).status, 401);
});

test("moderation is off without a long enough key", async () => {
  for (const key of ["", "short"]) {
    assert.equal((await createApi({}, key).send("moderation", { code: key })).status, 501);
  }
});

test("rate limits stop code guessing, player flooding and rapid saves", async () => {
  const guessing = createApi({ codes: 1, players: 1 });
  await guessing.send("player", { code: createCode() });
  await guessing.save(createCode());
  const blocked = await guessing.send("player", { code: createCode() });
  assert.equal(blocked.status, 429);
  assert.equal(blocked.headers.get("Retry-After"), "60");
  assert.equal((await guessing.save(createCode())).status, 429);
  assert.equal((await guessing.save(createCode(), {}, { ip: "2.2.2.2" })).status, 200);

  const saving = createApi({ saves: 1 });
  const code = createCode();
  await saving.save(code);
  assert.equal((await saving.save(code, { revision: 1 })).status, 429);
  assert.equal((await saving.save(createCode())).status, 200);

  const reading = createApi({ requests: 1 });
  await reading.send("leaderboard");
  assert.equal((await reading.send("leaderboard")).status, 429);
});

test("merging keeps the best of both devices without adding totals", () => {
  const record = { bestScore: 0, bestMedal: "none", bestStreak: 0, plays: 0, lastPlayedAt: null };
  const stats = { bestAirTricks: 0, bestEdgeGrazes: 0, bestPerfectCues: 0, bestFlowAccuracy: 0, dailySweeps: 0 };
  const base = {
    records: { 0: record, 1: record }, badges: [], muted: false, totalRuns: 0, playerName: "", bonusXp: 0,
    stats, levels: {}, songs: {}, daily: null, retired: { record, badges: [] },
  };
  const phone = {
    ...base,
    records: { 0: { ...record, bestScore: 900, bestMedal: "gold", plays: 4 }, 1: record },
    badges: ["first_skate"], muted: true, totalRuns: 4, playerName: "Asha",
    levels: { "1-1": { stars: 1, bestScore: 50, bestTime: 0, fails: 0 } },
    daily: { date: "2026-12-24", best: 10, streak: 2 },
  };
  const tablet = {
    ...base,
    records: { 0: { ...record, bestScore: 700, bestMedal: "crown", plays: 6 }, 1: record },
    badges: ["first_skate", "all_rounder"], totalRuns: 6,
    levels: { "1-1": { stars: 4, bestScore: 40, bestTime: 31, fails: 2 }, "1-2": { stars: 1, bestScore: 5, bestTime: 9, fails: 0 } },
    daily: { date: "2026-12-25", best: 5, streak: 3 },
  };
  const merged = mergeProfiles(phone, tablet);
  assert.deepEqual(merged.records[0], { ...record, bestScore: 900, bestMedal: "crown", plays: 6 });
  assert.deepEqual(merged.badges, ["first_skate", "all_rounder"]);
  assert.deepEqual([merged.totalRuns, merged.muted, merged.playerName], [6, true, "Asha"]);
  assert.deepEqual(merged.levels["1-1"], { stars: 5, bestScore: 50, bestTime: 31, fails: 2 });
  assert.deepEqual(Object.keys(merged.levels), ["1-1", "1-2"]);
  assert.equal(merged.daily.streak, 3);
  assert.deepEqual(mergeProfiles(merged, tablet), merged);
});
