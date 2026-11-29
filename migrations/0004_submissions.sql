-- What an exercise record needs beyond each test's status: the code last
-- submitted, and how it went in full ("results" is JSON: the compiler's
-- output and every test's output), so the exercise page can show it again.
alter table "exercise_record" add column "code" text not null default '';
alter table "exercise_record" add column "results" text;

-- Every submission a signed-in user has made, for the exercise page's
-- history. Only the newest few per user per exercise are kept.
create table "exercise_submission" (
  "id" text not null primary key,
  "userId" text not null references "user" ("id") on delete cascade,
  "exerciseId" text not null,
  "code" text not null,
  "status" text not null,
  "passed" integer not null,
  "total" integer not null,
  "createdAt" date not null
);

create index "exercise_submission_user_exercise_idx"
  on "exercise_submission" ("userId", "exerciseId", "createdAt");
