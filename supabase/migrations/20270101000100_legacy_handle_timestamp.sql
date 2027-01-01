-- Purpose: allow legacy handles with no known change time on installations
-- that applied the original NOT NULL version of the cooldown migration.
-- Idempotent: dropping NOT NULL again is safe. Existing timestamps and the
-- default for newly created handles are preserved.
-- Verify: select is_nullable,column_default from information_schema.columns
-- where table_schema='public' and table_name='student_handles'
-- and column_name='username_changed_at'; -- YES, statement_timestamp()
-- Rollback: only once no null values remain, run ALTER TABLE public.student_handles
-- ALTER COLUMN username_changed_at SET NOT NULL. Do not invent missing dates.
alter table public.student_handles alter column username_changed_at drop not null;