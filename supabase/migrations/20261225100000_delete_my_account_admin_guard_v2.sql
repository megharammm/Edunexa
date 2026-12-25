-- Purpose
--   Forward-only follow-up to 20261222230000_delete_my_account.sql (applied
--   on staging, not yet on production) and superseding the email-check
--   ordering of 20261223100000_delete_my_account_admin_guard.sql.
--   Permanent self-deletion must not remove the final active course
--   administrator, and two concurrent administrator deletions must not be
--   able to remove every administrator.
--
--   Ordering fix vs. 20261223100000: caller identity and the exact email
--   confirmation are verified FIRST and return boolean false on mismatch
--   (the same result as every other rejected confirmation), and only then
--   is the final-administrator guard applied. In 20261223100000 a final
--   administrator who mistyped their email received an insufficient-
--   privilege exception instead of false; this migration removes that
--   inconsistency without changing any authorization outcome: a final
--   administrator with the CORRECT email is still refused (42501) below,
--   and no account is ever deleted on a mismatched confirmation.
--
--   This replaces public.delete_my_account(uuid,text) with the same
--   signature, parameter names (expected_id, confirmation) and boolean
--   return type: the frontend contract is unchanged. No caller that
--   received false from 20261223100000 receives true from this migration,
--   and vice versa, except final-administrator mismatches which change
--   from an exception to false (account retained either way).
--
--   The price-approval restriction
--   (courses.price_approved_by -> auth.users ON DELETE RESTRICT) is
--   deliberately preserved. An administrator who approved a course price
--   cannot delete their account until the owner reassigns that approval
--   through a separately reviewed policy; historical approval data is never
--   silently removed. That restriction surfaces as a foreign-key
--   violation (PostgREST 400), as before.
--
--   Scope boundary: this guard covers the self-deletion RPC, which is
--   the only deletion path available to end users. Owner-initiated
--   removal through the Dashboard/Auth Admin API remains the trusted
--   recovery path and is intentionally not blocked by this function.
--
-- Idempotency
--   CREATE OR REPLACE of the same signature plus re-applied REVOKE/GRANT.
--   Re-running is safe: no duplicate function, no widened privileges, no
--   data changes. Safe to apply whether or not
--   20261223100000_delete_my_account_admin_guard.sql was applied first;
--   if it was applied, this migration simply replaces its function body.
--   On a project where 20261223100000 was never applied, that file may
--   be skipped and this migration applied directly after 20261222230000.
--
-- Verification queries (read-only; run after applying)
--   select to_regprocedure('public.delete_my_account(uuid,text)') is not null; -- true
--   select pg_get_function_result('public.delete_my_account(uuid,text)'::regprocedure); -- boolean
--   select prosecdef, proconfig, pg_get_userbyid(proowner)
--     from pg_proc where oid='public.delete_my_account(uuid,text)'::regprocedure;
--     -- expect true, {search_path=}, postgres
--   select has_function_privilege('anon', 'public.delete_my_account(uuid,text)', 'execute'); -- false
--   select has_function_privilege('authenticated', 'public.delete_my_account(uuid,text)', 'execute'); -- true
--
-- Rollback
--   Reapply public.delete_my_account(uuid,text) from
--   20261222230000_delete_my_account.sql (or from
--   20261223100000_delete_my_account_admin_guard.sql), then re-run its
--   REVOKE/GRANT lines. This migration changes no data; rollback only
--   removes/alters the guard. Deleted data cannot be restored by rollback.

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
  -- Caller identity and confirmation first: every mismatch returns false,
  -- for administrators and students alike, before any guard can raise.
  if me is null or me is distinct from expected_id then
    return false;
  end if;
  if confirmation is null or confirmation = '' then
    return false;
  end if;
  if not exists (
    select 1
    from auth.users as u
    where u.id = me
      and u.email::text collate "C" = confirmation
  ) then
    return false;
  end if;

  -- Serialize administrator deletions for the rest of this transaction.
  -- Without the lock, two concurrent calls could each see two administrators
  -- and both delete, leaving none. The lock is taken before the count, and
  -- under READ COMMITTED the count statement then sees the first caller's
  -- committed deletion, so the second caller correctly raises below.
  -- The key is private to this function.
  if exists (select 1 from public.course_admins where user_id = me) then
    perform pg_catalog.pg_advisory_xact_lock(748159263741852);
    if (select count(*) from public.course_admins) <= 1 then
      raise exception 'cannot delete the final administrator'
        using errcode = '42501';
    end if;
  end if;

  -- The DELETE re-checks the full predicate (id, expected_id, exact email),
  -- so nothing can be deleted on a confirmation verified against stale data.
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
