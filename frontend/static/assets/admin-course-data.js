import { supabase } from "/assets/supabase-client.js";

export async function getCourseAdminAccess() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (!data.session) {
    return { session: null, authorized: false };
  }

  const { data: authorized, error: authorizationError } =
    await supabase.rpc("is_course_admin");
  if (authorizationError) throw authorizationError;
  if (typeof authorized !== "boolean") {
    throw new Error("Administrator authorization returned an unexpected response.");
  }

  return { session: data.session, authorized };
}

async function callAdminRpc(name, params) {
  const { data, error } = await supabase.rpc(name, params);
  if (error) throw error;
  return data;
}

export function loadAdminCourses() {
  return callAdminRpc("admin_list_courses", {});
}

export function loadAdminCourseContent(courseId) {
  return callAdminRpc("admin_get_course_content", { p_course_id: courseId });
}

export function setCoursePrice(courseId, priceInr) {
  return callAdminRpc("admin_set_course_price", {
    p_course_id: courseId,
    p_price_inr: priceInr
  });
}

export function approveCoursePrice(courseId) {
  return callAdminRpc("admin_approve_course_price", { p_course_id: courseId });
}

export function setCoursePublished(courseId, isPublished) {
  return callAdminRpc("admin_set_course_published", {
    p_course_id: courseId,
    p_is_published: isPublished
  });
}

export function updateCourseModule(moduleId, title, description, sortOrder) {
  return callAdminRpc("admin_update_course_module", {
    p_module_id: moduleId,
    p_title: title,
    p_description: description,
    p_sort_order: sortOrder
  });
}

export function updateCourseLesson(lessonId, title, content, sortOrder, isPublished) {
  return callAdminRpc("admin_update_course_lesson", {
    p_lesson_id: lessonId,
    p_title: title,
    p_content: content,
    p_sort_order: sortOrder,
    p_is_published: isPublished
  });
}
