alter table payments add column if not exists provider_reference text not null default '';
create index if not exists payments_provider_reference_idx on payments (provider_reference);
