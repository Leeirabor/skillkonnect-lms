create table if not exists notifications (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  kind text not null,
  title text not null,
  message text not null default '',
  href text not null default '/notifications',
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index if not exists notifications_user_created_idx
  on notifications(user_id, created_at desc);

create index if not exists notifications_user_unread_idx
  on notifications(user_id) where read_at is null;

alter table notifications enable row level security;
alter table notifications force row level security;
create policy notifications_service on notifications for all
  using (current_setting('app.role', true) = 'service')
  with check (current_setting('app.role', true) = 'service');
grant select, insert, update, delete on notifications to app_user;
