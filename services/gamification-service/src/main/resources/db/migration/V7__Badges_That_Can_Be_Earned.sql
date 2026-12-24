-- There is no forum, so nobody could earn these two.
DELETE FROM gamification_schema.badges WHERE code IN ('SOCIAL_FIRST', 'SOCIAL_HELPER');

-- The courses have 88 lessons.
UPDATE gamification_schema.badges
SET code = 'LESSONS_75', description = 'Complete 75 lessons', icon_url = '/assets/badges/lessons-75.svg',
    criteria = '{"type": "completion", "threshold": 75}'
WHERE code = 'LESSONS_100';

UPDATE gamification_schema.badges SET description = 'Finish every lesson of a module' WHERE code = 'MODULE_COMPLETE';
UPDATE gamification_schema.badges SET description = 'Finish every lesson of a level' WHERE code = 'LEVEL_UP';
UPDATE gamification_schema.badges
SET description = 'Finish a new lesson in under 5 minutes with more than 90%' WHERE code = 'QUICK_LEARNER';
UPDATE gamification_schema.badges
SET description = 'Know 50 flashcards well: they stay away for more than three weeks' WHERE code = 'SRS_MASTER';
