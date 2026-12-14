-- database: ../bookshop.sqlite
-- Revenue of each genre, largest first.
SELECT books.genre, round(sum(sales.quantity * books.price), 2) AS revenue
FROM sales
JOIN books ON books.id = sales.book_id
GROUP BY books.genre
ORDER BY revenue DESC;
