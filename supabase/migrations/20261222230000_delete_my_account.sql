-- Permanently remove only the caller and cascading account records.
-- Idempotent: replace function and reapply privileges.
-- Verify: select has_function_privilege('anon','public.delete_my_account(uuid,text)','execute'); -- false
-- Rollback: drop function if exists public.delete_my_account(uuid,text); deleted data cannot be restored by rollback.
begin;
create or replace function public.delete_my_account(expected_id uuid, confirmation text)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  delete from auth.users as u
  where u.id = auth.uid() and u.id = expected_id
    and confirmation <> '' and u.email::text collate "C" = confirmation;
  return found;
end;
$$;
revoke all on function public.delete_my_account(uuid,text) from public, anon;
grant execute on function public.delete_my_account(uuid,text) to authenticated;
commit;
