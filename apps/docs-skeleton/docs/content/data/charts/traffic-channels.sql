-- database: ../traffic.sqlite
-- Sessions, sign-ups and conversion of each channel over the year.
SELECT
  channel,
  sum(sessions) AS sessions,
  sum(signups) AS signups,
  round(1.0 * sum(signups) / sum(sessions), 4) AS conversion
FROM traffic
GROUP BY channel
ORDER BY sessions DESC;
