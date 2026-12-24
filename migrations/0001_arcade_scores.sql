CREATE TABLE arcade_scores (
  id TEXT PRIMARY KEY NOT NULL,
  game_id TEXT NOT NULL CHECK (game_id IN ('0', '1', '2', '3')),
  player_name TEXT NOT NULL CHECK (length(player_name) BETWEEN 1 AND 20),
  score INTEGER NOT NULL CHECK (score > 0),
  medal TEXT NOT NULL CHECK (medal IN ('none', 'bronze', 'silver', 'gold', 'crown')),
  difficulty TEXT NOT NULL CHECK (difficulty IN ('rookie', 'club', 'national')),
  mode_label TEXT NOT NULL CHECK (length(mode_label) BETWEEN 1 AND 80),
  max_streak INTEGER NOT NULL CHECK (max_streak >= 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) STRICT;

CREATE INDEX arcade_scores_overall ON arcade_scores (score DESC, created_at, id);
CREATE INDEX arcade_scores_game ON arcade_scores (game_id, score DESC, created_at, id);
