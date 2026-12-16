alter table users
  add column if not exists payout_bank_code text not null default '',
  add column if not exists payout_account_number text not null default '',
  add column if not exists payout_account_name text not null default '',
  add column if not exists payout_account_verified_at timestamptz;

create table if not exists instructor_earnings (
  id text primary key,
  payment_id text not null unique references payments(id) on delete cascade,
  instructor_id text not null references users(id) on delete cascade,
  course_slug text not null references courses(slug),
  amount_naira integer not null check (amount_naira > 0),
  status text not null default 'pending',
  eligible_on timestamptz,
  payout_id text,
  created_at timestamptz not null default now()
);

create table if not exists instructor_payouts (
  id text primary key,
  instructor_id text not null references users(id),
  gross_amount integer not null check (gross_amount > 0),
  transfer_fee integer not null default 0,
  transfer_amount integer not null default 0,
  status text not null,
  transfer_reference text not null unique,
  transfer_id text,
  provider_status text not null default '',
  failure_reason text not null default '',
  admin_note text not null default '',
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

alter table instructor_earnings enable row level security;
alter table instructor_earnings force row level security;
create policy instructor_earnings_service on instructor_earnings for all
  using (current_setting('app.role', true) = 'service')
  with check (current_setting('app.role', true) = 'service');

alter table instructor_payouts enable row level security;
alter table instructor_payouts force row level security;
create policy instructor_payouts_service on instructor_payouts for all
  using (current_setting('app.role', true) = 'service')
  with check (current_setting('app.role', true) = 'service');

create index if not exists instructor_earnings_eligible_idx
  on instructor_earnings (instructor_id, status, eligible_on);
create index if not exists instructor_payouts_instructor_idx
  on instructor_payouts (instructor_id, created_at desc);

grant select, insert, update, delete on instructor_earnings, instructor_payouts to app_user;

alter table instructor_earnings add column if not exists rejection_reason text not null default '';
