create table users (
  id text primary key,
  email text not null unique,
  password_hash text not null,
  name text not null,
  role text not null default 'student',
  status text not null default 'active',
  email_verified_at timestamptz,
  location text not null default '',
  bio text not null default '',
  public_slug text not null unique,
  paystack_subaccount text not null default '',
  created_at timestamptz not null default now()
);

create table sessions (
  id text primary key,
  user_id text not null references users (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table email_tokens (
  id text primary key,
  user_id text not null references users (id) on delete cascade,
  purpose text not null,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz
);

create table rate_limits (
  bucket text primary key,
  hits integer not null,
  window_start timestamptz not null
);

create table settings (
  key text primary key,
  value text not null
);

create table courses (
  slug text primary key,
  title text not null,
  summary text not null,
  description text not null,
  category text not null,
  level text not null,
  duration text not null,
  formats jsonb not null,
  price_naira integer not null,
  subscription_eligible boolean not null default false,
  owner text not null,
  instructor_id text references users (id),
  instructor_name text not null default '',
  status text not null,
  objectives jsonb not null,
  prerequisites jsonb not null,
  audience text not null,
  boundaries jsonb not null,
  completion jsonb not null,
  image_public_id text not null default '',
  created_at timestamptz not null default now()
);

create table modules (
  id text primary key,
  course_slug text not null references courses (slug) on delete cascade,
  title text not null,
  week integer not null,
  outcome text not null default '',
  position integer not null
);

create table lessons (
  id text primary key,
  course_slug text not null references courses (slug) on delete cascade,
  module_id text not null references modules (id) on delete cascade,
  title text not null,
  minutes integer not null default 12,
  kind text not null,
  objective text not null default '',
  paragraphs jsonb not null,
  video_minutes integer,
  video_public_id text not null default '',
  video_provider text not null default '',
  lab_title text not null default '',
  lab_file text not null default '',
  lab_steps jsonb not null default '[]',
  quiz_id text,
  assignment_id text,
  check_prompt text not null default '',
  check_answer text not null default '',
  position integer not null
);

create table quizzes (
  id text primary key,
  course_slug text not null references courses (slug) on delete cascade,
  title text not null,
  pass_mark integer not null default 70,
  note text not null default '',
  questions jsonb not null
);

create table assignments (
  id text primary key,
  course_slug text not null references courses (slug) on delete cascade,
  title text not null,
  objective text not null default '',
  instructions jsonb not null,
  due_days integer,
  resource_title text not null default '',
  resource_file text not null default ''
);

create table enrolments (
  id text primary key,
  user_id text not null references users (id) on delete cascade,
  course_slug text not null references courses (slug),
  access text not null,
  status text not null,
  started_on timestamptz not null default now(),
  cohort_id text,
  unique (user_id, course_slug)
);

create table lesson_progress (
  user_id text not null references users (id) on delete cascade,
  lesson_id text not null references lessons (id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table quiz_attempts (
  id text primary key,
  user_id text not null references users (id) on delete cascade,
  quiz_id text not null references quizzes (id) on delete cascade,
  answers jsonb not null,
  correct integer not null,
  total integer not null,
  score_percent integer not null,
  passed boolean not null,
  created_at timestamptz not null default now()
);

create table submissions (
  id text primary key,
  assignment_id text not null references assignments (id) on delete cascade,
  user_id text not null references users (id) on delete cascade,
  status text not null,
  unique (assignment_id, user_id)
);

create table attempts (
  id text primary key,
  submission_id text not null references submissions (id) on delete cascade,
  body text not null,
  file_name text not null default '',
  file_data bytea,
  link_url text not null default '',
  days_late integer not null,
  penalty_percent integer not null,
  status text not null,
  grade integer,
  feedback text not null default '',
  submitted_at timestamptz not null default now()
);

create table posts (
  id text primary key,
  course_slug text not null references courses (slug) on delete cascade,
  user_id text not null references users (id) on delete cascade,
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create table replies (
  id text primary key,
  post_id text not null references posts (id) on delete cascade,
  user_id text not null references users (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table certificates (
  id text primary key,
  user_id text not null references users (id) on delete cascade,
  course_slug text not null references courses (slug),
  student_name text not null,
  course_title text not null,
  issued_on timestamptz not null default now(),
  unique (user_id, course_slug)
);

create table payments (
  id text primary key,
  user_id text not null references users (id) on delete cascade,
  reference text not null unique,
  description text not null,
  amount_naira integer not null,
  status text not null,
  kind text not null,
  course_slug text,
  plan_id text,
  instructor_share integer not null default 0,
  platform_share integer not null default 0,
  mode text not null,
  refund_reason text not null default '',
  created_at timestamptz not null default now()
);

create table subscriptions (
  id text primary key,
  user_id text not null references users (id) on delete cascade,
  plan_id text not null,
  status text not null,
  started_on timestamptz not null default now(),
  renews_on timestamptz not null
);

create table applications (
  id text primary key,
  user_id text not null references users (id) on delete cascade,
  areas text not null,
  outline text not null,
  status text not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create table support_requests (
  id text primary key,
  user_id text references users (id) on delete set null,
  topic text not null,
  body text not null,
  status text not null,
  opened_on timestamptz not null default now()
);

create table audit_log (
  id text primary key,
  actor_name text not null,
  action text not null,
  target text not null,
  created_at timestamptz not null default now()
);

create table email_log (
  id text primary key,
  to_addr text not null,
  subject text not null,
  body text not null,
  status text not null,
  created_at timestamptz not null default now()
);

create index enrolments_user_idx on enrolments (user_id);
create index payments_user_idx on payments (user_id);
create index quiz_attempts_user_idx on quiz_attempts (user_id, quiz_id);
create index posts_course_idx on posts (course_slug);

do $$ begin
  create role app_user nologin;
exception when duplicate_object then null;
end $$;

grant usage on schema public to app_user;
grant select, insert, update, delete on all tables in schema public to app_user;
