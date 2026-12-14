-- Builds bookshop.sqlite, the example database of the data table docs:
--   rm -f bookshop.sqlite && sqlite3 bookshop.sqlite < bookshop.seed.sql
-- The data is made up and the same on every run.

CREATE TABLE authors (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  country TEXT NOT NULL
);

CREATE TABLE books (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  author_id INTEGER NOT NULL REFERENCES authors (id),
  genre TEXT NOT NULL,
  published INTEGER NOT NULL,
  price REAL NOT NULL
);

CREATE TABLE sales (
  id INTEGER PRIMARY KEY,
  book_id INTEGER NOT NULL REFERENCES books (id),
  sold_on TEXT NOT NULL,
  quantity INTEGER NOT NULL
);

INSERT INTO authors (id, name, country) VALUES
  (1, 'Ada Marsh', 'United Kingdom'),
  (2, 'Bruno Okafor', 'Nigeria'),
  (3, 'Chen Wei', 'China'),
  (4, 'Dana Kowalski', 'Poland'),
  (5, 'Elif Yilmaz', 'Turkey'),
  (6, 'Felipe Duarte', 'Brazil'),
  (7, 'Grace Tanaka', 'Japan'),
  (8, 'Hamish Reid', 'Australia');

-- h(i, k) = (i * 2654435761 + k * 40503) % 4294967296 is a hash of i that
-- stands in for random(), so the data is the same on every run.

-- 400 books: title words, author, genre, year and price picked by hash
WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 400),
h AS (
  SELECT
    i,
    (i * 2654435761 + 1 * 40503) % 4294967296 AS a,
    (i * 2654435761 + 2 * 40503) % 4294967296 / 7 AS b,
    (i * 2654435761 + 3 * 40503) % 4294967296 / 13 AS c
  FROM n
)
INSERT INTO books (id, title, author_id, genre, published, price)
SELECT
  i,
  'The ' ||
    json_extract('["Silent","Copper","Hidden","Last","Northern","Paper","Glass","Winter","Distant","Golden","Quiet","Salt","Iron","Velvet","Hollow","Burning","Lost","Second","Painted","Sleeping","Crooked","Narrow","Bright"]', '$[' || (a % 23) || ']')
    || ' ' ||
    json_extract('["Harbour","Orchard","Archive","River","Signal","Garden","Engine","Atlas","Lantern","Meridian","Tide","Library","Station","Compass","Island","Furnace","Cartographer","Observatory","Bridge"]', '$[' || (b % 19) || ']'),
  c % 8 + 1,
  json_extract('["Fiction","Mystery","Science","History","Poetry","Travel"]', '$[' || (a / 23 % 6) || ']'),
  1950 + (b / 19 % 77),
  round(7.99 + (c / 8 % 33), 2)
FROM h;

-- 3000 sales over 2025 and 2026. The product of two hashes favours low book
-- ids, so a few books sell far more than the rest.
WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 3000),
h AS (
  SELECT
    i,
    (i * 2654435761 + 4 * 40503) % 4294967296 AS a,
    (i * 2654435761 + 5 * 40503) % 4294967296 / 11 AS b
  FROM n
)
INSERT INTO sales (id, book_id, sold_on, quantity)
SELECT
  i,
  (a % 400) * (b % 400) / 400 + 1,
  date('2025-01-01', '+' || (a / 400 % 700) || ' days'),
  1 + (b / 400 % 5)
FROM h;
