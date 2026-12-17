create table if not exists lesson_resources (
  id text primary key,
  lesson_id text not null references lessons(id) on delete cascade,
  course_slug text not null references courses(slug) on delete cascade,
  title text not null,
  file_name text not null,
  mime_type text not null,
  file_data bytea not null,
  created_at timestamptz not null default now()
);

create index if not exists lesson_resources_lesson_idx on lesson_resources(lesson_id, created_at);
alter table lesson_resources enable row level security;
alter table lesson_resources force row level security;
create policy lesson_resources_service on lesson_resources for all
  using (current_setting('app.role', true) = 'service')
  with check (current_setting('app.role', true) = 'service');
grant select, insert, update, delete on lesson_resources to app_user;
