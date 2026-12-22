-- Purpose
--   Codify the EXECUTE restriction applied directly on the staging project
--   (xdamlrvffgywbxwhacsv) on 2026-12-22: handle_new_user() is an
--   auth.users AFTER INSERT trigger function reconstructed on staging from
--   production definitions (2026-12-15; see memory notes - the function
--   body itself has no codifying migration in this repo yet). Trigger
--   functions must not be callable through the Data API, so EXECUTE is
--   revoked from PUBLIC, anon and authenticated. The on_auth_user_created
--   trigger is unaffected: PostgreSQL invokes trigger functions through
--   the trigger mechanism, not through the caller's EXECUTE privilege.
--   This migration changes no function body, data, or trigger definition.
--
-- Idempotency
--   Guarded by a pg_proc existence/signature check and REVOKE is naturally
--   repeatable. Safe to re-run; on a fresh environment without the
--   function it raises only a NOTICE and does nothing.
--
-- Verification queries (read-only; run after applying)
--   select p.proname, p.proacl
--     from pg_catalog.pg_proc p
--     join pg_catalog.pg_namespace n on n.oid = p.pronamespace
--    where n.nspname = 'public' and p.proname = 'handle_new_user';
--   -- Expect: no ACL entry granting EXECUTE to PUBLIC, anon or
--   -- authenticated (proacl is null or contains no '=X' entries for them).
--   select tgname from pg_catalog.pg_trigger
--    where tgname = 'on_auth_user_created' and not tgisinternal;
--   -- Expect: the trigger still exists.
--
-- Rollback
--   grant execute on function public.handle_new_user() to authenticated;
--   -- Restores pre-restriction API visibility. Only with explicit
--   -- approval; the trigger itself never depended on this grant.
--   This migration was applied to staging on 2026-12-22 ahead of this
--   file (recorded in docs/edunexa_complete_website_qa_report.md,
--   Phase B/C). Applying it to production requires separate explicit
--   per-migration authorisation and the usual ref/hash verification.

do $$
begin
  if exists (
    select 1
      from pg_catalog.pg_proc p
      join pg_catalog.pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.proname = 'handle_new_user'
       and pg_catalog.pg_get_function_identity_arguments(p.oid) = ''
  ) then
    revoke execute on function public.handle_new_user()
      from public, anon, authenticated;
  else
    raise notice 'handle_new_user() not found with expected no-arg signature; skipping EXECUTE restriction';
  end if;
end $$;