// Same tables as migrations/0001_players.sql, made on first use so a fresh deploy just works.
export const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS players ( id TEXT PRIMARY KEY, code_hash TEXT NOT NULL UNIQUE, name TEXT NOT NULL, gen TEXT, own INTEGER NOT NULL DEFAULT 0, on_board INTEGER NOT NULL DEFAULT 1, points INTEGER NOT NULL DEFAULT 0, cleared INTEGER NOT NULL DEFAULT 0, save TEXT, created INTEGER NOT NULL, updated INTEGER NOT NULL )',
  'CREATE INDEX IF NOT EXISTS players_board ON players (on_board, points DESC)',
  'CREATE INDEX IF NOT EXISTS players_own ON players (own, updated DESC)',
  'CREATE TABLE IF NOT EXISTS weekly ( player_id TEXT NOT NULL, week TEXT NOT NULL, points INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (player_id, week) )',
  'CREATE INDEX IF NOT EXISTS weekly_board ON weekly (week, points DESC)',
  'CREATE TABLE IF NOT EXISTS tries ( who TEXT NOT NULL, slot INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (who, slot) )'
];
