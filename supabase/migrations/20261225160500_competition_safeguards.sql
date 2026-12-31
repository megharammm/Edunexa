-- Purpose: reject unverified paid entries and freeze questions at kickoff.
-- Idempotent: replace functions and triggers; no data or existing ACL changes.
-- Verify (expect four enabled triggers):
-- select tgname, tgenabled from pg_trigger where tgname in
-- ('guard_competition_registration','guard_competition_questions','guard_competition_start','guard_question_truncate');
-- Rollback: drop each trigger on its table below, then drop the two functions.
-- This reopens paid registration and post-start edits.

create or replace function public.guard_competition_registration()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  fee integer;
begin
  -- Lock even free rows so a concurrent fee update cannot race this decision.
  select entry_fee_inr into fee from public.competitions
  where id = new.competition_id for share;
  if fee > 0 then
    raise exception 'payment_verification_required' using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke all on function public.guard_competition_registration() from public, anon, authenticated;
create or replace trigger guard_competition_registration
before insert or update on public.competition_registrations
for each row when (new.status = 'registered')
execute function public.guard_competition_registration();

create or replace function public.guard_competition_questions()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  starts timestamptz;
begin
  if tg_op = 'TRUNCATE' then
    if exists (select 1 from public.competition_questions q
               join public.competitions c on c.id = q.competition_id
               where c.start_at <= clock_timestamp()) then
      raise exception 'competition_questions_locked' using errcode = '23514';
    end if;
    return null;
  end if;
  if tg_table_name = 'competitions' then
    -- Prevent reopening the edit window or cascading a question deletion.
    if old.start_at <= clock_timestamp() and
       (tg_op = 'DELETE' or new.start_at > clock_timestamp()) then
      raise exception 'competition_questions_locked' using errcode = '23514';
    end if;
  else
    -- Lock both parents on moves. Check wall time after any lock wait.
    for starts in
      select c.start_at from public.competitions c
      where c.id in (old.competition_id, new.competition_id)
      order by c.id for share
    loop
      if starts <= clock_timestamp() then
        raise exception 'competition_questions_locked' using errcode = '23514';
      end if;
    end loop;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

revoke all on function public.guard_competition_questions() from public, anon, authenticated;
create or replace trigger guard_competition_questions
before insert or update or delete on public.competition_questions
for each row execute function public.guard_competition_questions();

create or replace trigger guard_competition_start
before update of start_at or delete on public.competitions
for each row execute function public.guard_competition_questions();

create or replace trigger guard_question_truncate
before truncate on public.competition_questions
for each statement execute function public.guard_competition_questions();
