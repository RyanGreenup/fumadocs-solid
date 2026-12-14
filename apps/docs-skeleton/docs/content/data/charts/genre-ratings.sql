-- database: ../bookshop.sqlite
-- Reviews and average rating of each genre.
SELECT
  books.genre,
  count(*) AS reviews,
  round(avg(reviews.rating), 2) AS rating
FROM reviews
JOIN books ON books.id = reviews.book_id
GROUP BY books.genre
ORDER BY books.genre;
