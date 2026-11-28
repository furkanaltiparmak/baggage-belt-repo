CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,       -- app_open, level_start, level_end, level_fail, booster, ad_reward, build, help_pack
  ts INTEGER NOT NULL,      -- when it happened on the device (unix seconds)
  received INTEGER NOT NULL,
  v TEXT, lang TEXT, os TEXT,
  inst TEXT,                -- install day, YYYY-MM-DD
  day INTEGER,              -- days since install
  lv INTEGER, tier TEXT,
  try INTEGER,              -- attempt number at this level
  res TEXT,                 -- level_end: win, giveup, quit
  data TEXT                 -- the remaining fields as JSON
);
CREATE INDEX IF NOT EXISTS events_name_lv ON events (name, lv);
CREATE INDEX IF NOT EXISTS events_inst ON events (inst, day);
