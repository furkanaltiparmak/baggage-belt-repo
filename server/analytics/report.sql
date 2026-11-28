-- Per-level health: run with
--   npx wrangler d1 execute bagaj-bandi-analytics --remote --file report.sql
-- win_first: share of first attempts won without any help (closest to the bot win rate).
-- avg_tries_to_win: attempts the players who won needed.
-- quit_pct: attempts that ended by leaving or giving up.
-- reached: first attempts started (how many players got this far).
SELECT
  lv,
  MAX(tier) AS tier,
  SUM(name = 'level_start' AND try = 1) AS reached,
  ROUND(100.0 * SUM(name = 'level_end' AND try = 1 AND res = 'win' AND json_extract(data, '$.cont') = 0
        AND json_extract(data, '$.crane') + json_extract(data, '$.sorter') + json_extract(data, '$.dock') = 0)
        / NULLIF(SUM(name = 'level_end' AND try = 1), 0), 1) AS win_first,
  ROUND(AVG(CASE WHEN name = 'level_end' AND res = 'win' THEN try END), 2) AS avg_tries_to_win,
  ROUND(100.0 * SUM(name = 'level_end' AND res IN ('quit', 'giveup')) / NULLIF(SUM(name = 'level_end'), 0), 1) AS quit_pct,
  ROUND(AVG(CASE WHEN name = 'level_end' AND res = 'win' THEN json_extract(data, '$.sec') END)) AS win_sec,
  ROUND(AVG(CASE WHEN name = 'level_end' THEN json_extract(data, '$.blocked') END), 1) AS blocked_taps,
  SUM(name = 'level_fail') AS fails,
  SUM(name = 'ad_reward' AND json_extract(data, '$.place') = 'continue' AND json_extract(data, '$.ok')) AS ad_continues
FROM events
WHERE lv IS NOT NULL AND name IN ('level_start', 'level_end', 'level_fail', 'ad_reward')
GROUP BY lv
ORDER BY lv;

-- Where players stop: the highest level each install-day cohort reached, by days since install.
-- SELECT inst, day, COUNT(*) AS opens, MAX(lv) AS max_level FROM events WHERE name = 'app_open' GROUP BY inst, day ORDER BY inst, day;
