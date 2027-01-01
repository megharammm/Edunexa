-- Run on an isolated database only. All changes roll back.
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000011'), ('00000000-0000-4000-8000-000000000012');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000011';
do $$
begin
  assert public.student_identity()->>'username' is null;
  perform public.save_student_handle('Student.One');
  assert public.student_identity()->>'username' = 'student.one';
  assert not (public.student_identity() ? 'email');
  perform public.save_student_handle('stale');
  assert public.student_identity()->>'username' = 'student.one', 'stale setup renamed the account';
  perform public.set_student_announcements(false);
  begin
    perform public.save_student_handle('ab');
    raise exception 'accepted short name';
  exception when check_violation then null;
  end;
  begin
    perform public.rename_student_handle(repeat('x',31));
    raise exception 'accepted long name';
  exception when check_violation then null;
  end;
  begin
    perform public.rename_student_handle('user@example.com');
    raise exception 'accepted email';
  exception when check_violation then null;
  end;
  assert not has_function_privilege('anon', 'public.save_student_handle(text)', 'EXECUTE');
  assert not has_table_privilege('authenticated','public.student_handles','UPDATE');
end $$;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000012';
do $$
begin
  assert not public.student_handle_available('STUDENT.ONE');
  begin
    perform public.save_student_handle('student.one');
    raise exception 'accepted duplicate';
  exception when unique_violation then null;
  end;
  perform public.save_student_handle('second');
  assert public.student_identity()->>'announcements' = 'true';
  begin
    perform public.rename_student_handle('early');
    raise exception 'accepted early rename';
  exception when sqlstate 'PT429' then null;
  end;
  assert (public.student_identity()->>'unlock_at_ms')::bigint =
    ceil(extract(epoch from statement_timestamp() + interval '168 hours') * 1000)::bigint;
end $$;
reset role;
update public.student_handles set username_changed_at = statement_timestamp() - interval '168 hours'
where username = 'second';
set local role authenticated;
do $$
begin
  perform public.rename_student_handle('SECOND');
  assert public.student_identity()->>'unlock_at_ms' = '0';
  begin
    perform public.rename_student_handle('Student.One');
    raise exception 'rename accepted duplicate';
  exception when unique_violation then null;
  end;
  perform public.rename_student_handle('renamed');
  assert public.student_handle_available('second');
  assert (public.student_identity()->>'unlock_at_ms')::bigint > 0;
  begin
    perform public.rename_student_handle('too_soon');
    raise exception 'second change was allowed';
  exception when sqlstate 'PT429' then null;
  end;
end $$;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000011';
do $$ begin
  assert public.student_identity() @> '{"username":"student.one","announcements":false}'::jsonb;
end $$;
-- A legacy username with no recorded change is immediately eligible, once.
reset role;
update public.student_handles set username_changed_at = null
where student_id = '00000000-0000-4000-8000-000000000011';
set local role authenticated;
do $$ begin
  assert public.student_identity()->>'unlock_at_ms' = '0';
  perform public.rename_student_handle('student.one');
  assert public.student_identity()->>'unlock_at_ms' = '0', 'unchanged name started cooldown';
  perform public.rename_student_handle('legacy.renamed');
  assert (public.student_identity()->>'unlock_at_ms')::bigint =
    ceil(extract(epoch from statement_timestamp() + interval '168 hours') * 1000)::bigint;
  assert public.student_identity()->>'announcements' = 'false';
  begin
    perform public.rename_student_handle('early.retry');
    raise exception 'accepted early repeat rename';
  exception when sqlstate 'PT429' then null;
  end;
end $$;
rollback;
