-- database: ../traffic.sqlite
-- Sessions, sign-ups and conversion rate of each day.
SELECT
  day,
  sum(sessions) AS sessions,
  sum(signups) AS signups,
  round(1.0 * sum(signups) / sum(sessions), 4) AS conversion
FROM traffic
GROUP BY day
ORDER BY day;
