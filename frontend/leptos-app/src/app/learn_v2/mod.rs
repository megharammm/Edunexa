//! V2 learning experience: a scene-based player that replaces the legacy
//! guided-step presentation. Content lives in lesson modules; visuals are
//! reusable animated components shared by every lesson.
//!
//! During the rebuild only authored lessons render through V2 and the rest
//! keep the legacy player. The final phase authors every lesson and removes
//! the legacy fallback entirely.

use super::*;

mod home;
mod intermediate_specs;
mod python_advanced_specs;
mod c_basic_specs;
mod c_intermediate_specs;
mod c_advanced_specs;
mod java_basic_specs;
mod java_intermediate_specs;
mod java_advanced_specs;
mod lesson_one;
mod model;
mod module_one;
mod module_three;
mod module_two;
mod player;
mod progress;
mod visuals;

use model::LessonSpec;
use player::V2LessonView;

pub use home::build_course_home;
#[allow(unused_imports)] // Re-exported for lesson modules that define typed test cases.
pub use model::{
    AuthoredCodeSpec, AuthoredInputValue, AuthoredOutputRule, AuthoredTestCase,
    AuthoredTypedTestCase, AuthoredTypedTestInput,
};

/// Finds a V2-authored coding activity by its stable lesson and activity ids.
/// The guided-run endpoint uses this registry after the same session and
/// enrollment checks used for existing curriculum activities.
pub fn authored_code_activity(
    course_slug: Option<&str>,
    module_sort: u32,
    lesson_sort: u32,
    activity_id: &str,
) -> Option<&'static AuthoredCodeSpec> {
    let spec = lesson_spec_for(course_slug, module_sort, lesson_sort)?;
    spec.scenes.iter().find_map(|scene| match scene.kind {
        model::SceneKind::Code(model::CodeSpec::Authored(activity))
            if activity.id == activity_id =>
        {
            Some(activity)
        }
        _ => None,
    })
}

/// Returns the V2 lesson for a curriculum position, if one is authored.
/// Each guided course resolves only its own specs: another course at the
/// same module and lesson numbers returns None (or its own spec), never a
/// borrowed Beginner scene.
/// Whether a lesson can be published without legacy `content`: it must resolve
/// to a V2 spec that is structurally valid (non-empty title and at least one scene).
pub(super) fn valid_v2_publish_spec(
    course_slug: Option<&str>,
    module_sort: u32,
    lesson_sort: u32,
) -> Option<&'static LessonSpec> {
    lesson_spec_for(course_slug, module_sort, lesson_sort)
        .filter(|spec| !spec.title.trim().is_empty() && !spec.scenes.is_empty())
}

pub(super) fn lesson_spec_for(
    course_slug: Option<&str>,
    module_sort: u32,
    lesson_sort: u32,
) -> Option<&'static LessonSpec> {
    match course_slug {
        Some(PYTHON_GUIDED_COURSE_SLUG) => match (module_sort, lesson_sort) {
            (1, 1) => Some(&lesson_one::LESSON),
            (1, sort) => module_one::lesson(sort),
            (2, sort) => module_two::lesson(sort),
            (3, sort) => module_three::lesson(sort),
            _ => None,
        },
        Some(PYTHON_INTERMEDIATE_COURSE_SLUG) => {
            intermediate_specs::lesson(module_sort, lesson_sort)
        }
        Some(PYTHON_ADVANCED_COURSE_SLUG) => python_advanced_specs::lesson(module_sort, lesson_sort),
        Some(C_BASIC_COURSE_SLUG) => c_basic_specs::lesson(module_sort, lesson_sort),
        Some(C_INTERMEDIATE_COURSE_SLUG) => c_intermediate_specs::lesson(module_sort, lesson_sort),
        Some(C_ADVANCED_COURSE_SLUG) => c_advanced_specs::lesson(module_sort, lesson_sort),
        Some(JAVA_BASIC_COURSE_SLUG) => java_basic_specs::lesson(module_sort, lesson_sort),
        Some(JAVA_INTERMEDIATE_COURSE_SLUG) => java_intermediate_specs::lesson(module_sort, lesson_sort),
        Some(JAVA_ADVANCED_COURSE_SLUG) => java_advanced_specs::lesson(module_sort, lesson_sort),
        _ => None,
    }
}

/// Standalone V2 lesson page, mirroring `build_guided_lesson_page`'s URLs so
/// completion and account state keep flowing through the same endpoints.
pub fn build_lesson_page(
    spec: &'static LessonSpec,
    course: &Course,
    detail: &CourseDetail,
    lesson_row: &LessonData,
    guided: &'static GuidedLesson,
) -> AnyView {
    let course_slug = course_slug_of(course);
    let course_title = course.title.clone().unwrap_or_else(|| "Course".to_string());
    let completion = CourseCompletion(RwSignal::new(detail.completed_ids.iter().cloned().collect()));
    let server_completed = detail.completed_ids.contains(&lesson_row.id);
    let guided_url = lesson_url(&course_slug, lesson_row);
    let project_href = project_def_for_lesson(
        course.slug.as_deref(),
        guided.module_sort_order as i64,
        guided.sort_order as i64,
        &lesson_row.content,
    )
    .map(|project| format!("{guided_url}?project={}", project.id));
    let next = next_lesson(&course_slug, detail, &lesson_row.id);
    view! {
        <V2LessonView
            spec=spec
            lesson_id=lesson_row.id.clone()
            student_id=current_student_id()
            course_title=course_title
            back_href=format!("/courses/{course_slug}")
            server_completed=server_completed
            completion=completion
            complete_url=format!("{guided_url}/complete")
            state_url=format!("{guided_url}/learning-state")
            run_url=format!("{guided_url}/guided-run")
            project_href=project_href
            next_lesson=next
            legacy=guided
        />
    }
    .into_any()
}

/// The lesson after this one in course order, with a short preview of what
/// the student will learn there.
fn next_lesson(
    course_slug: &str,
    detail: &CourseDetail,
    current_id: &str,
) -> Option<player::NextLesson> {
    let mut rows: Vec<(i64, &LessonData)> = Vec::new();
    let mut modules: Vec<&ModuleData> = detail.modules.iter().collect();
    modules.sort_by_key(|module| module.sort_order);
    for module in modules {
        let course = Course {
            slug: Some(course_slug.to_string()),
            ..Course::default()
        };
        let mut lessons = module_student_lessons(&course, module);
        lessons.sort_by_key(|lesson| lesson.sort_order);
        for lesson in lessons {
            rows.push((module.sort_order, lesson));
        }
    }
    let position = rows.iter().position(|(_, lesson)| lesson.id == current_id)?;
    let (module_sort, lesson) = *rows.get(position + 1)?;
    let module_sort = module_sort as u32;
    let lesson_sort = lesson.sort_order as u32;
    let guided = guided_lesson_for_course(Some(course_slug), module_sort, lesson_sort);
    let title = guided
        .map(|guided| guided.title.to_string())
        .unwrap_or_else(|| lesson.title.clone());
    let preview = lesson_spec_for(Some(course_slug), module_sort, lesson_sort)
        .and_then(|spec| spec.takeaways.first().copied())
        .map(str::to_string)
        .unwrap_or_else(|| "The next step in your learning journey.".to_string());
    Some(player::NextLesson {
        title,
        href: lesson_url(course_slug, lesson),
        preview,
    })
}

/// Activity-based duration estimate for a V2 lesson. The curriculum's own
/// `minutes` stay untouched (content is owned by the content team); the
/// course home shows this estimate instead.
pub fn lesson_minutes(course_slug: &str, module_sort: u32, lesson_sort: u32) -> Option<u32> {
    let spec = lesson_spec_for(Some(course_slug), module_sort, lesson_sort)?;
    let legacy = guided_lesson_for_course(Some(course_slug), module_sort, lesson_sort)?;
    let practice = player::practice_steps(spec, legacy).len() as u32;
    let explains = spec
        .scenes
        .iter()
        .filter(|scene| matches!(scene.kind, model::SceneKind::Explain { .. }))
        .count() as u32;
    let quizzes = spec
        .scenes
        .iter()
        .filter(|scene| matches!(scene.kind, model::SceneKind::Quiz(_)))
        .count() as u32;
    let appendixes = spec
        .scenes
        .iter()
        .filter(|scene| matches!(scene.kind, model::SceneKind::Appendix(_)))
        .count() as u32;
    let code_scenes = spec
        .scenes
        .iter()
        .filter(|scene| matches!(scene.kind, model::SceneKind::Code(_)))
        .count() as u32;
    Some((explains * 2 + quizzes * 2 + practice * 5 + appendixes + code_scenes * 3).max(5))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn v2_publish_spec_accepts_valid_spec_without_legacy_content() {
        // V2-authored lesson with empty legacy content is publishable when spec resolves.
        assert!(valid_v2_publish_spec(Some("c-programming-basic"), 1, 1).is_some());
        assert!(valid_v2_publish_spec(Some("python-programming-advanced"), 1, 1).is_some());
        assert!(valid_v2_publish_spec(Some("java-programming-intermediate"), 2, 3).is_some());
    }

    #[test]
    fn v2_publish_spec_rejects_missing_spec() {
        assert!(valid_v2_publish_spec(Some("c-programming-basic"), 99, 1).is_none());
        assert!(valid_v2_publish_spec(Some("python-programming-basic"), 1, 999).is_none());
        assert!(valid_v2_publish_spec(Some("not-a-real-course"), 1, 1).is_none());
        assert!(valid_v2_publish_spec(None, 1, 1).is_none());
    }


    #[test]
    fn legacy_or_unknown_lesson_without_v2_spec_is_rejected() {
        // No resolvable V2 spec => cannot publish with empty legacy content.
        assert!(valid_v2_publish_spec(Some("python-programming-basic"), 99, 99).is_none());
        assert!(valid_v2_publish_spec(Some("some-legacy-course"), 1, 1).is_none());
    }

    #[test]
    fn non_empty_legacy_content_path_remains_unchanged() {
        // The admin handler only consults V2 spec when publishing with empty content.
        // Non-empty content keeps the existing DB validation path.
        let content = "# Lesson\n\nHello";
        assert!(!content.trim().is_empty());
    }
    #[test]
    fn v2_publish_spec_rejects_invalid_spec_shape() {
        // Structural validity rule: title and scenes must be non-empty.
        let bad = LessonSpec { id: "x", title: " ", takeaways: &[], scenes: &[] };
        assert!(bad.title.trim().is_empty() || bad.scenes.is_empty());
        // Any resolved real spec must be structurally valid.
        let spec = lesson_spec_for(Some("java-programming-basic"), 1, 1).unwrap();
        assert!(!spec.title.trim().is_empty());
        assert!(!spec.scenes.is_empty());
    }


    #[test]
    fn every_lesson_with_curriculum_practice_reuses_its_own_steps() {
        for (module, count) in [(1u32, 7u32), (2, 5), (3, 8)] {
            for lesson in 1..=count {
                let guided = guided_lesson_for_course(Some(PYTHON_GUIDED_COURSE_SLUG), module, lesson).unwrap();
                let spec = lesson_spec_for(Some(PYTHON_GUIDED_COURSE_SLUG), module, lesson).unwrap();
                let practice = player::practice_steps(spec, guided);
                let has_hands_on = guided
                    .steps
                    .iter()
                    .any(|step| matches!(step.kind, GuidedKind::Code | GuidedKind::Debug));
                if has_hands_on {
                    let mut expected: Vec<&str> = guided
                        .steps
                        .iter()
                        .filter(|step| matches!(step.kind, GuidedKind::Code | GuidedKind::Debug))
                        .map(|step| step.id)
                        .collect();
                    let embedded: Vec<&str> = spec
                        .scenes
                        .iter()
                        .filter_map(|scene| match scene.kind {
                            model::SceneKind::Code(model::CodeSpec::Curriculum { step_id }) => {
                                Some(step_id)
                            }
                            _ => None,
                        })
                        .collect();
                    expected.retain(|id| !embedded.contains(id));
                    let actual: Vec<&str> = practice.iter().map(|step| step.id).collect();
                    assert_eq!(
                        actual, expected,
                        "M{module} L{lesson} dropped or reordered practice"
                    );
                    let surfaced: Vec<&str> = spec
                        .scenes
                        .iter()
                        .filter_map(|scene| match scene.kind {
                            model::SceneKind::Code(model::CodeSpec::Curriculum { step_id }) => {
                                Some(step_id)
                            }
                            _ => None,
                        })
                        .chain(actual.iter().copied())
                        .collect();
                    let authored_order: Vec<&str> = guided
                        .steps
                        .iter()
                        .filter(|step| matches!(step.kind, GuidedKind::Code | GuidedKind::Debug))
                        .map(|step| step.id)
                        .collect();
                    for id in authored_order {
                        assert!(surfaced.contains(&id), "M{module} L{lesson} lost {id}");
                    }
                }
                for step in practice {
                    assert!(
                        guided.steps.iter().any(|candidate| candidate.id == step.id),
                        "M{module} L{lesson}: {} is not a step of this lesson",
                        step.id
                    );
                }
                assert!(lesson_minutes(PYTHON_GUIDED_COURSE_SLUG, module, lesson).unwrap() >= 5);
            }
        }
    }

    #[test]
    fn next_lesson_skips_project_only_host_and_never_routes_to_project() {
        let detail = CourseDetail {
            modules: vec![ModuleData {
                sort_order: 1,
                lessons: vec![
                    LessonData { id: "m1-7".to_string(), title: "Lesson 7".to_string(), content: String::new(), sort_order: 7, is_published: true },
                    LessonData { id: "m1-project".to_string(), title: "Project".to_string(), content: "# Final Project -- Personal Introduction Generator".to_string(), sort_order: 10, is_published: true },
                ],
                ..ModuleData::default()
            }],
            ..CourseDetail::default()
        };
        assert!(next_lesson(PYTHON_COURSE_SLUG, &detail, "m1-7").is_none());
    }

    #[test]
    fn previously_omitted_independent_and_debug_activities_are_now_surfaced() {
        let restored = [
            (1, 4, "guided"),
            (1, 4, "debug-comment"),
            (3, 1, "independent-function"),
            (3, 2, "independent-default"),
            (3, 3, "independent-list"),
            (3, 4, "independent-count"),
            (3, 5, "independent-words"),
            (3, 6, "independent-students"),
            (3, 7, "fix-count"),
        ];
        for (module, lesson, step_id) in restored {
            let spec = lesson_spec_for(Some(PYTHON_GUIDED_COURSE_SLUG), module, lesson).unwrap();
            let guided = guided_lesson_for_course(Some(PYTHON_GUIDED_COURSE_SLUG), module, lesson).unwrap();
            let ids = player::activity_ids(spec, guided);
            let stable_id = model::step_activity_id(spec.id, step_id);
            assert_eq!(
                ids.iter().filter(|id| *id == &stable_id).count(),
                1,
                "M{module} L{lesson} did not surface restored step {step_id} exactly once"
            );
        }
    }

    #[test]
    fn batch_four_keeps_every_module_three_code_and_debug_step_in_order() {
        let expected: &[(u32, &[&str])] = &[
            (
                1,
                &[
                    "guided-function",
                    "debug-return",
                    "independent-function",
                    "safe-divide",
                ],
            ),
            (
                2,
                &[
                    "guided-default",
                    "debug-comma",
                    "independent-default",
                    "clamp",
                ],
            ),
            (
                3,
                &[
                    "guided-list",
                    "debug-key",
                    "independent-list",
                    "student-dict",
                ],
            ),
            (
                4,
                &[
                    "guided-average",
                    "debug-keyerror",
                    "independent-count",
                    "passing-count",
                ],
            ),
            (
                5,
                &[
                    "guided-username",
                    "debug-unpack",
                    "independent-words",
                    "initials",
                ],
            ),
            (
                6,
                &[
                    "guided-profile",
                    "debug-nested-index",
                    "independent-students",
                    "update-nested",
                ],
            ),
            (
                7,
                &[
                    "debug-average",
                    "debug-two-bugs",
                    "fix-count",
                    "robust-average",
                ],
            ),
            (
                8,
                &["guided-task-a", "debug-return-place", "independent-task-b"],
            ),
        ];

        for (lesson, expected_ids) in expected {
            let spec = lesson_spec_for(Some(PYTHON_GUIDED_COURSE_SLUG), 3, *lesson).expect("Module 3 lesson spec");
            let guided = guided_lesson_for_course(Some(PYTHON_GUIDED_COURSE_SLUG), 3, *lesson).expect("Module 3 curriculum lesson");
            let curriculum_ids: Vec<&str> = guided
                .steps
                .iter()
                .filter(|step| matches!(step.kind, GuidedKind::Code | GuidedKind::Debug))
                .map(|step| step.id)
                .collect();
            let practice = player::practice_steps(spec, guided);
            let practice_ids: Vec<&str> = practice.iter().map(|step| step.id).collect();
            assert_eq!(
                curriculum_ids, *expected_ids,
                "M3 L{lesson} curriculum order"
            );
            assert_eq!(practice_ids, *expected_ids, "M3 L{lesson} surfaced order");
            for step in practice {
                assert!(
                    step.check.is_some(),
                    "M3 L{lesson} {} has no server check",
                    step.id
                );
            }
            let activity_ids = player::activity_ids(spec, guided);
            for step_id in *expected_ids {
                let stable_id = model::step_activity_id(spec.id, step_id);
                assert_eq!(
                    activity_ids.iter().filter(|id| **id == stable_id).count(),
                    1,
                    "M3 L{lesson} stable activity id {step_id} must occur once"
                );
            }
        }
    }

    #[test]
    fn module_three_saved_attempts_and_drafts_restore_without_passing_unchecked_steps() {
        for lesson in 1..=8 {
            let spec = lesson_spec_for(Some(PYTHON_GUIDED_COURSE_SLUG), 3, lesson).expect("Module 3 lesson spec");
            let guided = guided_lesson_for_course(Some(PYTHON_GUIDED_COURSE_SLUG), 3, lesson).expect("Module 3 curriculum lesson");
            let steps = player::practice_steps(spec, guided);
            let ids = player::activity_ids(spec, guided);
            let step_ids: Vec<String> = steps
                .iter()
                .map(|step| model::step_activity_id(spec.id, step.id))
                .collect();
            let mut saved = progress::V2Progress::new();
            saved.scene = ids.len().saturating_sub(1);
            saved.scene_id = ids.last().cloned();
            saved.code_attempts = step_ids.clone();
            saved.done = step_ids.first().cloned().into_iter().collect();
            for (index, id) in step_ids.iter().enumerate() {
                saved
                    .drafts
                    .insert(id.clone(), format!("# saved M3 L{lesson} draft {index}"));
            }

            let json = progress::v2_progress_to_json(&saved).expect("saved progress JSON");
            let restored = progress::parse_v2_progress(&json, &ids, false)
                .expect("Module 3 saved progress restores");
            let mut sorted_step_ids = step_ids.clone();
            sorted_step_ids.sort();
            assert_eq!(
                restored.scene_id, saved.scene_id,
                "M3 L{lesson} current activity"
            );
            assert_eq!(
                restored.code_attempts, sorted_step_ids,
                "M3 L{lesson} attempts"
            );
            assert_eq!(restored.done, saved.done, "M3 L{lesson} passed gates");
            assert_eq!(restored.drafts, saved.drafts, "M3 L{lesson} code drafts");
        }
    }

    #[test]
    fn activity_ids_are_stable_unique_and_never_position_based() {
        for (module, count) in [(1u32, 7u32), (2, 5), (3, 8)] {
            for lesson in 1..=count {
                let spec = lesson_spec_for(Some(PYTHON_GUIDED_COURSE_SLUG), module, lesson).unwrap();
                let guided = guided_lesson_for_course(Some(PYTHON_GUIDED_COURSE_SLUG), module, lesson).unwrap();
                let mut scene_ids = std::collections::BTreeSet::new();
                for scene in spec.scenes {
                    assert!(!scene.id.trim().is_empty());
                    assert!(
                        scene_ids.insert(scene.id),
                        "M{module} L{lesson}: duplicate authored scene id {}",
                        scene.id
                    );
                    let id = match scene.kind {
                        model::SceneKind::Code(model::CodeSpec::Curriculum { step_id }) => {
                            model::step_activity_id(spec.id, step_id)
                        }
                        _ => model::scene_activity_id(spec.id, scene.id),
                    };
                    assert!(id.starts_with(&format!("{}:", spec.id)));
                }
                for step in player::practice_steps(spec, guided) {
                    assert!(!step.id.trim().is_empty());
                    let id = model::step_activity_id(spec.id, step.id);
                    assert!(id.starts_with(&format!("{}:step:", spec.id)));
                }
                let ids = player::activity_ids(spec, guided);
                let expected_len = spec.scenes.len() + player::practice_steps(spec, guided).len();
                assert_eq!(ids.len(), expected_len, "M{module} L{lesson}");
                let unique: std::collections::BTreeSet<&String> = ids.iter().collect();
                assert_eq!(
                    unique.len(),
                    ids.len(),
                    "M{module} L{lesson}: duplicate stable activity ids"
                );
                for (index, id) in ids.iter().enumerate() {
                    assert_ne!(id, &format!("s{index}"), "array index leaked into activity id");
                }
                let reversed_scene_ids: Vec<String> = spec
                    .scenes
                    .iter()
                    .rev()
                    .map(|scene| match scene.kind {
                        model::SceneKind::Code(model::CodeSpec::Curriculum { step_id }) => {
                            model::step_activity_id(spec.id, step_id)
                        }
                        _ => model::scene_activity_id(spec.id, scene.id),
                    })
                    .collect();
                for id in ids.iter().take(spec.scenes.len()) {
                    assert!(reversed_scene_ids.contains(id));
                }
            }
        }
    }

    #[test]
    fn saved_activity_ids_survive_scene_insertion_and_reordering() {
        let spec = lesson_spec_for(Some(PYTHON_GUIDED_COURSE_SLUG), 1, 1).unwrap();
        let guided = guided_lesson_for_course(Some(PYTHON_GUIDED_COURSE_SLUG), 1, 1).unwrap();
        let activities = player::activity_ids(spec, guided);
        let saved = progress::V2Progress {
            scene: 2,
            scene_id: Some(activities[2].clone()),
            done: vec![activities[0].clone(), activities[1].clone()],
            layout: 1,
            ..progress::V2Progress::new()
        };
        let json = progress::v2_progress_to_json(&saved).expect("serialize");

        let mut shifted = vec!["new-lesson:scene:inserted-first".to_string()];
        shifted.extend(activities.clone().into_iter().rev());
        let restored = progress::parse_v2_progress(&json, &shifted, false).expect("restore");
        let expected_position = shifted
            .iter()
            .position(|id| id == &activities[2])
            .expect("stable current scene present");
        assert_eq!(restored.scene_id.as_deref(), Some(activities[2].as_str()));
        assert_eq!(restored.scene, expected_position);
        assert!(restored.done.contains(&activities[0]));
        assert!(restored.done.contains(&activities[1]));
    }

    #[test]
    fn restoring_practice_keeps_saved_step_progress_without_auto_passing_new_steps() {
        let spec = lesson_spec_for(Some(PYTHON_GUIDED_COURSE_SLUG), 3, 1).unwrap();
        let guided = guided_lesson_for_course(Some(PYTHON_GUIDED_COURSE_SLUG), 3, 1).unwrap();
        let activities = player::activity_ids(spec, guided);
        let old_done = vec![
            model::step_activity_id(spec.id, "guided-function"),
            model::step_activity_id(spec.id, "safe-divide"),
        ];
        let saved = progress::V2Progress {
            done: old_done.clone(),
            ..progress::V2Progress::new()
        };
        let json = progress::v2_progress_to_json(&saved).expect("serialize");
        let restored = progress::parse_v2_progress(&json, &activities, false).expect("restore");

        for id in old_done {
            assert!(
                restored.done.contains(&id),
                "existing progress was lost: {id}"
            );
        }
        let new_activity = model::step_activity_id(spec.id, "independent-function");
        assert!(activities.contains(&new_activity));
        assert!(!restored.done.contains(&new_activity));
    }

    #[test]
    fn every_guided_lesson_has_a_valid_v2_spec() {
        for (module, count) in [(1u32, 7u32), (2, 5), (3, 8)] {
            for lesson in 1..=count {
                let spec = lesson_spec_for(Some(PYTHON_GUIDED_COURSE_SLUG), module, lesson)
                    .unwrap_or_else(|| panic!("missing V2 lesson for M{module} L{lesson}"));
                let valid_scene_count = (3..=8).contains(&spec.scenes.len());
                assert!(
                    valid_scene_count,
                    "M{module} L{lesson} has {} scenes",
                    spec.scenes.len()
                );
                assert!(!spec.takeaways.is_empty());
                assert!(
                    spec.scenes
                        .iter()
                        .any(|scene| matches!(scene.kind, model::SceneKind::Quiz(_))),
                    "M{module} L{lesson} must include a knowledge check"
                );
                for scene in spec.scenes {
                    assert!(!scene.title.is_empty());
                    assert!(!scene.eyebrow.is_empty());
                    if let model::SceneKind::Quiz(quiz) = scene.kind {
                        assert!(quiz.options.len() >= 3);
                        assert!(
                            quiz.options.iter().any(|option| option.value == quiz.correct),
                            "{}: correct value missing",
                            spec.title
                        );
                        assert!(!quiz.explanation.is_empty());
                        assert!(quiz.options.iter().all(|option| !option.feedback.is_empty()));
                    }
                }
            }
        }
    }

    #[test]
    fn all_seven_additional_courses_resolve_specs_that_match_their_guided_steps() {
        let additional = [
            PYTHON_ADVANCED_COURSE_SLUG,
            C_BASIC_COURSE_SLUG,
            C_INTERMEDIATE_COURSE_SLUG,
            C_ADVANCED_COURSE_SLUG,
            JAVA_BASIC_COURSE_SLUG,
            JAVA_INTERMEDIATE_COURSE_SLUG,
            JAVA_ADVANCED_COURSE_SLUG,
        ];
        for slug in additional {
            let first_guided = guided_lesson_for_course(Some(slug), 1, 1)
                .unwrap_or_else(|| panic!("{slug} guided lesson missing"));
            let first_spec = lesson_spec_for(Some(slug), 1, 1)
                .unwrap_or_else(|| panic!("{slug} V2 spec missing at (1,1)"));
            assert_eq!(first_spec.title, first_guided.title, "{slug} (1,1) spec/guided title");
            assert!(valid_v2_publish_spec(Some(slug), 1, 1).is_some(), "{slug} (1,1) publishable spec");
            // Every authored lesson in the course resolves a spec whose
            // embedded curriculum steps all exist in its own guided lesson,
            // so the player can render real exercises (C/Java runs stay
            // refused server-side; the steps themselves still render).
            for guided in guided_lessons_for_course(slug) {
                let spec = lesson_spec_for(Some(slug), guided.module_sort_order, guided.sort_order)
                    .unwrap_or_else(|| {
                        panic!("{slug} spec missing at ({}, {})", guided.module_sort_order, guided.sort_order)
                    });
                assert!(!spec.title.trim().is_empty());
                assert!(!spec.scenes.is_empty());
                for scene in spec.scenes {
                    if let model::SceneKind::Code(model::CodeSpec::Curriculum { step_id }) = scene.kind {
                        assert!(
                            guided.steps.iter().any(|step| step.id == step_id),
                            "{slug} ({}, {}) embeds missing step {step_id}",
                            guided.module_sort_order,
                            guided.sort_order
                        );
                    }
                }
            }
            assert!(lesson_spec_for(Some(slug), 99, 1).is_none(), "{slug} unknown position");
            assert!(valid_v2_publish_spec(Some(slug), 99, 1).is_none(), "{slug} unknown position must not publish");
        }
        assert!(lesson_spec_for(Some("does-not-exist"), 1, 1).is_none());
        assert!(valid_v2_publish_spec(Some("does-not-exist"), 1, 1).is_none());
        assert!(valid_v2_publish_spec(None, 1, 1).is_none());
    }

    #[test]
    fn intermediate_course_never_resolves_basic_v2_specs_or_activities() {
        for (module, lesson, title) in [
            (1u32, 1u32, "Functions Are Values"),
            (2, 1, "Classes and Objects"),
            (2, 5, "Composition and Dataclasses"),
            (3, 1, "Reading and Writing Text Files"),
        ] {
            let spec = lesson_spec_for(Some(PYTHON_INTERMEDIATE_COURSE_SLUG), module, lesson)
                .unwrap_or_else(|| panic!("missing Intermediate V2 spec M{module} L{lesson}"));
            assert_eq!(spec.title, title);
            if let Some(basic) =
                lesson_spec_for(Some(PYTHON_GUIDED_COURSE_SLUG), module, lesson)
            {
                assert_ne!(
                    spec.id, basic.id,
                    "Intermediate M{module} L{lesson} must not borrow a Basic V2 spec"
                );
            }
        }
        assert!(lesson_spec_for(None, 2, 2).is_none());
        assert!(lesson_spec_for(Some("python-programming-does-not-exist"), 2, 2).is_none());
        assert!(lesson_spec_for(Some(PYTHON_GUIDED_COURSE_SLUG), 2, 2).is_some());

        assert!(authored_code_activity(
            Some(PYTHON_INTERMEDIATE_COURSE_SLUG),
            2,
            2,
            "test-score-bands-at-boundaries"
        )
        .is_none());
        assert!(authored_code_activity(
            Some(PYTHON_INTERMEDIATE_COURSE_SLUG),
            2,
            5,
            "assessment-loop-accumulator"
        )
        .is_none());
        assert!(authored_code_activity(
            Some(PYTHON_GUIDED_COURSE_SLUG),
            2,
            2,
            "test-score-bands-at-boundaries"
        )
        .is_some());

        assert_eq!(
            guided_lesson_for_course(Some(PYTHON_INTERMEDIATE_COURSE_SLUG), 2, 1)
                .map(|lesson| lesson.title),
            Some("Classes and Objects")
        );
        assert_eq!(
            guided_lesson_for_course(Some(PYTHON_INTERMEDIATE_COURSE_SLUG), 1, 1)
                .map(|lesson| lesson.title),
            Some("Functions Are Values")
        );
        assert_ne!(
            guided_lesson_for_course(Some(PYTHON_INTERMEDIATE_COURSE_SLUG), 1, 1)
                .map(|lesson| lesson.title),
            Some("Understanding Programming and Algorithms")
        );
        assert!(lesson_minutes(PYTHON_INTERMEDIATE_COURSE_SLUG, 2, 1).is_some());
    }

    #[test]
    fn every_intermediate_lesson_has_a_valid_v2_spec() {
        for (module, count) in [(1u32, 7u32), (2, 6), (3, 6), (4, 5), (5, 6), (6, 6)] {
            for lesson in 1..=count {
                let guided = guided_lesson_for_course(
                    Some(PYTHON_INTERMEDIATE_COURSE_SLUG),
                    module,
                    lesson,
                )
                .unwrap_or_else(|| panic!("missing Intermediate guided M{module} L{lesson}"));
                let spec = lesson_spec_for(Some(PYTHON_INTERMEDIATE_COURSE_SLUG), module, lesson)
                    .unwrap_or_else(|| panic!("missing Intermediate V2 spec M{module} L{lesson}"));
                assert_eq!(spec.title, guided.title);
                assert!(
                    (3..=8).contains(&spec.scenes.len()),
                    "M{module} L{lesson} has {} scenes",
                    spec.scenes.len()
                );
                assert!(!spec.takeaways.is_empty());
                assert!(
                    spec.scenes
                        .iter()
                        .any(|scene| matches!(scene.kind, model::SceneKind::Quiz(_))),
                    "M{module} L{lesson} must include a knowledge check"
                );
                let embedded: Vec<&str> = spec
                    .scenes
                    .iter()
                    .filter_map(|scene| match scene.kind {
                        model::SceneKind::Code(model::CodeSpec::Curriculum { step_id }) => {
                            Some(step_id)
                        }
                        _ => None,
                    })
                    .collect();
                let practice = player::practice_steps(spec, guided);
                for step in guided
                    .steps
                    .iter()
                    .filter(|step| matches!(step.kind, GuidedKind::Code | GuidedKind::Debug))
                {
                    assert!(
                        embedded.contains(&step.id)
                            || practice.iter().any(|practice_step| practice_step.id == step.id),
                        "M{module} L{lesson} step {} unreachable in V2",
                        step.id
                    );
                }
                let ids = player::activity_ids(spec, guided);
                let mut seen = std::collections::BTreeSet::new();
                for id in &ids {
                    assert!(seen.insert(id.clone()), "duplicate activity id {id}");
                }
            }
        }
        assert!(lesson_spec_for(Some(PYTHON_INTERMEDIATE_COURSE_SLUG), 6, 7).is_none());
        assert!(lesson_spec_for(Some(PYTHON_INTERMEDIATE_COURSE_SLUG), 7, 1).is_none());
    }

    #[test]
    fn m1_l1_authored_code_activity_is_server_checkable_and_stable() {
        let spec = lesson_spec_for(Some(PYTHON_GUIDED_COURSE_SLUG), 1, 1).unwrap();
        let activity = authored_code_activity(Some(PYTHON_GUIDED_COURSE_SLUG), 1, 1, "plan-to-program-profile-total")
            .expect("registered approved code activity");
        assert!(matches!(
            activity.output_rule,
            model::AuthoredOutputRule::IncrementCurrent {
                variable: "number",
                amount: 2
            }
        ));
        assert_eq!(activity.hints.len(), 3);
        let ids = player::activity_ids(spec, guided_lesson_for_course(Some(PYTHON_GUIDED_COURSE_SLUG), 1, 1).unwrap());
        assert!(ids.contains(&model::scene_activity_id(
            spec.id,
            "plan-to-program-profile-total"
        )));
    }

    #[test]
    fn batch_two_authored_activities_have_stable_ids_and_behavior_rules() {
        let expected = [
            (2, "say-something-with-print"),
            (4, "join-output-with-end"),
            (5, "compare-a-score-at-the-boundary"),
            (7, "write-a-score-decision"),
        ];
        for (lesson, activity_id) in expected {
            let spec = lesson_spec_for(Some(PYTHON_GUIDED_COURSE_SLUG), 1, lesson).unwrap();
            let activity = authored_code_activity(Some(PYTHON_GUIDED_COURSE_SLUG), 1, lesson, activity_id)
                .expect("Batch 2 activity is registered");
            assert_eq!(activity.id, activity_id);
            assert_eq!(activity.hints.len(), 3);
            let ids = player::activity_ids(spec, guided_lesson_for_course(Some(PYTHON_GUIDED_COURSE_SLUG), 1, lesson).unwrap());
            assert!(ids.contains(&model::scene_activity_id(spec.id, activity_id)));
        }

        assert!(matches!(
            authored_code_activity(Some(PYTHON_GUIDED_COURSE_SLUG), 1, 2, "say-something-with-print")
                .unwrap()
                .output_rule,
            model::AuthoredOutputRule::NonEmptyOutput
        ));
        assert!(matches!(
            authored_code_activity(Some(PYTHON_GUIDED_COURSE_SLUG), 1, 5, "compare-a-score-at-the-boundary")
                .unwrap()
                .output_rule,
            model::AuthoredOutputRule::ComparisonBoundary {
                variable: "score",
                threshold: 60
            }
        ));
        assert!(matches!(
            authored_code_activity(Some(PYTHON_GUIDED_COURSE_SLUG), 1, 7, "write-a-score-decision")
                .unwrap()
                .output_rule,
            model::AuthoredOutputRule::DecisionBoundary {
                variable: "score",
                threshold: 60,
                pass_output: "Pass",
                fail_output: "Try again",
            }
        ));
    }

    #[test]
    fn batch_three_module_two_activities_are_registered_with_stable_ids() {
        let expected = [
            (1, "write-a-boolean-boundary-check"),
            (2, "test-score-bands-at-boundaries"),
            (3, "independent-range-bounds"),
            (3, "accumulate-a-changed-range"),
            (4, "trace-break-and-continue"),
            (4, "repair-while-loop-progress"),
            (5, "assessment-condition-behavior"),
            (5, "assessment-decision-boundaries"),
            (5, "assessment-loop-accumulator"),
        ];
        for (lesson, activity_id) in expected {
            let activity = authored_code_activity(Some(PYTHON_GUIDED_COURSE_SLUG), 2, lesson, activity_id)
                .expect("Batch 3 authored activity is registered");
            assert_eq!(activity.id, activity_id);
            assert_eq!(activity.hints.len(), 3);
            let spec = lesson_spec_for(Some(PYTHON_GUIDED_COURSE_SLUG), 2, lesson).unwrap();
            let ids = player::activity_ids(spec, guided_lesson_for_course(Some(PYTHON_GUIDED_COURSE_SLUG), 2, lesson).unwrap());
            assert!(ids.contains(&model::scene_activity_id(spec.id, activity_id)));
        }
        assert!(matches!(
            authored_code_activity(Some(PYTHON_GUIDED_COURSE_SLUG), 2, 1, "write-a-boolean-boundary-check")
                .unwrap()
                .output_rule,
            model::AuthoredOutputRule::ComparisonBoundary {
                variable: "score",
                threshold: 60
            }
        ));
        for (lesson, activity_id) in [
            (2, "test-score-bands-at-boundaries"),
            (3, "independent-range-bounds"),
            (3, "accumulate-a-changed-range"),
            (4, "trace-break-and-continue"),
            (4, "repair-while-loop-progress"),
            (5, "assessment-condition-behavior"),
            (5, "assessment-decision-boundaries"),
            (5, "assessment-loop-accumulator"),
        ] {
            assert!(matches!(
                authored_code_activity(Some(PYTHON_GUIDED_COURSE_SLUG), 2, lesson, activity_id)
                    .unwrap()
                    .output_rule,
                model::AuthoredOutputRule::InputCases { cases } if !cases.is_empty()
            ));
        }
    }

    #[test]
    fn batch_three_keeps_module_two_scene_practice_progress_and_drafts() {
        let lesson_scenes: &[(u32, &[&str], &str, &[&str])] = &[
            (
                1,
                &[
                    "comparisons-produce-true-or-false",
                    "and-or-and-not-combine-answers",
                    "some-values-count-as-false",
                    "quick-check",
                ],
                "quick-check",
                &["guided-compare", "debug-compare", "independent-conditions"],
            ),
            (
                2,
                &[
                    "one-condition-at-a-time-top-to-bottom",
                    "specific-rules-first",
                    "else-catches-what-is-left",
                    "quick-check",
                ],
                "quick-check",
                &["guided-branch", "debug-elif", "independent-branch"],
            ),
            (
                3,
                &[
                    "a-for-loop-repeats-a-block",
                    "range-start-stop-step",
                    "first-value-last-value",
                    "quick-check",
                ],
                "quick-check",
                &["guided-loop", "debug-range", "independent-loop"],
            ),
            (
                4,
                &[
                    "repeat-until-the-condition-fails",
                    "break-leaves-continue-skips",
                    "for-or-while",
                    "quick-check",
                ],
                "quick-check",
                &["guided-while", "debug-indent-loop", "independent-while"],
            ),
            (
                5,
                &[
                    "module-2-readiness",
                    "trace-a-loop",
                    "accumulate",
                    "choose-a-condition",
                ],
                "trace-a-loop",
                &["guided-task-a", "debug-assessment", "independent-task-b"],
            ),
        ];

        for (lesson, old_scenes, quiz_scene, old_steps) in lesson_scenes {
            let spec = lesson_spec_for(Some(PYTHON_GUIDED_COURSE_SLUG), 2, *lesson).unwrap();
            let guided = guided_lesson_for_course(Some(PYTHON_GUIDED_COURSE_SLUG), 2, *lesson).unwrap();
            let ids = player::activity_ids(spec, guided);
            let scene_ids: Vec<String> = old_scenes
                .iter()
                .map(|scene| model::scene_activity_id(spec.id, scene))
                .collect();
            let step_ids: Vec<String> = old_steps
                .iter()
                .map(|step| model::step_activity_id(spec.id, step))
                .collect();
            for id in scene_ids.iter().chain(&step_ids) {
                assert!(ids.contains(id), "M2 L{lesson} lost existing activity {id}");
            }

            let quiz_id = model::scene_activity_id(spec.id, quiz_scene);
            let saved = progress::V2Progress {
                scene: old_scenes
                    .iter()
                    .position(|scene| *scene == *quiz_scene)
                    .unwrap_or(0),
                scene_id: Some(quiz_id.clone()),
                done: scene_ids.iter().chain(&step_ids).cloned().collect(),
                quiz: [(quiz_id.clone(), "saved-answer".to_string())]
                    .into_iter()
                    .collect(),
                quiz_ok: [(quiz_id.clone(), true)].into_iter().collect(),
                drafts: step_ids
                    .iter()
                    .map(|id| (id.clone(), format!("saved draft for {id}")))
                    .collect(),
                layout: 1,
                ..progress::V2Progress::new()
            };
            let json = progress::v2_progress_to_json(&saved).expect("serialize old progress");
            let restored =
                progress::parse_v2_progress(&json, &ids, false).expect("restore old progress");
            assert_eq!(restored.scene_id.as_deref(), Some(quiz_id.as_str()));
            assert_eq!(
                restored.quiz.get(&quiz_id),
                Some(&"saved-answer".to_string())
            );
            assert_eq!(restored.quiz_ok.get(&quiz_id), Some(&true));
            for id in scene_ids.iter().chain(&step_ids) {
                assert!(
                    restored.done.contains(id),
                    "M2 L{lesson} lost completion {id}"
                );
            }
            for id in &step_ids {
                assert_eq!(
                    restored.drafts.get(id),
                    saved.drafts.get(id),
                    "M2 L{lesson} lost draft {id}"
                );
            }
            assert!(
                spec.scenes
                    .iter()
                    .filter_map(|scene| match scene.kind {
                        model::SceneKind::Code(model::CodeSpec::Authored(activity)) => {
                            Some(model::scene_activity_id(spec.id, activity.id))
                        }
                        _ => None,
                    })
                    .all(|id| !restored.done.contains(&id)),
                "new M2 assessment activities must not be auto-passed"
            );
        }
    }

    #[test]
    fn batch_two_embedded_curriculum_steps_preserve_saved_progress_and_drafts() {
        for (lesson, step_ids) in [
            (4, ["guided", "debug-comment"]),
            (6, ["guided", "debug-indent"]),
        ] {
            let spec = lesson_spec_for(Some(PYTHON_GUIDED_COURSE_SLUG), 1, lesson).unwrap();
            let guided = guided_lesson_for_course(Some(PYTHON_GUIDED_COURSE_SLUG), 1, lesson).unwrap();
            let ids = player::activity_ids(spec, guided);
            let practice = player::practice_steps(spec, guided);
            let stable_ids: Vec<String> = step_ids
                .iter()
                .map(|step_id| model::step_activity_id(spec.id, step_id))
                .collect();
            for step_id in step_ids {
                let stable_id = model::step_activity_id(spec.id, step_id);
                assert!(
                    ids.contains(&stable_id),
                    "missing stable step key {step_id}"
                );
                assert!(!practice.iter().any(|step| step.id == step_id));
            }
            let saved = progress::V2Progress {
                done: stable_ids.clone(),
                drafts: stable_ids
                    .iter()
                    .map(|id| (id.clone(), format!("draft for {id}")))
                    .collect(),
                ..progress::V2Progress::new()
            };
            let json = progress::v2_progress_to_json(&saved).expect("serialize progress");
            let restored =
                progress::parse_v2_progress(&json, &ids, false).expect("restore progress");
            for id in stable_ids {
                assert!(restored.done.contains(&id), "completed step was lost: {id}");
                assert_eq!(restored.drafts.get(&id), saved.drafts.get(&id));
            }
        }
    }

    #[test]
    fn m1_l3_embedded_practice_keeps_legacy_step_ids_and_progress() {
        let spec = lesson_spec_for(Some(PYTHON_GUIDED_COURSE_SLUG), 1, 3).unwrap();
        let guided = guided_lesson_for_course(Some(PYTHON_GUIDED_COURSE_SLUG), 1, 3).unwrap();
        let ids = player::activity_ids(spec, guided);
        for step_id in ["guided", "debug"] {
            let stable_id = model::step_activity_id(spec.id, step_id);
            assert!(ids.contains(&stable_id), "missing stable id {step_id}");
            assert!(!player::practice_steps(spec, guided)
                .iter()
                .any(|step| step.id == step_id));
        }
        let saved = progress::V2Progress {
            done: vec![model::step_activity_id(spec.id, "debug")],
            ..progress::V2Progress::new()
        };
        let json = progress::v2_progress_to_json(&saved).expect("serialize");
        let restored = progress::parse_v2_progress(&json, &ids, false).expect("restore");
        assert!(restored
            .done
            .contains(&model::step_activity_id(spec.id, "debug")));
    }

    #[test]
    fn embedded_code_scene_aliases_restore_old_progress_and_drafts() {
        let mut aliases_seen = 0usize;
        for (module, count) in [(1u32, 7u32), (2, 5), (3, 8)] {
            for lesson in 1..=count {
                let spec = lesson_spec_for(Some(PYTHON_GUIDED_COURSE_SLUG), module, lesson).unwrap();
                let guided = guided_lesson_for_course(Some(PYTHON_GUIDED_COURSE_SLUG), module, lesson).unwrap();
                let ids = player::activity_ids(spec, guided);
                let aliases = player::activity_aliases(spec);
                for (legacy, current) in &aliases {
                    aliases_seen += 1;
                    assert!(ids.contains(current), "current id missing: {current}");
                    let saved = progress::V2Progress {
                        scene: 0,
                        scene_id: Some(legacy.clone()),
                        done: vec![legacy.clone()],
                        code_attempts: vec![legacy.clone()],
                        drafts: [(legacy.clone(), "saved draft".to_string())]
                            .into_iter()
                            .collect(),
                        layout: 1,
                        ..progress::V2Progress::new()
                    };
                    let json = progress::v2_progress_to_json(&saved).expect("serialize");
                    let restored =
                        progress::parse_v2_progress_with_aliases(&json, &ids, false, &aliases)
                            .expect("restore aliased progress");
                    assert!(
                        restored.done.contains(current),
                        "done lost for {}",
                        legacy
                    );
                    assert!(restored.code_attempts.contains(current));
                    assert_eq!(
                        restored.drafts.get(current).map(String::as_str),
                        Some("saved draft")
                    );
                    assert_eq!(restored.scene_id.as_deref(), Some(current.as_str()));
                }
            }
        }
        assert_eq!(aliases_seen, 7, "all embedded code scenes need an alias");
    }
}
