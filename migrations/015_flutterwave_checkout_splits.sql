alter table users add column if not exists payout_mobile text not null default '';
alter table users add column if not exists flutterwave_subaccount_id text;

alter table payments add column if not exists split_subaccount_id text;

create index if not exists payments_split_subaccount_idx
  on payments(split_subaccount_id) where split_subaccount_id is not null;
