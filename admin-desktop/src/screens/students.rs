//! Students: read-only searchable list.

use std::sync::Arc;

use rune::tok::type_;
use rune::{El, TextEdit, Waker, col, row, text};

use crate::api_types::{StudentRow, fmt_ist};
use crate::app::{AppState, Screen};
use crate::supabase::ApiError;
use crate::theme;
use crate::ui::widgets::{self, LoadState, Task};

/// Case-insensitive name/email search.
pub fn filter_students(list: &[StudentRow], query: &str) -> Vec<StudentRow> {
    let query = query.trim().to_lowercase();
    list.iter()
        .filter(|student| {
            query.is_empty()
                || student.full_name.to_lowercase().contains(&query)
                || student.email.to_lowercase().contains(&query)
        })
        .cloned()
        .collect()
}

/// Students data and worker slot.
pub struct StudentsState {
    pub search: TextEdit,
    pub list: LoadState<Vec<StudentRow>>,
    pub list_task: Task<Result<Vec<StudentRow>, ApiError>>,
}

impl Default for StudentsState {
    fn default() -> Self {
        StudentsState {
            search: TextEdit::new(""),
            list: LoadState::Idle,
            list_task: Task::default(),
        }
    }
}

impl StudentsState {
    pub fn set_waker(&self, waker: &Waker) {
        self.list_task.set_waker(waker);
    }

    pub fn visible(&self) -> Vec<StudentRow> {
        filter_students(
            self.list.ready().map(Vec::as_slice).unwrap_or(&[]),
            &self.search.text,
        )
    }
}

impl AppState {
    pub fn open_students(&mut self) {
        self.screen = Screen::Students;
        self.reload_students();
    }

    pub fn reload_students(&mut self) {
        self.students.list = LoadState::Loading;
        let supabase = Arc::clone(&self.supabase);
        self.students
            .list_task
            .submit(move || supabase.list_students());
    }

    pub fn poll_students(&mut self) -> bool {
        if let Some(result) = self.students.list_task.poll() {
            self.students.list = LoadState::from_api(result);
            return true;
        }
        false
    }
}

fn header(value: &str, width: f32) -> El {
    text(value.to_string())
        .font(type_::LABEL)
        .color(theme::palette().muted)
        .w(width)
}

fn cell(value: impl Into<String>, width: f32) -> El {
    text(value.into())
        .font(type_::LABEL)
        .color(theme::palette().text)
        .w(width)
}

/// The Students page body.
pub fn view(state: &AppState) -> El {
    let mut body = widgets::scroll_body().child(
        row().w_full().child(
            widgets::text_field(&state.students.search, "student-search", "Search students")
                .w(320.0)
                .on_edit(|s: &mut AppState| &mut s.students.search),
        ),
    );
    match &state.students.list {
        LoadState::Idle | LoadState::Loading => {
            body = body.child(widgets::loading_line("Loading students…"));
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
                            .key("students-retry")
                            .on_press(|s: &mut AppState| s.reload_students()),
                    ),
            );
        }
        LoadState::Ready(_) => {
            let visible = state.students.visible();
            if visible.is_empty() {
                body = body.child(widgets::empty_state(
                    "No students found",
                    "Clear the search.",
                ));
            } else {
                let mut table = col()
                    .w_full()
                    .gap(2.0)
                    .padding(12.0)
                    .radius(theme::radius::LG)
                    .fill(theme::palette().panel)
                    .border(1.0, theme::palette().hairline)
                    .child(
                        row()
                            .w_full()
                            .gap(8.0)
                            .padding(6.0)
                            .child(header("Student", 240.0))
                            .child(header("Joined", 150.0))
                            .child(header("Enrollments", 90.0))
                            .child(header("Attempts", 80.0))
                            .child(header("Points", 70.0)),
                    );
                for student in visible {
                    let joined = student
                        .joined_at
                        .as_deref()
                        .map(fmt_ist)
                        .unwrap_or_else(|| "Unknown".to_string());
                    table = table.child(
                        row()
                            .w_full()
                            .gap(8.0)
                            .padding(6.0)
                            .radius(theme::radius::SM)
                            .hover(theme::palette().hover)
                            .child(
                                col()
                                    .w(240.0)
                                    .min_w(0.0)
                                    .gap(1.0)
                                    .child(
                                        text(student.full_name.clone())
                                            .font(type_::TITLE)
                                            .color(theme::palette().text),
                                    )
                                    .child(
                                        text(student.email.clone())
                                            .font(type_::LABEL)
                                            .color(theme::palette().muted),
                                    ),
                            )
                            .child(cell(joined, 150.0))
                            .child(cell(student.enrollment_count.to_string(), 90.0))
                            .child(cell(student.attempt_count.to_string(), 80.0))
                            .child(cell(student.total_points.to_string(), 70.0)),
                    );
                }
                body = body.child(table);
            }
        }
    }
    widgets::page(
        "Students",
        "Everyone registered on EduNexa (read-only)",
        body,
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn filters_match_case_insensitively() {
        let list = vec![
            StudentRow {
                full_name: "Asha Menon".into(),
                email: "Asha@Example.com".into(),
                ..StudentRow::default()
            },
            StudentRow {
                full_name: "Ravi Kumar".into(),
                email: "ravi@example.com".into(),
                ..StudentRow::default()
            },
        ];
        assert_eq!(filter_students(&list, "ASHA").len(), 1);
        assert_eq!(filter_students(&list, "example.com").len(), 2);
        assert_eq!(filter_students(&list, "  ravi ").len(), 1);
        assert!(filter_students(&list, "zzz").is_empty());
        assert_eq!(filter_students(&list, "").len(), 2);
    }
}
