-- database: ../traffic.sqlite
-- Sessions from each channel in each whole week, one row per week and channel.
SELECT
  date(day, '-6 days', 'weekday 1') AS week,
  channel,
  sum(sessions) AS sessions
FROM traffic
WHERE day >= '2025-12-01' AND day < '2026-11-30'
GROUP BY week, channel
ORDER BY week,
  CASE channel WHEN 'Search' THEN 1 WHEN 'Direct' THEN 2 WHEN 'Social' THEN 3
    WHEN 'Referral' THEN 4 ELSE 5 END;
