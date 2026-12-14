-- database: ../bookshop.sqlite
-- Revenue of each store in 2025 and in 2026, smallest first so the largest is
-- drawn at the top of a horizontal chart.
SELECT
  stores.name AS store,
  round(sum(iif(sales.sold_on < '2026-01-01', sales.quantity * books.price, 0)), 2) AS revenue2025,
  round(sum(iif(sales.sold_on >= '2026-01-01', sales.quantity * books.price, 0)), 2) AS revenue2026
FROM sales
JOIN books ON books.id = sales.book_id
JOIN stores ON stores.id = sales.store_id
WHERE sales.sold_on < '2026-12-01'
GROUP BY stores.id
ORDER BY revenue2026;
