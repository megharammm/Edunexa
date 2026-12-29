-- Disposable cluster ONLY: commits fixtures for two independent finishers.
-- Requires dblink, local trust and a fresh strict_exam_test database.
\set ON_ERROR_STOP on
do $$
begin
  if current_database() <> 'strict_exam_test' or exists(select from public.competitions)
    then raise exception 'Requires empty strict_exam_test'; end if;
  perform 'public.exam_event(uuid,jsonb)'::regprocedure;
end $$;
create extension if not exists dblink;
do $$
begin
  assert not has_function_privilege('authenticated','public.sweep_expired_exams()','execute');
  assert not has_function_privilege('anon','public.sweep_expired_exams()','execute');
  assert not has_function_privilege('service_role','public.sweep_expired_exams()','execute');
  if exists(select from pg_extension where extname='pg_cron') then
    assert (select count(*)=1 and bool_and(active and schedule='* * * * *'
      and command='select public.sweep_expired_exams()' and username=current_user)
      from cron.job where jobname='edunexa-strict-exam-expiry');
  end if;
end $$;
insert into auth.users(id,email)
select ('10000000-0000-4000-8000-00000000000'||i)::uuid, i||'@example.invalid'
from generate_series(1,5) i;
insert into public.competitions(id,title,slug,start_at,end_at,registration_deadline,points_available)
values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Test','test-strict',now()+interval '1 hour',
        now()+interval '2 hours',now()-interval '2 hours',5);
insert into public.competition_questions(id,competition_id,question_text,options,correct_answer,points,sort_order)
select 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',id,'Fixture','["a",2.00,{"value":3.10,"label":"Three"},{"id":4.20,"text":"Four"}]','2.00',10,1 from public.competitions;
insert into public.competition_registrations(competition_id,student_id)
select c.id,u.id from public.competitions c cross join auth.users u where u.email like '%@example.invalid';
update public.competitions set start_at=now()-interval '1 hour';

create function public.test_event(i int, e jsonb) returns jsonb language plpgsql as $$
declare uid text := '10000000-0000-4000-8000-00000000000'||i;
begin
  perform set_config('request.jwt.claim.sub',uid,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',uid)::text,true);
  return public.exam_event('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',e);
end $$;

set role authenticated;
do $$
declare
  s jsonb;
  first_event jsonb := '{"type":"incident","id":"first"}';
  save_event jsonb := '{"type":"save","revision":0,"answers":{"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb":"2.00"},"flags":["bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"]}';
begin
  assert not has_function_privilege(current_user,'public.submit_competition_attempt(uuid,jsonb)','execute');
  assert not has_function_privilege(current_user,'public.finalize_exam(uuid,uuid)','execute');
  begin
    perform public.test_event(6,'{"type":"start"}');
    raise exception 'unregistered accepted';
  exception when insufficient_privilege then null; end;
  assert not has_table_privilege(current_user,'public.exam_drafts','update');
  assert not has_function_privilege('anon','public.exam_event(uuid,jsonb)','execute');
  assert public.test_event(1,'{"type":"state"}') @> '{"started":false,"strikes":0}';
  begin
    perform * from public.get_competition_questions('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
    raise exception 'questions exposed before start';
  exception when insufficient_privilege then null; end;
  begin
    perform public.test_event(1,first_event);
    raise exception 'pre-start incident accepted';
  exception when insufficient_privilege then null; end;
  for i in 1..5 loop
    perform public.test_event(i,'{"type":"start"}');
    assert (select question_text='Fixture' and sort_order=1
      and options='["a","2.00",{"value":"3.10","label":"Three"},{"id":"4.20","text":"Four"}]'::jsonb
      from public.get_competition_questions('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'));
    select jsonb_set(save_event,'{answers,bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb}',options->1)
      into strict save_event from public.get_competition_questions('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
    begin
      perform public.test_event(i,replace(save_event::text,'"2.00"','"2.0"')::jsonb);
      raise exception 'invalid choice accepted';
    exception when invalid_parameter_value then null; end;
    s := public.test_event(i,save_event);
    assert s @> '{"revision":1}' and s->'answers'=save_event->'answers' and s->'flags'=save_event->'flags';
    s := public.test_event(i,'{"type":"save","revision":0,"answers":{},"flags":[]}');
    assert s @> '{"stale":true}' and s->'answers'=save_event->'answers';
  end loop;
  assert public.test_event(2,'{"type":"finish"}') @> '{"submitted":false,"stale":true,"revision":1}';
  assert public.test_event(2,'{"type":"finish","revision":"1"}') @> '{"submitted":false,"stale":true}';
  perform public.test_event(1,first_event);
  s := public.test_event(1,'{"type":"finish","revision":1}');
  assert s @> '{"submitted":false,"stale":true,"revision":2,"strikes":1}'
    and s->'answers'=save_event->'answers' and s->'flags'=save_event->'flags';
  assert public.test_event(1,'{"type":"start"}') @> '{"revision":2,"strikes":1}';
  assert public.test_event(1,first_event) @> '{"strikes":1,"submitted":false}';
  assert public.test_event(1,'{"type":"incident","id":"second"}') @> '{"strikes":2,"submitted":true}';
  begin
    perform * from public.get_competition_questions('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
    raise exception 'questions exposed after submission';
  exception when unique_violation then null; end;
  assert public.test_event(1,'{"type":"finish"}') @> '{"submitted":true}';
end $$;
reset role;

-- Both workers queue behind the same registration lock before release.
begin;
select 1 from public.competition_registrations for update;
do $$
declare
  conn text := format('host=%s port=%s dbname=strict_exam_test',split_part(current_setting('unix_socket_directories'),',',1),current_setting('port'));
  n text;
  timeout_at timestamptz := clock_timestamp()+interval '5 seconds';
begin
  foreach n in array array['one','two'] loop
    perform dblink_connect(n,conn||' application_name=strict_'||n);
    perform dblink_exec(n,'set role authenticated');
    perform dblink_send_query(n,$q$select public.test_event(2,'{"type":"finish","revision":1}')$q$);
  end loop;
  loop
    perform pg_stat_clear_snapshot();
    exit when (select count(*) from pg_stat_activity where application_name in ('strict_one','strict_two') and wait_event_type='Lock')=2;
    if clock_timestamp()>timeout_at then raise exception 'finishers did not overlap'; end if;
  end loop;
end $$;
commit;
do $$
declare n text; s jsonb;
begin
  foreach n in array array['one','two'] loop
    select result into strict s from dblink_get_result(n) as t(result jsonb);
    assert s @> '{"submitted":true,"stale":false,"revision":1}';
    perform dblink_disconnect(n);
  end loop;
  assert public.test_event(2,'{"type":"finish","revision":0}') @> '{"submitted":true,"stale":false}';
  assert public.sweep_expired_exams()=0;
  update public.competitions set end_at=clock_timestamp()-interval '1 second';
  assert public.test_event(4,'{"type":"finish","revision":0}') @> '{"submitted":true,"stale":false}';
  s := public.test_event(3,'{"type":"save","revision":1,"answers":{},"flags":[]}');
  assert s @> '{"submitted":true,"answers":{"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb":"2.00"}}';
  assert public.test_event(3,'{"type":"state"}') @> '{"submitted":true}';
  -- Student 5 abandoned the page after saving. No further student RPC.
  assert public.sweep_expired_exams()=1;
  assert public.sweep_expired_exams()=0;
  assert (select count(*)=5 and count(distinct student_id)=5 and bool_and(score=10 and points_awarded=5 and correct_answers=1 and total_questions=1) from public.competition_attempts);
  -- Keep the backlog uncommitted so the scheduler cannot race this batch test.
  insert into auth.users(id,email)
  select gen_random_uuid(),'batch-'||i||'@example.invalid' from generate_series(1,101) i;
  insert into public.competition_registrations(competition_id,student_id)
  select c.id,u.id from public.competitions c cross join auth.users u
  where u.email like 'batch-%@example.invalid';
  insert into public.exam_drafts(competition_id,student_id,deadline)
  select c.id,u.id,c.end_at from public.competitions c cross join auth.users u
  where u.email like 'batch-%@example.invalid';
  assert public.sweep_expired_exams()=100;
  assert public.sweep_expired_exams()=1;
  assert public.sweep_expired_exams()=0;
end $$;
\echo strict_exam assertions passed
