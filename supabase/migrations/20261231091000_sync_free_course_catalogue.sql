-- Purpose: migrate eight owner-approved free V2 catalogues; retain prior drafts and IDs in a private snapshot.
-- Prerequisites: both 20261226 V2 validation migrations, price approvals, transaction-local
-- edunexa.course_export (base64 UTF8 JSON, reviewed snapshot, not stored in Git).
-- Idempotent: skips exact matches. Any other source or changed destination aborts.
-- Verify using the final query and compare fingerprints to staging before admin publication.
-- Rollback: before student activity, unpublish affected courses, restore modules and lessons by original IDs
-- and course descriptions from course_archive_20261231.snapshot in a transaction. Preserve account and pricing fields.
-- If student activity exists, reconcile those references first. Never cascade student data.
do $migration$
declare
  payload jsonb;
  previous jsonb := '{"c-programming-advanced":"946d61c41438d0e87a0774af4f6f8b0b","c-programming-basic":"ad55539d7e203b0b5f5bd5246f1ad9f9","c-programming-intermediate":"6d10fb52253632983acf2f119cb73581","java-programming-advanced":"946035b8239a01a52f19d795e6c19655","java-programming-basic":"f76e3127c5666e26f88aeffe14c43651","java-programming-intermediate":"7ee52be8586900d067798eb055175e1e","python-programming-advanced":"e7bee0a9aba5a5705a727a0a5f45bcad","python-programming-intermediate":"5b37c00a15d049db9d90e3e9b3601530"}';
  expected jsonb := '{"c-programming-advanced":"221784acfe344bf4cbb0f4015ea0f07e","c-programming-basic":"44a76014e2f0ce7f7c93d8c292d96bc2","c-programming-intermediate":"d7507b40fb83598685b67dce955c4d68","java-programming-advanced":"a12ae84cf15866d5cf4c480fdce97574","java-programming-basic":"04492aaeeadc7ce20567bbf88dde2f28","java-programming-intermediate":"92f2ba4b1593cc3ee250cbe88de416a2","python-programming-advanced":"99b209e678f2cbba2ba600f093c2a5b8","python-programming-intermediate":"2c403ff9411f002edb3ec8e504bf0ebd"}';
  actual jsonb;
begin
  -- This one-time production transfer must not run during ordinary schema upgrades.
  if nullif(current_setting('edunexa.course_export', true), '') is null then
    raise notice 'No approved course export supplied; skipping catalogue sync';
    return;
  end if;
  perform set_config('lock_timeout','4s',true);
  lock table public.courses,public.course_modules,public.lessons,public.enrollments,public.lesson_progress,public.learning_state in share row exclusive mode;
  select jsonb_object_agg(slug,fingerprint) into actual from (select c.slug, md5(jsonb_build_array(c.title,c.description,c.level,c.programming_language,(select jsonb_agg(jsonb_build_array(m.sort_order,m.title,m.description,(select jsonb_agg(jsonb_build_array(l.sort_order,l.title,l.content,l.is_published) order by l.sort_order) from public.lessons l where l.module_id=m.id)) order by m.sort_order) from public.course_modules m where m.course_id=c.id))::text) as fingerprint from public.courses c where c.slug in ('c-programming-basic','c-programming-intermediate','c-programming-advanced','java-programming-basic','java-programming-intermediate','java-programming-advanced','python-programming-intermediate','python-programming-advanced') order by c.slug) x;
  if actual=expected then return; end if;
  if actual is distinct from previous then raise exception 'Unexpected production course data'; end if;
  if (select count(*) from public.courses c where previous ? c.slug and c.price_inr=0 and c.price_approved and not c.is_published)<>8 then raise exception 'Draft or price state changed'; end if;
  if exists(select 1 from public.courses c join public.enrollments e on e.course_id=c.id where previous ? c.slug)
    or exists(select 1 from public.courses c join public.course_modules m on m.course_id=c.id join public.lessons l on l.module_id=m.id where previous ? c.slug and
      (l.is_published or exists(select 1 from public.lesson_progress p where p.lesson_id=l.id) or exists(select 1 from public.learning_state s where s.lesson_id=l.id)))
    then raise exception 'Student data or published lessons found'; end if;
  payload:=convert_from(decode(current_setting('edunexa.course_export'),'base64'),'UTF8')::jsonb;
  if jsonb_array_length(payload)<>8 then raise exception 'Unexpected payload'; end if;
  create schema course_archive_20261231;
  revoke all on schema course_archive_20261231 from public,anon,authenticated;
  create table course_archive_20261231.snapshot as with c as (select * from courses where slug in ('c-programming-basic','c-programming-intermediate','c-programming-advanced','java-programming-basic','java-programming-intermediate','java-programming-advanced','python-programming-intermediate','python-programming-advanced')),m as (select * from course_modules where course_id in(select id from c)),l as (select * from lessons where module_id in(select id from m)) select jsonb_build_object('c',(select jsonb_agg(c) from c),'m',(select jsonb_agg(m) from m),'l',(select jsonb_agg(l) from l)) as data;
  revoke all on course_archive_20261231.snapshot from public,anon,authenticated;
  if not exists(select 1 from course_archive_20261231.snapshot where jsonb_array_length(data->'l')=48 and jsonb_array_length(data->'m')=24 and jsonb_array_length(data->'c')=8)
    then raise exception 'Unexpected backup size'; end if;
  delete from public.lessons l using public.course_modules m,public.courses c where m.id=l.module_id and c.id=m.course_id and previous ? c.slug;
  delete from public.course_modules m using public.courses c where c.id=m.course_id and previous ? c.slug;
  update public.courses c set description=a->>1 from jsonb_array_elements(payload) a where previous ? c.slug and c.slug=a->>0 and c.description is distinct from a->>1;
  insert into public.course_modules(course_id,sort_order,title,description)
    select c.id,(b->>0)::int,b->>1,b->>2 from jsonb_array_elements(payload) a cross join lateral jsonb_array_elements(a->2) b join public.courses c on c.slug=a->>0 where previous ? c.slug;
  insert into public.lessons(module_id,sort_order,title,content,is_published)
    select m.id,(d->>0)::int,d->>1,d->>2,true from jsonb_array_elements(payload) a cross join lateral jsonb_array_elements(a->2) b cross join lateral jsonb_array_elements(b->3) d
    join public.courses c on c.slug=a->>0 join public.course_modules m on m.course_id=c.id and m.sort_order=(b->>0)::int where previous ? c.slug;
  select jsonb_object_agg(slug,fingerprint) into actual from (select c.slug, md5(jsonb_build_array(c.title,c.description,c.level,c.programming_language,(select jsonb_agg(jsonb_build_array(m.sort_order,m.title,m.description,(select jsonb_agg(jsonb_build_array(l.sort_order,l.title,l.content,l.is_published) order by l.sort_order) from public.lessons l where l.module_id=m.id)) order by m.sort_order) from public.course_modules m where m.course_id=c.id))::text) as fingerprint from public.courses c where c.slug in ('c-programming-basic','c-programming-intermediate','c-programming-advanced','java-programming-basic','java-programming-intermediate','java-programming-advanced','python-programming-intermediate','python-programming-advanced') order by c.slug) x;
  if actual is distinct from expected then raise exception 'Integrity verification failed'; end if;
end
$migration$;
-- Verification: expect 8 courses, 36 modules, 204 published lesson records.
select count(distinct c.id) as courses,count(distinct m.id) as modules,count(*) filter(where l.is_published) as published_lessons from public.courses c join public.course_modules m on m.course_id=c.id join public.lessons l on l.module_id=m.id where c.slug in ('c-programming-basic','c-programming-intermediate','c-programming-advanced','java-programming-basic','java-programming-intermediate','java-programming-advanced','python-programming-intermediate','python-programming-advanced');