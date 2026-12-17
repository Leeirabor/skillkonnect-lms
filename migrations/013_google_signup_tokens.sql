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
