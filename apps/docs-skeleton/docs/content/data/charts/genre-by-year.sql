-- database: ../bookshop.sqlite
-- Copies sold of each genre in each year, one row per year and genre.
SELECT
  strftime('%Y', sales.sold_on) AS year,
  books.genre,
  sum(sales.quantity) AS copies
FROM sales
JOIN books ON books.id = sales.book_id
WHERE sales.sold_on < '2026-12-01'
GROUP BY year, books.genre
ORDER BY year, books.genre;
