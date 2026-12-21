//! Exam question editor inside a competition's detail page.

use std::sync::Arc;

use rune::tok::type_;
use rune::{El, ScrollSpec, TextEdit, col, el, row, text};

use crate::api_types::{
    AdminQuestion, QuestionInput, QuestionOption, parse_options, validate_question_input,
};
use crate::app::AppState;
use crate::screens::competitions::{CompetitionDetail, ConfirmAction};
use crate::theme;
use crate::ui::widgets::{self, LoadState};

/// Swaps `index` with its neighbour at `delta`; at the bounds the list is unchanged.
pub fn move_question(ids: &[String], index: usize, delta: isize) -> Vec<String> {
    let mut out = ids.to_vec();
    if index >= out.len() {
        return out;
    }
    let target = index as isize + delta;
    if target < 0 || target as usize >= out.len() {
        return out;
    }
    out.swap(index, target as usize);
    out
}

/// One editable option row: what students read (`label`) and what scoring compares (`value`).
pub struct OptionInput {
    pub label: TextEdit,
    pub value: TextEdit,
}

impl OptionInput {
    fn new(label: &str, value: &str) -> Self {
        OptionInput {
            label: TextEdit::new(label),
            value: TextEdit::new(value),
        }
    }

    fn empty() -> Self {
        OptionInput::new("", "")
    }

    /// The value scoring uses: the explicit value, or the label when value is blank.
    fn effective_value(&self) -> String {
        let value = self.value.text.trim();
        if value.is_empty() {
            self.label.text.trim().to_string()
        } else {
            value.to_string()
        }
    }
}

/// Keeps at least two option rows.
pub fn ensure_option_input(options: &mut Vec<OptionInput>) {
    while options.len() < 2 {
        options.push(OptionInput::empty());
    }
}

/// The add/edit question dialog form.
pub struct QuestionForm {
    pub editing: Option<String>,
    pub question_text: TextEdit,
    pub options: Vec<OptionInput>,
    pub correct_index: usize,
    pub points: TextEdit,
    pub error: Option<String>,
    pub busy: bool,
}

impl QuestionForm {
    pub fn new() -> Self {
        let mut options = Vec::new();
        ensure_option_input(&mut options);
        QuestionForm {
            editing: None,
            question_text: TextEdit::new(""),
            options,
            correct_index: 0,
            points: TextEdit::new("10"),
            error: None,
            busy: false,
        }
    }

    /// Prefills from an existing question, keeping legacy object options' values.
    pub fn from_question(question: &AdminQuestion) -> Self {
        let parsed = parse_options(&question.options);
        let mut options: Vec<OptionInput> = parsed
            .iter()
            .map(|option| OptionInput::new(&option.label, &option.value))
            .collect();
        ensure_option_input(&mut options);
        // No match (legacy options dropped by parse_options): keep nothing selected so
        // saving cannot silently rewrite the stored answer key.
        let correct_index = parsed
            .iter()
            .position(|option| option.value == question.correct_answer)
            .unwrap_or(usize::MAX);
        QuestionForm {
            editing: Some(question.id.clone()),
            question_text: TextEdit::new(&question.question_text),
            options,
            correct_index,
            points: TextEdit::new(question.points.to_string()),
            error: None,
            busy: false,
        }
    }
}

/// Builds the RPC input from the form; run [`validate_question_input`] on it before sending.
pub fn question_to_input(form: &QuestionForm) -> QuestionInput {
    let options: Vec<QuestionOption> = form
        .options
        .iter()
        .map(|option| {
            let label = option.label.text.trim().to_string();
            let value = option.effective_value();
            let label = if label.is_empty() {
                value.clone()
            } else {
                label
            };
            QuestionOption { label, value }
        })
        .collect();
    let correct_value = form
        .options
        .get(form.correct_index)
        .map(OptionInput::effective_value)
        .unwrap_or_default();
    QuestionInput {
        question_text: form.question_text.text.clone(),
        options,
        correct_value,
        points: form.points.text.trim().parse().unwrap_or(0),
    }
}

impl AppState {
    /// Loads the question list of the open competition.
    pub fn reload_questions(&mut self) {
        let supabase = Arc::clone(&self.supabase);
        if let Some(detail) = &mut self.competitions.detail {
            detail.questions = LoadState::Loading;
            let id = detail.id.clone();
            detail
                .questions_task
                .submit(move || supabase.list_questions(&id));
        }
    }

    /// Loads the entries of the open competition.
    pub fn reload_entries(&mut self) {
        let supabase = Arc::clone(&self.supabase);
        if let Some(detail) = &mut self.competitions.detail {
            detail.entries = LoadState::Loading;
            let id = detail.id.clone();
            detail
                .entries_task
                .submit(move || supabase.list_entries(&id));
        }
    }

    pub fn open_question_form_new(&mut self) {
        if let Some(detail) = &mut self.competitions.detail {
            detail.question_form = Some(QuestionForm::new());
        }
    }

    pub fn open_question_form_edit(&mut self, question: &AdminQuestion) {
        if let Some(detail) = &mut self.competitions.detail {
            detail.question_form = Some(QuestionForm::from_question(question));
        }
    }

    pub fn close_question_form(&mut self) {
        if let Some(detail) = &mut self.competitions.detail {
            detail.question_form = None;
        }
    }

    pub fn add_question_option(&mut self) {
        if let Some(form) = self
            .competitions
            .detail
            .as_mut()
            .and_then(|detail| detail.question_form.as_mut())
        {
            form.options.push(OptionInput::empty());
        }
    }

    /// Removes one option (never below two) and keeps the correct choice in range.
    pub fn remove_question_option(&mut self, index: usize) {
        if let Some(form) = self
            .competitions
            .detail
            .as_mut()
            .and_then(|detail| detail.question_form.as_mut())
        {
            if form.options.len() <= 2 || index >= form.options.len() {
                return;
            }
            form.options.remove(index);
            if form.correct_index >= form.options.len() {
                form.correct_index = form.options.len() - 1;
            } else if index < form.correct_index {
                form.correct_index -= 1;
            }
        }
    }

    /// Saves the question form: create or update, then reload.
    pub fn submit_question_form(&mut self) {
        let Some(detail) = self.competitions.detail.as_ref() else {
            return;
        };
        let Some(form) = detail.question_form.as_ref() else {
            return;
        };
        if form.busy {
            return;
        }
        let points = match form.points.text.trim().parse::<i64>() {
            Ok(points) => points,
            Err(_) => {
                self.set_question_error("Points must be a whole number.");
                return;
            }
        };
        let input = question_to_input(form);
        let points_input = QuestionInput { points, ..input };
        if let Err(message) = validate_question_input(&points_input) {
            self.set_question_error(&message);
            return;
        }
        let sorted: Vec<AdminQuestion> = sorted_questions(detail);
        let sort_order = match &form.editing {
            Some(id) => sorted
                .iter()
                .position(|question| &question.id == id)
                .map(|index| index as i64)
                .unwrap_or(sorted.len() as i64),
            None => next_sort_order(&sorted),
        };
        let editing = form.editing.clone();
        let competition_id = detail.id.clone();
        let supabase = Arc::clone(&self.supabase);
        let detail = self.competitions.detail.as_mut().expect("checked above");
        if let Some(form) = &mut detail.question_form {
            form.busy = true;
            form.error = None;
        }
        detail.question_write_task.submit(move || {
            supabase
                .save_question(
                    editing.as_deref(),
                    &competition_id,
                    &points_input,
                    sort_order,
                )
                .map(|_| "Question saved.".to_string())
                .map_err(|error| error.user_message())
        });
    }

    fn set_question_error(&mut self, message: &str) {
        if let Some(form) = self
            .competitions
            .detail
            .as_mut()
            .and_then(|detail| detail.question_form.as_mut())
        {
            form.error = Some(message.to_string());
        }
    }

    /// Moves a question one slot up/down and persists the whole order.
    pub fn move_question_by(&mut self, index: usize, delta: isize) {
        let Some(detail) = self.competitions.detail.as_ref() else {
            return;
        };
        let sorted = sorted_questions(detail);
        let ids: Vec<String> = sorted.iter().map(|question| question.id.clone()).collect();
        let moved = move_question(&ids, index, delta);
        if moved == ids {
            return;
        }
        let supabase = Arc::clone(&self.supabase);
        let competition_id = detail.id.clone();
        let detail = self.competitions.detail.as_mut().expect("checked above");
        detail.question_write_task.submit(move || {
            supabase
                .reorder_questions(&competition_id, &moved)
                .map(|_| "Questions reordered.".to_string())
                .map_err(|error| error.user_message())
        });
    }

    /// Asks before deleting a question.
    pub fn ask_delete_question(&mut self, question: &AdminQuestion) {
        self.competitions.confirm = Some(ConfirmAction::DeleteQuestion {
            id: question.id.clone(),
            text: question.question_text.clone(),
        });
    }
}

/// The next free sort order: after the highest existing one (deleting a middle question
/// leaves gaps, so the list length would collide).
pub fn next_sort_order(sorted: &[AdminQuestion]) -> i64 {
    sorted
        .iter()
        .map(|question| question.sort_order)
        .max()
        .map(|max| max + 1)
        .unwrap_or(0)
}

/// Questions in display order.
pub fn sorted_questions(detail: &CompetitionDetail) -> Vec<AdminQuestion> {
    let mut list = detail.questions.ready().cloned().unwrap_or_default();
    list.sort_by_key(|question| question.sort_order);
    list
}

/// The Questions tab content.
pub fn view(_state: &AppState, detail: &CompetitionDetail) -> El {
    let p = theme::palette();
    let mut body = col().w_full().gap(10.0);
    if detail.status == "live" {
        body = body.child(widgets::pending_notice(
            "This competition is live: students taking the exam now may see changed questions.",
        ));
    }
    match &detail.questions {
        LoadState::Idle | LoadState::Loading => {
            body = body.child(widgets::loading_line("Loading questions…"));
        }
        LoadState::BackendPending(message) => {
            body = body.child(widgets::pending_notice(message));
        }
        LoadState::Error(error) => {
            body = body.child(
                row()
                    .w_full()
                    .gap(8.0)
                    .center_y()
                    .child(widgets::error_line(error.clone()))
                    .child(
                        widgets::secondary_button("Retry")
                            .key("questions-retry")
                            .on_press(|s: &mut AppState| s.reload_questions()),
                    ),
            );
        }
        LoadState::Ready(_) => {
            body = body.child(
                row().w_full().center_y().child(el().grow(1.0)).child(
                    widgets::primary_button("Add question")
                        .key("question-add")
                        .on_press(|s: &mut AppState| s.open_question_form_new()),
                ),
            );
            let sorted = sorted_questions(detail);
            if sorted.is_empty() {
                body = body.child(widgets::empty_state(
                    "No questions yet",
                    "Add the first exam question.",
                ));
            }
            for (index, question) in sorted.iter().enumerate() {
                body = body.child(question_row(question, index, sorted.len()));
            }
        }
    }
    let _ = p;
    body
}

fn question_row(question: &AdminQuestion, index: usize, total: usize) -> El {
    let p = theme::palette();
    let options = parse_options(&question.options);
    let preview = options
        .iter()
        .map(|option| {
            if option.value == question.correct_answer {
                format!("✓ {}", option.label)
            } else {
                option.label.clone()
            }
        })
        .collect::<Vec<_>>()
        .join("   ");
    let edited = question.clone();
    let deleted = question.clone();
    col()
        .key(format!("question-{}", question.id))
        .w_full()
        .gap(6.0)
        .padding(10.0)
        .radius(theme::radius::MD)
        .fill(p.panel)
        .border(1.0, p.hairline)
        .child(
            row()
                .w_full()
                .gap(8.0)
                .center_y()
                .child(
                    text(format!("#{}", index + 1))
                        .font(type_::LABEL)
                        .color(p.muted),
                )
                .child(widgets::pill(format!("{} pts", question.points), p.accent))
                .child(el().grow(1.0))
                .child(
                    row()
                        .gap(4.0)
                        .child(
                            widgets::ghost_button("Up")
                                .key(format!("q-up-{}", question.id))
                                .disabled(index == 0)
                                .on_press(move |s: &mut AppState| s.move_question_by(index, -1)),
                        )
                        .child(
                            widgets::ghost_button("Down")
                                .key(format!("q-down-{}", question.id))
                                .disabled(index + 1 >= total)
                                .on_press(move |s: &mut AppState| s.move_question_by(index, 1)),
                        )
                        .child(
                            widgets::secondary_button("Edit")
                                .key(format!("q-edit-{}", question.id))
                                .on_press(move |s: &mut AppState| {
                                    s.open_question_form_edit(&edited)
                                }),
                        )
                        .child(
                            widgets::danger_button("Delete")
                                .key(format!("q-delete-{}", question.id))
                                .on_press(move |s: &mut AppState| s.ask_delete_question(&deleted)),
                        ),
                ),
        )
        .child(
            text(question.question_text.clone())
                .font(type_::TITLE)
                .color(p.text)
                .w_full()
                .wrap(),
        )
        .child(
            text(preview)
                .font(type_::LABEL)
                .color(p.muted)
                .w_full()
                .wrap(),
        )
}

/// The question form dialog, when open.
pub fn overlay(state: &AppState) -> Option<El> {
    let form = state
        .competitions
        .detail
        .as_ref()
        .and_then(|detail| detail.question_form.as_ref())?;
    let p = theme::palette();
    let editing = form.editing.is_some();
    let mut options = col().w_full().gap(6.0);
    for (index, option) in form.options.iter().enumerate() {
        let chosen = form.correct_index == index;
        options = options.child(
            row()
                .w_full()
                .gap(6.0)
                .center_y()
                .child(
                    el().key(format!("q-correct-{index}"))
                        .role("radio")
                        .checked(chosen)
                        .focusable(true)
                        .size(18.0, 18.0)
                        .radius(9.0)
                        .border(1.0, if chosen { p.accent } else { p.hairline })
                        .fill(if chosen { p.accent } else { p.field })
                        .on_press(move |s: &mut AppState| {
                            if let Some(form) = s
                                .competitions
                                .detail
                                .as_mut()
                                .and_then(|d| d.question_form.as_mut())
                            {
                                form.correct_index = index;
                            }
                        }),
                )
                .child(
                    widgets::text_field(
                        &option.label,
                        &format!("q-option-label-{index}"),
                        "Option text",
                    )
                    .grow(1.0)
                    .on_edit(move |s: &mut AppState| {
                        &mut s
                            .competitions
                            .detail
                            .as_mut()
                            .expect("detail")
                            .question_form
                            .as_mut()
                            .expect("form")
                            .options[index]
                            .label
                    }),
                )
                .child(
                    widgets::text_field(
                        &option.value,
                        &format!("q-option-value-{index}"),
                        "Value (optional)",
                    )
                    .w(180.0)
                    .on_edit(move |s: &mut AppState| {
                        &mut s
                            .competitions
                            .detail
                            .as_mut()
                            .expect("detail")
                            .question_form
                            .as_mut()
                            .expect("form")
                            .options[index]
                            .value
                    }),
                )
                .child(
                    widgets::ghost_button("Remove")
                        .key(format!("q-option-remove-{index}"))
                        .disabled(form.options.len() <= 2)
                        .on_press(move |s: &mut AppState| s.remove_question_option(index)),
                ),
        );
    }
    let mut fields = col()
        .w_full()
        .gap(8.0)
        .child(widgets::label("Question"))
        .child(
            widgets::text_area(&form.question_text, "q-text", "Question", 64.0).on_edit(
                |s: &mut AppState| {
                    &mut s
                        .competitions
                        .detail
                        .as_mut()
                        .expect("detail")
                        .question_form
                        .as_mut()
                        .expect("form")
                        .question_text
                },
            ),
        )
        .child(widgets::label("Options (pick the correct one)"))
        .child(options)
        .child(
            row()
                .w_full()
                .gap(8.0)
                .child(
                    widgets::secondary_button("Add option")
                        .key("q-option-add")
                        .on_press(|s: &mut AppState| s.add_question_option()),
                )
                .child(widgets::label("Points"))
                .child(
                    widgets::text_field(&form.points, "q-points", "Points")
                        .w(90.0)
                        .on_edit(|s: &mut AppState| {
                            &mut s
                                .competitions
                                .detail
                                .as_mut()
                                .expect("detail")
                                .question_form
                                .as_mut()
                                .expect("form")
                                .points
                        }),
                ),
        );
    if let Some(error) = &form.error {
        fields = fields.child(widgets::error_line(error.clone()));
    }
    let content = col()
        .w(680.0)
        .h(620.0)
        .max_h_frac(0.92)
        .gap(12.0)
        .padding(20.0)
        .radius(theme::radius::LG)
        .fill(p.panel)
        .border(1.0, p.hairline)
        .child(
            row()
                .w_full()
                .center_y()
                .child(
                    text(if editing {
                        "Edit question"
                    } else {
                        "Add question"
                    })
                    .font(type_::TITLE)
                    .color(p.text)
                    .grow(1.0),
                )
                .child(
                    widgets::ghost_button("Close")
                        .key("q-form-close")
                        .on_press(|s: &mut AppState| s.close_question_form()),
                ),
        )
        .child(
            col()
                .w_full()
                .grow(1.0)
                .min_h(0.0)
                .scroll(ScrollSpec::default())
                .child(fields),
        )
        .child(
            row()
                .w_full()
                .justify_end()
                .gap(8.0)
                .child(
                    widgets::secondary_button("Cancel")
                        .key("q-form-cancel")
                        .on_press(|s: &mut AppState| s.close_question_form()),
                )
                .child(
                    widgets::primary_button(if editing {
                        "Save question"
                    } else {
                        "Add question"
                    })
                    .key("q-form-save")
                    .disabled(form.busy)
                    .on_press(|s: &mut AppState| s.submit_question_form()),
                ),
        );
    Some(widgets::dialog(
        |s: &mut AppState| s.close_question_form(),
        content,
    ))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn move_question_swaps_and_clamps_at_bounds() {
        let ids = vec!["a".to_string(), "b".to_string(), "c".to_string()];
        assert_eq!(move_question(&ids, 0, 1), vec!["b", "a", "c"]);
        assert_eq!(move_question(&ids, 2, -1), vec!["a", "c", "b"]);
        assert_eq!(move_question(&ids, 0, -1), ids);
        assert_eq!(move_question(&ids, 2, 1), ids);
        assert_eq!(move_question(&ids, 9, 1), ids);
    }

    #[test]
    fn next_sort_order_skips_gaps_and_starts_at_zero() {
        assert_eq!(next_sort_order(&[]), 0);
        let question = |order: i64| AdminQuestion {
            sort_order: order,
            ..AdminQuestion::default()
        };
        assert_eq!(next_sort_order(&[question(0), question(2)]), 3);
        assert_eq!(next_sort_order(&[question(5)]), 6);
    }

    #[test]
    fn unmatched_stored_answer_leaves_no_option_selected() {
        let legacy = AdminQuestion {
            id: "q1".into(),
            question_text: "Pick".into(),
            options: serde_json::json!(["a", "b"]),
            correct_answer: "not-an-option".into(),
            points: 5,
            sort_order: 0,
        };
        let form = QuestionForm::from_question(&legacy);
        assert_eq!(form.correct_index, usize::MAX);
        let input = question_to_input(&form);
        assert_eq!(input.correct_value, "");
        assert!(validate_question_input(&input).is_err());
    }

    #[test]
    fn question_form_normalizes_options_and_correct_value() {
        let mut form = QuestionForm::new();
        form.question_text = TextEdit::new(" 2 + 2? ");
        form.options[0] = OptionInput::new("Alpha", "a");
        form.options[1] = OptionInput::new("Beta", "");
        form.correct_index = 1;
        form.points = TextEdit::new("10");
        let input = question_to_input(&form);
        assert_eq!(input.question_text, " 2 + 2? ");
        assert_eq!(
            input.options,
            vec![
                QuestionOption {
                    label: "Alpha".into(),
                    value: "a".into()
                },
                QuestionOption {
                    label: "Beta".into(),
                    value: "Beta".into()
                },
            ]
        );
        assert_eq!(input.correct_value, "Beta");
        assert_eq!(input.points, 10);
        assert_eq!(validate_question_input(&input), Ok(()));

        // Legacy object options keep their value while the label stays readable.
        let legacy = AdminQuestion {
            id: "q1".into(),
            question_text: "Pick".into(),
            options: serde_json::json!([{ "value": "v1", "label": "One" }, "Two"]),
            correct_answer: "v1".into(),
            points: 5,
            sort_order: 0,
        };
        let form = QuestionForm::from_question(&legacy);
        assert_eq!(form.correct_index, 0);
        let input = question_to_input(&form);
        assert_eq!(
            input.options[0],
            QuestionOption {
                label: "One".into(),
                value: "v1".into()
            }
        );

        // Duplicate values are rejected by the shared validator.
        let mut form = QuestionForm::new();
        form.question_text = TextEdit::new("Q");
        form.options[0] = OptionInput::new("Same", "x");
        form.options[1] = OptionInput::new("Same", "x");
        assert!(validate_question_input(&question_to_input(&form)).is_err());
    }
}
