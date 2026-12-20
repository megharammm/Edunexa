//! Entries tab: read-only registrations and attempts of one competition.

use rune::tok::type_;
use rune::{El, col, row, text};

use crate::api_types::{CompetitionEntry, fmt_ist_short};
use crate::app::AppState;
use crate::screens::competitions::CompetitionDetail;
use crate::theme;
use crate::ui::widgets::{self, LoadState};

/// Points awarded desc, then name (case-insensitive); ties keep a stable order.
pub fn sorted_entries(list: &[CompetitionEntry]) -> Vec<CompetitionEntry> {
    let mut out = list.to_vec();
    out.sort_by(|a, b| {
        b.points_awarded
            .unwrap_or(0)
            .cmp(&a.points_awarded.unwrap_or(0))
            .then_with(|| a.full_name.to_lowercase().cmp(&b.full_name.to_lowercase()))
    });
    out
}

fn cell(value: impl Into<String>, width: f32) -> El {
    text(value.into())
        .font(type_::LABEL)
        .color(theme::palette().text)
        .w(width)
}

fn header(value: &str, width: f32) -> El {
    text(value.to_string())
        .font(type_::LABEL)
        .color(theme::palette().muted)
        .w(width)
}

/// The Entries tab content.
pub fn view(_state: &AppState, detail: &CompetitionDetail) -> El {
    match &detail.entries {
        LoadState::Idle | LoadState::Loading => widgets::loading_line("Loading entries…"),
        LoadState::BackendPending(message) => widgets::pending_notice(message),
        LoadState::Error(error) => row()
            .w_full()
            .gap(8.0)
            .center_y()
            .child(widgets::error_line(error.clone()))
            .child(
                widgets::secondary_button("Retry")
                    .key("entries-retry")
                    .on_press(|s: &mut AppState| s.reload_entries()),
            ),
        LoadState::Ready(list) => {
            if list.is_empty() {
                return widgets::empty_state(
                    "No entries yet",
                    "Nobody has registered for this competition.",
                );
            }
            let mut body = col()
                .w_full()
                .gap(2.0)
                .padding(12.0)
                .child(widgets::muted("Times are IST."))
                .radius(theme::radius::LG)
                .fill(theme::palette().panel)
                .border(1.0, theme::palette().hairline)
                .child(
                    row()
                        .w_full()
                        .gap(8.0)
                        .padding(6.0)
                        .child(header("Student", 180.0))
                        .child(header("Registered", 96.0))
                        .child(header("Status", 70.0))
                        .child(header("Submitted", 96.0))
                        .child(header("Score", 44.0))
                        .child(header("Correct", 52.0))
                        .child(header("Points", 44.0)),
                );
            for entry in sorted_entries(list) {
                let submitted = entry
                    .submitted_at
                    .as_deref()
                    .map(fmt_ist_short)
                    .unwrap_or_else(|| "Not submitted".to_string());
                let registered = fmt_ist_short(&entry.registered_at);
                let score = entry
                    .score
                    .map(|score| score.to_string())
                    .unwrap_or_else(|| "–".to_string());
                let correct = match (entry.correct_answers, entry.total_questions) {
                    (Some(correct), Some(total)) => format!("{correct}/{total}"),
                    _ => "–".to_string(),
                };
                let points = entry
                    .points_awarded
                    .map(|points| points.to_string())
                    .unwrap_or_else(|| "–".to_string());
                body = body.child(
                    row()
                        .w_full()
                        .gap(8.0)
                        .padding(6.0)
                        .radius(theme::radius::SM)
                        .hover(theme::palette().hover)
                        .child(
                            col()
                                .w(180.0)
                                .min_w(0.0)
                                .gap(1.0)
                                .child(
                                    text(entry.full_name.clone())
                                        .font(type_::TITLE)
                                        .color(theme::palette().text),
                                )
                                .child(
                                    text(entry.email.clone())
                                        .font(type_::LABEL)
                                        .color(theme::palette().muted),
                                ),
                        )
                        .child(cell(registered, 96.0))
                        .child(cell(entry.registration_status.clone(), 70.0))
                        .child(cell(submitted, 96.0))
                        .child(cell(score, 44.0))
                        .child(cell(correct, 52.0))
                        .child(cell(points, 44.0)),
                );
            }
            body
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn entries_sort_by_points_then_name() {
        let make = |name: &str, points: Option<i64>| CompetitionEntry {
            full_name: name.into(),
            points_awarded: points,
            ..CompetitionEntry::default()
        };
        let list = vec![
            make("b", Some(5)),
            make("a", None),
            make("c", Some(9)),
            make("a", Some(5)),
        ];
        let sorted = sorted_entries(&list);
        let ids: Vec<(&str, Option<i64>)> = sorted
            .iter()
            .map(|entry| (entry.full_name.as_str(), entry.points_awarded))
            .collect();
        assert_eq!(
            ids,
            vec![("c", Some(9)), ("a", Some(5)), ("b", Some(5)), ("a", None)]
        );
    }
}
