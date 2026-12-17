alter table assignments
  add column if not exists module_id text references modules(id) on delete set null,
  add column if not exists kind text not null default 'assignment';

update assignments a
set module_id = (
  select m.id from modules m
  where m.course_slug = a.course_slug
  order by m.position
  limit 1
)
where a.module_id is null;

do $$ begin
  alter table assignments add constraint assignments_kind_check
    check (kind in ('assignment', 'lab', 'capstone'));
exception when duplicate_object then null;
end $$;

create index if not exists assignments_course_module_idx
  on assignments(course_slug, module_id);
