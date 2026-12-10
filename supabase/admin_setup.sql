-- Run the admin-course-management migration before this script.
-- In Supabase Authentication > Users, copy the existing administrator's UUID.
-- Replace the placeholder below with that UUID, then run this script in SQL Editor.
-- Do not use a client-side email or localStorage value to grant administrator access.

insert into public.course_admins (user_id)
values ('0cfcd6ce-35b9-44bd-991d-d0422352a46f'::uuid)
on conflict (user_id) do nothing;
