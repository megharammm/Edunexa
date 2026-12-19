//! V2 course learning home: the student's entry point after Enroll and
//! Continue. Replaces the legacy stage/overview pages for the Python course.

use super::super::*;

/// One row of the module trail (a guided lesson or a project host lesson).
struct HomeRow {
    lesson: LessonData,
    title: String,
    minutes: u32,
    is_project: bool,
    completed: bool,
}

pub fn build_course_home(src: &LessonSource, stage: Option<&str>) -> Option<AnyView> {
    let course = src.course.as_ref()?;
    let detail = src.detail.as_ref()?;
    let course_slug = course_slug_of(course);
    let course_title = course.title.clone().unwrap_or_else(|| "Course".to_string());
    let enrolled = src
        .catalogue
        .enrollments
        .iter()
        .any(|enrollment| enrollment.course_id == course.id);
    let signed_in = current_student_id().is_some();

    let mut modules: Vec<(ModuleData, Vec<HomeRow>)> = detail
        .modules
        .iter()
        .map(|module| {
            let mut lessons: Vec<LessonData> = module.lessons.clone();
            lessons.sort_by_key(|lesson| lesson.sort_order);
            let rows = lessons
                .into_iter()
                .map(|lesson| {
                    let guided = guided_lesson_in_module(
                        module.sort_order as u32,
                        lesson.sort_order as u32,
                    );
                    HomeRow {
                        title: guided
                            .map(|guided| guided.title.to_string())
                            .unwrap_or_else(|| lesson.title.clone()),
                        minutes: super::lesson_minutes(
                            module.sort_order as u32,
                            lesson.sort_order as u32,
                        )
                        .or_else(|| guided.map(|guided| guided.minutes))
                        .unwrap_or(0),
                        is_project: guided.is_none(),
                        completed: detail.completed_ids.contains(&lesson.id),
                        lesson,
                    }
                })
                .collect::<Vec<_>>();
            (module.clone(), rows)
        })
        .collect();
    modules.sort_by_key(|(module, _)| module.sort_order);

    let total: usize = modules.iter().map(|(_, rows)| rows.len()).sum();
    let done_count = modules
        .iter()
        .flat_map(|(_, rows)| rows.iter())
        .filter(|row| row.completed)
        .count();
    let percent = if total == 0 { 0 } else { done_count * 100 / total };
    let next_row: Option<&HomeRow> = modules
        .iter()
        .flat_map(|(_, rows)| rows.iter())
        .find(|row| !row.completed)
        .or_else(|| modules.last().and_then(|(_, rows)| rows.last()));
    let continue_href = next_row.map(|row| lesson_url(&course_slug, &row.lesson));

    let module_views = modules
        .iter()
        .map(|(module, rows)| {
            let module_done = rows.iter().filter(|row| row.completed).count();
            let is_focus = stage
                .map(|stage| stage.parse::<i64>().ok() == Some(module.sort_order))
                .unwrap_or(false);
            let rows_view = rows
                .iter()
                .enumerate()
                .map(|(row_index, row)| {
                    let number = format!("{}.{}", module.sort_order, row_index + 1);
                    let state_class = if row.completed {
                        "lv-home-lesson lv-home-lesson-done"
                    } else if next_row.map(|next| next.lesson.id == row.lesson.id).unwrap_or(false)
                    {
                        "lv-home-lesson lv-home-lesson-next"
                    } else {
                        "lv-home-lesson"
                    };
                    let kind = if row.is_project {
                        "Project".to_string()
                    } else if row.minutes > 0 {
                        format!("{} min", row.minutes)
                    } else {
                        "Lesson".to_string()
                    };
                    let state_mark = if row.completed {
                        "✓"
                    } else if enrolled {
                        "▶"
                    } else {
                        "🔒"
                    };
                    let content = view! {
                        <span class="lv-home-lesson-num">{number}</span>
                        <span class="lv-home-lesson-title">{row.title.clone()}</span>
                        <span class="lv-home-lesson-kind">{kind}</span>
                        <span class="lv-home-lesson-state" aria-hidden="true">{state_mark}</span>
                    };
                    if enrolled {
                        view! {
                            <a class=state_class href=lesson_url(&course_slug, &row.lesson)>
                                {content}
                            </a>
                        }
                        .into_any()
                    } else {
                        view! { <div class=state_class>{content}</div> }.into_any()
                    }
                })
                .collect_view();
            view! {
                <section
                    class=if is_focus { "lv-home-module lv-home-module-focus" } else { "lv-home-module" }
                    id=format!("module-{}", module.sort_order)
                >
                    <header class="lv-home-module-head">
                        <span class="lv-home-module-eyebrow">{format!("MODULE {}", module.sort_order)}</span>
                        <h2 class="lv-home-module-title">{module.title.clone()}</h2>
                        <span class="lv-home-module-count">{format!("{module_done}/{}", rows.len())}</span>
                    </header>
                    <div class="lv-home-lessons">{rows_view}</div>
                </section>
            }
        })
        .collect_view();

    Some(
        view! {
            <div class="learn-v2 lv-home">
                <header class="lv-header">
                    <a class="lv-back" href="/courses" aria-label="All courses">"←"</a>
                    <div class="lv-header-meta">
                        <span class="lv-header-course">"Python Beginner"</span>
                        <span class="lv-header-lesson">{course_title.clone()}</span>
                    </div>
                    <span class="lv-home-pill">{format!("{done_count}/{total}")}</span>
                </header>
                <main class="lv-main">
                    <section class="lv-home-hero">
                        <p class="lv-eyebrow">"YOUR COURSE"</p>
                        <h1 class="lv-title">{course_title}</h1>
                        <p class="lv-body">
                            "Three modules, twenty lessons and three projects - short scenes, real animations and a check at the end of each lesson."
                        </p>
                        <div class="lv-home-progress">
                            <div class="lv-home-bar" role="progressbar" aria-valuenow=percent aria-valuemin="0" aria-valuemax="100">
                                <span style=format!("width: {percent}%")></span>
                            </div>
                            <span class="lv-home-progress-label">
                                {format!("{done_count} of {total} completed")}
                            </span>
                        </div>
                        {if !signed_in {
                            view! {
                                <a class="lv-btn lv-btn-primary lv-home-continue" href="/login">
                                    "Sign in to start learning"
                                </a>
                            }
                            .into_any()
                        } else if !enrolled {
                            view! {
                                <form method="post" action="/courses/enroll" class="lv-home-enroll">
                                    <input type="hidden" name="course_id" value=course.id.clone() />
                                    <button class="lv-btn lv-btn-primary lv-home-continue" type="submit">
                                        "Enroll in this course"
                                    </button>
                                </form>
                            }
                            .into_any()
                        } else if let Some(href) = continue_href {
                            view! {
                                <a class="lv-btn lv-btn-primary lv-home-continue" href=href>
                                    {if done_count == total { "Review lessons" } else { "Continue learning" }}
                                </a>
                            }
                            .into_any()
                        } else {
                            ().into_any()
                        }}
                    </section>
                    {module_views}
                </main>
            </div>
        }
        .into_any(),
    )
}
