//! V2 course learning home: the student's entry point after Enroll and
//! Continue. Replaces the legacy stage/overview pages for the Python course.

use super::super::*;

const PROJECT_ICON: &str = "M3 6h7l2 2h9v12H3z M10 12l-2 2 2 2 M14 12l2 2-2 2";
const PYTHON_HALF: &str = "M14 12V8Q14 2 24 2T34 8V17Q34 23 28 23H19Q12 23 12 30V34H9Q2 34 2 24T9 14H24V12Z M18 7a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0";

fn home_icon(path: &'static str) -> impl IntoView {
    view! {
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d=path />
        </svg>
    }
}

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

/// Hero mark in the shared 50px hero slot. Python courses keep the exact
/// approved inline two-tone mark; other languages reuse the same catalog
/// logo assets as the course cards, in the identical layout box.
fn hero_logo(course: &Course) -> AnyView {
    let language = course.programming_language.clone().unwrap_or_default();
    let (_, logo) = course_lang_theme(&language);
    match logo {
        Some("python") | None => {
            view! {
                <svg class="lv-home-python" viewBox="0 0 48 48" aria-hidden="true">
                    <path fill="#77b8ff" fill-rule="evenodd" d=PYTHON_HALF />
                    <path fill="#ffda65" fill-rule="evenodd" transform="rotate(180 24 24)" d=PYTHON_HALF />
                </svg>
            }
            .into_any()
        }
        Some(logo_slug) => {
            view! {
                <img
                    class="lv-home-python"
                    src=format!("/assets/course-logos/{logo_slug}.svg")
                    alt=""
                    aria-hidden="true"
                />
            }
            .into_any()
        }
    }
}

pub fn build_course_home(src: &LessonSource, stage: Option<&str>) -> Option<AnyView> {
    render_home(src, stage, current_student_id().is_some())
}

fn render_home(src: &LessonSource, stage: Option<&str>, signed_in: bool) -> Option<AnyView> {
    let course = src.course.as_ref()?;
    let detail = src.detail.as_ref()?;
    let course_slug = course_slug_of(course);
    let course_title = course.title.clone().unwrap_or_else(|| "Course".to_string());
    let enrolled = src
        .catalogue
        .enrollments
        .iter()
        .any(|enrollment| enrollment.course_id == course.id);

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
                    let guided = guided_lesson_for_course(
                        Some(course_slug.as_str()),
                        module.sort_order as u32,
                        lesson.sort_order as u32,
                    );
                    HomeRow {
                        title: guided
                            .map(|guided| guided.title.to_string())
                            .unwrap_or_else(|| lesson.title.clone()),
                        minutes: super::lesson_minutes(
                            &course_slug,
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

    // Before enrollment, access policies hide lesson rows. Count the curriculum
    // without creating links or granting access to those lessons.
    let guided = guided_lessons_for_course(&course_slug);
    let preview = !enrolled && modules.iter().all(|(_, rows)| rows.is_empty());
    let total: usize = if preview {
        guided.len()
    } else {
        modules.iter().map(|(_, rows)| rows.len()).sum()
    };
    let done_count = modules
        .iter()
        .flat_map(|(_, rows)| rows.iter())
        .filter(|row| row.completed)
        .count();
    let percent = if total == 0 { 0 } else { done_count * 100 / total };
    let next_row = next_learning_row(&modules);
    let selected = stage.and_then(|s| s.parse::<i64>().ok())
        .filter(|order| modules.iter().any(|(module, _)| module.sort_order == *order));
    let is_current = |row: &HomeRow| next_row.is_some_and(|next| next.lesson.id == row.lesson.id);

    let module_views = modules
        .iter()
        .map(|(module, rows)| {
            let module_total = if preview {
                guided.iter().filter(|lesson| lesson.module_sort_order as i64 == module.sort_order).count()
            } else {
                rows.len()
            };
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
                            <a class="lv-home-project-link" href=href>
                                {home_icon(PROJECT_ICON)}{label}
                            </a>
                        </div>
                    }
                })
                .collect_view();
            let expanded = selected.map_or_else(
                || rows.iter().any(is_current),
                |order| order == module.sort_order,
            );
            let rows_view = rows
                .iter()
                .enumerate()
                .map(|(row_index, row)| {
                    let number = format!("{}.{}", module.sort_order, row_index + 1);
                    let state_class = if row.completed {
                        "lv-home-lesson lv-home-lesson-done"
                    } else if is_current(row) {
                        "lv-home-lesson lv-home-lesson-next"
                    } else {
                        "lv-home-lesson"
                    };
                    let (kind, icon) = if row.title.contains("Assessment") {
                        ("Assessment", "M9 4H5v17h14V4h-4 M9 3h6v4H9z M8 14l3 3 5-6")
                    } else if row.is_project {
                        ("Project", PROJECT_ICON)
                    } else {
                        ("Lesson", "M5 3h10l4 4v14H5z M14 3v5h5 M9 12h6 M9 16h4")
                    };
                    let content = view! {
                        {home_icon(icon)}
                        <span class="lv-home-copy">
                            <span class="lv-home-meta">{format!("{kind} {number}")}</span>
                            <span class="lv-home-lesson-title">{row.title.clone()}</span>
                        </span>
                        {(row.minutes > 0).then(|| view! {
                            <span class="lv-home-meta">{format!("{} min", row.minutes)}</span>
                        })}
                        {row.completed.then(|| view! {
                            <span class="lv-home-check" role="img" aria-label="Completed">
                                {home_icon("M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M8 12l3 3 5-6")}
                            </span>
                        })}
                    };
                    if enrolled {
                        let lesson_href = lesson_url(&course_slug, &row.lesson);
                        view! {
                            <div class="lv-home-row">
                                <a class=state_class href=lesson_href>
                                    {content}
                                    {is_current(row).then(|| view! {
                                        <span class="lv-home-continue">
                                            {continue_label(done_count, total)}
                                            {home_icon("M4 12h16m-6-6 6 6-6 6")}
                                        </span>
                                    })}
                                </a>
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
                <details class="lv-home-module" id=format!("module-{}", module.sort_order) open=expanded>
                    <summary>
                        {home_icon("M4 4h16v16H4z M10 8l6 4-6 4z")}
                        <span class="lv-home-copy">
                            <strong>{format!("Module {}", module.sort_order)}</strong>
                            <span>{module.title.clone()}</span>
                        </span>
                        <span class="lv-home-meta">{format!("{module_done}/{module_total}")}</span>
                        {home_icon("M6 9l6 6 6-6")}
                    </summary>
                    <div class="lv-home-lessons">{rows_view}{project_views}</div>
                </details>
            }
        })
        .collect_view();

    Some(
        view! {
            <div class="learn-v2 lv-home">
                <main class="lv-home-main">
                    <a class="lv-home-back" href="/courses">{home_icon("M20 12H4m6-6-6 6 6 6")}"All courses"</a>
                    <section class="lv-home-hero">
                        {hero_logo(course)}
                        <h1>{course_title}</h1>
                        <p>
                            {if course_slug == PYTHON_INTERMEDIATE_COURSE_SLUG {
                                "Six modules, thirty-six lessons and a final project - short scenes, real animations and a check at the end of each lesson.".to_string()
                            } else if course_slug == PYTHON_GUIDED_COURSE_SLUG {
                                "Three modules, twenty lessons and three projects - short scenes, real animations and a check at the end of each lesson.".to_string()
                            } else {
                                let guided_total = guided.len();
                                format!("{} modules, {} lessons - short scenes, real animations and a check at the end of each lesson.", modules.len(), if guided_total > 0 { guided_total } else { total })
                            }}
                        </p>
                        <div class="lv-home-progress">
                            <span>{format!("{done_count} of {total} completed")}</span>
                            <strong>{format!("{percent}%")}</strong>
                        </div>
                        <div class="lv-home-bar" role="progressbar" aria-label="Course progress" aria-valuenow=percent aria-valuemin="0" aria-valuemax="100">
                            <span style=format!("width: {percent}%")></span>
                        </div>
                        {if !signed_in {
                            view! {
                                <a class="lv-home-continue" href="/login">
                                    "Sign in to start learning"
                                </a>
                            }
                            .into_any()
                        } else if !enrolled {
                            view! {
                                <form method="post" action="/courses/enroll" class="lv-home-enroll">
                                    <input type="hidden" name="course_id" value=course.id.clone() />
                                    <button class="lv-home-continue" type="submit">
                                        "Enroll in this course"
                                    </button>
                                </form>
                            }
                            .into_any()
                        } else {
                            ().into_any()
                        }}
                    </section>
                    {module_views}
                    <footer>
                        <svg width="132" height="88" viewBox="0 0 132 88" fill="none" aria-hidden="true">
                            <g transform="rotate(-6 66 44)">
                                <rect x="14" y="10" width="104" height="66" rx="6" fill="#111214" stroke="#454647"/>
                                <path d="M21 17h90v52H21z" stroke="#2f3031"/>
                                <path d="M30 29h40m-40 9h66m-66 6h45" stroke="#6a6b6c" stroke-width="2"/>
                                <path d="M30 60q18-22 6 0q13-10 10-2l12-1" stroke="#9c9c9d"/>
                                <path d="M85 60l-4 20 10-6 8 7 1-20" fill="#38639b"/>
                                <circle cx="93" cy="57" r="12" fill="#02193b" stroke="#77b8ff"/>
                                <path d="M87 57l4 4 8-9" stroke="#77b8ff" stroke-width="2"/>
                            </g>
                        </svg>
                        <strong>{if total > 0 && done_count == total {
                            "All lessons completed".to_string()
                        } else {
                            match total - done_count {
                                1 => "1 lesson remaining".to_string(),
                                remaining => format!("{remaining} lessons remaining"),
                            }
                        }}</strong>
                    </footer>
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
    fn every_guided_course_renders_the_shared_v2_home_from_its_own_data() {
        // (slug, DB title, language, modules, lessons, hero logo asset or "#77b8ff" for the inline Python mark)
        let courses: &[(&str, &str, &str, usize, usize, &str)] = &[
            (PYTHON_GUIDED_COURSE_SLUG, "Python Programming - Basic", "Python", 3, 20, "#77b8ff"),
            (PYTHON_INTERMEDIATE_COURSE_SLUG, "Python Programming - Intermediate", "Python", 6, 36, "#77b8ff"),
            (PYTHON_ADVANCED_COURSE_SLUG, "Python Programming - Advanced", "Python", 6, 39, "#77b8ff"),
            (C_BASIC_COURSE_SLUG, "C Programming - Basic", "C", 4, 23, "/assets/course-logos/c.svg"),
            (C_INTERMEDIATE_COURSE_SLUG, "C Programming - Intermediate", "C", 4, 21, "/assets/course-logos/c.svg"),
            (C_ADVANCED_COURSE_SLUG, "C Programming - Advanced", "C", 4, 21, "/assets/course-logos/c.svg"),
            (JAVA_BASIC_COURSE_SLUG, "Java Programming - Basic", "Java", 4, 22, "/assets/course-logos/java.svg"),
            (JAVA_INTERMEDIATE_COURSE_SLUG, "Java Programming - Intermediate", "Java", 4, 21, "/assets/course-logos/java.svg"),
            (JAVA_ADVANCED_COURSE_SLUG, "Java Programming - Advanced", "Java", 4, 20, "/assets/course-logos/java.svg"),
        ];
        for &(slug, title, language, module_count, lesson_count, logo) in courses {
            let course = Course {
                id: format!("course-{slug}"),
                title: Some(title.to_string()),
                slug: Some(slug.to_string()),
                programming_language: Some(language.to_string()),
                ..Course::default()
            };
            let guided = guided_lessons_for_course(slug);
            assert_eq!(guided.len(), lesson_count, "{slug} guided lesson count");
            let mut modules: Vec<ModuleData> = Vec::new();
            for lesson in &guided {
                let module = modules
                    .iter_mut()
                    .find(|m: &&mut ModuleData| m.sort_order == lesson.module_sort_order as i64);
                let row = LessonData {
                    id: format!("{slug}-{}-{}", lesson.module_sort_order, lesson.sort_order),
                    title: lesson.title.to_string(),
                    content: String::new(),
                    sort_order: lesson.sort_order as i64,
                    is_published: true,
                };
                match module {
                    Some(module) => module.lessons.push(row),
                    None => modules.push(ModuleData {
                        id: format!("{slug}-module-{}", lesson.module_sort_order),
                        title: format!("Module {}", lesson.module_sort_order),
                        sort_order: lesson.module_sort_order as i64,
                        lessons: vec![row],
                        ..ModuleData::default()
                    }),
                }
            }
            assert_eq!(modules.len(), module_count, "{slug} module count");
            let src = LessonSource {
                catalogue: CatalogueData {
                    enrollments: vec![Enrollment { course_id: course.id.clone() }],
                    ..CatalogueData::default()
                },
                course: Some(course),
                detail: Some(CourseDetail { modules, ..CourseDetail::default() }),
            };
            let html = leptos::tachys::view::RenderHtml::to_html(
                render_home(&src, None, true).unwrap_or_else(|| panic!("{slug} home must render")),
            );
            assert!(html.contains(title), "{slug} hero title");
            assert_eq!(html.matches("<details").count(), module_count, "{slug} module cards");
            assert!(html.contains(&format!("0 of {lesson_count} completed")), "{slug} progress total");
            assert!(html.contains(logo), "{slug} hero logo");
            assert!(html.contains("Continue learning"), "{slug} continue learning");
            let first = guided[0];
            assert!(
                html.contains(&format!("/courses/{slug}/{}", slugify_rust(first.title))),
                "{slug} first lesson href"
            );
            assert!(html.contains(first.title), "{slug} first lesson title rendered");
            // Hero copy: Basic/Intermediate keep their approved exact strings;
            // the seven additional courses derive counts from their own data.
            let hero = match slug {
                PYTHON_GUIDED_COURSE_SLUG => "Three modules, twenty lessons and three projects - short scenes, real animations and a check at the end of each lesson.".to_string(),
                PYTHON_INTERMEDIATE_COURSE_SLUG => "Six modules, thirty-six lessons and a final project - short scenes, real animations and a check at the end of each lesson.".to_string(),
                _ => format!("{module_count} modules, {lesson_count} lessons - short scenes, real animations and a check at the end of each lesson."),
            };
            assert!(html.contains(&hero), "{slug} hero copy");
            // Stage selection stays inside the same shared home.
            let staged = leptos::tachys::view::RenderHtml::to_html(
                render_home(&src, Some("2"), true).expect("staged home"),
            );
            assert!(staged.contains(&format!("id=\"module-2\" open")), "{slug} stage 2 expanded");

            // Before enrollment, lesson rows are hidden by the database access policy.
            let mut preview = src;
            preview.catalogue.enrollments.clear();
            for module in &mut preview.detail.as_mut().unwrap().modules {
                module.lessons.clear();
            }
            let preview_html = leptos::tachys::view::RenderHtml::to_html(
                render_home(&preview, None, true).expect("unenrolled course preview"),
            );
            assert!(preview_html.contains(&format!("0 of {lesson_count} completed")), "{slug} preview progress");
            assert!(preview_html.contains(&format!("{lesson_count} lessons remaining")), "{slug} preview remaining");
            assert!(!preview_html.contains(">0/0<"), "{slug} empty module count");
            assert!(preview_html.contains("Enroll in this course"));
        }
    }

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
        let html = leptos::tachys::view::RenderHtml::to_html(render_home(&src, None, true).expect("home"));
        assert!(html.contains("2 of 20 completed"));
        assert_eq!(html.matches("<details").count(), 3);
        assert_eq!(html.matches("<summary").count(), 3);
        let opened = |page: &str| page.split("<details").skip(1)
            .filter_map(|part| part.split('>').next())
            .filter(|tag| tag.contains(" open"))
            .map(str::to_owned).collect::<Vec<_>>();
        assert_eq!(opened(&html).len(), 1);
        assert!(opened(&html)[0].contains("module-1"));
        let staged = leptos::tachys::view::RenderHtml::to_html(render_home(&src, Some("2"), true).unwrap());
        assert_eq!(opened(&staged).len(), 1);
        assert!(opened(&staged)[0].contains("module-2"));
        assert_eq!(html.matches("Continue learning").count(), 1);
        assert!(html.split("lv-home-lesson-next").nth(1).unwrap().split("</a>").next().unwrap().contains("Continue learning"));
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
        let src = LessonSource { catalogue: CatalogueData { enrollments: vec![Enrollment { course_id: course.id.clone() }], ..CatalogueData::default() }, course: Some(course), detail: Some(detail) };
        let html = leptos::tachys::view::RenderHtml::to_html(render_home(&src, None, true).expect("home"));
        assert!(html.contains("1 of 1 completed"));
        assert!(html.split("href=\"/courses/python-programming-basic/last\"").nth(1).unwrap().split("</a>").next().unwrap().contains("Review lessons"));
        let mut guest = src;
        guest.catalogue.enrollments.clear();
        let page = leptos::tachys::view::RenderHtml::to_html(build_course_home(&guest, None).unwrap());
        assert!(page.contains("href=\"/login\""));
        assert!(!page.contains("?project=") && !page.contains("/last\"") && !page.contains("🔒"));
        let preview = leptos::tachys::view::RenderHtml::to_html(render_home(&guest, None, true).unwrap());
        assert!(preview.contains("action=\"/courses/enroll\""));
        assert!(!preview.contains("?project=") && !preview.contains("/last\""));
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
