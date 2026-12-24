import type { D1Database } from "@cloudflare/workers-types";
import { monthKey, type LeaderboardEntry } from "../domain/leaderboard.ts";
import type { PlayerRepository } from "../domain/player.ts";
import { ENTRY_COLUMNS } from "./d1-leaderboard.ts";

export function createD1Players(db: D1Database): PlayerRepository {
  return {
    async load(codeHash) {
      const player = await db
        .prepare("SELECT id, name, progress, revision FROM arcade_players WHERE code_hash = ?")
        .bind(codeHash)
        .first<{ id: string; name: string; progress: string; revision: number }>();
      if (!player) return null;
      const scores = await db.prepare(`
        SELECT ${ENTRY_COLUMNS}
        FROM arcade_player_scores s JOIN arcade_players p ON p.id = s.player_id
        WHERE s.player_id = ? ORDER BY s.score DESC LIMIT 100
      `).bind(player.id).all<LeaderboardEntry>();
      return { ...player, progress: JSON.parse(player.progress), scores: scores.results };
    },

    async save(codeHash, { name, revision, progress, scores }) {
      const json = JSON.stringify(progress);
      const query = revision === 0
        ? db.prepare(`
            INSERT INTO arcade_players (id, code_hash, name, progress) VALUES (?, ?, ?, ?)
            ON CONFLICT (code_hash) DO NOTHING
            RETURNING id, revision
          `).bind(crypto.randomUUID(), codeHash, name, json)
        : db.prepare(`
            UPDATE arcade_players
            SET name = ?, progress = ?, revision = revision + 1,
              updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
            WHERE code_hash = ? AND revision = ?
            RETURNING id, revision
          `).bind(name, json, codeHash, revision);
      const saved = await query.first<{ id: string; revision: number }>();
      if (!saved) return null;

      if (scores.length) {
        await db.batch(scores.map((run) => db.prepare(`
          INSERT INTO arcade_player_scores
            (player_id, game_id, difficulty, month, score, medal, mode_label, max_streak, played_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT (player_id, game_id, difficulty, month) DO UPDATE SET
            score = excluded.score, medal = excluded.medal, mode_label = excluded.mode_label,
            max_streak = excluded.max_streak, played_at = excluded.played_at
          WHERE excluded.score > arcade_player_scores.score
        `).bind(
          saved.id, run.gameId, run.difficulty, monthKey(run.createdAt), run.score,
          run.medal, run.modeLabel, run.maxStreak, run.createdAt,
        )));
      }
      return saved;
    },

    async remove(codeHash) {
      // D1 enforces foreign keys, so the player's scores go too.
      await db.prepare("DELETE FROM arcade_players WHERE code_hash = ?").bind(codeHash).run();
    },
  };
}
