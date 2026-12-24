import type { D1Database } from "@cloudflare/workers-types";
import {
  BOARD_SIZE,
  monthKey,
  type LeaderboardEntry,
  type LeaderboardRepository,
} from "../domain/leaderboard.ts";

/** Reads a row of arcade_player_scores `s` joined to arcade_players `p` as a LeaderboardEntry. */
export const ENTRY_COLUMNS = `
  s.player_id || ':' || s.game_id || ':' || s.difficulty || ':' || s.month AS id,
  s.player_id AS playerId, s.game_id AS gameId, 
  CASE p.status WHEN 'shown' THEN p.name ELSE 'Skater' END AS playerName, s.score,
  s.medal, s.difficulty, s.mode_label AS modeLabel, s.max_streak AS maxStreak,
  s.played_at AS createdAt, 'global' AS source
`;

export function createD1Leaderboard(db: D1Database): LeaderboardRepository {
  return {
    async list({ gameId, difficulty, period }) {
      const filters: [column: string, value: string][] = [];
      if (period === "month") filters.push(["month", monthKey(Date.now())]);
      if (gameId) filters.push(["game_id", gameId]);
      if (difficulty) filters.push(["difficulty", difficulty]);
      const where = [
        "player_id NOT IN (SELECT id FROM arcade_players WHERE status = 'hidden')",
        ...filters.map(([column]) => `${column} = ?`),
      ].join(" AND ");

      const query = db.prepare(`
        WITH picked AS (
          SELECT *, ROW_NUMBER() OVER (
            PARTITION BY player_id, game_id ORDER BY score DESC, played_at
          ) AS pick
          FROM arcade_player_scores WHERE ${where}
        ), top AS (
          SELECT player_id, SUM(score) AS total, MAX(played_at) AS reached
          FROM picked WHERE pick = 1
          GROUP BY player_id
          ORDER BY total DESC, reached, player_id
          LIMIT ${BOARD_SIZE}
        )
        SELECT ${ENTRY_COLUMNS}
        FROM top
        JOIN picked s ON s.player_id = top.player_id AND s.pick = 1
        JOIN arcade_players p ON p.id = top.player_id
        ORDER BY top.total DESC, top.reached, top.player_id, s.game_id
      `).bind(...filters.map(([, value]) => value));

      return (await query.all<LeaderboardEntry>()).results;
    },
  };
}
