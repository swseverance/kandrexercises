-- Everyone's submissions to each exercise: how many compiled, and how many
-- of those passed every test. One row per exercise, added on its first
-- submission.
create table "exercise_stats" (
  "exerciseId" text not null primary key,
  "compiled" integer not null default 0,
  "passed" integer not null default 0
);
