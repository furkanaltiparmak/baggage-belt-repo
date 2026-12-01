-- Created automatically when the server starts. No ids, no IP addresses.
CREATE TABLE IF NOT EXISTS events (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,          -- app_open, level_start, level_end, level_fail, booster, ad_reward, build, help_pack
  ts BIGINT NOT NULL,          -- when it happened on the device (unix seconds)
  received BIGINT NOT NULL,
  v TEXT, lang TEXT, os TEXT,
  inst TEXT,                   -- install day, YYYY-MM-DD
  day INTEGER,                 -- days since install
  lv INTEGER, tier TEXT,
  try INTEGER,                 -- attempt number at this level
  res TEXT,                    -- level_end: win, giveup, quit
  data JSONB                   -- the remaining fields
);
CREATE INDEX IF NOT EXISTS events_name_lv ON events (name, lv);
CREATE INDEX IF NOT EXISTS events_inst ON events (inst, day);
CREATE INDEX IF NOT EXISTS events_received ON events (received);
-- Random player ID made on the device (not tied to the device, the person or ads); added in build 5.
ALTER TABLE events ADD COLUMN IF NOT EXISTS pid TEXT;
CREATE INDEX IF NOT EXISTS events_pid ON events (pid, ts);
