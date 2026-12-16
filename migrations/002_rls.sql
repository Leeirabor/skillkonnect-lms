do $$
declare
  t text;
begin
  foreach t in array array[
    'users', 'sessions', 'email_tokens', 'rate_limits', 'settings', 'courses', 'modules', 'lessons',
    'quizzes', 'assignments', 'enrolments', 'lesson_progress', 'quiz_attempts', 'submissions', 'attempts',
    'posts', 'replies', 'certificates', 'payments', 'subscriptions', 'applications', 'support_requests',
    'audit_log', 'email_log'
  ]
  loop
    execute format('alter table %I enable row level security', t);
    execute format('alter table %I force row level security', t);
    execute format(
      'create policy %I on %I for all using (current_setting(''app.role'', true) = ''service'') with check (current_setting(''app.role'', true) = ''service'')',
      t || '_service',
      t
    );
  end loop;
end $$;

create policy courses_read on courses for select using (
  status = 'published'
  or instructor_id = current_setting('app.user_id', true)
  or current_setting('app.role', true) in ('admin', 'course_manager')
);

create policy modules_read on modules for select using (
  exists (
    select 1 from courses c
    where c.slug = modules.course_slug
      and (
        c.status = 'published'
        or c.instructor_id = current_setting('app.user_id', true)
        or current_setting('app.role', true) in ('admin', 'course_manager')
      )
  )
);

create policy lessons_read on lessons for select using (
  exists (
    select 1 from courses c
    where c.slug = lessons.course_slug
      and (
        c.status = 'published'
        or c.instructor_id = current_setting('app.user_id', true)
        or current_setting('app.role', true) in ('admin', 'course_manager')
      )
  )
);

create policy assignments_read on assignments for select using (
  exists (select 1 from courses c where c.slug = assignments.course_slug and c.status = 'published')
  or current_setting('app.role', true) in ('admin', 'course_manager', 'instructor')
);

create policy certificates_public on certificates for select using (true);

create policy enrol_self on enrolments for select using (user_id = current_setting('app.user_id', true));
create policy enrol_staff on enrolments for select using (current_setting('app.role', true) in ('admin', 'course_manager', 'instructor'));

create policy progress_self on lesson_progress for all
  using (user_id = current_setting('app.user_id', true))
  with check (user_id = current_setting('app.user_id', true));

create policy quiz_self on quiz_attempts for all
  using (user_id = current_setting('app.user_id', true))
  with check (user_id = current_setting('app.user_id', true));

create policy submission_self on submissions for all
  using (user_id = current_setting('app.user_id', true))
  with check (user_id = current_setting('app.user_id', true));

create policy attempt_self on attempts for select using (
  exists (select 1 from submissions s where s.id = attempts.submission_id and s.user_id = current_setting('app.user_id', true))
);

create policy attempt_self_insert on attempts for insert with check (
  exists (select 1 from submissions s where s.id = attempts.submission_id and s.user_id = current_setting('app.user_id', true))
);

create policy posts_course on posts for select using (
  exists (select 1 from courses c where c.slug = posts.course_slug and c.status = 'published')
);

create policy posts_write on posts for insert with check (user_id = current_setting('app.user_id', true));

create policy replies_read on replies for select using (
  exists (select 1 from posts p where p.id = replies.post_id)
);

create policy replies_write on replies for insert with check (user_id = current_setting('app.user_id', true));

create policy users_self on users for select using (
  id = current_setting('app.user_id', true)
  or current_setting('app.role', true) in ('admin', 'course_manager')
);

create policy users_self_update on users for update
  using (id = current_setting('app.user_id', true) or current_setting('app.role', true) = 'admin')
  with check (id = current_setting('app.user_id', true) or current_setting('app.role', true) = 'admin');

create policy pay_self on payments for select using (
  user_id = current_setting('app.user_id', true)
  or current_setting('app.role', true) in ('admin', 'course_manager', 'instructor')
);

create policy sub_self on subscriptions for select using (
  user_id = current_setting('app.user_id', true)
  or current_setting('app.role', true) = 'admin'
);

create policy settings_read on settings for select using (true);
