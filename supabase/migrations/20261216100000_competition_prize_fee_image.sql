-- Purpose
--   The student Competitions page shows a prize and an entry fee in rupees
--   (₹) and an admin-uploaded card image, but public.competitions only has
--   points_available: there is no prize, fee or image storage. This adds
--   prize_inr, entry_fee_inr and image_url (all defaulting safe: ₹0 prize,
--   ₹0 = Free entry, no image), extends list_competitions() to return them,
--   and adds admin_create_competition(), a security-definer RPC guarded by
--   public.is_course_admin() so admins can launch a competition (with the
--   uploaded image URL saved by the server) without service_role access.
--   The app reads the new columns with serde defaults, so pages keep working
--   before this migration is applied (prize/fee just show as absent).

-- Idempotency
--   ADD COLUMN IF NOT EXISTS; list_competitions() is dropped and recreated
--   (its return type changes, which CREATE OR REPLACE cannot do) with the
--   same body plus the three new columns; admin_create_competition() is
--   CREATE OR REPLACE. No data rows are inserted, updated or deleted.

-- Verification queries (read-only; run after applying)
--   select column_name, data_type, column_default from information_schema.columns
--    where table_schema = 'public' and table_name = 'competitions'
--      and column_name in ('prize_inr', 'entry_fee_inr', 'image_url');
--   -- expect 3 rows: integer default 0, integer default 0, text.
--   select title, prize_inr, entry_fee_inr, image_url from public.list_competitions() limit 5;
--   -- expect the three new values alongside the previous columns.

-- Rollback
--   Drop admin_create_competition() and recreate list_competitions() from
--   20261215150000_include_cancelled_in_list_competitions.sql (identical body
--   without the three new columns), then drop the columns:
--     drop function if exists public.admin_create_competition(text, text, text, timestamptz, timestamptz, timestamptz, integer, integer, integer, text);
--     alter table public.competitions
--       drop column if exists prize_inr,
--       drop column if exists entry_fee_inr,
--       drop column if exists image_url;

alter table public.competitions
  add column if not exists prize_inr integer not null default 0 check (prize_inr >= 0),
  add column if not exists entry_fee_inr integer not null default 0 check (entry_fee_inr >= 0),
  add column if not exists image_url text;

drop function if exists public.list_competitions();

create function public.list_competitions()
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
  is_registered boolean,
  prize_inr integer,
  entry_fee_inr integer,
  image_url text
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
    public.competition_effective_status(c.status, c.start_at, c.end_at) as status,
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
    ) as is_registered,
    c.prize_inr,
    c.entry_fee_inr,
    c.image_url
  from public.competitions c
  order by c.start_at desc;
$$;

revoke all on function public.list_competitions() from public, anon, authenticated;
grant execute on function public.list_competitions() to authenticated;

create or replace function public.admin_create_competition(
  p_title text,
  p_slug text,
  p_description text,
  p_start_at timestamptz,
  p_end_at timestamptz,
  p_registration_deadline timestamptz,
  p_points_available integer,
  p_prize_inr integer,
  p_entry_fee_inr integer,
  p_image_url text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_slug text;
begin
  if not public.is_course_admin() then
    raise exception 'Administrator access is required.';
  end if;
  if pg_catalog.length(pg_catalog.btrim(p_title)) = 0 then
    raise exception 'Title is required.';
  end if;
  if p_end_at <= p_start_at then
    raise exception 'End must be after the start.';
  end if;
  if p_registration_deadline > p_start_at then
    raise exception 'Registration deadline must be on or before the start.';
  end if;
  if p_points_available < 0 or p_prize_inr < 0 or p_entry_fee_inr < 0 then
    raise exception 'Points and rupee amounts cannot be negative.';
  end if;
  v_slug := pg_catalog.left(pg_catalog.btrim(p_slug), 60) || '-' || pg_catalog.left(pg_catalog.gen_random_uuid()::text, 8);
  insert into public.competitions (
    title, slug, description, start_at, end_at, registration_deadline,
    status, points_available, prize_inr, entry_fee_inr, image_url
  ) values (
    pg_catalog.btrim(p_title), v_slug,
    (case when p_description is null then '' else p_description end),
    p_start_at, p_end_at, p_registration_deadline,
    'upcoming', p_points_available, p_prize_inr, p_entry_fee_inr,
    (case when p_image_url is null or pg_catalog.btrim(p_image_url) = '' then null else pg_catalog.btrim(p_image_url) end)
  )
  returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.admin_create_competition(text, text, text, timestamptz, timestamptz, timestamptz, integer, integer, integer, text) from public, anon, authenticated;
grant execute on function public.admin_create_competition(text, text, text, timestamptz, timestamptz, timestamptz, integer, integer, integer, text) to authenticated;
