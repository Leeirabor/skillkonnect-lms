create table if not exists google_signup_tokens (
  id text primary key,
  token_hash text not null unique,
  email text not null,
  google_sub text not null,
  expires_at timestamptz not null,
  consumed_at timestamptz
);

create index if not exists google_signup_tokens_expiry_idx
  on google_signup_tokens(expires_at) where consumed_at is null;

alter table google_signup_tokens enable row level security;
alter table google_signup_tokens force row level security;
create policy google_signup_tokens_service on google_signup_tokens for all
  using (current_setting('app.role', true) = 'service')
  with check (current_setting('app.role', true) = 'service');
grant select, insert, update, delete on google_signup_tokens to app_user;
