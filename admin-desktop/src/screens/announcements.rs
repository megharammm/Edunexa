//! Announcements: list, compose, publish/unpublish and delete with an inline confirm.

use std::sync::Arc;

use rune::tok::type_;
use rune::{El, TextEdit, Waker, col, el, row, text};

use crate::api_types::{AdminAnnouncement, fmt_ist, validate_announcement};
use crate::app::{AppState, Screen};
use crate::supabase::ApiError;
use crate::theme;
use crate::ui::widgets::{self, LoadState, Task};

/// Which announcements the list shows.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum AnnouncementFilter {
    #[default]
    All,
    Active,
    Inactive,
}

impl AnnouncementFilter {
    pub const ALL_FILTERS: [AnnouncementFilter; 3] = [
        AnnouncementFilter::All,
        AnnouncementFilter::Active,
        AnnouncementFilter::Inactive,
    ];

    pub fn label(self) -> &'static str {
        match self {
            AnnouncementFilter::All => "All",
            AnnouncementFilter::Active => "Active",
            AnnouncementFilter::Inactive => "Inactive",
        }
    }

    pub fn matches(self, announcement: &AdminAnnouncement) -> bool {
        match self {
            AnnouncementFilter::All => true,
            AnnouncementFilter::Active => announcement.is_active,
            AnnouncementFilter::Inactive => !announcement.is_active,
        }
    }
}

/// What a finished announcement write was, so a toggle never closes the composer.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum AnnouncementWrite {
    Created,
    Toggled,
    Deleted,
}

/// Title + body of the compose dialog.
pub struct ComposeForm {
    pub title: TextEdit,
    pub body: TextEdit,
    pub error: Option<String>,
    pub busy: bool,
}

impl ComposeForm {
    pub fn new() -> Self {
        ComposeForm {
            title: TextEdit::new(""),
            body: TextEdit::new(""),
            error: None,
            busy: false,
        }
    }

    /// Validates the form; returns the trimmed title/body to send.
    pub fn checked(&self) -> Result<(String, String), String> {
        validate_announcement(&self.title.text, &self.body.text)?;
        Ok((
            self.title.text.trim().to_string(),
            self.body.text.trim().to_string(),
        ))
    }
}

/// Announcements data and worker slots.
pub struct AnnouncementsState {
    pub filter: AnnouncementFilter,
    pub list: LoadState<Vec<AdminAnnouncement>>,
    pub list_task: Task<Result<Vec<AdminAnnouncement>, ApiError>>,
    pub compose: Option<ComposeForm>,
    /// Id waiting for the inline delete confirmation.
    pub confirm_delete: Option<String>,
    pub write_task: Task<Result<(AnnouncementWrite, String), String>>,
}

impl Default for AnnouncementsState {
    fn default() -> Self {
        AnnouncementsState {
            filter: AnnouncementFilter::All,
            list: LoadState::Idle,
            list_task: Task::default(),
            compose: None,
            confirm_delete: None,
            write_task: Task::default(),
        }
    }
}

impl AnnouncementsState {
    pub fn set_waker(&self, waker: &Waker) {
        self.list_task.set_waker(waker);
        self.write_task.set_waker(waker);
    }

    pub fn visible(&self) -> Vec<AdminAnnouncement> {
        self.list
            .ready()
            .map(|list| {
                list.iter()
                    .filter(|announcement| self.filter.matches(announcement))
                    .cloned()
                    .collect()
            })
            .unwrap_or_default()
    }
}

impl AppState {
    pub fn open_announcements(&mut self) {
        self.screen = Screen::Announcements;
        self.reload_announcements();
    }

    pub fn reload_announcements(&mut self) {
        self.announcements.list = LoadState::Loading;
        let supabase = Arc::clone(&self.supabase);
        self.announcements
            .list_task
            .submit(move || supabase.list_announcements());
    }

    /// Opens the compose dialog (also the Overview quick action).
    pub fn open_announcement_composer(&mut self) {
        self.announcements.compose = Some(ComposeForm::new());
    }

    pub fn close_announcement_composer(&mut self) {
        self.announcements.compose = None;
    }

    /// Validates and sends a new announcement.
    pub fn submit_announcement(&mut self) {
        let Some(form) = &self.announcements.compose else {
            return;
        };
        if form.busy {
            return;
        }
        let (title, body) = match form.checked() {
            Ok(pair) => pair,
            Err(message) => {
                if let Some(form) = &mut self.announcements.compose {
                    form.error = Some(message);
                }
                return;
            }
        };
        if let Some(form) = &mut self.announcements.compose {
            form.busy = true;
            form.error = None;
        }
        let supabase = Arc::clone(&self.supabase);
        self.announcements.write_task.submit(move || {
            supabase
                .create_announcement(&title, &body)
                .map(|_| {
                    (
                        AnnouncementWrite::Created,
                        "Announcement published to the student bell.".to_string(),
                    )
                })
                .map_err(|error| error.user_message())
        });
    }

    /// Shows or hides an announcement on the student site.
    pub fn toggle_announcement(&mut self, id: &str, active: bool) {
        let supabase = Arc::clone(&self.supabase);
        let id = id.to_string();
        self.announcements.write_task.submit(move || {
            supabase
                .set_announcement_active(&id, active)
                .map(|_| {
                    let message = if active {
                        "Announcement is active.".to_string()
                    } else {
                        "Announcement hidden.".to_string()
                    };
                    (AnnouncementWrite::Toggled, message)
                })
                .map_err(|error| error.user_message())
        });
    }

    /// Inline delete confirmation.
    pub fn ask_delete_announcement(&mut self, id: &str) {
        self.announcements.confirm_delete = Some(id.to_string());
    }

    pub fn keep_announcement(&mut self) {
        self.announcements.confirm_delete = None;
    }

    pub fn submit_delete_announcement(&mut self) {
        let Some(id) = self.announcements.confirm_delete.clone() else {
            return;
        };
        let supabase = Arc::clone(&self.supabase);
        self.announcements.write_task.submit(move || {
            supabase
                .delete_announcement(&id)
                .map(|_| {
                    (
                        AnnouncementWrite::Deleted,
                        "Announcement deleted.".to_string(),
                    )
                })
                .map_err(|error| error.user_message())
        });
    }

    /// Drains announcement work; true when state changed.
    pub fn poll_announcements(&mut self) -> bool {
        let mut changed = false;
        if let Some(result) = self.announcements.list_task.poll() {
            self.announcements.list = LoadState::from_api(result);
            changed = true;
        }
        if let Some(result) = self.announcements.write_task.poll() {
            match result {
                Ok((kind, message)) => {
                    match kind {
                        AnnouncementWrite::Created => self.announcements.compose = None,
                        AnnouncementWrite::Deleted => self.announcements.confirm_delete = None,
                        AnnouncementWrite::Toggled => {}
                    }
                    self.toast = Some(message);
                    self.reload_announcements();
                }
                Err(error) => {
                    if let Some(form) = &mut self.announcements.compose {
                        form.busy = false;
                        form.error = Some(error);
                    } else {
                        self.toast = Some(error);
                    }
                    self.announcements.confirm_delete = None;
                }
            }
            changed = true;
        }
        changed
    }
}

/// The Announcements page body.
pub fn view(state: &AppState) -> El {
    let p = theme::palette();
    let mut filters = row().gap(4.0);
    for filter in AnnouncementFilter::ALL_FILTERS {
        let selected = state.announcements.filter == filter;
        filters = filters.child(
            el().key(format!("ann-filter-{}", filter.label()))
                .role("tab")
                .checked(selected)
                .focusable(true)
                .h(28.0)
                .px(10.0)
                .center()
                .radius(theme::radius::MD)
                .fill(if selected {
                    p.hover
                } else {
                    p.canvas.alpha(0.0)
                })
                .hover(p.hover)
                .on_press(move |s: &mut AppState| s.announcements.filter = filter)
                .child(text(filter.label()).font(type_::LABEL).color(if selected {
                    p.text
                } else {
                    p.muted
                })),
        );
    }
    let mut body = widgets::scroll_body()
        .child(widgets::pending_notice(
            "Active announcements appear in the student site's notification bell.",
        ))
        .child(filters);
    match &state.announcements.list {
        LoadState::Idle | LoadState::Loading => {
            body = body.child(widgets::loading_line("Loading announcements…"));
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
                            .key("announcements-retry")
                            .on_press(|s: &mut AppState| s.reload_announcements()),
                    ),
            );
        }
        LoadState::Ready(_) => {
            let visible = state.announcements.visible();
            if visible.is_empty() {
                body = body.child(widgets::empty_state(
                    "No announcements here",
                    "Compose one to show it in the student bell.",
                ));
            }
            for announcement in &visible {
                body = body.child(announcement_row(state, announcement));
            }
        }
    }
    widgets::page_with_actions(
        "Announcements",
        "Messages shown in the student site's bell",
        Some(
            widgets::primary_button("New announcement")
                .key("announcement-new")
                .on_press(|s: &mut AppState| s.open_announcement_composer()),
        ),
        body,
    )
}

fn announcement_row(state: &AppState, announcement: &AdminAnnouncement) -> El {
    let p = theme::palette();
    let id = announcement.id.clone();
    let active = announcement.is_active;
    let mut actions = row().gap(4.0).child(
        widgets::secondary_button(if active { "Unpublish" } else { "Publish" })
            .key(format!("ann-toggle-{}", announcement.id))
            .on_press(move |s: &mut AppState| s.toggle_announcement(&id, !active)),
    );
    if state.announcements.confirm_delete.as_deref() == Some(announcement.id.as_str()) {
        actions = actions
            .child(widgets::muted("Delete this announcement?"))
            .child(
                widgets::ghost_button("Keep")
                    .key("ann-keep")
                    .on_press(|s: &mut AppState| s.keep_announcement()),
            )
            .child(
                widgets::danger_button("Delete")
                    .key("ann-delete-confirm")
                    .on_press(|s: &mut AppState| s.submit_delete_announcement()),
            );
    } else {
        let id = announcement.id.clone();
        actions = actions.child(
            widgets::danger_button("Delete")
                .key(format!("ann-delete-{}", announcement.id))
                .on_press(move |s: &mut AppState| s.ask_delete_announcement(&id)),
        );
    }
    col()
        .key(format!("announcement-{}", announcement.id))
        .w_full()
        .gap(6.0)
        .padding(12.0)
        .radius(theme::radius::LG)
        .fill(p.panel)
        .border(1.0, p.hairline)
        .child(
            row()
                .w_full()
                .gap(8.0)
                .center_y()
                .child(
                    text(announcement.title.clone())
                        .font(type_::TITLE)
                        .color(p.text)
                        .grow(1.0),
                )
                .child(widgets::pill(
                    if active { "Active" } else { "Inactive" },
                    if active { p.live } else { p.muted },
                ))
                .child(actions),
        )
        .child(widgets::muted(announcement.body.clone()))
        .child(widgets::muted(fmt_ist(&announcement.created_at)))
}

/// The compose dialog, when open.
pub fn overlay(state: &AppState) -> Option<El> {
    let form = state.announcements.compose.as_ref()?;
    let p = theme::palette();
    let mut fields = col()
        .w_full()
        .gap(8.0)
        .child(widgets::label("Title"))
        .child(
            widgets::text_field(&form.title, "ann-title", "Title").on_edit(|s: &mut AppState| {
                &mut s.announcements.compose.as_mut().expect("compose").title
            }),
        )
        .child(widgets::label("Message"))
        .child(
            widgets::text_area(&form.body, "ann-body", "Message", 120.0).on_edit(
                |s: &mut AppState| &mut s.announcements.compose.as_mut().expect("compose").body,
            ),
        );
    if let Some(error) = &form.error {
        fields = fields.child(widgets::error_line(error.clone()));
    }
    let content = col()
        .w(560.0)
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
                    text("New announcement")
                        .font(type_::TITLE)
                        .color(p.text)
                        .grow(1.0),
                )
                .child(
                    widgets::ghost_button("Close")
                        .key("ann-compose-close")
                        .on_press(|s: &mut AppState| s.close_announcement_composer()),
                ),
        )
        .child(fields)
        .child(
            row()
                .w_full()
                .justify_end()
                .gap(8.0)
                .child(
                    widgets::secondary_button("Cancel")
                        .key("ann-compose-cancel")
                        .on_press(|s: &mut AppState| s.close_announcement_composer()),
                )
                .child(
                    widgets::primary_button("Publish")
                        .key("ann-compose-save")
                        .disabled(form.busy)
                        .on_press(|s: &mut AppState| s.submit_announcement()),
                ),
        );
    Some(widgets::dialog(
        |s: &mut AppState| s.close_announcement_composer(),
        content,
    ))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn compose_form_shows_length_error_in_state() {
        let mut form = ComposeForm::new();
        form.title = TextEdit::new("t".repeat(121));
        form.body = TextEdit::new("hello");
        let error = form.checked().unwrap_err();
        assert!(error.contains("120"), "{error}");
        form.title = TextEdit::new("Short title");
        assert_eq!(
            form.checked(),
            Ok(("Short title".to_string(), "hello".to_string()))
        );
    }

    #[test]
    fn filter_matches_active_and_inactive() {
        let active = AdminAnnouncement {
            id: "a".into(),
            is_active: true,
            ..AdminAnnouncement::default()
        };
        let inactive = AdminAnnouncement {
            id: "b".into(),
            is_active: false,
            ..AdminAnnouncement::default()
        };
        assert!(AnnouncementFilter::All.matches(&active));
        assert!(AnnouncementFilter::Active.matches(&active));
        assert!(!AnnouncementFilter::Active.matches(&inactive));
        assert!(AnnouncementFilter::Inactive.matches(&inactive));
    }
}
