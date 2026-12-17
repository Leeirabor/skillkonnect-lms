create table if not exists course_reviews (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  course_slug text not null references courses(slug) on delete cascade,
  course_rating integer not null check (course_rating between 1 and 5),
  instructor_rating integer not null check (instructor_rating between 1 and 5),
  review text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, course_slug)
);

create index if not exists course_reviews_course_idx on course_reviews(course_slug);
create index if not exists course_reviews_created_idx on course_reviews(created_at desc);

alter table course_reviews enable row level security;
alter table course_reviews force row level security;
create policy course_reviews_service on course_reviews for all
  using (current_setting('app.role', true) = 'service')
  with check (current_setting('app.role', true) = 'service');
grant select, insert, update, delete on course_reviews to app_user;
