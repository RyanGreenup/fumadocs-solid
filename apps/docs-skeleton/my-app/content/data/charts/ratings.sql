-- database: ../bookshop.sqlite
-- How many reviews gave each number of stars.
SELECT rating || ' star' || iif(rating = 1, '', 's') AS stars, count(*) AS reviews
FROM reviews
GROUP BY rating
ORDER BY rating;
