-- database: ../bookshop.sqlite
-- Copies sold by each store in each of the 26 weeks from June to November 2026.
SELECT
  stores.name AS store,
  'W' || (CAST((julianday(sales.sold_on) - julianday('2026-06-01')) / 7 AS INTEGER) + 1) AS week,
  sum(sales.quantity) AS copies
FROM sales
JOIN stores ON stores.id = sales.store_id
WHERE sales.sold_on >= '2026-06-01' AND sales.sold_on < '2026-11-30'
GROUP BY stores.id, week
ORDER BY stores.id, min(sales.sold_on);
