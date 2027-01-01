-- Launch catalogue hygiene and NDPA reminder columns.
-- Additive only. Do not rename earlier migrations, including the duplicate 015_ prefixes.

alter table applications add column if not exists decided_at timestamptz;
alter table applications add column if not exists id_document_delete_on timestamptz;
alter table applications add column if not exists id_document_reminder_sent_at timestamptz;

update courses
set status = 'archived'
where slug in (
  'web-development-cohort',
  'python-automation-cohort',
  'data-analytics-cohort',
  'cloud-devops-cohort',
  'cybersecurity-practitioner-cohort',
  'networking-fundamentals-self-paced',
  'ui-ux-design-self-paced',
  'digital-productivity-self-paced',
  'it-career-readiness-self-paced',
  'spreadsheets-for-support'
);

update cohorts
set status = 'cancelled', updated_at = now()
where id in (
  'cohort-web-2026-12',
  'cohort-python-2026-12',
  'cohort-data-2026-12',
  'cohort-cloud-2026-12',
  'cohort-security-2026-12'
);

update learning_paths set published = false where id in ('path-web', 'path-cloud', 'path-data');

insert into settings (key, value) values ('paid_checkout_enabled', 'false')
on conflict (key) do nothing;
