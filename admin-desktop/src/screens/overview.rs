//! Overview: real counts from `admin_overview()` plus live/next competition lists.

use rune::tok::type_;
use rune::{El, Waker, col, el, row, text};

use crate::api_types::{AdminCompetition, Overview};
use crate::app::AppState;
use crate::supabase::ApiError;
use crate::theme;
use crate::ui::widgets::{self, LoadState, Task};

/// Data and worker slots of the Overview screen.
#[derive(Default)]
pub struct OverviewState {
    pub overview: LoadState<Overview>,
    pub competitions: LoadState<Vec<AdminCompetition>>,
    pub overview_task: Task<Result<Overview, ApiError>>,
    pub competitions_task: Task<Result<Vec<AdminCompetition>, ApiError>>,
}

impl OverviewState {
    pub fn set_waker(&self, waker: &Waker) {
        self.overview_task.set_waker(waker);
        self.competitions_task.set_waker(waker);
    }
}

impl AppState {
    /// Shows Overview and (re)loads its data.
    pub fn open_overview(&mut self) {
        self.screen = crate::app::Screen::Overview;
        self.reload_overview();
    }

    /// Reloads counts and the competition lists.
    pub fn reload_overview(&mut self) {
        self.overview.overview = LoadState::Loading;
        self.overview.competitions = LoadState::Loading;
        let supabase = std::sync::Arc::clone(&self.supabase);
        self.overview
            .overview_task
            .submit(move || supabase.overview());
        let supabase = std::sync::Arc::clone(&self.supabase);
        self.overview
            .competitions_task
            .submit(move || supabase.list_competitions());
    }

    /// Drains finished Overview loads; true when state changed.
    pub fn poll_overview(&mut self) -> bool {
        let mut changed = false;
        if let Some(result) = self.overview.overview_task.poll() {
            self.overview.overview = LoadState::from_api(result);
            changed = true;
        }
        if let Some(result) = self.overview.competitions_task.poll() {
            self.overview.competitions = LoadState::from_api(result);
            changed = true;
        }
        changed
    }
}

/// The Overview page.
pub fn view(state: &AppState) -> El {
    let p = theme::palette();
    let mut body = widgets::scroll_body();
    match &state.overview.overview {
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
                            .key("overview-retry")
                            .on_press(|s: &mut AppState| s.reload_overview()),
                    ),
            );
        }
        LoadState::Loading | LoadState::Idle => {
            body = body.child(widgets::loading_line("Loading overview…"));
        }
        LoadState::Ready(overview) => {
            body = body.child(counts(overview));
            match &state.overview.competitions {
                LoadState::Ready(_) => {}
                LoadState::Idle | LoadState::Loading => {
                    body = body.child(widgets::loading_line("Loading competitions…"));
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
                                    .key("overview-comps-retry")
                                    .on_press(|s: &mut AppState| s.reload_overview()),
                            ),
                    );
                }
            }
            let competitions = state
                .overview
                .competitions
                .ready()
                .cloned()
                .unwrap_or_default();
            let mut live: Vec<AdminCompetition> = competitions
                .iter()
                .filter(|c| c.status == "live")
                .cloned()
                .collect();
            live.sort_by(|a, b| a.end_at.cmp(&b.end_at));
            let mut next: Vec<AdminCompetition> = competitions
                .iter()
                .filter(|c| c.status == "upcoming")
                .cloned()
                .collect();
            next.sort_by(|a, b| a.start_at.cmp(&b.start_at));
            if state.overview.competitions.ready().is_some() {
                body = body.child(
                    row()
                        .w_full()
                        .gap(16.0)
                        .child(competition_column(
                            "Live now",
                            "Nothing is live right now.",
                            &live,
                            p.live,
                        ))
                        .child(competition_column(
                            "Next up",
                            "No upcoming competitions.",
                            &next,
                            p.upcoming,
                        )),
                );
            }
        }
    }
    widgets::page_with_actions(
        "Overview",
        "Your control room",
        Some(
            row()
                .gap(8.0)
                .child(
                    widgets::primary_button("Launch competition")
                        .key("overview-launch")
                        .on_press(|s: &mut AppState| {
                            s.navigate(crate::app::Screen::Competitions);
                            s.open_launch_form();
                        }),
                )
                .child(
                    widgets::secondary_button("New announcement")
                        .key("overview-announce")
                        .on_press(|s: &mut AppState| {
                            s.navigate(crate::app::Screen::Announcements);
                            s.open_announcement_composer();
                        }),
                ),
        ),
        body,
    )
}

fn metric(label: &str, value: i64) -> El {
    let p = theme::palette();
    col()
        .gap(4.0)
        .padding(14.0)
        .radius(theme::radius::LG)
        .fill(p.panel)
        .border(1.0, p.hairline)
        .child(
            text(value.to_string())
                .font(crate::theme::type_::HEADING)
                .color(p.text),
        )
        .child(widgets::muted(label.to_string()))
}

fn counts(overview: &Overview) -> El {
    el().w_full()
        .auto_fit_columns(150.0)
        .gap(12.0)
        .child(metric("Students", overview.students))
        .child(metric("Courses", overview.courses))
        .child(metric("Published courses", overview.published_courses))
        .child(metric("Live competitions", overview.live_competitions))
        .child(metric(
            "Upcoming competitions",
            overview.upcoming_competitions,
        ))
        .child(metric("Registrations", overview.registrations))
        .child(metric("Attempts", overview.attempts))
}

fn competition_column(
    headline: &str,
    empty: &str,
    list: &[AdminCompetition],
    color: rune::Color,
) -> El {
    let p = theme::palette();
    let mut column = col()
        .grow(1.0)
        .min_w(0.0)
        .gap(8.0)
        .padding(14.0)
        .radius(theme::radius::LG)
        .fill(p.panel)
        .border(1.0, p.hairline)
        .child(
            row()
                .gap(8.0)
                .center_y()
                .child(widgets::dot(color))
                .child(widgets::title(headline.to_string())),
        );
    if list.is_empty() {
        column = column.child(widgets::muted(empty.to_string()));
    }
    for competition in list.iter().take(4) {
        let date = competition
            .start_at
            .as_deref()
            .map(crate::api_types::fmt_ist)
            .unwrap_or_else(|| "Date not available".to_string());
        column = column.child(
            col()
                .w_full()
                .gap(1.0)
                .padding(8.0)
                .radius(theme::radius::MD)
                .fill(p.field)
                .child(
                    text(competition.title.clone())
                        .font(type_::TITLE)
                        .color(p.text),
                )
                .child(text(date).font(type_::LABEL).color(p.muted)),
        );
    }
    column
}
