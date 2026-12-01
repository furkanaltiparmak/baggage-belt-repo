-- Per-level health (PostgreSQL). The panel's "Bölüm sağlığı" page shows the same table.
-- win_first: share of first attempts won without any help (closest to the bot win rate).
-- avg_tries_to_win: attempts the players who won needed. quit_pct: attempts ended by leaving or giving up.
SELECT
  lv,
  MAX(tier) AS tier,
  COUNT(*) FILTER (WHERE name = 'level_start' AND try = 1) AS reached,
  ROUND(100.0 * COUNT(*) FILTER (WHERE name = 'level_end' AND try = 1 AND res = 'win'
        AND COALESCE((data->>'cont')::int, 0) = 0
        AND COALESCE((data->>'crane')::int, 0) + COALESCE((data->>'sorter')::int, 0) + COALESCE((data->>'dock')::int, 0) = 0)
        / NULLIF(COUNT(*) FILTER (WHERE name = 'level_end' AND try = 1), 0), 1) AS win_first,
  ROUND(AVG(try) FILTER (WHERE name = 'level_end' AND res = 'win'), 2) AS avg_tries_to_win,
  ROUND(100.0 * COUNT(*) FILTER (WHERE name = 'level_end' AND res IN ('quit', 'giveup'))
        / NULLIF(COUNT(*) FILTER (WHERE name = 'level_end'), 0), 1) AS quit_pct,
  ROUND(AVG((data->>'sec')::numeric) FILTER (WHERE name = 'level_end' AND res = 'win')) AS win_sec,
  COUNT(*) FILTER (WHERE name = 'level_fail') AS fails,
  COUNT(*) FILTER (WHERE name = 'ad_reward' AND data->>'place' = 'continue' AND (data->>'ok')::boolean) AS ad_continues
FROM events
WHERE lv IS NOT NULL AND name IN ('level_start', 'level_end', 'level_fail', 'ad_reward')
GROUP BY lv
ORDER BY lv;
