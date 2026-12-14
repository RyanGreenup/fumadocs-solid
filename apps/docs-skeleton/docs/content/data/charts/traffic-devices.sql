-- database: ../traffic.sqlite
-- Sessions from each kind of device over the year.
SELECT device, sum(sessions) AS sessions
FROM traffic
GROUP BY device
ORDER BY sessions DESC;
