-- Cohort delivery, career development, community and learner-success foundation.
-- Idempotent: safe to run once through the ordered migration runner.
alter table enrolments add column if not exists cohort_id text;

create table if not exists cohorts (
  id text primary key,
  name text not null,
  course_slug text not null references courses(slug) on delete restrict,
  instructor_id text references users(id) on delete set null,
  manager_id text references users(id) on delete set null,
  description text not null default '',
  status text not null default 'draft' check (status in ('draft','active','paused','completed','cancelled')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  enrolment_closes_at timestamptz not null,
  capacity integer not null default 25 check (capacity between 1 and 500),
  timezone text not null default 'Africa/Lagos',
  schedule jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (enrolment_closes_at <= starts_at)
);
create index if not exists cohorts_course_status_idx on cohorts(course_slug,status,starts_at);
create index if not exists cohorts_instructor_idx on cohorts(instructor_id);

create table if not exists cohort_sessions (
  id text primary key,
  cohort_id text not null references cohorts(id) on delete cascade,
  title text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  meeting_url text not null default '',
  location text not null default 'Online',
  session_type text not null default 'live' check (session_type in ('live','workshop','assessment','office_hours')),
  notes text not null default '',
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index if not exists cohort_sessions_time_idx on cohort_sessions(cohort_id,starts_at);

create table if not exists cohort_attendance (
  id text primary key,
  cohort_id text not null references cohorts(id) on delete cascade,
  session_id text not null references cohort_sessions(id) on delete cascade,
  student_id text not null references users(id) on delete cascade,
  status text not null check (status in ('present','late','absent','excused')),
  note text not null default '',
  marked_by text references users(id) on delete set null,
  marked_at timestamptz not null default now(),
  unique(session_id,student_id)
);
create index if not exists cohort_attendance_student_idx on cohort_attendance(student_id,marked_at desc);

create table if not exists learning_paths (
  id text primary key,
  slug text not null unique,
  title text not null,
  description text not null,
  career_goal text not null,
  skill_level text not null default 'beginner',
  estimated_weeks integer not null default 12,
  published boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists learning_path_courses (
  path_id text not null references learning_paths(id) on delete cascade,
  course_slug text not null references courses(slug) on delete cascade,
  position integer not null,
  primary key(path_id,course_slug),
  unique(path_id,position)
);

create table if not exists portfolio_projects (
  id text primary key,
  course_slug text not null references courses(slug) on delete cascade,
  title text not null,
  brief text not null,
  skills jsonb not null default '[]'::jsonb,
  evidence_guidance text not null default '',
  position integer not null default 1
);
create table if not exists project_submissions (
  id text primary key,
  project_id text not null references portfolio_projects(id) on delete cascade,
  student_id text not null references users(id) on delete cascade,
  summary text not null,
  repository_url text not null default '',
  demo_url text not null default '',
  evidence_url text not null default '',
  status text not null default 'submitted' check (status in ('submitted','reviewing','approved','revision_requested')),
  feedback text not null default '',
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by text references users(id) on delete set null,
  unique(project_id,student_id)
);

create table if not exists career_assessments (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  target_role text not null,
  skill_scores jsonb not null default '{}'::jsonb,
  readiness_score integer not null default 0 check (readiness_score between 0 and 100),
  recommendations jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create table if not exists mentorship_requests (
  id text primary key,
  student_id text not null references users(id) on delete cascade,
  mentor_id text references users(id) on delete set null,
  goal text not null,
  availability text not null default '',
  status text not null default 'requested' check (status in ('requested','matched','active','completed','declined')),
  created_at timestamptz not null default now()
);
create table if not exists community_groups (
  id text primary key,
  name text not null,
  description text not null default '',
  course_slug text references courses(slug) on delete set null,
  visibility text not null default 'enrolled' check (visibility in ('all_students','enrolled','cohort')),
  created_at timestamptz not null default now()
);
create table if not exists community_group_members (
  group_id text not null references community_groups(id) on delete cascade,
  user_id text not null references users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key(group_id,user_id)
);
create table if not exists community_posts (
  id text primary key,
  group_id text not null references community_groups(id) on delete cascade,
  user_id text not null references users(id) on delete cascade,
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);
create index if not exists community_posts_group_time_idx on community_posts(group_id,created_at desc);
create table if not exists community_replies (
  id text primary key,
  post_id text not null references community_posts(id) on delete cascade,
  user_id text not null references users(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);
create table if not exists learning_activity (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  activity_type text not null,
  reference_id text not null default '',
  occurred_at timestamptz not null default now()
);
create index if not exists learning_activity_user_time_idx on learning_activity(user_id,occurred_at desc);
create table if not exists learner_reminders (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  title text not null,
  body text not null default '',
  due_at timestamptz not null,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

alter table users add column if not exists low_bandwidth_mode boolean not null default false;
alter table users add column if not exists accessibility_preferences jsonb not null default '{}'::jsonb;

-- Course, cohort and learning content is inserted idempotently by the application seed routine.

-- All tables are accessed only through the service actor; student-facing queries are scoped in server code.
do $$
declare t text;
begin
  foreach t in array array['cohorts','cohort_sessions','cohort_attendance','learning_paths','learning_path_courses','portfolio_projects','project_submissions','career_assessments','mentorship_requests','community_groups','community_group_members','community_posts','community_replies','learning_activity','learner_reminders'] loop
    execute format('alter table %I enable row level security',t);
    execute format('alter table %I force row level security',t);
    execute format('drop policy if exists %I on %I',t || '_service',t);
    execute format('create policy %I on %I for all using (current_setting(''app.role'',true) = ''service'') with check (current_setting(''app.role'',true) = ''service'')',t || '_service',t);
    execute format('grant select,insert,update,delete on %I to app_user',t);
  end loop;
end $$;
