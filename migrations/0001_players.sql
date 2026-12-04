-- Nova players and leaderboard. worker/schema.js holds the same tables and makes them on first use.
-- Nothing personal is stored: a random id, a hashed save code,
-- the player's game name, their points and their saved progress.
CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  gen TEXT,                       -- JSON [word, place, number] when the name is generated
  own INTEGER NOT NULL DEFAULT 0, -- 1 when the player typed their own name
  on_board INTEGER NOT NULL DEFAULT 1,
  points INTEGER NOT NULL DEFAULT 0,
  cleared INTEGER NOT NULL DEFAULT 0,
  save TEXT,                      -- the game's own saved progress, so a save code can bring it back
  created INTEGER NOT NULL,
  updated INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS players_board ON players (on_board, points DESC);
CREATE INDEX IF NOT EXISTS players_own ON players (own, updated DESC);

CREATE TABLE IF NOT EXISTS weekly (
  player_id TEXT NOT NULL,
  week TEXT NOT NULL,             -- the Monday the week starts, in New Zealand time
  points INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (player_id, week)
);
CREATE INDEX IF NOT EXISTS weekly_board ON weekly (week, points DESC);

-- wrong save codes, counted per hashed address per 10 minutes, to stop guessing
CREATE TABLE IF NOT EXISTS tries (
  who TEXT NOT NULL,
  slot INTEGER NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (who, slot)
);
