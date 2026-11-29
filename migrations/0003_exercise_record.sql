-- Where each signed-in user stands on each exercise: one row per user per
-- exercise they have submitted. "testStatuses" is JSON, test id to
-- "passed" or "failed", from the last time their code ran.
create table "exercise_record" (
  "userId" text not null references "user" ("id") on delete cascade,
  "exerciseId" text not null,
  "testStatuses" text not null,
  "updatedAt" date not null,
  primary key ("userId", "exerciseId")
);
