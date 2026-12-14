-- Builds traffic.sqlite, the example web analytics database of the chart docs:
--   rm -f traffic.sqlite && sqlite3 traffic.sqlite < traffic.seed.sql
-- The data is made up and the same on every run. It needs the math functions
-- (sin, pi) that the sqlite3 shell has had since 3.35.

-- Sessions and sign-ups for each day, channel and device
CREATE TABLE traffic (
  day TEXT NOT NULL,
  channel TEXT NOT NULL,
  device TEXT NOT NULL,
  sessions INTEGER NOT NULL,
  signups INTEGER NOT NULL,
  PRIMARY KEY (day, channel, device)
);

-- The most read pages over the same year
CREATE TABLE pages (
  path TEXT PRIMARY KEY,
  views INTEGER NOT NULL,
  avg_seconds INTEGER NOT NULL,
  bounce_rate REAL NOT NULL
);

-- Each channel's share of a day's sessions, how fast it grows over the year
-- and how much it dips at the weekend.
CREATE TABLE channel (
  name TEXT PRIMARY KEY,
  base REAL NOT NULL,
  growth REAL NOT NULL,
  weekend REAL NOT NULL,
  conversion REAL NOT NULL
);
INSERT INTO channel VALUES
  ('Search', 900, 0.55, 0.70, 0.020),
  ('Direct', 420, 0.20, 0.60, 0.035),
  ('Social', 260, 1.40, 1.15, 0.008),
  ('Referral', 180, 0.35, 0.75, 0.025),
  ('Email', 120, 0.10, 0.40, 0.050);

CREATE TABLE device (name TEXT PRIMARY KEY, weekday REAL, weekend REAL);
INSERT INTO device VALUES
  ('Desktop', 0.58, 0.38),
  ('Mobile', 0.36, 0.55),
  ('Tablet', 0.06, 0.07);

-- h(i, k) = (i * 2654435761 + k * 40503) % 4294967296 is a hash of i that
-- stands in for random(), so the data is the same on every run.

-- 365 days from December 2025, with a summer lull and a launch spike in March
WITH RECURSIVE d(k) AS (SELECT 0 UNION ALL SELECT k + 1 FROM d WHERE k < 364),
days AS (
  SELECT
    k,
    date('2025-12-01', '+' || k || ' days') AS day,
    strftime('%w', date('2025-12-01', '+' || k || ' days')) IN ('0', '6') AS weekend,
    1 - 0.18 * sin(2 * pi() * (k - 120) / 365) AS season,
    CASE WHEN k BETWEEN 105 AND 111 THEN 1.9 - 0.12 * (k - 105) ELSE 1 END AS launch
  FROM d
),
cells AS (
  SELECT
    days.day,
    channel.name AS channel,
    device.name AS device,
    channel.base
      * (1 + channel.growth * days.k / 365)
      * days.season
      * days.launch
      * CASE WHEN days.weekend THEN channel.weekend * device.weekend ELSE device.weekday END
      * (0.85 + ((days.k * 2654435761 + length(channel.name || device.name) * 40503) % 4294967296) % 300 / 1000.0)
      AS sessions,
    channel.conversion
      * CASE device.name WHEN 'Desktop' THEN 1.3 WHEN 'Mobile' THEN 0.7 ELSE 1 END
      AS rate
  FROM days, channel, device
)
INSERT INTO traffic (day, channel, device, sessions, signups)
SELECT day, channel, device, round(sessions), round(sessions * rate)
FROM cells;

DROP TABLE channel;
DROP TABLE device;

INSERT INTO pages (path, views, avg_seconds, bounce_rate) VALUES
  ('/', 412300, 38, 0.41),
  ('/docs', 268900, 95, 0.22),
  ('/docs/getting-started', 191400, 212, 0.18),
  ('/pricing', 143800, 74, 0.35),
  ('/blog/launch', 118200, 166, 0.52),
  ('/docs/charts', 96500, 184, 0.24),
  ('/docs/data-table', 71300, 151, 0.27),
  ('/changelog', 54100, 61, 0.48),
  ('/blog/benchmarks', 47600, 243, 0.44),
  ('/about', 21900, 45, 0.57);
