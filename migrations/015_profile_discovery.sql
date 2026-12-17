alter table users add column if not exists occupation text not null default '';
alter table users add column if not exists interests text[] not null default '{}';
