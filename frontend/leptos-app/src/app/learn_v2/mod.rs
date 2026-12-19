//! V2 learning experience: a scene-based player that replaces the legacy
//! guided-step presentation. Content lives in lesson modules; visuals are
//! reusable animated components shared by every lesson.
//!
//! During the rebuild only authored lessons render through V2 and the rest
//! keep the legacy player. The final phase authors every lesson and removes
//! the legacy fallback entirely.

use super::*;

mod home;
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

/// Returns the V2 lesson for a curriculum position, if one is authored.
pub fn lesson_spec_for(module_sort: u32, lesson_sort: u32) -> Option<&'static LessonSpec> {
    match (module_sort, lesson_sort) {
        (1, 1) => Some(&lesson_one::LESSON),
        (1, sort) => module_one::lesson(sort),
        (2, sort) => module_two::lesson(sort),
        (3, sort) => module_three::lesson(sort),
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
        let mut lessons: Vec<&LessonData> = module.lessons.iter().collect();
        lessons.sort_by_key(|lesson| lesson.sort_order);
        for lesson in lessons {
            rows.push((module.sort_order, lesson));
        }
    }
    let position = rows.iter().position(|(_, lesson)| lesson.id == current_id)?;
    let (module_sort, lesson) = *rows.get(position + 1)?;
    let module_sort = module_sort as u32;
    let lesson_sort = lesson.sort_order as u32;
    let guided = guided_lesson_in_module(module_sort, lesson_sort);
    let title = guided
        .map(|guided| guided.title.to_string())
        .unwrap_or_else(|| lesson.title.clone());
    let preview = lesson_spec_for(module_sort, lesson_sort)
        .and_then(|spec| spec.takeaways.first().copied())
        .map(str::to_string)
        .unwrap_or_else(|| "The next step in your Python journey.".to_string());
    Some(player::NextLesson {
        title,
        href: lesson_url(course_slug, lesson),
        preview,
    })
}

/// Activity-based duration estimate for a V2 lesson. The curriculum's own
/// `minutes` stay untouched (content is owned by the content team); the
/// course home shows this estimate instead.
pub fn lesson_minutes(module_sort: u32, lesson_sort: u32) -> Option<u32> {
    let spec = lesson_spec_for(module_sort, lesson_sort)?;
    let legacy = guided_lesson_in_module(module_sort, lesson_sort)?;
    let practice = player::practice_steps(legacy).len() as u32;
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
    fn every_lesson_with_curriculum_practice_reuses_its_own_steps() {
        for (module, count) in [(1u32, 7u32), (2, 5), (3, 8)] {
            for lesson in 1..=count {
                let guided = guided_lesson_in_module(module, lesson).unwrap();
                let practice = player::practice_steps(guided);
                assert!(practice.len() <= 3);
                let has_hands_on = guided
                    .steps
                    .iter()
                    .any(|step| matches!(step.kind, GuidedKind::Code | GuidedKind::Debug));
                if has_hands_on {
                    assert!(
                        !practice.is_empty(),
                        "M{module} L{lesson} has code steps but no practice"
                    );
                }
                for step in practice {
                    assert!(
                        guided.steps.iter().any(|candidate| candidate.id == step.id),
                        "M{module} L{lesson}: {} is not a step of this lesson",
                        step.id
                    );
                }
                assert!(lesson_minutes(module, lesson).unwrap() >= 5);
            }
        }
    }

    #[test]
    fn activity_ids_are_stable_unique_and_never_position_based() {
        for (module, count) in [(1u32, 7u32), (2, 5), (3, 8)] {
            for lesson in 1..=count {
                let spec = lesson_spec_for(module, lesson).unwrap();
                let guided = guided_lesson_in_module(module, lesson).unwrap();
                let mut scene_ids = std::collections::BTreeSet::new();
                for scene in spec.scenes {
                    assert!(!scene.id.trim().is_empty());
                    assert!(
                        scene_ids.insert(scene.id),
                        "M{module} L{lesson}: duplicate authored scene id {}",
                        scene.id
                    );
                    let id = model::scene_activity_id(spec.id, scene.id);
                    assert!(id.starts_with(&format!("{}:scene:", spec.id)));
                }
                for step in player::practice_steps(guided) {
                    assert!(!step.id.trim().is_empty());
                    let id = model::step_activity_id(spec.id, step.id);
                    assert!(id.starts_with(&format!("{}:step:", spec.id)));
                }
                let ids = player::activity_ids(spec, guided);
                let expected_len =
                    spec.scenes.len() + player::practice_steps(guided).len();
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
                    .map(|scene| model::scene_activity_id(spec.id, scene.id))
                    .collect();
                for id in ids.iter().take(spec.scenes.len()) {
                    assert!(reversed_scene_ids.contains(id));
                }
            }
        }
    }

    #[test]
    fn saved_activity_ids_survive_scene_insertion_and_reordering() {
        let spec = lesson_spec_for(1, 1).unwrap();
        let guided = guided_lesson_in_module(1, 1).unwrap();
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
    fn every_guided_lesson_has_a_valid_v2_spec() {
        for (module, count) in [(1u32, 7u32), (2, 5), (3, 8)] {
            for lesson in 1..=count {
                let spec = lesson_spec_for(module, lesson)
                    .unwrap_or_else(|| panic!("missing V2 lesson for M{module} L{lesson}"));
                assert!(
                    (3..=5).contains(&spec.scenes.len()),
                    "M{module} L{lesson} has {} scenes",
                    spec.scenes.len()
                );
                assert!(!spec.takeaways.is_empty());
                assert!(
                    matches!(spec.scenes.last().map(|scene| &scene.kind), Some(model::SceneKind::Quiz(_))),
                    "M{module} L{lesson} must end with a knowledge check"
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
}
