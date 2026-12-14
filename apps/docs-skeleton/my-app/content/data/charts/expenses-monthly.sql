-- database: ../bookshop.sqlite
-- What the shop spent each month, one row per month and kind of cost.
SELECT month, category, amount
FROM expenses
ORDER BY month,
  CASE category WHEN 'Rent' THEN 1 WHEN 'Staff' THEN 2 WHEN 'Stock' THEN 3 ELSE 4 END;
