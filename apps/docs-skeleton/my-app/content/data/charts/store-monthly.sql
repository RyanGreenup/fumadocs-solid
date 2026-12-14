-- database: ../bookshop.sqlite
-- Copies sold by each store in each whole month, one row per month and store.
SELECT
  strftime('%Y-%m', sales.sold_on) AS month,
  stores.name AS store,
  sum(sales.quantity) AS copies
FROM sales
JOIN stores ON stores.id = sales.store_id
WHERE sales.sold_on < '2026-12-01'
GROUP BY month, stores.id
ORDER BY month, stores.id;
