-- Purpose
--   Durable per-student learning state so project drafts/checkpoints and guided
--   step state follow the authenticated student across browsers and devices.
--   localStorage remains an offline cache; this table is the account record.
--
-- Idempotency
--   Every statement is guarded (IF NOT EXISTS / DROP ... IF EXISTS), so this
--   migration can be re-run safely. It never deletes student data.
--
-- Verification query
--   select c.relname, c.relrowsecurity
--     from pg_class c where c.oid = 'public.learning_state'::regclass;
--   select policyname, cmd from pg_policies
--    where schemaname = 'public' and tablename = 'learning_state'
--    order by policyname;
--   -- Expect relrowsecurity = true and four own-row policies (SELECT/INSERT/UPDATE/DELETE).
--
-- Rollback
--   -- Export first if the table holds real student work:
--   --   copy (select * from public.learning_state) to '/tmp/learning_state.csv' csv header;
--   drop table if exists public.learning_state;
--   -- Dropping the table deletes stored drafts. Do that only with explicit approval.

create table if not exists public.learning_state (
  student_id uuid not null references auth.users (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  kind text not null check (kind in ('guided', 'project')),
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (student_id, lesson_id, kind)
);

create index if not exists learning_state_student_idx
  on public.learning_state (student_id, updated_at desc);

drop trigger if exists learning_state_set_updated_at on public.learning_state;
create trigger learning_state_set_updated_at
before update on public.learning_state
for each row execute function public.edunexa_set_updated_at();

alter table public.learning_state enable row level security;

drop policy if exists "Students view their learning state" on public.learning_state;
create policy "Students view their learning state"
on public.learning_state for select to authenticated
using (student_id = (select auth.uid()));

drop policy if exists "Students create their learning state" on public.learning_state;
create policy "Students create their learning state"
on public.learning_state for insert to authenticated
with check (
  student_id = (select auth.uid())
  and exists (
    select 1
    from public.lessons l
    join public.course_modules m on m.id = l.module_id
    join public.courses c on c.id = m.course_id
    join public.enrollments e on e.course_id = c.id
    where l.id = learning_state.lesson_id
      and l.is_published
      and c.is_published
      and e.student_id = (select auth.uid())
      and e.status in ('active', 'completed')
  )
);

drop policy if exists "Students update their learning state" on public.learning_state;
create policy "Students update their learning state"
on public.learning_state for update to authenticated
using (student_id = (select auth.uid()))
with check (
  student_id = (select auth.uid())
  and exists (
    select 1
    from public.lessons l
    join public.course_modules m on m.id = l.module_id
    join public.courses c on c.id = m.course_id
    join public.enrollments e on e.course_id = c.id
    where l.id = learning_state.lesson_id
      and l.is_published
      and c.is_published
      and e.student_id = (select auth.uid())
      and e.status in ('active', 'completed')
  )
);

drop policy if exists "Students delete their learning state" on public.learning_state;
create policy "Students delete their learning state"
on public.learning_state for delete to authenticated
using (student_id = (select auth.uid()));

revoke all on public.learning_state from anon, authenticated, public;
grant select, insert, update, delete on public.learning_state to authenticated;
grant all on public.learning_state to service_role;
