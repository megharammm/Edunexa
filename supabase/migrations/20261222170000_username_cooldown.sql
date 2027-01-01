-- Seven-day username cooldown. Apply after 20261222120100_student_handles.
-- Legacy handles without a recorded change remain eligible. Reapplying preserves timestamps.
-- Verify: select public.student_identity()->>'unlock_at_ms' as unlock_at_ms; -- signed in: 0 or future epoch ms
-- Rollback: restore only student_identity and rename_student_handle from 20261222120100;
-- retain the timestamp column to avoid losing history.
begin;
alter table public.student_handles add column if not exists username_changed_at
  timestamptz;
alter table public.student_handles alter column username_changed_at set default statement_timestamp();

create or replace function public.student_identity() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_build_object(
    'username', username, 'announcements', announcements,
    'unlock_at_ms', case when username_changed_at + interval '168 hours' > statement_timestamp()
      then ceil(extract(epoch from username_changed_at + interval '168 hours') * 1000)::bigint
      else 0 end)
    from public.student_handles where student_id = auth.uid()), '{}'::jsonb);
$$;

create or replace function public.rename_student_handle(candidate text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  desired text := lower(candidate collate "C");
  existing text;
  changed_at timestamptz;
begin
  if desired is null or desired collate "C" !~ '^[a-z0-9_.]{3,30}$' then
    raise check_violation using message = 'Invalid username';
  end if;
  -- Serialize simultaneous renames before checking the clock.
  select username, username_changed_at into strict existing, changed_at
    from public.student_handles where student_id = owner_id for update;
  if desired = existing then
    return;
  end if;
  if changed_at + interval '168 hours' > statement_timestamp() then
    raise sqlstate 'PT429' using message = 'Username change locked';
  end if;
  update public.student_handles set username = desired, username_changed_at = statement_timestamp()
    where student_id = owner_id;
end;
$$;

revoke all on function public.student_identity(), public.rename_student_handle(text) from public, anon;
grant execute on function public.student_identity(), public.rename_student_handle(text) to authenticated;
commit;
