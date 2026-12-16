alter table users add column if not exists payscrow_bank_code text not null default '';
alter table users add column if not exists payscrow_account_number text not null default '';
alter table users add column if not exists payscrow_account_name text not null default '';
