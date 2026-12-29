-- Purpose: enable scheduled grading for abandoned strict exams on Supabase.
-- Idempotent: leave existing installations intact. External schedulers supported elsewhere.
-- Verify: select extversion from pg_extension where extname='pg_cron';
-- Rollback: unschedule the exam job first; only drop the extension if installed
-- by this migration and no other jobs depend on it.
do $enable$
begin
  if exists(select from pg_available_extensions where name='pg_cron') then
    create extension if not exists pg_cron;
  end if;
end $enable$;
