-- database: ../traffic.sqlite
-- The most read pages, most read first.
SELECT path, views, avg_seconds AS avgSeconds, bounce_rate AS bounceRate
FROM pages
ORDER BY views DESC;
