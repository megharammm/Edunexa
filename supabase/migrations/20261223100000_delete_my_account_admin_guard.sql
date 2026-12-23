-- Purpose
--   Forward-only follow-up to 20261222230000_delete_my_account.sql (applied
--   on staging, not yet on production). Permanent self-deletion must not
--   remove the final active course administrator, and two concurrent
--   administrator deletions must not be able to remove every administrator.
--   This replaces public.delete_my_account(uuid,text) with the same
--   signature, parameter names and boolean return type: the frontend
--   contract is unchanged.
--
--   The price-approval restriction
--   (courses.price_approved_by -> auth.users ON DELETE RESTRICT) is
--   deliberately preserved. An administrator who approved a course price
--   cannot delete their account until the owner reassigns that approval
--   through a separately reviewed policy; historical approval data is never
--   silently removed.
--
-- Idempotency
--   CREATE OR REPLACE of the same signature plus re-applied REVOKE/GRANT.
--   Re-running is safe: no duplicate function, no widened privileges, no
--   data changes.
--
-- Verification queries (read-only; run after applying)
--   select to_regprocedure('public.delete_my_account(uuid,text)') is not null; -- true
--   select pg_get_function_result('public.delete_my_account(uuid,text)'::regprocedure); -- boolean
--   select prosecdef, proconfig, pg_get_userbyid(proowner)
--     from pg_proc where oid='public.delete_my_account(uuid,text)'::regprocedure;
--     -- expect true, {search_path=}, postgres (owner needs BYPASSRLS)
--   select has_function_privilege('anon', 'public.delete_my_account(uuid,text)', 'execute'); -- false
--   select has_function_privilege('authenticated', 'public.delete_my_account(uuid,text)', 'execute'); -- true
--
-- Rollback
--   Reapply public.delete_my_account(uuid,text) from
--   20261222230000_delete_my_account.sql, then re-run its REVOKE/GRANT lines.
--   This migration changes no data; rollback only removes the guard.

begin;

create or replace function public.delete_my_account(expected_id uuid, confirmation text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null or me is distinct from expected_id then
    return false;
  end if;
  if confirmation is null or confirmation = '' then
    return false;
  end if;

  -- Serialize administrator deletions for the rest of this transaction.
  -- Without the lock, two concurrent calls could each see two administrators
  -- and both delete, leaving none. The key is private to this function.
  if exists (select 1 from public.course_admins where user_id = me) then
    perform pg_catalog.pg_advisory_xact_lock(748159263741852);
    if (select count(*) from public.course_admins) <= 1 then
      raise exception 'cannot delete the final administrator'
        using errcode = '42501';
    end if;
  end if;

  delete from auth.users as u
  where u.id = me
    and u.id = expected_id
    and u.email::text collate "C" = confirmation;
  return found;
end;
$$;

revoke all on function public.delete_my_account(uuid,text) from public, anon;
grant execute on function public.delete_my_account(uuid,text) to authenticated;

commit;
