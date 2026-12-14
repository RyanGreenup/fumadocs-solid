-- database: ./bookshop.sqlite
-- Every book with its author and what it has sold, best sellers first.
SELECT
  books.title,
  authors.name AS author,
  authors.country,
  books.genre,
  books.published,
  books.price,
  coalesce(sum(sales.quantity), 0) AS copiesSold,
  round(coalesce(sum(sales.quantity), 0) * books.price, 2) AS revenue
FROM books
JOIN authors ON authors.id = books.author_id
LEFT JOIN sales ON sales.book_id = books.id
GROUP BY books.id
ORDER BY copiesSold DESC, books.title;
