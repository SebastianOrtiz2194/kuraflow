-- A short name and a sign for each lesson, for the route on the dashboard.
-- The seeder fills them in for lessons that already exist.
ALTER TABLE lessons ADD COLUMN short_title VARCHAR(20);
ALTER TABLE lessons ADD COLUMN sign VARCHAR(10);
