-- 'nameless' shows the player as Skater. 'hidden' leaves them off the boards.
-- Either way the player keeps their progress.
ALTER TABLE arcade_players ADD COLUMN status TEXT NOT NULL DEFAULT 'shown'
  CHECK (status IN ('shown', 'nameless', 'hidden'));
