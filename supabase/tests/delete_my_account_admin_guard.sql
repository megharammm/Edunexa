-- Disposable database only (staging or a local rehearsal DB). All changes roll back.
-- Requires the deployed public schema (student_profiles, course_admins, courses)
-- and 20261222230000_delete_my_account.sql plus the final-administrator
-- guard (20261223100000_delete_my_account_admin_guard.sql or its successor
-- 20261225100000_delete_my_account_admin_guard_v2.sql, which this test
-- expects: mismatched confirmations return false even for the final
-- administrator).
begin;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-000000000011','admin1@example.com'),
  ('00000000-0000-0000-0000-000000000012','admin2@example.com'),
  ('00000000-0000-0000-0000-000000000013','grace@example.com');
insert into public.student_profiles(id) values
  ('00000000-0000-0000-0000-000000000011'),
  ('00000000-0000-0000-0000-000000000012'),
  ('00000000-0000-0000-0000-000000000013')
on conflict (id) do nothing;
insert into public.course_admins(user_id) values
  ('00000000-0000-0000-0000-000000000011'),
  ('00000000-0000-0000-0000-000000000012')
on conflict (user_id) do nothing;
-- price_approved/price_approved_at are set together with price_approved_by
-- to satisfy courses_price_approval_metadata_check on the real schema.
insert into public.courses(id, title, price_approved, price_approved_by, price_approved_at) values
  ('00000000-0000-0000-0000-0000000000c1','Guard test course', true,
   '00000000-0000-0000-0000-000000000011', pg_catalog.now())
on conflict (id) do nothing;

do $$
begin
  assert not has_function_privilege('anon','public.delete_my_account(uuid,text)','execute');
end $$;

-- A non-administrator deletes normally.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000013';
do $$ begin
  assert public.delete_my_account('00000000-0000-0000-0000-000000000013','grace@example.com');
  assert not public.delete_my_account('00000000-0000-0000-0000-000000000013','grace@example.com');
end $$;
reset role;

-- An administrator blocked by the price-approval restriction is retained.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000011';
do $$
begin
  begin
    perform public.delete_my_account('00000000-0000-0000-0000-000000000011','admin1@example.com');
    raise exception 'expected price-approval restriction';
  exception when restrict_violation or foreign_key_violation then null;
  end;
end $$;
reset role;
do $$ begin
  assert exists (select 1 from auth.users where id = '00000000-0000-0000-0000-000000000011');
  assert (select count(*) from public.course_admins) = 2;
end $$;

-- One of two administrators may delete; the final administrator may not.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000012';
do $$ begin
  assert public.delete_my_account('00000000-0000-0000-0000-000000000012','admin2@example.com');
end $$;
reset role;

-- Final administrator + mismatched confirmation: false, no exception,
-- account retained (guard migration v2 ordering).
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000011';
do $$ begin
  assert not public.delete_my_account('00000000-0000-0000-0000-000000000011','wrong@example.com');
  assert not public.delete_my_account('00000000-0000-0000-0000-000000000011','Admin1@example.com');
  assert not public.delete_my_account('00000000-0000-0000-0000-000000000011','admin1@example.com ');
  assert not public.delete_my_account('00000000-0000-0000-0000-000000000011','');
end $$;
reset role;
do $$ begin
  assert exists (select 1 from auth.users where id = '00000000-0000-0000-0000-000000000011');
  assert (select count(*) from public.course_admins) = 1;
end $$;

-- Final administrator + correct confirmation: refused by the guard.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000011';
do $$
begin
  begin
    perform public.delete_my_account('00000000-0000-0000-0000-000000000011','admin1@example.com');
    raise exception 'expected final-administrator guard';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
do $$ begin
  assert exists (select 1 from auth.users where id = '00000000-0000-0000-0000-000000000011');
  assert (select count(*) from public.course_admins) = 1;
  assert exists (select 1 from public.courses where id = '00000000-0000-0000-0000-0000000000c1');
end $$;
rollback;
