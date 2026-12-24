-- Anonymous players. Only a hash of the recovery code is kept, never the code.
CREATE TABLE arcade_players (
  id TEXT PRIMARY KEY NOT NULL,
  code_hash TEXT NOT NULL UNIQUE CHECK (length(code_hash) = 64),
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 20),
  progress TEXT NOT NULL CHECK (json_valid(progress)),
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) STRICT;

-- Each player's best run per game, difficulty and month. Months follow Indian time.
-- Scores in arcade_scores have no player, so they stay there unclaimed and unranked.
CREATE TABLE arcade_player_scores (
  player_id TEXT NOT NULL REFERENCES arcade_players (id) ON DELETE CASCADE,
  game_id TEXT NOT NULL CHECK (game_id IN ('0', '1')),
  difficulty TEXT NOT NULL CHECK (difficulty IN ('rookie', 'club', 'national')),
  month TEXT NOT NULL CHECK (month GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]'),
  score INTEGER NOT NULL CHECK (score > 0),
  medal TEXT NOT NULL CHECK (medal IN ('none', 'bronze', 'silver', 'gold', 'crown')),
  mode_label TEXT NOT NULL CHECK (length(mode_label) BETWEEN 1 AND 80),
  max_streak INTEGER NOT NULL CHECK (max_streak >= 0),
  played_at TEXT NOT NULL,
  PRIMARY KEY (player_id, game_id, difficulty, month)
) STRICT, WITHOUT ROWID;

CREATE INDEX arcade_player_scores_month ON arcade_player_scores (month, game_id);
