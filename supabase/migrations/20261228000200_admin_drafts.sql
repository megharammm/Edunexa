-- Admin-only creation and versioned exam publication. Reapply with create or replace.
-- Verify: run supabase/tests/admin_drafts.sql in an isolated admin session.
-- Rollback: restore previous admin_create_competition grant and drop the three routines
-- listed in the grants below. Retain private records until archived.
create or replace function public.admin_exam_draft(
  p_title text,p_slug text,p_description text,p_start_at timestamptz,p_end_at timestamptz,
  p_registration_deadline timestamptz,p_points_available integer,p_prize_inr integer,
  p_entry_fee_inr integer,p_image_url text)
returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
  if public.is_course_admin() is not true then raise insufficient_privilege; end if;
  if (length(btrim(p_title))>0 and length(p_slug)>0 and p_start_at>now() and p_end_at>p_start_at
      and p_registration_deadline<=p_start_at and p_points_available>=0 and p_prize_inr>=0
      and p_entry_fee_inr>=0) is not true then raise invalid_parameter_value; end if;
  insert into public.publishing_drafts(details) values(jsonb_build_object(
    'title',p_title,'slug',p_slug,'description',p_description,'start_at',p_start_at,
    'end_at',p_end_at,'registration_deadline',p_registration_deadline,
    'points_available',p_points_available,'prize_inr',p_prize_inr,
    'entry_fee_inr',p_entry_fee_inr,'image_url',p_image_url)) returning id into result;
  return result;
end $$;

create or replace function public.admin_questions(p_id uuid,p_revision integer,p_questions jsonb)
returns integer language plpgsql security definer set search_path='' as $$
declare q jsonb;
begin
  if public.is_course_admin() is not true then raise insufficient_privilege; end if;
  if jsonb_typeof(p_questions) is distinct from 'array' or jsonb_array_length(p_questions)>200
    or pg_column_size(p_questions)>512000 then raise invalid_parameter_value; end if;
  for q in select value from jsonb_array_elements(p_questions) loop
    if (jsonb_typeof(q->'text')='string' and length(btrim(q->>'text'))>0
        and jsonb_typeof(q->'answer')='string'
        and jsonb_typeof(q->'points')='number' and q->>'points' ~ '^[0-9]{1,9}$'
        and jsonb_typeof(q->'options')='array') is not true then raise invalid_parameter_value; end if;
    if jsonb_array_length(q->'options') not between 2 and 4
      or not ((q->'options') ? (q->>'answer'))
      or exists(select from jsonb_array_elements(q->'options') v where jsonb_typeof(v)<>'string' or btrim(v#>>'{}')='')
      or (select count(distinct btrim(v)) from jsonb_array_elements_text(q->'options') v)<>jsonb_array_length(q->'options')
    then raise invalid_parameter_value; end if;
  end loop;
  update public.publishing_drafts set questions=p_questions,revision=revision+1
    where id=p_id and revision=p_revision and published is null;
  if not found then raise serialization_failure; end if;
  return p_revision+1;
end $$;

create or replace function public.admin_publish_exam(p_id uuid,p_revision integer)
returns uuid language plpgsql security definer set search_path='' as $$
declare d public.publishing_drafts; c public.competitions; q jsonb; result uuid; n integer:=0;
begin
  if public.is_course_admin() is not true then raise insufficient_privilege; end if;
  select * into strict d from public.publishing_drafts where id=p_id for update;
  if d.published is not null then return d.published; end if;
  if d.revision is distinct from p_revision then raise serialization_failure; end if;
  c := jsonb_populate_record(null::public.competitions,d.details);
  if c.start_at<=clock_timestamp() or jsonb_array_length(d.questions)=0 then raise invalid_parameter_value; end if;
  result := public.admin_create_competition(c.title,c.slug,c.description,c.start_at,c.end_at,
    c.registration_deadline,c.points_available,c.prize_inr,c.entry_fee_inr,c.image_url);
  for q in select value from jsonb_array_elements(d.questions) loop
    perform public.admin_save_competition_question(null,result,q->>'text',q->'options',
      q->>'answer',(q->>'points')::integer,n);
    n := n+1;
  end loop;
  update public.publishing_tags set record_id=result where kind='exam' and record_id=p_id;
  update public.publishing_drafts set published=result where id=p_id;
  return result;
end $$;
-- Only the transaction above may launch from the client.
revoke execute on function public.admin_create_competition(text,text,text,timestamptz,timestamptz,timestamptz,integer,integer,integer,text) from public,anon,authenticated;
revoke all on function public.admin_exam_draft(text,text,text,timestamptz,timestamptz,timestamptz,integer,integer,integer,text),
  public.admin_questions(uuid,integer,jsonb),public.admin_publish_exam(uuid,integer) from public,anon;
grant execute on function public.admin_exam_draft(text,text,text,timestamptz,timestamptz,timestamptz,integer,integer,integer,text),
  public.admin_questions(uuid,integer,jsonb),public.admin_publish_exam(uuid,integer) to authenticated;