-- Disposable database only. All changes roll back.
begin;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-000000000001','alice@example.com'),
  ('00000000-0000-0000-0000-000000000002','bob@example.com');
create table public.deletion_test_progress (id uuid references auth.users(id) on delete cascade);
insert into public.deletion_test_progress values ('00000000-0000-0000-0000-000000000001');
do $$ begin
  assert not has_function_privilege('anon','public.delete_my_account(uuid,text)','execute');
end $$;
create table public.deletion_test_approval (id uuid references auth.users(id) on delete restrict);
insert into public.deletion_test_approval values ('00000000-0000-0000-0000-000000000001');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
do $$
declare
  me uuid := auth.uid();
  other_id uuid := '00000000-0000-0000-0000-000000000002';
begin
  assert not public.delete_my_account(me, 'Alice@example.com');
  assert not public.delete_my_account(me, 'alice@example.com ');
  assert not public.delete_my_account(me, '');
  assert not public.delete_my_account(other_id, 'bob@example.com');
  assert not public.delete_my_account(other_id, 'alice@example.com');
  begin
    perform public.delete_my_account(me, 'alice@example.com');
    raise exception 'expected restricted deletion to fail';
  exception when restrict_violation or foreign_key_violation then null;
  end;
end $$;
reset role;
do $$ begin
  assert exists (select from public.deletion_test_progress);
end $$;
delete from public.deletion_test_approval;
set local role authenticated;
do $$
declare me uuid := auth.uid();
begin
  assert public.delete_my_account(me, 'alice@example.com');
  assert not public.delete_my_account(me, 'alice@example.com');
end $$;
reset role;
do $$ begin
  assert not exists (select from public.deletion_test_progress);
  assert not exists (select from auth.users where email = 'alice@example.com');
  assert exists (select from auth.users where email = 'bob@example.com');
end $$;
rollback;
