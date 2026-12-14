-- Builds bookshop.sqlite, the example database of the data table and chart docs:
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

CREATE TABLE stores (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  opened INTEGER NOT NULL
);

CREATE TABLE sales (
  id INTEGER PRIMARY KEY,
  book_id INTEGER NOT NULL REFERENCES books (id),
  store_id INTEGER NOT NULL REFERENCES stores (id),
  sold_on TEXT NOT NULL,
  quantity INTEGER NOT NULL
);

CREATE TABLE reviews (
  id INTEGER PRIMARY KEY,
  book_id INTEGER NOT NULL REFERENCES books (id),
  reviewed_on TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5)
);

-- What the shop spent each month, by kind of cost
CREATE TABLE expenses (
  month TEXT NOT NULL,
  category TEXT NOT NULL,
  amount REAL NOT NULL,
  PRIMARY KEY (month, category)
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

INSERT INTO stores (id, name, city, opened) VALUES
  (1, 'Harbour Street', 'Edinburgh', 2009),
  (2, 'Riverside', 'Brisbane', 2016),
  (3, 'Old Town', 'Krakow', 2021),
  (4, 'Online', 'Web', 2019);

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
INSERT INTO sales (id, book_id, store_id, sold_on, quantity)
SELECT
  i,
  (a % 400) * (b % 400) / 400 + 1,
  -- Online takes 4 sales in 10, Harbour Street 3, Riverside 2, Old Town 1
  json_extract('[4,4,4,4,1,1,1,2,2,3]', '$[' || (b / 2000000 % 10) || ']'),
  date('2025-01-01', '+' || (a / 400 % 700) || ' days'),
  1 + (b / 400 % 5)
FROM h;

-- 2000 reviews over the same two years. Most readers give 4 or 5 stars.
WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 2000),
h AS (
  SELECT
    i,
    (i * 2654435761 + 6 * 40503) % 4294967296 AS a,
    (i * 2654435761 + 7 * 40503) % 4294967296 / 17 AS b
  FROM n
)
INSERT INTO reviews (id, book_id, reviewed_on, rating)
SELECT
  i,
  (a % 400) * (b % 400) / 400 + 1,
  date('2025-01-01', '+' || (a / 400 % 700) || ' days'),
  json_extract('[1,2,2,3,3,3,4,4,4,4,4,5,5,5,5,5,5]', '$[' || (b / 400 % 17) || ']')
FROM h;

-- Monthly costs from January 2025 to November 2026. Rent is fixed, staff rises
-- with each pay review, stock follows the copies sold and marketing peaks
-- before Christmas.
WITH RECURSIVE m(k, month) AS (
  SELECT 0, '2025-01'
  UNION ALL
  SELECT k + 1, strftime('%Y-%m', date('2025-01-01', '+' || (k + 1) || ' months'))
  FROM m WHERE k < 22
),
sold AS (
  SELECT
    strftime('%Y-%m', sold_on) AS month,
    sum(sales.quantity * books.price) AS revenue
  FROM sales
  JOIN books ON books.id = sales.book_id
  GROUP BY month
)
INSERT INTO expenses (month, category, amount)
SELECT month, 'Rent', 1500 FROM m
UNION ALL
SELECT month, 'Staff', 2300 + 150 * (k / 6) FROM m
UNION ALL
SELECT m.month, 'Stock', round(0.35 * coalesce(sold.revenue, 0), 2)
FROM m LEFT JOIN sold ON sold.month = m.month
UNION ALL
SELECT
  month,
  'Marketing',
  CASE WHEN substr(month, 6) IN ('10', '11', '12') THEN 1400 ELSE 350 + 40 * (k % 5) END
FROM m;
