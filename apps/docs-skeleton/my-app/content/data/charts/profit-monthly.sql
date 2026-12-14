-- database: ../bookshop.sqlite
-- Revenue, costs and margin of each whole month.
WITH revenue AS (
  SELECT
    strftime('%Y-%m', sales.sold_on) AS month,
    sum(sales.quantity * books.price) AS revenue
  FROM sales
  JOIN books ON books.id = sales.book_id
  GROUP BY month
),
costs AS (
  SELECT month, sum(amount) AS costs FROM expenses GROUP BY month
)
SELECT
  revenue.month,
  round(revenue.revenue, 2) AS revenue,
  round(costs.costs, 2) AS costs,
  round((revenue.revenue - costs.costs) / revenue.revenue, 3) AS margin
FROM revenue
JOIN costs ON costs.month = revenue.month
ORDER BY revenue.month;
