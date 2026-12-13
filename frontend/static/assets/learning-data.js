import { supabase, getSessionUser } from "/assets/supabase-client.js";
import { getMyProfile } from "/assets/student-profile.js";

const COURSE_FIELDS =
  "id,title,slug,description,programming_language,level,price_inr";

let sessionUserPromise = null;

function requireUser() {
  sessionUserPromise ??= getSessionUser().then((user) => {
    if (!user) throw new Error("Your session has expired. Please sign in again.");
    return user;
  });
  return sessionUserPromise;
}

async function getCourseProgress(userId, courseId) {
  const { data: lessons, error: lessonsError } = await supabase
    .from("lessons")
    .select("id,course_modules!inner(course_id)")
    .eq("is_published", true)
    .eq("course_modules.course_id", courseId);

  if (lessonsError) throw lessonsError;

  const lessonIds = (lessons || []).map((lesson) => lesson.id);
  if (!lessonIds.length) {
    return {
      courseId,
      completed: 0,
      total: 0,
      percent: 0,
      lessonIds,
      completedLessonIds: []
    };
  }

  const { data: progress, error: progressError } = await supabase
    .from("lesson_progress")
    .select("lesson_id")
    .eq("student_id", userId)
    .in("lesson_id", lessonIds);

  if (progressError) throw progressError;

  const completedIds = new Set((progress || []).map((item) => item.lesson_id));
  const completed = lessonIds.filter((id) => completedIds.has(id)).length;

  return {
    courseId,
    completed,
    total: lessonIds.length,
    percent: Math.round((completed / lessonIds.length) * 100),
    lessonIds,
    completedLessonIds: [...completedIds]
  };
}

let publishedCoursesPromise = null;

function getPublishedCourses() {
  publishedCoursesPromise ??= (async () => {
    const { data, error } = await supabase
      .from("courses")
      .select(COURSE_FIELDS)
      .eq("is_published", true)
      .order("title");

    if (error) throw error;
    return data || [];
  })().catch((error) => {
    publishedCoursesPromise = null;
    throw error;
  });
  return publishedCoursesPromise;
}

async function getMyEnrollments(userId) {
  const { data, error } = await supabase
    .from("enrollments")
    .select("id,course_id,status,enrolled_at")
    .eq("student_id", userId)
    .in("status", ["active", "completed"])
    .order("enrolled_at", { ascending: false });

  if (error) throw error;
  return data || [];
}

let searchCatalogCache = null;

export async function loadSearchCatalog() {
  if (searchCatalogCache) return searchCatalogCache;
  await requireUser();
  const [courses, competitionsResult] = await Promise.all([
    getPublishedCourses(),
    supabase
      .from("competitions")
      .select("id,title,description,status,start_at")
      .neq("status", "cancelled")
      .order("start_at")
  ]);
  if (competitionsResult.error) throw competitionsResult.error;
  searchCatalogCache = {
    courses,
    competitions: competitionsResult.data || []
  };
  return searchCatalogCache;
}

export async function loadCoursesPage() {
  const user = await requireUser();
  const [courses, enrollments] = await Promise.all([
    getPublishedCourses(),
    getMyEnrollments(user.id)
  ]);
  const progressResults = await Promise.allSettled(
    enrollments.map((enrollment) => getCourseProgress(user.id, enrollment.course_id))
  );
  const progressRows = progressResults
    .filter((result) => result.status === "fulfilled")
    .map((result) => result.value);

  return {
    user,
    courses,
    enrollments,
    progressByCourse: new Map(progressRows.map((row) => [row.courseId, row]))
  };
}

export async function loadDashboardSnapshot() {
  const user = await requireUser();
  const [profile, courses, enrollments, competitionsResult, attemptsResult, leaderboardResult] =
    await Promise.all([
      getMyProfile(),
      getPublishedCourses(),
      getMyEnrollments(user.id),
      supabase.rpc("list_competitions"),
      supabase
        .from("competition_attempts")
        .select("id,competition_id,score,correct_answers,total_questions,points_awarded,submitted_at")
        .eq("student_id", user.id)
        .order("submitted_at", { ascending: false }),
      supabase.rpc("get_leaderboard", { p_limit: 10 })
    ]);

  if (competitionsResult.error) throw competitionsResult.error;
  if (attemptsResult.error) throw attemptsResult.error;
  if (leaderboardResult.error) throw leaderboardResult.error;

  const progressResults = await Promise.allSettled(
    enrollments.map((enrollment) => getCourseProgress(user.id, enrollment.course_id))
  );
  const progressRows = progressResults
    .filter((result) => result.status === "fulfilled")
    .map((result) => result.value);
  const coursesById = new Map(courses.map((course) => [course.id, course]));
  const progressByCourse = new Map(progressRows.map((row) => [row.courseId, row]));
  const leaderboard = leaderboardResult.data || [];
  const currentStudent = leaderboard.find((row) => row.is_you) || null;

  return {
    user,
    profile,
    enrollments,
    coursesById,
    progressByCourse,
    competitions: competitionsResult.data || [],
    attempts: attemptsResult.data || [],
    leaderboard,
    currentStudent
  };
}

export async function enrollInFreeCourse(courseId) {
  const user = await requireUser();
  const { data, error } = await supabase
    .from("enrollments")
    .insert({ student_id: user.id, course_id: courseId })
    .select("id,course_id,status,enrolled_at")
    .single();

  if (error) throw error;
  if (!data) throw new Error("The database did not confirm the enrollment.");
  return data;
}

export async function loadCourseModules(courseId) {
  const { data, error } = await supabase
    .from("course_modules")
    .select("id,title,description,sort_order,lessons(id,title,content,sort_order,is_published)")
    .eq("course_id", courseId)
    .order("sort_order");

  if (error) throw error;
  return (data || []).map((module) => ({
    ...module,
    lessons: (module.lessons || [])
      .filter((lesson) => lesson.is_published)
      .sort((a, b) => a.sort_order - b.sort_order)
  }));
}

export async function markLessonComplete(lessonId) {
  const user = await requireUser();
  const { data, error } = await supabase
    .from("lesson_progress")
    .upsert(
      {
        student_id: user.id,
        lesson_id: lessonId,
        completed_at: new Date().toISOString()
      },
      { onConflict: "student_id,lesson_id" }
    )
    .select("lesson_id,completed_at")
    .single();

  if (error) throw error;
  if (!data) throw new Error("The database did not confirm lesson completion.");
  return data;
}

export async function listCompetitions() {
  await requireUser();
  const { data, error } = await supabase.rpc("list_competitions");
  if (error) throw error;
  return data || [];
}

export async function registerForCompetition(competitionId) {
  const user = await requireUser();
  const { data, error } = await supabase
    .from("competition_registrations")
    .insert({ competition_id: competitionId, student_id: user.id })
    .select("id,competition_id,registered_at,status")
    .single();

  if (error) throw error;
  if (!data) throw new Error("The database did not confirm the registration.");
  return data;
}

export async function getCompetitionQuestions(competitionId) {
  await requireUser();
  const { data, error } = await supabase.rpc("get_competition_questions", {
    p_competition_id: competitionId
  });
  if (error) throw error;
  return data || [];
}

export async function submitCompetitionAttempt(competitionId, answers) {
  await requireUser();
  const { data, error } = await supabase.rpc("submit_competition_attempt", {
    p_competition_id: competitionId,
    p_answers: answers
  });
  if (error) throw error;
  const attempt = Array.isArray(data) ? data[0] : data;
  if (!attempt) throw new Error("The database did not return a competition result.");
  return attempt;
}

export async function getLeaderboard(limit = 10) {
  await requireUser();
  const { data, error } = await supabase.rpc("get_leaderboard", { p_limit: limit });
  if (error) throw error;
  return data || [];
}

export async function getMyCompetitionAttempts() {
  const user = await requireUser();
  const { data, error } = await supabase
    .from("competition_attempts")
    .select("id,competition_id,score,correct_answers,total_questions,points_awarded,submitted_at")
    .eq("student_id", user.id)
    .order("submitted_at", { ascending: false });

  if (error) throw error;
  return data || [];
}
