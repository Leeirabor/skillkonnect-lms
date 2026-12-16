alter table users add column if not exists date_of_birth date;
alter table users add column if not exists portfolio_public boolean not null default false;
alter table users add column if not exists terms_version text not null default '';
alter table users add column if not exists terms_accepted_at timestamptz;

alter table applications add column if not exists terms_version text not null default '';
alter table applications add column if not exists terms_accepted_at timestamptz;

alter table lessons add column if not exists preview boolean not null default false;
alter table courses add column if not exists skills_line text not null default '';

alter table certificates add column if not exists listed boolean not null default true;
alter table certificates add column if not exists revoked_at timestamptz;
alter table certificates add column if not exists revoke_reason text not null default '';
alter table certificates add column if not exists skills_line text not null default '';
alter table certificates add column if not exists study_hours numeric not null default 0;
alter table certificates add column if not exists module_count integer not null default 0;

alter table payments add column if not exists net_naira integer not null default 0;
alter table payments add column if not exists vat_naira integer not null default 0;

create table if not exists guardian_consents (
  id text primary key,
  user_id text not null unique references users (id) on delete cascade,
  guardian_name text not null,
  guardian_email text not null,
  guardian_phone text not null,
  relationship text not null,
  consented_at timestamptz not null default now(),
  consent_ip text not null default '',
  consent_user_agent text not null default '',
  confirmed_at timestamptz,
  confirm_ip text not null default '',
  confirm_user_agent text not null default '',
  revoked_at timestamptz,
  revoked_by text,
  revoke_note text not null default ''
);

create table if not exists quiz_locks (
  user_id text not null references users (id) on delete cascade,
  quiz_id text not null references quizzes (id) on delete cascade,
  locked_until timestamptz not null,
  primary key (user_id, quiz_id)
);

alter table guardian_consents enable row level security;
alter table guardian_consents force row level security;
create policy guardian_consents_service on guardian_consents for all
  using (current_setting('app.role', true) = 'service')
  with check (current_setting('app.role', true) = 'service');

grant select, insert, update, delete on guardian_consents, quiz_locks to app_user;

alter table quiz_locks enable row level security;
alter table quiz_locks force row level security;
create policy quiz_locks_service on quiz_locks for all
  using (current_setting('app.role', true) = 'service')
  with check (current_setting('app.role', true) = 'service');
