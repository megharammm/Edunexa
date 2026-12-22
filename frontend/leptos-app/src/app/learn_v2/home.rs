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

fn project_href(lesson_href: &str, project_id: &str) -> String {
    format!("{lesson_href}?project={project_id}")
}

fn project_link_label(project_id: &str) -> &'static str {
    match project_id {
        "personal-introduction" => "Open Module 1 project",
        "study-session-tracker" => "Open Module 2 project",
        _ => "Open final project",
    }
}

fn next_learning_row(modules: &[(ModuleData, Vec<HomeRow>)]) -> Option<&HomeRow> {
    modules
        .iter()
        .flat_map(|(_, rows)| rows.iter())
        .find(|row| !row.completed)
        .or_else(|| modules.iter().rev().find_map(|(_, rows)| rows.last()))
}

fn continue_label(done_count: usize, total: usize) -> &'static str {
    if done_count == total {
        "Review lessons"
    } else {
        "Continue learning"
    }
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
            let mut lessons: Vec<LessonData> = module_student_lessons(&course, module)
                .into_iter()
                .cloned()
                .collect();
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
    let next_row = next_learning_row(&modules);
    let continue_href = next_row.map(|row| lesson_url(&course_slug, &row.lesson));

    let module_views = modules
        .iter()
        .map(|(module, rows)| {
            let module_done = rows.iter().filter(|row| row.completed).count();
            let project_links = if enrolled {
                module
                    .lessons
                    .iter()
                    .filter_map(|lesson| {
                        let project = project_def_for_lesson(
                            course.slug.as_deref(),
                            module.sort_order,
                            lesson.sort_order,
                            &lesson.content,
                        )?;
                        let href = project_href(&lesson_url(&course_slug, lesson), project.id);
                        Some((href, project_link_label(project.id).to_string()))
                    })
                    .collect::<Vec<_>>()
            } else {
                Vec::new()
            };
            let project_views = project_links
                .iter()
                .map(|(href, label)| {
                    let href = href.clone();
                    let label = label.clone();
                    view! {
                        <div class="lv-home-row">
                            <a class="lv-home-project-link" href=href>{label}</a>
                        </div>
                    }
                })
                .collect_view();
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
                        let lesson_href = lesson_url(&course_slug, &row.lesson);
                        view! {
                            <div class="lv-home-row">
                                <a class=state_class href=lesson_href>{content}</a>
                            </div>
                        }
                        .into_any()
                    } else {
                        view! {
                            <div class="lv-home-row">
                                <div class=state_class>{content}</div>
                            </div>
                        }.into_any()
                    }
                })
                .collect_view();
            view! {
                <section
                    class=if is_focus { "lv-home-module lv-home-module-focus" } else { "lv-home-module" }
                    id=format!("module-{}", module.sort_order)
                >
                    <header class="lv-home-module-head">
                        <div class="lv-home-module-heading">
                            <h2 class="lv-home-module-title">{format!("Module {}", module.sort_order)}</h2>
                            <p class="lv-home-module-subtitle">{module.title.clone()}</p>
                        </div>
                        <span class="lv-home-module-count">{format!("{module_done}/{}", rows.len())}</span>
                    </header>
                    <div class="lv-home-lessons">{rows_view}{project_views}</div>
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
                                    {continue_label(done_count, total)}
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn project_links_keep_the_host_lesson_and_select_the_requested_project() {
        assert_eq!(
            project_href(
                "/courses/python/lesson/personal-introduction-generator",
                "personal-introduction"
            ),
            "/courses/python/lesson/personal-introduction-generator?project=personal-introduction"
        );
        assert_eq!(
            project_href(
                "/courses/python/lesson/module-2-assessment",
                "study-session-tracker"
            ),
            "/courses/python/lesson/module-2-assessment?project=study-session-tracker"
        );
        assert_eq!(
            project_href(
                "/courses/python/lesson/module-3-assessment",
                "study-progress-tracker"
            ),
            "/courses/python/lesson/module-3-assessment?project=study-progress-tracker"
        );
    }

    #[test]
    fn continue_target_uses_next_incomplete_then_last_learning_lesson() {
        let row = |id: &str, sort_order: i64, completed: bool| HomeRow {
            lesson: LessonData {
                id: id.to_string(),
                title: format!("Lesson {sort_order}"),
                content: String::new(),
                sort_order,
                is_published: true,
            },
            title: String::new(),
            minutes: 0,
            is_project: false,
            completed,
        };
        let incomplete = vec![
            (
                ModuleData { sort_order: 1, ..ModuleData::default() },
                vec![row("m1-1", 1, true), row("m1-2", 2, false)],
            ),
            (
                ModuleData { sort_order: 3, ..ModuleData::default() },
                vec![row("m3-8", 8, false)],
            ),
        ];
        let target = next_learning_row(&incomplete).expect("next incomplete lesson");
        assert_eq!(target.lesson.id, "m1-2");
        assert_eq!(
            lesson_url(PYTHON_COURSE_SLUG, &target.lesson),
            "/courses/python-programming-basic/lesson-2"
        );
        assert_eq!(continue_label(1, 3), "Continue learning");

        let completed = vec![
            (
                ModuleData { sort_order: 1, ..ModuleData::default() },
                vec![row("m1-1", 1, true), row("m1-2", 2, true)],
            ),
            (
                ModuleData { sort_order: 3, ..ModuleData::default() },
                vec![row("m3-8", 8, true)],
            ),
        ];
        let target = next_learning_row(&completed).expect("last lesson for review");
        assert_eq!(target.lesson.id, "m3-8");
        assert_eq!(
            lesson_url(PYTHON_COURSE_SLUG, &target.lesson),
            "/courses/python-programming-basic/lesson-8"
        );
        assert_eq!(continue_label(3, 3), "Review lessons");
    }

    #[test]
    fn course_home_counts_only_twenty_learning_rows_and_continues_to_next_incomplete() {
        let course = Course {
            id: "python-course".to_string(),
            title: Some("Python Beginner".to_string()),
            slug: Some(PYTHON_COURSE_SLUG.to_string()),
            ..Course::default()
        };
        let lesson = |id: &str, sort: i64| LessonData {
            id: id.to_string(),
            title: format!("Lesson {sort}"),
            content: String::new(),
            sort_order: sort,
            is_published: true,
        };
        let detail = CourseDetail {
            modules: vec![
                ModuleData { sort_order: 1, lessons: (1..=7).map(|n| lesson(&format!("m1-{n}"), n as i64)).chain(std::iter::once(LessonData { id: "m1-project".to_string(), title: "Project".to_string(), content: "# Final Project -- Personal Introduction Generator".to_string(), sort_order: 10, is_published: true })).collect(), ..ModuleData::default() },
                ModuleData { sort_order: 2, lessons: (1..=5).map(|n| lesson(&format!("m2-{n}"), n as i64)).collect(), ..ModuleData::default() },
                ModuleData { sort_order: 3, lessons: (1..=8).map(|n| lesson(&format!("m3-{n}"), n as i64)).collect(), ..ModuleData::default() },
            ],
            completed_ids: ["m1-1".to_string(), "m1-2".to_string()].into_iter().collect(),
            ..CourseDetail::default()
        };
        let src = LessonSource {
            catalogue: CatalogueData { enrollments: vec![Enrollment { course_id: course.id.clone() }], ..CatalogueData::default() },
            course: Some(course), detail: Some(detail),
        };
        let html = leptos::tachys::view::RenderHtml::to_html(build_course_home(&src, None).expect("home"));
        assert!(html.contains("2 of 20 completed"));
        assert_eq!(
            html.matches("class=\"lv-home-lesson\"").count()
                + html.matches("class=\"lv-home-lesson ").count(),
            20
        );
        assert!(html.contains(
            "<a href=\"/courses/python-programming-basic/lesson-3\" class=\"lv-home-lesson lv-home-lesson-next\">"
        ));
        assert!(html.contains(
            "/courses/python-programming-basic/project?project=personal-introduction"
        ));
        assert_eq!(html.matches("class=\"lv-home-project-link\"").count(), 1);
        assert!(!html.contains("m1-project"), "project-only host must not render as a learning row");
    }

    #[test]
    fn course_home_completed_course_reviews_last_learning_lesson_not_project() {
        let course = Course { id: "c".to_string(), slug: Some(PYTHON_COURSE_SLUG.to_string()), ..Course::default() };
        let detail = CourseDetail {
            modules: vec![ModuleData { sort_order: 1, lessons: vec![LessonData { id: "m1-7".to_string(), title: "Last".to_string(), content: String::new(), sort_order: 7, is_published: true }, LessonData { id: "m1-project".to_string(), title: "Project".to_string(), content: "# Final Project -- Personal Introduction Generator".to_string(), sort_order: 10, is_published: true }], ..ModuleData::default() }],
            completed_ids: ["m1-7".to_string()].into_iter().collect(),
            ..CourseDetail::default()
        };
        let src = LessonSource { catalogue: CatalogueData::default(), course: Some(course), detail: Some(detail) };
        let html = leptos::tachys::view::RenderHtml::to_html(build_course_home(&src, None).expect("home"));
        assert!(html.contains("1 of 1 completed"));
        assert!(html.contains("Putting It All Together"));
        assert!(!html.contains("m1-project"), "project-only host must not be the review target");
        assert_eq!(continue_label(1, 1), "Review lessons");
    }

    #[test]
    fn enrolled_course_home_exposes_all_three_project_workspaces() {
        let course = Course {
            id: "python-course".to_string(),
            title: Some("Python Beginner".to_string()),
            slug: Some(PYTHON_COURSE_SLUG.to_string()),
            ..Course::default()
        };
        let host = |id: &str, sort: i64, title: &str, marker: &str| LessonData {
            id: id.to_string(),
            title: title.to_string(),
            content: marker.to_string(),
            sort_order: sort,
            is_published: true,
        };
        let detail = CourseDetail {
            modules: vec![
                ModuleData {
                    sort_order: 1,
                    lessons: vec![host(
                        "m1-project",
                        10,
                        "Personal Introduction Generator",
                        "# Final Project -- Personal Introduction Generator",
                    )],
                    ..ModuleData::default()
                },
                ModuleData {
                    sort_order: 2,
                    lessons: vec![host(
                        "m2-assessment",
                        5,
                        "Module 2 Assessment",
                        "# Module 2 Project -- Study Session Tracker",
                    )],
                    ..ModuleData::default()
                },
                ModuleData {
                    sort_order: 3,
                    lessons: vec![host(
                        "m3-assessment",
                        8,
                        "Module 3 Assessment",
                        "# Final Project -- Study Progress Tracker",
                    )],
                    ..ModuleData::default()
                },
            ],
            ..CourseDetail::default()
        };
        let src = LessonSource {
            catalogue: CatalogueData {
                enrollments: vec![Enrollment {
                    course_id: course.id.clone(),
                }],
                ..CatalogueData::default()
            },
            course: Some(course),
            detail: Some(detail),
        };
        let html = leptos::tachys::view::RenderHtml::to_html(
            build_course_home(&src, None).expect("home page"),
        );
        let expected_project_links = [
            (
                "personal-introduction",
                "/courses/python-programming-basic/personal-introduction-generator?project=personal-introduction",
            ),
            (
                "study-session-tracker",
                "/courses/python-programming-basic/module-2-assessment?project=study-session-tracker",
            ),
            (
                "study-progress-tracker",
                "/courses/python-programming-basic/module-3-assessment?project=study-progress-tracker",
            ),
        ];
        for (project_id, href) in expected_project_links {
            assert!(html.contains(&format!("href=\"{href}\"")), "missing link for {project_id}");
        }
        assert_eq!(html.matches("class=\"lv-home-project-link\"").count(), 3);
        assert_eq!(
            html.matches("class=\"lv-home-lesson\"").count()
                + html.matches("class=\"lv-home-lesson ").count(),
            2
        );
        assert!(html.contains("Module 2 Assessment"));
        assert!(html.contains("Module 3 Assessment"));
        assert!(!html.contains("m1-project"), "project-only host must not render as a lesson");
    }
}
