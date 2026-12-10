create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(btrim(title)) > 0),
  slug text not null unique check (length(btrim(slug)) > 0),
  description text not null default '',
  programming_language text not null check (length(btrim(programming_language)) > 0),
  level text not null check (level in ('Basic', 'Intermediate', 'Advanced')),
  price_inr integer not null default 0 check (price_inr >= 0),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.course_modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null check (length(btrim(title)) > 0),
  description text not null default '',
  sort_order integer not null check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (course_id, sort_order)
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.course_modules(id) on delete cascade,
  title text not null check (length(btrim(title)) > 0),
  content text not null default '',
  sort_order integer not null check (sort_order >= 0),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (module_id, sort_order)
);

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'completed', 'cancelled')),
  enrolled_at timestamptz not null default now(),
  unique (student_id, course_id)
);

create table if not exists public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  completed_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, lesson_id)
);

create table if not exists public.competitions (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(btrim(title)) > 0),
  slug text not null unique check (length(btrim(slug)) > 0),
  description text not null default '',
  start_at timestamptz not null,
  end_at timestamptz not null,
  registration_deadline timestamptz not null,
  status text not null default 'upcoming'
    check (status in ('upcoming', 'live', 'completed', 'cancelled')),
  points_available integer not null default 0 check (points_available >= 0),
  created_at timestamptz not null default now(),
  check (start_at < end_at),
  check (registration_deadline <= start_at)
);

create table if not exists public.competition_registrations (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  registered_at timestamptz not null default now(),
  status text not null default 'registered'
    check (status in ('registered', 'withdrawn')),
  unique (competition_id, student_id)
);

create table if not exists public.competition_questions (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  question_text text not null check (length(btrim(question_text)) > 0),
  options jsonb not null
    check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) > 0),
  correct_answer text not null,
  points integer not null default 1 check (points >= 0),
  sort_order integer not null check (sort_order >= 0),
  created_at timestamptz not null default now(),
  unique (competition_id, sort_order)
);

comment on column public.competition_questions.options is
  'Public choices as a JSON array of strings or objects with value/id and label/text; never include answer keys here.';
comment on column public.competition_questions.correct_answer is
  'Private answer value compared only by submit_competition_attempt; not exposed by student-facing RPCs.';

create table if not exists public.competition_attempts (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  score bigint not null default 0 check (score >= 0),
  correct_answers integer not null default 0 check (correct_answers >= 0),
  total_questions integer not null default 0 check (total_questions >= 0),
  points_awarded bigint not null default 0 check (points_awarded >= 0),
  submitted_at timestamptz not null default now(),
  check (correct_answers <= total_questions),
  unique (competition_id, student_id)
);

create index if not exists enrollments_student_status_idx
  on public.enrollments (student_id, status);
create index if not exists enrollments_course_idx
  on public.enrollments (course_id);
create index if not exists lesson_progress_student_idx
  on public.lesson_progress (student_id, completed_at desc);
create index if not exists competitions_status_start_idx
  on public.competitions (status, start_at);
create index if not exists competition_registrations_competition_status_idx
  on public.competition_registrations (competition_id, status);
create index if not exists competition_registrations_student_idx
  on public.competition_registrations (student_id, status);
create index if not exists competition_attempts_student_points_idx
  on public.competition_attempts (student_id, points_awarded desc);
create index if not exists competition_attempts_competition_idx
  on public.competition_attempts (competition_id);

create or replace function public.edunexa_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

drop trigger if exists courses_set_updated_at on public.courses;
create trigger courses_set_updated_at
before update on public.courses
for each row execute function public.edunexa_set_updated_at();

drop trigger if exists course_modules_set_updated_at on public.course_modules;
create trigger course_modules_set_updated_at
before update on public.course_modules
for each row execute function public.edunexa_set_updated_at();

drop trigger if exists lessons_set_updated_at on public.lessons;
create trigger lessons_set_updated_at
before update on public.lessons
for each row execute function public.edunexa_set_updated_at();

drop trigger if exists lesson_progress_set_updated_at on public.lesson_progress;
create trigger lesson_progress_set_updated_at
before update on public.lesson_progress
for each row execute function public.edunexa_set_updated_at();

alter table public.courses enable row level security;
alter table public.course_modules enable row level security;
alter table public.lessons enable row level security;
alter table public.enrollments enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.competitions enable row level security;
alter table public.competition_registrations enable row level security;
alter table public.competition_questions enable row level security;
alter table public.competition_attempts enable row level security;

drop policy if exists "Students view published courses" on public.courses;
create policy "Students view published courses"
on public.courses for select to authenticated
using (is_published);

drop policy if exists "Students view modules in published courses" on public.course_modules;
create policy "Students view modules in published courses"
on public.course_modules for select to authenticated
using (
  exists (
    select 1
    from public.courses c
    where c.id = course_modules.course_id
      and c.is_published
  )
);

drop policy if exists "Enrolled students view published lessons" on public.lessons;
create policy "Enrolled students view published lessons"
on public.lessons for select to authenticated
using (
  is_published
  and exists (
    select 1
    from public.course_modules m
    join public.courses c on c.id = m.course_id
    join public.enrollments e on e.course_id = c.id
    where m.id = lessons.module_id
      and c.is_published
      and e.student_id = (select auth.uid())
      and e.status in ('active', 'completed')
  )
);

drop policy if exists "Students view their enrollments" on public.enrollments;
create policy "Students view their enrollments"
on public.enrollments for select to authenticated
using (student_id = (select auth.uid()));

drop policy if exists "Students enroll in free courses" on public.enrollments;
create policy "Students enroll in free courses"
on public.enrollments for insert to authenticated
with check (
  student_id = (select auth.uid())
  and status = 'active'
  and exists (
    select 1
    from public.courses c
    where c.id = enrollments.course_id
      and c.is_published
      and c.price_inr = 0
  )
);

drop policy if exists "Students view their lesson progress" on public.lesson_progress;
create policy "Students view their lesson progress"
on public.lesson_progress for select to authenticated
using (student_id = (select auth.uid()));

drop policy if exists "Students mark accessible lessons complete" on public.lesson_progress;
create policy "Students mark accessible lessons complete"
on public.lesson_progress for insert to authenticated
with check (
  student_id = (select auth.uid())
  and exists (
    select 1
    from public.lessons l
    join public.course_modules m on m.id = l.module_id
    join public.courses c on c.id = m.course_id
    join public.enrollments e on e.course_id = c.id
    where l.id = lesson_progress.lesson_id
      and l.is_published
      and c.is_published
      and e.student_id = (select auth.uid())
      and e.status in ('active', 'completed')
  )
);

drop policy if exists "Students update their lesson progress" on public.lesson_progress;
create policy "Students update their lesson progress"
on public.lesson_progress for update to authenticated
using (student_id = (select auth.uid()))
with check (
  student_id = (select auth.uid())
  and exists (
    select 1
    from public.lessons l
    join public.course_modules m on m.id = l.module_id
    join public.courses c on c.id = m.course_id
    join public.enrollments e on e.course_id = c.id
    where l.id = lesson_progress.lesson_id
      and l.is_published
      and c.is_published
      and e.student_id = (select auth.uid())
      and e.status in ('active', 'completed')
  )
);

drop policy if exists "Students view their competition registrations" on public.competition_registrations;
create policy "Students view their competition registrations"
on public.competition_registrations for select to authenticated
using (student_id = (select auth.uid()));

drop policy if exists "Students register for eligible competitions" on public.competition_registrations;
create policy "Students register for eligible competitions"
on public.competition_registrations for insert to authenticated
with check (
  student_id = (select auth.uid())
  and status = 'registered'
  and exists (
    select 1
    from public.competitions c
    where c.id = competition_registrations.competition_id
      and c.status = 'upcoming'
      and c.registration_deadline >= pg_catalog.now()
      and c.start_at > pg_catalog.now()
  )
);

drop policy if exists "Students view their competition attempts" on public.competition_attempts;
create policy "Students view their competition attempts"
on public.competition_attempts for select to authenticated
using (student_id = (select auth.uid()));

drop policy if exists "Competition catalog is exposed through its RPC" on public.competitions;
drop policy if exists "Students view non-cancelled competitions" on public.competitions;
create policy "Students view non-cancelled competitions"
on public.competitions for select to authenticated
using (status <> 'cancelled');

drop policy if exists "Question keys are exposed only through the exam RPC" on public.competition_questions;
create policy "Question keys are exposed only through the exam RPC"
on public.competition_questions for select to authenticated
using (false);

drop policy if exists "Competition attempts cannot be changed by students" on public.competition_attempts;
create policy "Competition attempts cannot be changed by students"
on public.competition_attempts for all to authenticated
using (false)
with check (false);

revoke all on table
  public.courses,
  public.course_modules,
  public.lessons,
  public.enrollments,
  public.lesson_progress,
  public.competitions,
  public.competition_registrations,
  public.competition_questions,
  public.competition_attempts
from anon, authenticated;

grant select on public.courses, public.course_modules, public.lessons to authenticated;
grant select on public.competitions to authenticated;
grant select on public.enrollments, public.lesson_progress,
  public.competition_registrations, public.competition_attempts to authenticated;
grant insert (student_id, course_id) on public.enrollments to authenticated;
grant insert (student_id, lesson_id, completed_at) on public.lesson_progress to authenticated;
grant update (completed_at) on public.lesson_progress to authenticated;
grant insert (competition_id, student_id) on public.competition_registrations to authenticated;
grant all on public.courses, public.course_modules, public.lessons,
  public.competitions, public.competition_questions to service_role;
grant all on public.enrollments, public.lesson_progress,
  public.competition_registrations, public.competition_attempts to service_role;

create or replace function public.list_competitions()
returns table (
  id uuid,
  title text,
  slug text,
  description text,
  start_at timestamptz,
  end_at timestamptz,
  registration_deadline timestamptz,
  status text,
  points_available integer,
  registered_count bigint,
  is_registered boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    c.id,
    c.title,
    c.slug,
    c.description,
    c.start_at,
    c.end_at,
    c.registration_deadline,
    c.status,
    c.points_available,
    (
      select pg_catalog.count(*)
      from public.competition_registrations r
      where r.competition_id = c.id
        and r.status = 'registered'
    ) as registered_count,
    exists (
      select 1
      from public.competition_registrations mine
      where mine.competition_id = c.id
        and mine.student_id = (select auth.uid())
        and mine.status = 'registered'
    ) as is_registered
  from public.competitions c
  where c.status <> 'cancelled'
  order by c.start_at desc;
$$;

create or replace function public.get_competition_questions(p_competition_id uuid)
returns table (
  id uuid,
  question_text text,
  options jsonb,
  sort_order integer
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if not exists (
    select 1
    from public.competitions c
    join public.competition_registrations r
      on r.competition_id = c.id
     and r.student_id = (select auth.uid())
     and r.status = 'registered'
    where c.id = p_competition_id
      and c.status = 'live'
      and c.start_at <= pg_catalog.now()
      and c.end_at > pg_catalog.now()
  ) then
    raise exception 'Competition is not available for this account' using errcode = '42501';
  end if;

  if exists (
    select 1
    from public.competition_attempts a
    where a.competition_id = p_competition_id
      and a.student_id = (select auth.uid())
  ) then
    raise exception 'An attempt has already been submitted' using errcode = '23505';
  end if;

  return query
  select q.id, q.question_text, q.options, q.sort_order
  from public.competition_questions q
  where q.competition_id = p_competition_id
  order by q.sort_order;
end;
$$;

create or replace function public.submit_competition_attempt(
  p_competition_id uuid,
  p_answers jsonb
)
returns table (
  attempt_id uuid,
  score bigint,
  correct_answers integer,
  total_questions integer,
  points_awarded bigint,
  submitted_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student_id uuid := (select auth.uid());
  v_points_available integer;
  v_score bigint;
  v_correct_answers integer;
  v_total_questions integer;
  v_points_awarded bigint;
  v_attempt_id uuid;
  v_submitted_at timestamptz;
begin
  if v_student_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' then
    raise exception 'Answers must be an object keyed by question ID' using errcode = '22023';
  end if;

  select c.points_available
  into v_points_available
  from public.competitions c
  join public.competition_registrations r
    on r.competition_id = c.id
   and r.student_id = v_student_id
   and r.status = 'registered'
  where c.id = p_competition_id
    and c.status = 'live'
    and c.start_at <= pg_catalog.now()
    and c.end_at > pg_catalog.now()
  for update of c;

  if not found then
    raise exception 'Competition is not available for this account' using errcode = '42501';
  end if;

  if exists (
    select 1
    from public.competition_attempts a
    where a.competition_id = p_competition_id
      and a.student_id = v_student_id
  ) then
    raise exception 'An attempt has already been submitted' using errcode = '23505';
  end if;

  if exists (
    select 1
    from pg_catalog.jsonb_each(p_answers) answer
    where jsonb_typeof(answer.value) is distinct from 'string'
       or not exists (
         select 1
         from public.competition_questions q
         where q.competition_id = p_competition_id
           and q.id::text = answer.key
       )
  ) then
    raise exception 'Answers contain invalid question IDs or values' using errcode = '22023';
  end if;

  select
    pg_catalog.count(*) filter (
      where q.correct_answer = p_answers ->> q.id::text
    )::integer,
    pg_catalog.count(*)::integer,
    coalesce(
      pg_catalog.sum(q.points) filter (
        where q.correct_answer = p_answers ->> q.id::text
      ),
      0
    )::bigint
  into v_correct_answers, v_total_questions, v_score
  from public.competition_questions q
  where q.competition_id = p_competition_id;

  if v_total_questions = 0 then
    raise exception 'Competition has no questions' using errcode = '22023';
  end if;

  v_points_awarded := least(v_score, v_points_available)::bigint;

  insert into public.competition_attempts (
    competition_id,
    student_id,
    score,
    correct_answers,
    total_questions,
    points_awarded
  )
  values (
    p_competition_id,
    v_student_id,
    v_score,
    v_correct_answers,
    v_total_questions,
    v_points_awarded
  )
  returning id, submitted_at
  into v_attempt_id, v_submitted_at;

  return query
  select v_attempt_id, v_score, v_correct_answers, v_total_questions,
    v_points_awarded, v_submitted_at;
end;
$$;

create or replace function public.get_leaderboard(p_limit integer default 50)
returns table (
  rank bigint,
  full_name text,
  total_points bigint,
  competitions_participated bigint,
  is_you boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with totals as (
    select
      r.student_id,
      coalesce(pg_catalog.sum(a.points_awarded), 0)::bigint as total_points,
      pg_catalog.count(distinct r.competition_id)::bigint as competitions_participated
    from public.competition_registrations r
    left join public.competition_attempts a
      on a.competition_id = r.competition_id
     and a.student_id = r.student_id
    where r.status = 'registered'
    group by r.student_id
  ),
  ranked as (
    select
      pg_catalog.rank() over (order by t.total_points desc)::bigint as rank,
      coalesce(nullif(pg_catalog.btrim(p.full_name), ''), 'Student') as full_name,
      t.total_points,
      t.competitions_participated,
      t.student_id
    from totals t
    left join public.student_profiles p on p.id = t.student_id
  )
  select
    r.rank,
    r.full_name,
    r.total_points,
    r.competitions_participated,
    r.student_id = (select auth.uid()) as is_you
  from ranked r
  where r.rank <= greatest(1, least(coalesce(p_limit, 50), 100))
     or r.student_id = (select auth.uid())
  order by r.rank, r.full_name;
$$;

revoke all on function public.edunexa_set_updated_at() from public, anon, authenticated;
revoke all on function public.list_competitions() from public, anon, authenticated;
revoke all on function public.get_competition_questions(uuid) from public, anon, authenticated;
revoke all on function public.submit_competition_attempt(uuid, jsonb) from public, anon, authenticated;
revoke all on function public.get_leaderboard(integer) from public, anon, authenticated;
grant execute on function public.list_competitions() to authenticated;
grant execute on function public.get_competition_questions(uuid) to authenticated;
grant execute on function public.submit_competition_attempt(uuid, jsonb) to authenticated;
grant execute on function public.get_leaderboard(integer) to authenticated;
