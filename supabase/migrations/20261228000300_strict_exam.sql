-- Purpose: serialize strict exam events and score only accepted snapshots.
-- Idempotent: keep existing drafts, replace routines and reapply privileges.
-- Verify (true, false, false):
-- select has_function_privilege('authenticated','public.exam_event(uuid,jsonb)','execute'),
--        has_function_privilege('authenticated','public.finalize_exam(uuid,uuid)','execute'),
--        has_function_privilege('authenticated','public.submit_competition_attempt(uuid,jsonb)','execute');
-- Rollback: drain sessions, restore get_competition_questions(uuid) from
-- 20261215120000_dynamic_competition_status.sql, archive exam_drafts, drop exam_event(uuid,jsonb),
-- finalize_exam(uuid,uuid), then exam_drafts. Grant execute on function
-- public.submit_competition_attempt(uuid,jsonb) to authenticated (restores bypass).
-- Already scored attempts remain intact.

create table if not exists public.exam_drafts (
  competition_id uuid not null,
  student_id uuid not null,
  deadline timestamptz not null,
  revision bigint not null default 0,
  answers jsonb not null default '{}',
  flags jsonb not null default '[]',
  incidents text[] not null default '{}',
  primary key (competition_id,student_id),
  foreign key (competition_id,student_id)
    references public.competition_registrations(competition_id,student_id) on delete cascade
);
alter table public.exam_drafts enable row level security;
revoke all on public.exam_drafts from public, anon, authenticated;

-- Same exact-value score and award cap as submit_competition_attempt.
-- Caller holds the registration lock, including on post-deadline recovery.
create or replace function public.finalize_exam(p_competition_id uuid,p_student_id uuid)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  insert into public.competition_attempts
    (competition_id,student_id,score,correct_answers,total_questions,points_awarded,submitted_at)
  select p_competition_id,p_student_id,r.score,r.correct,r.total,least(r.score,c.points_available),clock_timestamp()
  from public.competitions c
  join public.exam_drafts d on d.competition_id=c.id
  cross join lateral (
    select count(*) as total, count(*) filter (where correct) as correct,
           coalesce(sum(points) filter (where correct),0) as score
    from (
      select q.points,q.correct_answer=d.answers->>q.id::text as correct
      from public.competition_questions q where q.competition_id=c.id
    ) graded
  ) r
  where c.id=p_competition_id and d.student_id=p_student_id and r.total>0;
  if not found then
    raise exception 'Missing draft or questions' using errcode='22023';
  end if;
end $$;
revoke all on function public.finalize_exam(uuid,uuid) from public,anon,authenticated;
revoke all on function public.submit_competition_attempt(uuid,jsonb) from public,anon,authenticated;

create or replace function public.exam_event(p_competition_id uuid,p_event jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  student uuid := auth.uid();
  kind text := p_event->>'type';
  incident text := p_event->>'id';
  c public.competitions%rowtype;
  d public.exam_drafts%rowtype;
  started boolean;
  submitted boolean;
  stale boolean := false;
  changed boolean := false;
  cutoff timestamptz;
begin
  if student is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if kind is null or kind not in ('state','start','save','incident','finish','deadline') then
    raise exception 'Invalid exam event' using errcode='22023';
  end if;

  -- Registration exists even before Start. Serialize only this student's events.
  select co.* into c from public.competitions co
  join public.competition_registrations r on r.competition_id=co.id
  where co.id=p_competition_id and r.student_id=student and r.status='registered'
  for share of co for update of r;
  if not found or c.status='cancelled' or clock_timestamp()<c.start_at then
    raise exception 'Competition unavailable' using errcode='42501';
  end if;

  select * into d from public.exam_drafts
  where competition_id=c.id and student_id=student;
  started := found;
  cutoff := least(c.end_at,d.deadline);
  submitted := exists(select from public.competition_attempts where competition_id=c.id and student_id=student);

  if not submitted and not started and kind='start' and clock_timestamp()<cutoff then
    if not exists(select from public.competition_questions where competition_id=c.id) then
      raise exception 'Competition has no questions' using errcode='22023';
    end if;
    insert into public.exam_drafts(competition_id,student_id,deadline)
    values(c.id,student,cutoff) returning * into d;
    started := true;
  end if;

  if started and not submitted then
    if clock_timestamp()<cutoff then
      if kind='save' then
        if jsonb_typeof(p_event->'revision') is distinct from 'number'
          or jsonb_typeof(p_event->'answers') is distinct from 'object'
          or jsonb_typeof(p_event->'flags') is distinct from 'array' then
          raise exception 'Invalid snapshot' using errcode='22023';
        end if;
        if p_event->'revision' <> to_jsonb(d.revision) then
          stale := true;
        else
          -- Match the UI's string, numeric and object value/id choices.
          if exists (
            select from jsonb_each(p_event->'answers') a
            where jsonb_typeof(a.value)<>'string' or not exists (
              select from public.competition_questions q
              cross join lateral jsonb_array_elements(q.options) o(opt)
              cross join lateral (select coalesce(opt->'value',opt->'id',opt) as val) v
              where q.competition_id=c.id and q.id::text=a.key
                and jsonb_typeof(val) in ('string','number') and a.value=to_jsonb(val #>> '{}')
            )
          ) or exists (
            select from jsonb_array_elements(p_event->'flags') f
            where not exists (select from public.competition_questions q
              where q.competition_id=c.id and to_jsonb(q.id::text)=f.value)
          ) then raise exception 'Invalid answer or flag' using errcode='22023'; end if;
          d.answers := p_event->'answers';
          d.flags := p_event->'flags';
          changed := true;
        end if;
      elsif kind='incident' then
        if jsonb_typeof(p_event->'id') is distinct from 'string'
          or length(btrim(incident))=0 or length(incident)>128 then
          raise exception 'Invalid incident id' using errcode='22023';
        end if;
        if not incident=any(d.incidents) then
          d.incidents := array_append(d.incidents,incident);
          changed := true;
        end if;
      end if;
    end if;

    -- Recheck wall time after validation; a late candidate never replaces the draft.
    if changed then
      update public.exam_drafts set answers=d.answers,flags=d.flags,
        incidents=d.incidents,revision=d.revision+1
      where competition_id=c.id and student_id=student and clock_timestamp()<cutoff;
      select * into strict d from public.exam_drafts where competition_id=c.id and student_id=student;
    end if;
    if cardinality(d.incidents)>=2 or clock_timestamp()>=cutoff
       or (kind='finish' and p_event->'revision'=to_jsonb(d.revision)) then
      perform public.finalize_exam(c.id,student);
      submitted := true;
    elsif kind='finish' then
      -- Missing or mismatched revision: return the locked snapshot for review.
      stale := true;
    end if;
  elsif not submitted and kind in ('save','incident','finish') then
    raise exception 'Exam has not started' using errcode='42501';
  end if;

  return jsonb_build_object('started',started,'submitted',submitted,'stale',stale,
    'revision',coalesce(d.revision,0),'answers',coalesce(d.answers,'{}'),
    'flags',coalesce(d.flags,'[]'),'strikes',coalesce(cardinality(d.incidents),0),
    'deadline',cutoff,'server_time',clock_timestamp());
end $$;
revoke all on function public.exam_event(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.exam_event(uuid,jsonb) to authenticated;

-- Serialize reads with start/finish and preserve JSONB numeric scale across clients.
create or replace function public.get_competition_questions(p_competition_id uuid)
returns table (id uuid, question_text text, options jsonb, sort_order integer)
language plpgsql security definer set search_path = '' as $$
declare
  student uuid := auth.uid();
  cutoff timestamptz;
begin
  if student is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select least(c.end_at,d.deadline) into cutoff
  from public.competitions c
  join public.competition_registrations r on r.competition_id=c.id
  join public.exam_drafts d using (competition_id,student_id)
  where c.id=p_competition_id and r.student_id=student and r.status='registered'
    and c.status<>'cancelled' and c.start_at<=clock_timestamp()
  for share of c,r;
  if not found or clock_timestamp()>=cutoff then
    raise exception 'Competition unavailable' using errcode='42501';
  end if;
  if exists(select from public.competition_attempts where competition_id=p_competition_id and student_id=student) then
    raise exception 'An attempt has already been submitted' using errcode='23505';
  end if;

  return query
  select q.id,q.question_text,(
    select jsonb_agg(case jsonb_typeof(opt)
      when 'number' then to_jsonb(opt::text)
      when 'object' then opt
        || case when jsonb_typeof(opt->'value')='number' then jsonb_build_object('value',opt->>'value') else '{}'::jsonb end
        || case when jsonb_typeof(opt->'id')='number' then jsonb_build_object('id',opt->>'id') else '{}'::jsonb end
      else opt end order by pos)
    from jsonb_array_elements(q.options) with ordinality as choices(opt,pos)
  ),q.sort_order
  from public.competition_questions q
  where q.competition_id=p_competition_id
  order by q.sort_order;
end $$;
revoke all on function public.get_competition_questions(uuid) from public,anon,authenticated;
grant execute on function public.get_competition_questions(uuid) to authenticated;

-- Deployment precondition: enable Supabase pg_cron before migrating, or run
-- this migration again as the same trusted owner after enabling it. Otherwise
-- an external owner job must issue select public.sweep_expired_exams() every minute.
-- Verify one active job, correct database/owner and recent successful executions:
-- select jobid,active,schedule,command,database,username from cron.job
-- where jobname='edunexa-strict-exam-expiry';
-- select status,start_time,return_message from cron.job_run_details join cron.job using(jobid)
-- where jobname='edunexa-strict-exam-expiry' order by start_time desc limit 5;
-- Rollback first: select cron.unschedule('edunexa-strict-exam-expiry') if scheduled,
-- then drop function public.sweep_expired_exams() and index public.exam_drafts_deadline_idx.
create index if not exists exam_drafts_deadline_idx
  on public.exam_drafts(deadline,competition_id,student_id);

create or replace function public.sweep_expired_exams()
returns integer language plpgsql security invoker set search_path = '' as $$
declare
  item record;
  graded integer := 0;
begin
  -- Match exam_event's locks. Busy registrations wait for the next sweep.
  for item in
    select d.competition_id,d.student_id
    from public.exam_drafts d
    join public.competitions c on c.id=d.competition_id
    join public.competition_registrations r using (competition_id,student_id)
    where r.status='registered' and c.status<>'cancelled'
      and c.start_at<=statement_timestamp()
      and least(d.deadline,c.end_at)<=statement_timestamp()
      and not exists (select from public.competition_attempts a
        where a.competition_id=d.competition_id and a.student_id=d.student_id)
    order by d.deadline,d.competition_id,d.student_id
    limit 100
    for share of c skip locked for update of r skip locked
  loop
    -- A student could have committed after the candidate query took its snapshot.
    if not exists (select from public.competition_attempts a
      where a.competition_id=item.competition_id and a.student_id=item.student_id) then
      perform public.finalize_exam(item.competition_id,item.student_id);
      graded := graded+1;
    end if;
  end loop;
  return graded;
end $$;
revoke all on function public.sweep_expired_exams() from public,anon,authenticated,service_role;

do $$
begin
  if exists(select from pg_extension where extname='pg_cron') then
    perform cron.schedule('edunexa-strict-exam-expiry','* * * * *','select public.sweep_expired_exams()');
  else
    raise warning 'Exam expiry unscheduled: enable pg_cron and rerun migration or schedule owner sweep every minute';
  end if;
end $$;
