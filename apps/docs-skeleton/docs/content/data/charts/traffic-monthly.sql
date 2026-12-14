-- database: ../traffic.sqlite
-- Sessions and sign-ups of each month.
SELECT
  strftime('%Y-%m', day) AS month,
  sum(sessions) AS sessions,
  sum(signups) AS signups
FROM traffic
GROUP BY month
ORDER BY month;
