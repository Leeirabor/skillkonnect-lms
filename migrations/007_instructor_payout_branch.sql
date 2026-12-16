alter table users
  add column if not exists payout_branch_code text not null default '';
