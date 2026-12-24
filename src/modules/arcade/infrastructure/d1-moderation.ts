import type { D1Database } from "@cloudflare/workers-types";
import type { ModeratedPlayer, ModerationRepository } from "../domain/player.ts";

export function createD1Moderation(db: D1Database): ModerationRepository {
  return {
    async list(search) {
      const query = db.prepare(`
        SELECT p.id, p.name, p.status, p.updated_at AS updatedAt,
          COALESCE(MAX(CASE WHEN s.game_id = '0' THEN s.score END), 0) AS remixBest,
          COALESCE(MAX(CASE WHEN s.game_id = '1' THEN s.score END), 0) AS slalomBest
        FROM arcade_players p LEFT JOIN arcade_player_scores s ON s.player_id = p.id
        WHERE instr(lower(p.name), lower(?)) > 0
        GROUP BY p.id
        ORDER BY remixBest + slalomBest DESC, p.updated_at DESC
        LIMIT 100
      `).bind(search);
      return (await query.all<ModeratedPlayer>()).results;
    },

    async setStatus(id, status) {
      const changed = await db
        .prepare("UPDATE arcade_players SET status = ? WHERE id = ? RETURNING id")
        .bind(status, id)
        .first();
      return changed !== null;
    },
  };
}
