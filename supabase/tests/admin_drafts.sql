-- Isolated admin session only. No course records are created.
begin;
do $$
declare d uuid; published uuid; t timestamptz := now()+interval '2 days';
begin
  d := public.admin_exam_draft('Test','test','',t,t+interval '1 hour',t,1,0,0,null);
  begin
    perform public.admin_publish_exam(d,0);
    raise exception 'Empty publication';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.admin_questions(d,0,'[{"text":true,"options":[]}]');
    raise exception 'Malformed question stored';
  exception when invalid_parameter_value then null;
  end;
  perform public.admin_questions(d,0,'[{"text":"Test","options":["A","B"],"answer":"A","points":1}]');
  begin
    perform public.admin_publish_exam(d,0);
    raise exception 'Stale preview';
  exception when serialization_failure then null;
  end;
  published := public.admin_publish_exam(d,1);
  if published is null or public.admin_publish_exam(d,1) is distinct from published then
    raise exception 'Repeated publication';
  end if;
  if (select count(*) from public.competition_questions where competition_id=published) <> 1 then
    raise exception 'Missing question';
  end if;
  perform public.admin_tag('exam',published,' Rust ',false);
  perform public.admin_tag('exam',published,'rust',false);
  if (select count(*) from public.publishing_tags where record_id=published) <> 1 then raise exception 'Duplicate tags'; end if;
  begin
    perform public.admin_exam_draft('Test','test','',t,t,t,1,0,0,null);
    raise exception 'Invalid schedule';
  exception when invalid_parameter_value then null;
  end;
  if not exists (select from jsonb_array_elements(public.admin_inventory()->'exams') e where e->>'id'=published::text)
     or exists (select from jsonb_array_elements(public.admin_inventory()->'drafts') e where e->>'id'=d::text)
  then raise exception 'Published inventory mismatch'; end if;
  d := public.admin_exam_draft('Test','test','',t,t+interval '1 hour',t,1,0,0,null);
  perform public.admin_questions(d,0,'[{"text":"Test","options":["A","B"],"answer":"A","points":1}]');
  update public.publishing_drafts set details=jsonb_set(details,'{start_at}',to_jsonb(now()-interval '1 minute')) where id=d;
  begin
    perform public.admin_publish_exam(d,1);
    raise exception 'Already started';
  exception when invalid_parameter_value then null;
  end;
  if has_function_privilege('authenticated','public.admin_create_competition(text,text,text,timestamptz,timestamptz,timestamptz,integer,integer,integer,text)','execute')
  then raise exception 'Legacy launch bypass'; end if;
end $$;
rollback;