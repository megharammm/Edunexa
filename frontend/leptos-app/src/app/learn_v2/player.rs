//! V2 lesson player: scene navigation, gated interactions, persistence and
//! completion through the existing lesson-completion endpoint.

use super::model::*;
use super::progress::*;
use super::visuals::{
    AlgorithmProgram, BranchPath, CodeLines, CompareValues, InstructionTurtle, LoopTrack,
    ValueFlow,
};
use super::super::*;

#[component]
pub fn V2LessonView(
    spec: &'static LessonSpec,
    lesson_id: String,
    student_id: Option<String>,
    course_title: String,
    back_href: String,
    server_completed: bool,
    completion: CourseCompletion,
    complete_url: String,
    state_url: String,
    run_url: String,
    project_href: Option<String>,
    next_lesson: Option<NextLesson>,
    legacy: &'static GuidedLesson,
) -> impl IntoView {
    // The lesson the student experiences: the authored scenes, then hands-on
    // practice reused from the same curriculum lesson. Persistence uses each
    // scene's or practice step's stable id, never its position in this list.
    let practice = StoredValue::new(practice_steps(spec, legacy));
    let practice_count = practice.with_value(|steps| steps.len());
    let scene_count = spec.scenes.len() + practice_count;
    let activities = StoredValue::new(activity_ids(spec, legacy));
    let activity_id_at = move |index: usize| -> String {
        activities.with_value(|ids| ids.get(index).cloned().unwrap_or_default())
    };
    let is_first_lesson = spec.id == "understanding-programming-and-algorithms";
    let back_href_val = StoredValue::new(back_href);
    let course_title_val = StoredValue::new(course_title);
    let lesson_id_val = StoredValue::new(lesson_id.clone());
    let storage_key_val = StoredValue::new(v2_storage_key(student_id.as_deref(), &lesson_id));
    let legacy_key_val = StoredValue::new(guided_storage_key(student_id.as_deref(), &lesson_id));
    let complete_url_val = StoredValue::new(complete_url);
    let state_url_val = StoredValue::new(state_url);
    let project_href_val = StoredValue::new(project_href);

    // Independent signals per concern: the animated scene only depends on
    // `scene`, so saving progress or answering a gate elsewhere never
    // re-creates a visual and resets its animation state.
    let scene = RwSignal::new(0usize);
    let done = RwSignal::new(Vec::<String>::new());
    let code_attempts = RwSignal::new(Vec::<String>::new());
    let quiz_answers = RwSignal::new(std::collections::BTreeMap::<String, String>::new());
    let quiz_ok = RwSignal::new(std::collections::BTreeMap::<String, bool>::new());
    let drafts = RwSignal::new(std::collections::BTreeMap::<String, String>::new());
    let completed = RwSignal::new(server_completed);
    let loaded = RwSignal::new(false);
    let completion_busy = RwSignal::new(false);
    let completion_error = RwSignal::new(String::new());
    let show_complete = RwSignal::new(server_completed);
    // Hydrate-only values; referencing them keeps the SSR build warning-free.
    #[cfg(not(feature = "hydrate"))]
    let _ = (
        completion,
        legacy,
        &lesson_id_val,
        &storage_key_val,
        &legacy_key_val,
        &complete_url_val,
        &state_url_val,
        &project_href_val,
        &loaded,
    );
    // Import metadata survives every save unchanged.
    #[allow(unused_variables)]
    let import_meta = RwSignal::new(V2Progress::new());

    // Client-only: restore the student's V2 record, then (once) import the
    // legacy guided record if no V2 record exists. Legacy data is only read.
    // Old index-keyed records (`s<index>` keys, numeric `done` entries and a
    // first-lesson layout shift) migrate in memory to stable activity ids;
    // the returned record is already sanitized against this activity list.
    let parse_saved = move |raw: &str| {
        activities.with_value(|ids| {
            let aliases = activity_aliases(spec);
            parse_v2_progress_with_aliases(raw, ids, is_first_lesson, &aliases)
        })
    };
    #[cfg(not(feature = "hydrate"))]
    let _ = &parse_saved;

    #[cfg(feature = "hydrate")]
    {
        wasm_bindgen_futures::spawn_local(async move {
            let apply = move |saved: V2Progress| {
                scene.set(saved.scene);
                done.set(saved.done);
                code_attempts.set(saved.code_attempts);
                quiz_answers.set(saved.quiz);
                quiz_ok.set(saved.quiz_ok);
                drafts.set(saved.drafts);
                completed.set(saved.completed || server_completed);
                import_meta.set(V2Progress {
                    migrated_from: saved.migrated_from,
                    legacy_archive: saved.legacy_archive,
                    ..V2Progress::new()
                });
            };
            let mut found = false;
            if let Some(key) = storage_key_val.get_value() {
                if let Some(Some(raw)) = guided_storage_get(&key) {
                    if let Some(saved) = parse_saved(&raw) {
                        apply(saved);
                        found = true;
                    }
                }
            }
            let state_url = state_url_val.get_value();
            if let Some(server_state) = learning_state_load(&state_url, "v2").await {
                if let Some(saved) = parse_saved(&server_state.to_string()) {
                    apply(saved);
                    found = true;
                }
            }
            if !found {
                let mut legacy_raw: Option<String> = None;
                if let Some(server_state) = learning_state_load(&state_url, "guided").await {
                    legacy_raw = Some(server_state.to_string());
                }
                if legacy_raw.is_none() {
                    if let Some(key) = legacy_key_val.get_value() {
                        if let Some(Some(raw)) = guided_storage_get(&key) {
                            legacy_raw = Some(raw);
                        }
                    }
                }
                if let Some(raw) = legacy_raw {
                    let step_ids: Vec<&str> = legacy.steps.iter().map(|step| step.id).collect();
                    if let Some(migrated) = activities.with_value(|ids| {
                        migrate_legacy_progress(&raw, &step_ids, ids, server_completed)
                    }) {
                        apply(migrated);
                    }
                }
            }
            loaded.set(true);
        });
    }

    // Client-only: mirror every change to the local cache and the account.
    #[cfg(feature = "hydrate")]
    Effect::new(move |_| {
        if !loaded.get() {
            return;
        }
        let meta = import_meta.get();
        let current_scene = scene.get();
        let current = V2Progress {
            scene: current_scene,
            scene_id: activities.with_value(|ids| ids.get(current_scene).cloned()),
            done: done.get(),
            code_attempts: code_attempts.get(),
            quiz: quiz_answers.get(),
            quiz_ok: quiz_ok.get(),
            completed: completed.get(),
            drafts: drafts.get(),
            layout: 1,
            migrated_from: meta.migrated_from,
            legacy_archive: meta.legacy_archive,
            ..V2Progress::new()
        };
        if let Some(key) = storage_key_val.get_value() {
            if let Some(json) = v2_progress_to_json(&current) {
                guided_storage_set(&key, &json);
            }
        }
        if let Some(value) = v2_progress_to_value(&current) {
            let url = state_url_val.get_value();
            wasm_bindgen_futures::spawn_local(async move {
                let _ = learning_state_save(&url, "v2", value).await;
            });
        }
    });

    let go = move |index: usize| scene.set(index.min(scene_count.saturating_sub(1)));
    let go_back = move |_| {
        let current = scene.get_untracked();
        if current > 0 {
            go(current - 1);
        }
    };
    let go_next = move |_| {
        let current = scene.get_untracked();
        if current + 1 >= scene_count {
            show_complete.set(true);
        } else {
            go(current + 1);
        }
    };
    let can_continue = move || {
        let index = scene.get().min(scene_count - 1);
        let activity_id = activity_id_at(index);
        if index >= spec.scenes.len() {
            // Practice scenes are gated by a passing code check.
            return done.get().contains(&activity_id);
        }
        match &spec.scenes[index].kind {
            SceneKind::Explain { visual: None } => true,
            SceneKind::Explain { visual: Some(_) } => done.get().contains(&activity_id),
            SceneKind::Quiz(_) => quiz_ok
                .get()
                .get(&activity_id)
                .copied()
                .unwrap_or(false),
            SceneKind::Code(_) => done.get().contains(&activity_id),
            SceneKind::Appendix(_) => true,
        }
    };
    let mark_scene_done = Callback::new(move |_: ()| {
        let index = scene.get_untracked();
        let activity_id = activity_id_at(index);
        done.update(|list| {
            if !list.contains(&activity_id) {
                list.push(activity_id);
            }
        });
    });
    let finish = move |_| {
        if completion_busy.get_untracked() {
            return;
        }
        completion_busy.set(true);
        completion_error.set(String::new());
        #[cfg(feature = "hydrate")]
        {
            let url = complete_url_val.get_value();
            wasm_bindgen_futures::spawn_local(async move {
                let ok = guided_post_complete(&url).await;
                completion_busy.set(false);
                if ok {
                    completion.mark_completed(&lesson_id_val.get_value());
                    completed.set(true);
                } else {
                    completion_error.set(
                        "Lesson completion could not be saved. Try again.".to_string(),
                    );
                }
            });
        }
        #[cfg(not(feature = "hydrate"))]
        {
            completion_busy.set(false);
        }
    };

    let scene_body = move || {
        let index = scene.get().min(scene_count - 1);
        if index >= spec.scenes.len() {
            return practice
                .with_value(|steps| steps.get(index - spec.scenes.len()).copied())
                .map(|step| {
                    let activity_id = step_activity_id(spec.id, step.id);
                    view! {
                        <div class="lv-scene">
                            <p class="lv-eyebrow">"PRACTICE"</p>
                            <h1 class="lv-title">{step.title}</h1>
                            <CodePractice
                                index=index
                                activity_id=activity_id
                                task=CodeTask::Step(step)
                                run_url=run_url.clone()
                                drafts=drafts
                                done=done
                                code_attempts=code_attempts
                            />
                        </div>
                    }
                    .into_any()
                })
                .unwrap_or_else(|| ().into_any());
        }
        let current: &'static SceneSpec = &spec.scenes[index];
        let activity_id = match current.kind {
            SceneKind::Code(CodeSpec::Curriculum { step_id }) => {
                step_activity_id(spec.id, step_id)
            }
            _ => scene_activity_id(spec.id, current.id),
        };
        let visual_view = match &current.kind {
            SceneKind::Explain { visual } => match visual {
                None => ().into_any(),
                Some(VisualSpec::InstructionTurtle) => {
                    view! { <InstructionTurtle on_done=mark_scene_done /> }.into_any()
                }
                Some(VisualSpec::ValueFlow { left, right, operation }) => {
                    view! {
                        <ValueFlow
                            left=*left
                            right=*right
                            operation=*operation
                            on_done=mark_scene_done
                        />
                    }
                    .into_any()
                }
                Some(VisualSpec::AlgorithmProgram) => {
                    view! { <AlgorithmProgram on_done=mark_scene_done /> }.into_any()
                }
                Some(VisualSpec::CodeLines { lines, output }) => {
                    view! { <CodeLines lines=*lines output=*output on_done=mark_scene_done /> }.into_any()
                }
                Some(VisualSpec::CompareValues { pairs }) => {
                    view! { <CompareValues pairs=*pairs on_done=mark_scene_done /> }.into_any()
                }
                Some(VisualSpec::BranchPath { start, branches, fallback }) => {
                    view! {
                        <BranchPath
                            start=*start
                            branches=*branches
                            fallback=*fallback
                            on_done=mark_scene_done
                        />
                    }
                    .into_any()
                }
                Some(VisualSpec::LoopTrack) => {
                    view! { <LoopTrack on_done=mark_scene_done /> }.into_any()
                }
            },
            SceneKind::Quiz(_) | SceneKind::Code(_) | SceneKind::Appendix(_) => ().into_any(),
        };
        let quiz_view = match &current.kind {
            SceneKind::Quiz(quiz) => {
                view! {
                    <QuizView
                        activity_id=activity_id.clone()
                        quiz=*quiz
                        answers=quiz_answers
                        ok=quiz_ok
                        done=done
                    />
                }
                .into_any()
            }
            _ => ().into_any(),
        };
        let code_view = match &current.kind {
            SceneKind::Code(CodeSpec::FirstRun { prompt, starter, expected }) => view! {
                <CodePractice
                    index=index
                    activity_id=activity_id.clone()
                    task=CodeTask::FirstRun {
                        prompt: *prompt,
                        starter: *starter,
                        expected: *expected,
                    }
                    run_url=run_url.clone()
                    drafts=drafts
                    done=done
                    code_attempts=code_attempts
                />
            }
            .into_any(),
            SceneKind::Code(CodeSpec::Curriculum { step_id }) => {
                match legacy.steps.iter().find(|step| step.id == *step_id) {
                    Some(step) => view! {
                        <CodePractice
                            index=index
                            activity_id=activity_id.clone()
                            task=CodeTask::Step(step)
                            run_url=run_url.clone()
                            drafts=drafts
                            done=done
                            code_attempts=code_attempts
                        />
                    }
                    .into_any(),
                    None => view! {
                        <p class="lv-caption">"This exercise is not available."</p>
                    }
                    .into_any(),
                }
            }
            SceneKind::Code(CodeSpec::Authored(activity)) => view! {
                <CodePractice
                    index=index
                    activity_id=activity_id.clone()
                    task=CodeTask::Authored(activity)
                    run_url=run_url.clone()
                    drafts=drafts
                    done=done
                    code_attempts=code_attempts
                />
            }
            .into_any(),
            _ => ().into_any(),
        };
        let appendix_view = match &current.kind {
            SceneKind::Appendix(appendix) => view! {
                <details class="lv-appendix">
                    <summary>{appendix.title}</summary>
                    {appendix
                        .body
                        .iter()
                        .map(|paragraph| view! { <p class="lv-body">{*paragraph}</p> })
                        .collect_view()}
                </details>
            }
            .into_any(),
            _ => ().into_any(),
        };
        let objective_view = if index == 0
            && matches!(spec.id, "module-2-assessment" | "module-3-assessment")
        {
            view! {
                <section class="lv-assessment-objectives" aria-label="Assessment objectives">
                    <h2 class="lv-eyebrow">"WHAT THIS ASSESSMENT CHECKS"</h2>
                    <ul>
                        {legacy
                            .objectives
                            .iter()
                            .map(|objective| view! { <li>{*objective}</li> })
                            .collect_view()}
                    </ul>
                </section>
            }
            .into_any()
        } else {
            ().into_any()
        };
        view! {
            <div class="lv-scene">
                <p class="lv-eyebrow">{current.eyebrow}</p>
                <h1 class="lv-title">{current.title}</h1>
                {current
                    .body
                    .iter()
                    .map(|paragraph| view! { <p class="lv-body">{*paragraph}</p> })
                    .collect_view()}
                {objective_view}
                {visual_view}
                {code_view}
                {quiz_view}
                {appendix_view}
            </div>
        }
        .into_any()
    };

    // Scene indexes that require a passing code check, used by the
    // completion summary.
    let code_indexes: StoredValue<Vec<usize>> = StoredValue::new(
        (0..scene_count)
            .filter(|index| {
                if *index >= spec.scenes.len() {
                    true
                } else {
                    matches!(spec.scenes[*index].kind, SceneKind::Code(_))
                }
            })
            .collect(),
    );
    let quiz_total = spec
        .scenes
        .iter()
        .filter(|scene| matches!(scene.kind, SceneKind::Quiz(_)))
        .count();

    let complete_panel = move || {
        let is_completed = completed.get();
        let done_now = done.get();
        let code_total = code_indexes.with_value(|indexes| indexes.len());
        let code_activity_ids = code_indexes.with_value(|indexes| {
            indexes
                .iter()
                .map(|index| activity_id_at(*index))
                .collect::<Vec<_>>()
        });
        let code_attempts_now = code_attempts.get();
        let (code_attempted, code_done) =
            code_attempt_counts(&code_activity_ids, &code_attempts_now, &done_now);
        let quiz_done = quiz_ok
            .get()
            .values()
            .filter(|passed| **passed)
            .count()
            .min(quiz_total);
        let assessment_result = if spec.id == "module-2-assessment" {
            let (title, message) =
                module_two_assessment_result(code_done, code_total, quiz_done, quiz_total);
            view! {
                <section class="lv-assessment-result" role="status" aria-label="Module 2 assessment result">
                    <p class="lv-eyebrow">"ASSESSMENT RESULT"</p>
                    <h2 class="lv-next-title">{title}</h2>
                    <p class="lv-body">{message}</p>
                </section>
            }
            .into_any()
        } else {
            ().into_any()
        };
        view! {
            <section class="lv-complete">
                <div class="lv-check" aria-hidden="true">"✓"</div>
                <h1 class="lv-title">"Lesson complete!"</h1>
                <p class="lv-body">{format!("You finished {}.", spec.title)}</p>
                <ul class="lv-takeaways">
                    {spec
                        .takeaways
                        .iter()
                        .map(|takeaway| view! { <li>{*takeaway}</li> })
                        .collect_view()}
                </ul>
                <p class="lv-body lv-complete-summary">
                    {if code_total > 0 {
                        format!("You attempted {code_attempted} of {code_total} coding exercises and passed {code_done} of {code_total}. You passed {quiz_done} of {quiz_total} knowledge checks.")
                    } else {
                        format!("You passed {quiz_done} of {quiz_total} knowledge checks.")
                    }}
                </p>
                {assessment_result}
                {if is_completed {
                    view! {
                        <a class="lv-btn lv-btn-primary" href=back_href_val.get_value()>
                            "Back to course"
                        </a>
                    }
                    .into_any()
                } else {
                    view! {
                        <button
                            type="button"
                            class="lv-btn lv-btn-primary"
                            on:click=finish
                            disabled=move || completion_busy.get()
                        >
                            {move || if completion_busy.get() { "Saving..." } else { "Finish lesson" }}
                        </button>
                        <p class="lv-error" role="alert">{move || completion_error.get()}</p>
                    }
                    .into_any()
                }}
                {match next_lesson.clone() {
                    Some(next) => view! {
                        <div class="lv-next">
                            <p class="lv-eyebrow">"NEXT UP"</p>
                            <h2 class="lv-next-title">{next.title}</h2>
                            <p class="lv-body">{next.preview}</p>
                            <a class="lv-btn lv-btn-primary" href=next.href>
                                "Continue learning"
                            </a>
                        </div>
                    }
                    .into_any(),
                    None => ().into_any(),
                }}
                {project_href_val.get_value().map(|href| view! {
                    <div class="lv-next lv-project-next">
                        <p class="lv-eyebrow">"PUT IT INTO PRACTICE"</p>
                        <p class="lv-body">"Apply this module's ideas in the project. You can start it now or return to it later."</p>
                        <a class="lv-btn lv-btn-primary" href=href>"Open module project"</a>
                    </div>
                })}
                <button
                    type="button"
                    class="lv-btn lv-btn-ghost"
                    on:click=move |_| show_complete.set(false)
                >
                    "Review lesson"
                </button>
            </section>
        }
        .into_any()
    };

    let dots = move || {
        let current_scene = scene.get();
        let is_completed = completed.get();
        let done_now = done.get();
        (0..scene_count)
            .map(|index| {
                let is_future = index > current_scene;
                let is_done = done_now.contains(&activity_id_at(index));
                let dot_class = if index == current_scene {
                    "lv-dot lv-dot-current"
                } else if is_completed || is_done || index < current_scene {
                    "lv-dot lv-dot-done"
                } else {
                    "lv-dot"
                };
                view! {
                    <button
                        type="button"
                        class=dot_class
                        aria-label=format!("Scene {}", index + 1)
                        disabled=is_future
                        on:click=move |_| go(index)
                    ></button>
                }
            })
            .collect_view()
    };

    view! {
        <div class="learn-v2" data-lesson=spec.id>
            <header class="lv-header">
                <a class="lv-back" href=back_href_val.get_value() aria-label="Back to course">
                    "←"
                </a>
                <div class="lv-header-meta">
                    <span class="lv-header-course">{course_title_val.get_value()}</span>
                    <span class="lv-header-lesson">{spec.title}</span>
                </div>
                <div class="lv-dots" role="group" aria-label="Lesson progress">{dots}</div>
            </header>
            <main class="lv-main">
                {move || if show_complete.get() { complete_panel() } else { scene_body() }}
            </main>
            <footer class="lv-footer">
                <div class="lv-footer-inner">
                    <button
                        type="button"
                        class="lv-btn lv-btn-ghost"
                        on:click=go_back
                        disabled=move || scene.get() == 0 || show_complete.get()
                    >
                        "Back"
                    </button>
                    <button
                        type="button"
                        class="lv-btn lv-btn-primary"
                        on:click=go_next
                        disabled=move || !can_continue() || show_complete.get()
                    >
                        "Continue"
                    </button>
                </div>
            </footer>
        </div>
    }
}

#[cfg(test)]
mod assessment_result_tests {
    use super::{code_attempt_counts, module_two_assessment_result};

    #[test]
    fn module_two_result_reports_readiness_only_after_every_gate_passes() {
        let (title, message) = module_two_assessment_result(6, 6, 3, 3);
        assert!(title.contains("Assessment passed"));
        assert!(title.contains("Study Session Tracker"));
        assert!(message.contains("boundary reasoning"));
        assert!(message.contains("branch selection"));
        assert!(message.contains("loop tracing"));
        assert!(message.contains("project progress"));

        let (title, message) = module_two_assessment_result(4, 6, 2, 3);
        assert!(title.contains("need practice"));
        assert!(message.contains("2 coding exercises"));
        assert!(message.contains("1 knowledge check remain"));
        assert!(message.contains("completion status are preserved"));
    }

    #[test]
    fn code_attempt_summary_counts_distinct_known_activities_and_keeps_old_passes_honest() {
        let code_ids = vec![
            "lesson:step:first".to_string(),
            "lesson:step:second".to_string(),
        ];
        let attempts = vec![
            "lesson:step:second".to_string(),
            "lesson:step:second".to_string(),
            "unrelated:step:activity".to_string(),
        ];
        let passed = vec!["lesson:step:first".to_string()];
        assert_eq!(code_attempt_counts(&code_ids, &attempts, &passed), (2, 1));

        // An older record may contain a pass but no attempt ledger. Passing
        // necessarily implies an attempt, so the displayed count stays true.
        assert_eq!(code_attempt_counts(&code_ids, &[], &passed), (1, 1));
        assert_eq!(code_attempt_counts(&code_ids, &[], &[]), (0, 0));
    }
}

/// One knowledge-check scene with immediate feedback and retry.
#[component]
fn QuizView(
    activity_id: String,
    quiz: QuizSpec,
    answers: RwSignal<std::collections::BTreeMap<String, String>>,
    ok: RwSignal<std::collections::BTreeMap<String, bool>>,
    done: RwSignal<Vec<String>>,
) -> impl IntoView {
    let key_val = StoredValue::new(activity_id);
    let chosen = move || {
        answers
            .get()
            .get(&key_val.get_value())
            .cloned()
            .unwrap_or_default()
    };
    let correct = move || {
        ok.get()
            .get(&key_val.get_value())
            .copied()
            .unwrap_or(false)
    };
    let answer = move |value: &'static str| {
        let key = key_val.get_value();
        answers.update(|map| {
            map.insert(key.clone(), value.to_string());
        });
        let is_correct = value == quiz.correct;
        ok.update(|map| {
            map.insert(key.clone(), is_correct);
        });
        if is_correct {
            done.update(|list| {
                if !list.contains(&key) {
                    list.push(key.clone());
                }
            });
        }
    };
    view! {
        <div class="lv-quiz">
            <p class="lv-quiz-question">{quiz.question}</p>
            {quiz
                .options
                .iter()
                .map(|option| {
                    let value = option.value;
                    let feedback = option.feedback;
                    let label = option.label;
                    let state_class = move || {
                        if chosen() != value {
                            return "";
                        }
                        if correct() {
                            "lv-option-correct"
                        } else {
                            "lv-option-wrong"
                        }
                    };
                    view! {
                        <button
                            type="button"
                            class=move || format!("lv-option {}", state_class())
                            disabled=move || correct()
                            on:click=move |_| answer(value)
                        >
                            <span class="lv-option-label">{label}</span>
                            {move || {
                                (chosen() == value)
                                    .then(|| {
                                        view! { <span class="lv-option-feedback">{feedback}</span> }
                                    })
                            }}
                        </button>
                    }
                })
                .collect_view()}
            {move || {
                correct()
                    .then(|| {
                        view! { <div class="lv-quiz-explain" role="status">{quiz.explanation}</div> }
                    })
            }}
        </div>
    }
}

/// The lesson after this one, shown on the completion screen.
#[derive(Clone, Debug, Default)]
pub struct NextLesson {
    pub title: String,
    pub href: String,
    pub preview: String,
}

fn module_two_assessment_result(
    code_done: usize,
    code_total: usize,
    quiz_done: usize,
    quiz_total: usize,
) -> (String, String) {
    if code_done == code_total && quiz_done == quiz_total {
        (
            "Assessment passed · ready for the Study Session Tracker".to_string(),
            format!(
                "You passed {code_done} coding exercises and {quiz_done} knowledge checks. You demonstrated boundary reasoning, correct branch selection, loop tracing, and accumulation. The Study Session Tracker has its own project progress and does not change this lesson's completion status."
            ),
        )
    } else {
        (
            "Assessment checks still need practice".to_string(),
            format!(
                "{} coding exercise{} and {} knowledge check{} remain. Review the feedback on those activities to see what to try next. Any saved activity progress and existing lesson-completion status are preserved.",
                code_total.saturating_sub(code_done),
                if code_total.saturating_sub(code_done) == 1 { "" } else { "s" },
                quiz_total.saturating_sub(quiz_done),
                if quiz_total.saturating_sub(quiz_done) == 1 { "" } else { "s" }
            ),
        )
    }
}

fn code_attempt_counts(
    code_activity_ids: &[String],
    attempts: &[String],
    passed: &[String],
) -> (usize, usize) {
    let attempted = code_activity_ids
        .iter()
        .filter(|id| attempts.contains(id) || passed.contains(id))
        .count();
    let passed_count = code_activity_ids
        .iter()
        .filter(|id| passed.contains(id))
        .count();
    (attempted, passed_count)
}

/// Hands-on practice for a lesson, taken from every Code and Debug step in
/// that lesson's curriculum, in author-defined order. This preserves the
/// progression from guided work through debugging to independent practice;
/// it does not discard activities to fit an arbitrary per-lesson limit.
pub(super) fn practice_steps(
    spec: &'static LessonSpec,
    legacy: &'static GuidedLesson,
) -> Vec<&'static GuidedStep> {
    let embedded: Vec<&str> = spec
        .scenes
        .iter()
        .filter_map(|scene| match scene.kind {
            SceneKind::Code(CodeSpec::Curriculum { step_id }) => Some(step_id),
            _ => None,
        })
        .collect();
    legacy
        .steps
        .iter()
        .filter(|step| {
            matches!(step.kind, GuidedKind::Code | GuidedKind::Debug)
                && !embedded.contains(&step.id)
        })
        .collect()
}

/// Ordered stable activity ids for a V2 lesson: authored scene ids first,
/// then practice step ids. The order only maps UI positions; persistence keys
/// and reward idempotency use the ids themselves, never array positions.
pub(super) fn activity_ids(
    spec: &'static LessonSpec,
    legacy: &'static GuidedLesson,
) -> Vec<String> {
    let mut ids: Vec<String> = spec
        .scenes
        .iter()
        .map(|scene| match scene.kind {
            SceneKind::Code(CodeSpec::Curriculum { step_id }) => {
                step_activity_id(spec.id, step_id)
            }
            _ => scene_activity_id(spec.id, scene.id),
        })
        .collect();
    ids.extend(
        practice_steps(spec, legacy)
            .iter()
            .map(|step| step_activity_id(spec.id, step.id)),
    );
    ids
}

/// Legacy activity ids saved by earlier V2 builds: an embedded code scene
/// was keyed by its scene id before it was unified with the curriculum step.
/// The current stable step ids are the mapping targets and never change.
pub(super) fn activity_aliases(spec: &'static LessonSpec) -> Vec<(String, String)> {
    spec.scenes
        .iter()
        .filter_map(|scene| match scene.kind {
            SceneKind::Code(CodeSpec::Curriculum { step_id }) => Some((
                scene_activity_id(spec.id, scene.id),
                step_activity_id(spec.id, step_id),
            )),
            _ => None,
        })
        .filter(|(legacy, current)| legacy != current)
        .collect()
}

#[derive(Clone, Copy)]
enum CodeTask {
    Step(&'static GuidedStep),
    Authored(&'static AuthoredCodeSpec),
    FirstRun {
        prompt: &'static str,
        starter: &'static str,
        expected: &'static str,
    },
}

/// A code exercise inside a V2 scene: editor, Run, Check, console and hints.
/// Curriculum exercises post to the existing guided-run endpoint, so the
/// server-side checker stays the single source of truth.
#[component]
fn CodePractice(
    index: usize,
    activity_id: String,
    task: CodeTask,
    run_url: String,
    drafts: RwSignal<std::collections::BTreeMap<String, String>>,
    done: RwSignal<Vec<String>>,
    code_attempts: RwSignal<Vec<String>>,
) -> impl IntoView {
    let (prompt, instructions, starter, expected_output, expected_behaviour, hints, step_id) =
        match task {
            CodeTask::Step(step) => (
                step.prompt,
                step.instructions,
                step.starter_code,
                step.expected_output.unwrap_or(""),
                step.expected_behaviour,
                step.hints,
                Some(step.id),
            ),
            CodeTask::Authored(activity) => (
                activity.prompt,
                activity.instructions,
                activity.starter,
                activity.expected_output,
                activity.expected_behaviour,
                activity.hints,
                Some(activity.id),
            ),
            CodeTask::FirstRun {
                prompt,
                starter,
                expected,
            } => (
                prompt,
                &[] as &'static [&'static str],
                starter,
                expected,
                "",
                &[] as &'static [&'static str],
                None,
            ),
        };
    let is_first = step_id.is_none();
    let key_val = StoredValue::new(activity_id);
    let run_url_val = StoredValue::new(run_url);
    let initial = drafts
        .get_untracked()
        .get(&key_val.get_value())
        .cloned()
        .unwrap_or_else(|| starter.to_string());
    let source = RwSignal::new(initial);
    let output = RwSignal::new((String::new(), String::new()));
    let feedback = RwSignal::new((String::new(), String::new()));
    let busy = RwSignal::new(false);
    let hints_shown = RwSignal::new(0usize);
    let all_hints_shown = move || hints_shown.get() >= hints.len();
    let passed = move || done.get().contains(&key_val.get_value());
    let save_draft = move || {
        let value = source.get_untracked();
        let key = key_val.get_value();
        drafts.update(|map| {
            map.insert(key, value);
        });
    };
    let run = move |check: bool| {
        if busy.get_untracked() {
            return;
        }
        save_draft();
        let attempt_id = key_val.get_value();
        code_attempts.update(|list| {
            if !list.contains(&attempt_id) {
                list.push(attempt_id);
            }
        });
        busy.set(true);
        feedback.set((String::new(), String::new()));
        #[cfg(feature = "hydrate")]
        {
            let code = source.get_untracked();
            let url = if is_first {
                "/playground/run".to_string()
            } else {
                run_url_val.get_value()
            };
            let step_id = step_id.unwrap_or("").to_string();
            wasm_bindgen_futures::spawn_local(async move {
                let payload = if is_first {
                    serde_json::json!({ "source": code })
                } else {
                    serde_json::json!({
                        "action": if check { "check" } else { "run" },
                        "step_id": step_id,
                        "answer": "",
                        "source": code,
                    })
                };
                let response = guided_post_json(&url, &payload).await;
                busy.set(false);
                let Some(response) = response else {
                    output.set((
                        String::new(),
                        "Python could not run. Check your connection and try again.".to_string(),
                    ));
                    return;
                };
                let stdout = response
                    .get("stdout")
                    .and_then(|value| value.as_str())
                    .unwrap_or_default()
                    .to_string();
                let stderr = response
                    .get("stderr")
                    .and_then(|value| value.as_str())
                    .unwrap_or_default()
                    .to_string();
                let error = response
                    .get("error")
                    .and_then(|value| value.as_str())
                    .unwrap_or_default()
                    .to_string();
                let ok = response
                    .get("ok")
                    .and_then(|value| value.as_bool())
                    .unwrap_or(false);
                output.set((
                    stdout.clone(),
                    [stderr, error]
                        .into_iter()
                        .filter(|text| !text.is_empty())
                        .collect::<Vec<String>>()
                        .join("\n"),
                ));
                if is_first {
                    if ok && stdout.trim() == expected_output.trim() {
                        let key = key_val.get_value();
                        if !done.get_untracked().contains(&key) {
                            done.update(|list| list.push(key.clone()));
                        }
                        feedback.set((
                            "That is your first working Python program! You gave the computer an exact instruction and it followed it.".to_string(),
                            "success".to_string(),
                        ));
                    } else if ok {
                        feedback.set((
                            format!("It ran! Now make the console show exactly: {expected_output}"),
                            "error".to_string(),
                        ));
                    } else {
                        feedback.set((
                            "Something stopped Python. Read the message under the console, fix that line, and run again.".to_string(),
                            "error".to_string(),
                        ));
                    }
                } else if check {
                    let was_passed = response
                        .get("passed")
                        .and_then(|value| value.as_bool())
                        .unwrap_or(false);
                    let message = response
                        .get("feedback")
                        .and_then(|value| value.as_str())
                        .unwrap_or_default()
                        .to_string();
                    if was_passed {
                        let key = key_val.get_value();
                        if !done.get_untracked().contains(&key) {
                            done.update(|list| list.push(key.clone()));
                        }
                        feedback.set((message, "success".to_string()));
                    } else {
                        feedback.set((message, "error".to_string()));
                    }
                } else {
                    let message = response
                        .get("feedback")
                        .and_then(|value| value.as_str())
                        .unwrap_or_default()
                        .to_string();
                    feedback.set((
                        if message.is_empty() {
                            if ok {
                                "Code ran. Compare the output with the expected output, then check your answer.".to_string()
                            } else {
                                "Python reported an error. Read the message and try again.".to_string()
                            }
                        } else {
                            message
                        },
                        if ok { String::new() } else { "error".to_string() },
                    ));
                }
            });
        }
        #[cfg(not(feature = "hydrate"))]
        {
            let _ = (check, &run_url_val, step_id, expected_output);
            busy.set(false);
        }
    };
    let reset = move |_| {
        source.set(starter.to_string());
        output.set((String::new(), String::new()));
        feedback.set((String::new(), String::new()));
        save_draft();
    };
    let editor_id = format!("v2-editor-{index}");
    let highlight_id = format!("v2-highlight-{index}");
    let scroll_editor = editor_id.clone();
    let scroll_highlight = highlight_id.clone();
    let expected_display = if expected_output.is_empty() {
        expected_behaviour.to_string()
    } else {
        expected_output.to_string()
    };
    let expected_label = if expected_output.is_empty() {
        "Expected behavior"
    } else {
        "Expected output"
    };
    view! {
        <div class="lv-code-task">
            <p class="lv-code-prompt">{prompt}</p>
            {(!instructions.is_empty()).then(|| {
                view! {
                    <ul class="lv-code-instructions">
                        {instructions.iter().map(|item| view! { <li>{*item}</li> }).collect_view()}
                    </ul>
                }
            })}
            {(!expected_display.is_empty()).then(|| {
                let shown = expected_display.clone();
                view! {
                    <div class="lv-expected">
                        <span class="lv-expected-label">{expected_label}</span>
                        <pre>{shown}</pre>
                    </div>
                }
            })}
            <div class="python-editor-shell lv-code-editor">
                <pre class="python-editor-highlight" id=highlight_id aria-hidden="true">
                    <code class="language-python">{move || highlight_python_view(&source.get())}</code>
                </pre>
                <textarea
                    id=editor_id
                    class="python-editor-input"
                    aria-label="Python code editor"
                    spellcheck="false"
                    autocapitalize="off"
                    autocomplete="off"
                    wrap="off"
                    prop:value=move || source.get()
                    on:input=move |event| {
                        let value = event_target_value(&event);
                        source.set(value.chars().take(MAX_STUDENT_CODE_LENGTH).collect());
                    }
                    on:blur=move |_| save_draft()
                    on:keydown=move |event| {
                        if event.key() == "Tab" {
                            event.prevent_default();
                            if let Some(value) = guided_insert_tab() {
                                source.set(value);
                            }
                        }
                    }
                    on:scroll=move |_| guided_sync_editor_scroll(&scroll_editor, &scroll_highlight)
                ></textarea>
            </div>
            <div class="lv-visual-actions">
                <button
                    type="button"
                    class="lv-btn lv-btn-small"
                    disabled=move || busy.get()
                    on:click=move |_| run(false)
                >
                    {move || if busy.get() { "Running..." } else { "Run code" }}
                </button>
                {(!is_first).then(|| {
                    view! {
                        <button
                            type="button"
                            class="lv-btn lv-btn-small lv-btn-primary"
                            disabled=move || busy.get()
                            on:click=move |_| run(true)
                        >
                            {move || if busy.get() { "Checking..." } else { "Check answer" }}
                        </button>
                    }
                })}
                <button type="button" class="lv-btn lv-btn-small lv-btn-ghost" on:click=reset>
                    "Reset code"
                </button>
            </div>
            <div class="lv-console">
                <p class="lv-console-label">"CONSOLE"</p>
                <pre class="lv-console-out">
                    {move || {
                        let text = output.get().0;
                        if text.is_empty() { "Run your code to see output.".to_string() } else { text }
                    }}
                </pre>
                <pre class="lv-console-err" role="alert">{move || output.get().1}</pre>
            </div>
            <p class=move || format!("lv-code-feedback {}", feedback.get().1) role="status">
                {move || feedback.get().0}
            </p>
            {move || {
                passed()
                    .then(|| {
                        view! {
                            <p class="lv-code-passed">"✓ Completed. You can edit and run it again any time."</p>
                        }
                    })
            }}
            {if hints.is_empty() {
                ().into_any()
            } else {
                view! {
                    <div class="lv-hints">
                        {move || {
                            hints
                                .iter()
                                .take(hints_shown.get())
                                .enumerate()
                                .map(|(number, hint)| {
                                    view! {
                                        <p class="lv-hint">
                                            <span class="lv-hint-tag">{format!("Hint {}", number + 1)}</span>
                                            {*hint}
                                        </p>
                                    }
                                })
                                .collect_view()
                        }}
                        <button
                            type="button"
                            class="lv-btn lv-btn-small lv-btn-ghost"
                            on:click=move |_| hints_shown.update(|shown| *shown += 1)
                            hidden=all_hints_shown
                        >
                            {move || {
                                format!("Show hint {} of {}", hints_shown.get().min(hints.len().saturating_sub(1)) + 1, hints.len())
                            }}
                        </button>
                    </div>
                }
                .into_any()
            }}
        </div>
    }
}

