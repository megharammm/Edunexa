//! Competitions: the list with tabs and search, the launch/edit form, cancel/restore and the
//! competition detail shell.

use std::sync::Arc;

use rune::tok::type_;
use rune::{El, ScrollSpec, TextEdit, Waker, col, el, row, text};

use crate::api_types::{
    AdminCompetition, AdminQuestion, CompetitionEntry, CompetitionInput, fmt_ist, local_ist_input,
    slugify, validate_competition_input,
};
use crate::app::{AppState, Screen};
use crate::supabase::ApiError;
use crate::theme;
use crate::ui::widgets::{self, LoadState, Task};
use crate::upload::{save_competition_image, validate_image};

/// Filter tabs of the competition list.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum CompTab {
    #[default]
    All,
    Live,
    Upcoming,
    Past,
    Cancelled,
}

impl CompTab {
    pub const ALL_TABS: [CompTab; 5] = [
        CompTab::All,
        CompTab::Live,
        CompTab::Upcoming,
        CompTab::Past,
        CompTab::Cancelled,
    ];

    pub fn label(self) -> &'static str {
        match self {
            CompTab::All => "All",
            CompTab::Live => "Live",
            CompTab::Upcoming => "Upcoming",
            CompTab::Past => "Past",
            CompTab::Cancelled => "Cancelled",
        }
    }

    /// Whether an effective status belongs in this tab (`All` includes cancelled).
    pub fn matches(self, status: &str) -> bool {
        match self {
            CompTab::All => true,
            CompTab::Live => status == "live",
            CompTab::Upcoming => status == "upcoming",
            CompTab::Past => status == "completed",
            CompTab::Cancelled => status == "cancelled",
        }
    }
}

/// Tabs plus a case-insensitive title/description search.
pub fn filter_competitions(
    list: &[AdminCompetition],
    tab: CompTab,
    query: &str,
) -> Vec<AdminCompetition> {
    let query = query.trim().to_lowercase();
    list.iter()
        .filter(|competition| {
            if !tab.matches(&competition.status) {
                return false;
            }
            if query.is_empty() {
                return true;
            }
            competition.title.to_lowercase().contains(&query)
                || competition
                    .description
                    .as_deref()
                    .unwrap_or_default()
                    .to_lowercase()
                    .contains(&query)
        })
        .cloned()
        .collect()
}

/// Tabs inside one competition.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum DetailTab {
    #[default]
    Details,
    Questions,
    Entries,
}

impl DetailTab {
    pub const ALL_TABS: [DetailTab; 3] =
        [DetailTab::Details, DetailTab::Questions, DetailTab::Entries];

    pub fn label(self) -> &'static str {
        match self {
            DetailTab::Details => "Details",
            DetailTab::Questions => "Questions",
            DetailTab::Entries => "Entries",
        }
    }
}

/// The launch/edit dialog form.
pub struct CompetitionForm {
    /// Competition being edited; `None` launches a new one.
    pub editing: Option<String>,
    pub title: TextEdit,
    pub description: TextEdit,
    pub start_at: TextEdit,
    pub end_at: TextEdit,
    pub registration_deadline: TextEdit,
    pub points_available: TextEdit,
    pub prize_inr: TextEdit,
    pub entry_fee_inr: TextEdit,
    pub image_url: TextEdit,
    /// Validated bytes picked from disk (extension, bytes).
    pub picked_image: Option<(String, Vec<u8>)>,
    /// "Picked file.png" line.
    pub image_note: Option<String>,
    pub error: Option<String>,
    pub busy: bool,
}

impl CompetitionForm {
    pub fn new() -> Self {
        CompetitionForm {
            editing: None,
            title: TextEdit::new(""),
            description: TextEdit::new(""),
            start_at: TextEdit::new(""),
            end_at: TextEdit::new(""),
            registration_deadline: TextEdit::new(""),
            points_available: TextEdit::new("0"),
            prize_inr: TextEdit::new("0"),
            entry_fee_inr: TextEdit::new("0"),
            image_url: TextEdit::new(""),
            picked_image: None,
            image_note: None,
            error: None,
            busy: false,
        }
    }

    /// Prefills every field from an existing competition.
    pub fn from_competition(competition: &AdminCompetition) -> Self {
        let date =
            |value: &Option<String>| value.as_deref().map(local_ist_input).unwrap_or_default();
        CompetitionForm {
            editing: Some(competition.id.clone()),
            title: TextEdit::new(&competition.title),
            description: TextEdit::new(competition.description.clone().unwrap_or_default()),
            start_at: TextEdit::new(date(&competition.start_at)),
            end_at: TextEdit::new(date(&competition.end_at)),
            registration_deadline: TextEdit::new(date(&competition.registration_deadline)),
            points_available: TextEdit::new(competition.points_available.to_string()),
            prize_inr: TextEdit::new(competition.prize_inr.to_string()),
            entry_fee_inr: TextEdit::new(competition.entry_fee_inr.to_string()),
            image_url: TextEdit::new(competition.image_url.clone().unwrap_or_default()),
            picked_image: None,
            image_note: None,
            error: None,
            busy: false,
        }
    }

    /// Builds and validates the input the RPC sends.
    pub fn input(&self) -> Result<CompetitionInput, String> {
        let input = CompetitionInput {
            title: self.title.text.clone(),
            description: self.description.text.clone(),
            start_at: self.start_at.text.clone(),
            end_at: self.end_at.text.clone(),
            registration_deadline: self.registration_deadline.text.clone(),
            points_available: whole_number(&self.points_available, "Points")?,
            prize_inr: whole_number(&self.prize_inr, "Prize")?,
            entry_fee_inr: whole_number(&self.entry_fee_inr, "Entry fee")?,
            image_url: self.image_url.text.trim().to_string(),
        };
        validate_competition_input(&input)?;
        Ok(input)
    }
}

fn whole_number(edit: &TextEdit, name: &str) -> Result<i64, String> {
    let text = edit.text.trim();
    if text.is_empty() {
        return Ok(0);
    }
    text.parse::<i64>()
        .map_err(|_| format!("{name} must be a whole number."))
}

/// What a confirmation dialog will do.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ConfirmAction {
    SetCancelled {
        id: String,
        title: String,
        cancelled: bool,
    },
    DeleteQuestion {
        id: String,
        text: String,
    },
}

impl ConfirmAction {
    pub fn message(&self) -> String {
        match self {
            ConfirmAction::SetCancelled {
                title, cancelled, ..
            } => {
                if *cancelled {
                    format!(
                        "Cancel \"{title}\"? Students can no longer register or take it. You can restore it later."
                    )
                } else {
                    format!("Restore \"{title}\"? It becomes visible to students again.")
                }
            }
            ConfirmAction::DeleteQuestion { text, .. } => format!(
                "Delete question \"{}\"? This cannot be undone.",
                shorten(text, 80)
            ),
        }
    }

    pub fn confirm_label(&self) -> &'static str {
        match self {
            ConfirmAction::SetCancelled {
                cancelled: true, ..
            } => "Cancel competition",
            ConfirmAction::SetCancelled {
                cancelled: false, ..
            } => "Restore competition",
            ConfirmAction::DeleteQuestion { .. } => "Delete question",
        }
    }
}

/// The open competition detail page.
pub struct CompetitionDetail {
    pub id: String,
    pub title: String,
    pub status: String,
    pub tab: DetailTab,
    pub questions: LoadState<Vec<AdminQuestion>>,
    pub questions_task: Task<Result<Vec<AdminQuestion>, ApiError>>,
    pub entries: LoadState<Vec<CompetitionEntry>>,
    pub entries_task: Task<Result<Vec<CompetitionEntry>, ApiError>>,
    pub question_form: Option<crate::screens::questions::QuestionForm>,
    pub question_write_task: Task<Result<String, String>>,
    /// The last loaded row, kept while the list reloads so Details never flashes empty.
    pub competition: Option<AdminCompetition>,
}

impl CompetitionDetail {
    pub fn set_waker(&self, waker: &Waker) {
        self.questions_task.set_waker(waker);
        self.entries_task.set_waker(waker);
        self.question_write_task.set_waker(waker);
    }
}

/// Competitions data and worker slots.
pub struct CompetitionsState {
    pub tab: CompTab,
    pub search: TextEdit,
    pub list: LoadState<Vec<AdminCompetition>>,
    pub list_task: Task<Result<Vec<AdminCompetition>, ApiError>>,
    pub form: Option<CompetitionForm>,
    pub image_task: Task<Result<(String, Vec<u8>, String), String>>,
    pub write_task: Task<Result<String, String>>,
    pub confirm: Option<ConfirmAction>,
    pub confirm_task: Task<Result<String, String>>,
    /// A confirmed action is running; blocks a second press.
    pub confirm_busy: bool,
    pub detail: Option<CompetitionDetail>,
}

impl Default for CompetitionsState {
    fn default() -> Self {
        CompetitionsState {
            tab: CompTab::All,
            search: TextEdit::new(""),
            list: LoadState::Idle,
            list_task: Task::default(),
            form: None,
            image_task: Task::default(),
            write_task: Task::default(),
            confirm: None,
            confirm_task: Task::default(),
            confirm_busy: false,
            detail: None,
        }
    }
}

impl CompetitionsState {
    pub fn set_waker(&self, waker: &Waker) {
        self.list_task.set_waker(waker);
        self.image_task.set_waker(waker);
        self.write_task.set_waker(waker);
        self.confirm_task.set_waker(waker);
    }

    /// Rows matching the current tab and search.
    pub fn visible(&self) -> Vec<AdminCompetition> {
        let list = self.list.ready().map(Vec::as_slice).unwrap_or(&[]);
        filter_competitions(list, self.tab, &self.search.text)
    }

    /// One competition from the loaded list.
    pub fn competition(&self, id: &str) -> Option<AdminCompetition> {
        self.list
            .ready()
            .and_then(|list| list.iter().find(|competition| competition.id == id))
            .cloned()
    }
}

impl AppState {
    /// Shows Competitions and reloads the list.
    pub fn open_competitions(&mut self) {
        self.screen = Screen::Competitions;
        self.competitions.detail = None;
        self.reload_competitions();
    }

    /// Asks the backend for the competition list again.
    pub fn reload_competitions(&mut self) {
        self.competitions.list = LoadState::Loading;
        let supabase = Arc::clone(&self.supabase);
        self.competitions
            .list_task
            .submit(move || supabase.list_competitions());
    }

    /// Opens the launch dialog.
    pub fn open_launch_form(&mut self) {
        self.competitions.form = Some(CompetitionForm::new());
    }

    /// Opens the edit dialog for the competition shown in the detail page.
    pub fn open_edit_form(&mut self) {
        let competition = self
            .competitions
            .detail
            .as_ref()
            .and_then(|detail| self.competitions.competition(&detail.id));
        if let Some(competition) = competition {
            self.competitions.form = Some(CompetitionForm::from_competition(&competition));
        }
    }

    pub fn close_competition_form(&mut self) {
        self.competitions.form = None;
    }

    /// Saves the form: writes the picked image, then calls create/update.
    pub fn submit_competition_form(&mut self) {
        let Some(form) = &self.competitions.form else {
            return;
        };
        if form.busy {
            return;
        }
        let input = match form.input() {
            Ok(input) => input,
            Err(message) => {
                if let Some(form) = &mut self.competitions.form {
                    form.error = Some(message);
                }
                return;
            }
        };
        let Some(form) = &mut self.competitions.form else {
            return;
        };
        form.busy = true;
        form.error = None;
        let editing = form.editing.clone();
        let picked = form.picked_image.clone();
        let dir = std::path::PathBuf::from(self.config.static_assets_dir.clone());
        let supabase = Arc::clone(&self.supabase);
        let slug = slugify(&input.title);
        self.competitions.write_task.submit(move || {
            let mut input = input;
            let mut saved: Option<std::path::PathBuf> = None;
            if let Some((extension, bytes)) = picked {
                let url = save_competition_image(&dir, &bytes, &extension)?;
                saved = Some(dir.join(url.rsplit('/').next().unwrap_or_default()));
                input.image_url = url;
            }
            let result = match &editing {
                Some(id) => supabase
                    .update_competition(id, &input)
                    .map(|_| "Competition updated.".to_string()),
                None => supabase
                    .create_competition(&input, &slug)
                    .map(|_| "Competition launched.".to_string()),
            };
            if result.is_err() {
                if let Some(path) = saved {
                    let _ = std::fs::remove_file(path);
                }
            }
            result.map_err(|error| error.user_message())
        });
    }

    /// Picks a competition image with the OS file dialog on a worker thread.
    pub fn pick_competition_image(&mut self) {
        self.competitions.image_task.submit(|| {
            let path = rfd::FileDialog::new()
                .add_filter("Images", &["png", "jpg", "jpeg", "webp"])
                .pick_file()
                .ok_or_else(|| "No image chosen.".to_string())?;
            let bytes = std::fs::read(&path)
                .map_err(|error| format!("Could not read {}: {error}", path.display()))?;
            let (extension, _mime) = validate_image(&path, &bytes)?;
            let name = path
                .file_name()
                .map(|name| name.to_string_lossy().into_owned())
                .unwrap_or_default();
            Ok((extension, bytes, name))
        });
    }

    /// Opens the cancel/restore confirmation.
    pub fn ask_set_cancelled(&mut self, id: &str, title: &str, cancelled: bool) {
        self.competitions.confirm = Some(ConfirmAction::SetCancelled {
            id: id.to_string(),
            title: title.to_string(),
            cancelled,
        });
    }

    pub fn close_confirm(&mut self) {
        self.competitions.confirm = None;
    }

    /// Runs the confirmed action.
    pub fn submit_confirm(&mut self) {
        let Some(action) = self.competitions.confirm.clone() else {
            return;
        };
        if self.competitions.confirm_busy {
            return;
        }
        self.competitions.confirm_busy = true;
        let supabase = Arc::clone(&self.supabase);
        self.competitions.confirm_task.submit(move || match action {
            ConfirmAction::DeleteQuestion { id, .. } => supabase
                .delete_question(&id)
                .map(|_| "Question deleted.".to_string())
                .map_err(|error| error.user_message()),
            ConfirmAction::SetCancelled { id, cancelled, .. } => supabase
                .set_competition_cancelled(&id, cancelled)
                .map(|_| {
                    if cancelled {
                        "Competition cancelled.".to_string()
                    } else {
                        "Competition restored.".to_string()
                    }
                })
                .map_err(|error| error.user_message()),
        });
    }

    /// Opens one competition's detail page.
    pub fn open_competition_detail(&mut self, id: &str) {
        let competition = self.competitions.competition(id);
        let (title, status) = competition
            .as_ref()
            .map(|competition| (competition.title.clone(), competition.status.clone()))
            .unwrap_or_else(|| (id.to_string(), String::new()));
        let detail = CompetitionDetail {
            id: id.to_string(),
            title,
            status,
            tab: DetailTab::Details,
            questions: LoadState::Idle,
            questions_task: Task::default(),
            entries: LoadState::Idle,
            entries_task: Task::default(),
            question_form: None,
            question_write_task: Task::default(),
            competition,
        };
        // Tasks created after setup need the waker too.
        if let Some(waker) = &self.waker {
            detail.set_waker(waker);
        }
        self.competitions.detail = Some(detail);
    }

    pub fn close_competition_detail(&mut self) {
        self.competitions.detail = None;
    }

    pub fn set_detail_tab(&mut self, tab: DetailTab) {
        let mut load_questions = false;
        let mut load_entries = false;
        if let Some(detail) = &mut self.competitions.detail {
            detail.tab = tab;
            match tab {
                DetailTab::Questions if matches!(detail.questions, LoadState::Idle) => {
                    load_questions = true
                }
                DetailTab::Entries if matches!(detail.entries, LoadState::Idle) => {
                    load_entries = true
                }
                _ => {}
            }
        }
        if load_questions {
            self.reload_questions();
        }
        if load_entries {
            self.reload_entries();
        }
    }

    /// Drains finished competition work; true when state changed.
    pub fn poll_competitions(&mut self) -> bool {
        let mut changed = false;
        if let Some(result) = self.competitions.list_task.poll() {
            self.competitions.list = LoadState::from_api(result);
            let fresh = self
                .competitions
                .detail
                .as_ref()
                .and_then(|detail| self.competitions.competition(&detail.id));
            if let (Some(detail), Some(fresh)) = (self.competitions.detail.as_mut(), fresh) {
                detail.title = fresh.title.clone();
                detail.status = fresh.status.clone();
                detail.competition = Some(fresh);
            }
            changed = true;
        }
        if let Some(result) = self.competitions.image_task.poll() {
            if let Some(form) = &mut self.competitions.form {
                match result {
                    Ok((extension, bytes, name)) => {
                        form.picked_image = Some((extension, bytes));
                        form.image_note = Some(format!("Picked {name}"));
                        form.error = None;
                    }
                    Err(error) if error == "No image chosen." => {}
                    Err(error) => form.error = Some(error),
                }
            }
            changed = true;
        }
        if let Some(result) = self.competitions.write_task.poll() {
            match result {
                Ok(message) => {
                    self.competitions.form = None;
                    self.toast = Some(message);
                    self.reload_competitions();
                    self.reload_overview();
                }
                Err(error) => {
                    if let Some(form) = &mut self.competitions.form {
                        form.busy = false;
                        form.error = Some(error);
                    }
                }
            }
            changed = true;
        }
        if let Some(result) = self.competitions.confirm_task.poll() {
            self.competitions.confirm_busy = false;
            match result {
                Ok(message) => {
                    self.competitions.confirm = None;
                    self.toast = Some(message);
                    self.reload_competitions();
                    self.reload_overview();
                    if self.competitions.detail.is_some() {
                        self.reload_questions();
                    }
                }
                Err(error) => {
                    self.competitions.confirm = None;
                    self.toast = Some(error);
                }
            }
            changed = true;
        }
        changed |= self.poll_question_tasks();
        changed
    }

    /// Drains question/entry loads and question writes of the open detail.
    fn poll_question_tasks(&mut self) -> bool {
        let mut changed = false;
        let mut reload_questions = false;
        let mut toast = None;
        if let Some(detail) = &mut self.competitions.detail {
            if let Some(result) = detail.questions_task.poll() {
                detail.questions = LoadState::from_api(result);
                changed = true;
            }
            if let Some(result) = detail.entries_task.poll() {
                detail.entries = LoadState::from_api(result);
                changed = true;
            }
            if let Some(result) = detail.question_write_task.poll() {
                match result {
                    Ok(message) => {
                        detail.question_form = None;
                        reload_questions = true;
                        toast = Some(message);
                    }
                    Err(error) => {
                        if let Some(form) = &mut detail.question_form {
                            form.busy = false;
                            form.error = Some(error);
                        }
                    }
                }
                changed = true;
            }
        }
        if let Some(message) = toast {
            self.toast = Some(message);
        }
        if reload_questions {
            self.reload_questions();
            self.reload_competitions();
        }
        changed
    }
}

fn shorten(text: &str, limit: usize) -> String {
    if text.chars().count() <= limit {
        return text.to_string();
    }
    let mut out: String = text.chars().take(limit.saturating_sub(1)).collect();
    out.push('…');
    out
}

/// The Competitions page (list or detail).
pub fn view(state: &AppState) -> El {
    match &state.competitions.detail {
        Some(detail) => detail_view(state, detail),
        None => list_view(state),
    }
}

/// The open dialog, painted over the whole window.
pub fn overlay(state: &AppState) -> Option<El> {
    if let Some(dialog) = crate::screens::questions::overlay(state) {
        return Some(dialog);
    }
    if let Some(form) = &state.competitions.form {
        return Some(form_dialog(form));
    }
    if let Some(confirm) = &state.competitions.confirm {
        return Some(confirm_dialog(confirm, state.competitions.confirm_busy));
    }
    None
}

fn list_view(state: &AppState) -> El {
    let p = theme::palette();
    let mut body = widgets::scroll_body();
    body = body.child(
        row()
            .w_full()
            .gap(8.0)
            .center_y()
            .child(tabs_row(state))
            .child(el().grow(1.0))
            .child(
                widgets::text_field(
                    &state.competitions.search,
                    "comp-search",
                    "Search competitions",
                )
                .w(280.0)
                .on_edit(|s: &mut AppState| &mut s.competitions.search),
            ),
    );
    match &state.competitions.list {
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
                            .key("competitions-retry")
                            .on_press(|s: &mut AppState| s.reload_competitions()),
                    ),
            );
        }
        LoadState::Ready(_) => {
            let visible = state.competitions.visible();
            if visible.is_empty() {
                body = body.child(widgets::empty_state(
                    "No competitions match",
                    "Change the tab or the search.",
                ));
            }
            for competition in &visible {
                body = body.child(competition_row(competition));
            }
        }
    }
    let _ = p;
    widgets::page_with_actions(
        "Competitions",
        "All competitions, including cancelled",
        Some(
            widgets::primary_button("Launch competition")
                .key("competitions-launch")
                .on_press(|s: &mut AppState| s.open_launch_form()),
        ),
        body,
    )
}

fn tabs_row(state: &AppState) -> El {
    let p = theme::palette();
    let mut tabs = row().gap(4.0);
    for tab in CompTab::ALL_TABS {
        let selected = state.competitions.tab == tab;
        tabs = tabs.child(
            el().key(format!("comp-tab-{}", tab.label()))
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
                .on_press(move |s: &mut AppState| s.competitions.tab = tab)
                .child(text(tab.label()).font(type_::LABEL).color(if selected {
                    p.text
                } else {
                    p.muted
                })),
        );
    }
    tabs
}

fn meta(label: &str, value: impl Into<String>) -> El {
    let p = theme::palette();
    col()
        .gap(1.0)
        .w(70.0)
        .child(text(label.to_string()).font(type_::LABEL).color(p.muted))
        .child(text(value.into()).font(type_::TITLE).color(p.text))
}

fn competition_row(competition: &AdminCompetition) -> El {
    let p = theme::palette();
    let dates = match (&competition.start_at, &competition.end_at) {
        (Some(start), Some(end)) => format!("{}  →  {}", fmt_ist(start), fmt_ist(end)),
        (Some(start), None) => fmt_ist(start),
        _ => "Dates not set".to_string(),
    };
    let id = competition.id.clone();
    col()
        .key(format!("competition-{}", competition.id))
        .role("button")
        .focusable(true)
        .w_full()
        .gap(4.0)
        .padding(12.0)
        .radius(theme::radius::LG)
        .fill(p.panel)
        .border(1.0, p.hairline)
        .hover(p.hover)
        .press(p.press)
        .on_press(move |s: &mut AppState| s.open_competition_detail(&id))
        .child(
            row()
                .w_full()
                .gap(8.0)
                .center_y()
                .child(
                    text(competition.title.clone())
                        .font(type_::TITLE)
                        .color(p.text)
                        .grow(1.0)
                        .wrap(),
                )
                .child(widgets::status_pill(&competition.status)),
        )
        .child(
            text(dates)
                .font(type_::LABEL)
                .color(p.muted)
                .w_full()
                .wrap(),
        )
        .child(
            row()
                .w_full()
                .gap(10.0)
                .child(meta("Points", competition.points_available.to_string()))
                .child(meta("Prize", format!("₹{}", competition.prize_inr)))
                .child(meta("Fee", format!("₹{}", competition.entry_fee_inr)))
                .child(meta("Questions", competition.question_count.to_string()))
                .child(meta("Registered", competition.registered_count.to_string()))
                .child(meta("Attempts", competition.attempt_count.to_string())),
        )
}

fn detail_view(state: &AppState, detail: &CompetitionDetail) -> El {
    let p = theme::palette();
    let competition = detail.competition.clone();
    let cancelled = detail.status == "cancelled";
    let id = detail.id.clone();
    let title = detail.title.clone();
    let mut actions = row()
        .gap(8.0)
        .child(
            widgets::ghost_button("← Back")
                .key("detail-back")
                .on_press(|s: &mut AppState| s.close_competition_detail()),
        )
        .child(
            widgets::secondary_button("Edit")
                .key("detail-edit")
                .on_press(|s: &mut AppState| s.open_edit_form()),
        );
    actions = actions.child(if cancelled {
        widgets::secondary_button("Restore")
            .key("detail-restore")
            .on_press(move |s: &mut AppState| s.ask_set_cancelled(&id, &title, false))
    } else {
        widgets::danger_button("Cancel competition")
            .key("detail-cancel")
            .on_press(move |s: &mut AppState| s.ask_set_cancelled(&id, &title, true))
    });
    let mut tabs = row().gap(4.0);
    for tab in DetailTab::ALL_TABS {
        let selected = detail.tab == tab;
        tabs = tabs.child(
            el().key(format!("detail-tab-{}", tab.label()))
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
                .on_press(move |s: &mut AppState| s.set_detail_tab(tab))
                .child(text(tab.label()).font(type_::LABEL).color(if selected {
                    p.text
                } else {
                    p.muted
                })),
        );
    }
    let content = match detail.tab {
        DetailTab::Details => match &competition {
            Some(competition) => details_tab(competition),
            None => widgets::empty_state("Competition not in the list", "Go back and reopen it."),
        },
        DetailTab::Questions => crate::screens::questions::view(state, detail),
        DetailTab::Entries => crate::screens::entries::view(state, detail),
    };
    let body = col()
        .w_full()
        .grow(1.0)
        .min_h(0.0)
        .gap(14.0)
        .child(
            row()
                .w_full()
                .center_y()
                .gap(8.0)
                .child(tabs)
                .child(el().grow(1.0))
                .child(widgets::status_pill(&detail.status)),
        )
        .child(
            col()
                .w_full()
                .grow(1.0)
                .min_h(0.0)
                .scroll(ScrollSpec::default())
                .child(content),
        );
    widgets::page_with_actions(&detail.title, "Competition detail", Some(actions), body)
}

fn details_tab(competition: &AdminCompetition) -> El {
    let p = theme::palette();
    let schedule = widgets::card()
        .child(widgets::title("Schedule"))
        .child(kv(
            "Starts",
            competition
                .start_at
                .as_deref()
                .map(fmt_ist)
                .unwrap_or_else(|| "Not set".into()),
        ))
        .child(kv(
            "Ends",
            competition
                .end_at
                .as_deref()
                .map(fmt_ist)
                .unwrap_or_else(|| "Not set".into()),
        ))
        .child(kv(
            "Registration deadline",
            competition
                .registration_deadline
                .as_deref()
                .map(fmt_ist)
                .unwrap_or_else(|| "Not set".into()),
        ));
    let pricing = widgets::card()
        .child(widgets::title("Pricing and points"))
        .child(kv(
            "Points available",
            competition.points_available.to_string(),
        ))
        .child(kv("Prize", format!("₹{}", competition.prize_inr)))
        .child(kv("Entry fee", format!("₹{}", competition.entry_fee_inr)));
    let stats = widgets::card()
        .child(widgets::title("Activity"))
        .child(kv("Registered", competition.registered_count.to_string()))
        .child(kv("Attempts", competition.attempt_count.to_string()))
        .child(kv("Questions", competition.question_count.to_string()));
    let image = widgets::card()
        .child(widgets::title("Image"))
        .child(widgets::muted(
            competition
                .image_url
                .clone()
                .unwrap_or_else(|| "No image.".into()),
        ));
    let description = widgets::card()
        .child(widgets::title("Description"))
        .child(widgets::body(
            competition
                .description
                .clone()
                .unwrap_or_else(|| "No description.".into()),
        ));
    let _ = p;
    col()
        .w_full()
        .gap(12.0)
        .child(
            row()
                .w_full()
                .gap(12.0)
                .child(schedule.grow(1.0))
                .child(pricing.grow(1.0))
                .child(stats.grow(1.0)),
        )
        .child(description)
        .child(image)
}

fn kv(label: &str, value: String) -> El {
    let p = theme::palette();
    row()
        .w_full()
        .gap(12.0)
        .justify_between()
        .child(text(label.to_string()).font(type_::LABEL).color(p.muted))
        .child(text(value).font(type_::LABEL).color(p.text))
}

fn form_dialog(form: &CompetitionForm) -> El {
    let p = theme::palette();
    let editing = form.editing.is_some();
    let mut fields = col()
        .w_full()
        .grow(1.0)
        .min_h(0.0)
        .scroll(ScrollSpec::default())
        .gap(8.0)
        .child(widgets::label("Title"))
        .child(form_text(&form.title, "comp-title", "Title", |s| {
            &mut s.competitions.form.as_mut().expect("form is open").title
        }))
        .child(widgets::label("Description"))
        .child(form_area(&form.description, "comp-description", "Description", 68.0, |s| {
            &mut s.competitions.form.as_mut().expect("form is open").description
        }))
        .child(
            row()
                .w_full()
                .gap(10.0)
                .child(date_field("Starts (IST)", &form.start_at, "comp-start", |s| {
                    &mut s.competitions.form.as_mut().expect("form is open").start_at
                }))
                .child(date_field("Ends (IST)", &form.end_at, "comp-end", |s| {
                    &mut s.competitions.form.as_mut().expect("form is open").end_at
                }))
                .child(date_field(
                    "Registration deadline (IST)",
                    &form.registration_deadline,
                    "comp-deadline",
                    |s| &mut s.competitions.form.as_mut().expect("form is open").registration_deadline,
                )),
        )
        .child(
            row()
                .w_full()
                .gap(10.0)
                .child(number_field("Points", &form.points_available, "comp-points", |s| {
                    &mut s.competitions.form.as_mut().expect("form is open").points_available
                }))
                .child(number_field("Prize (₹)", &form.prize_inr, "comp-prize", |s| {
                    &mut s.competitions.form.as_mut().expect("form is open").prize_inr
                }))
                .child(number_field("Entry fee (₹)", &form.entry_fee_inr, "comp-fee", |s| {
                    &mut s.competitions.form.as_mut().expect("form is open").entry_fee_inr
                })),
        )
        .child(widgets::label("Image (optional)"))
        .child(
            row()
                .w_full()
                .gap(8.0)
                .center_y()
                .child(
                    widgets::text_field(&form.image_url, "comp-image-url", "Image URL")
                        .grow(1.0)
                        .on_edit(|s: &mut AppState| &mut s.competitions.form.as_mut().expect("form is open").image_url),
                )
                .child(
                    widgets::secondary_button("Choose file…")
                        .key("comp-image-pick")
                        .on_press(|s: &mut AppState| s.pick_competition_image()),
                ),
        )
        .child(match &form.image_note {
            Some(note) => widgets::info_line(note.clone()),
            None => widgets::muted(
                "PNG, JPEG or WebP up to 2 MB. A picked file is saved into the competition images folder.",
            ),
        });
    if let Some(error) = &form.error {
        fields = fields.child(widgets::error_line(error.clone()));
    }
    let save_label = if editing {
        "Save changes"
    } else {
        "Launch competition"
    };
    let content = col()
        .w(640.0)
        .h(640.0)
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
                        "Edit competition"
                    } else {
                        "Launch competition"
                    })
                    .font(type_::TITLE)
                    .color(p.text)
                    .grow(1.0),
                )
                .child(
                    widgets::ghost_button("Close")
                        .key("form-close")
                        .on_press(|s: &mut AppState| s.close_competition_form()),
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
                        .key("form-cancel")
                        .on_press(|s: &mut AppState| s.close_competition_form()),
                )
                .child(
                    widgets::primary_button(save_label)
                        .key("form-save")
                        .disabled(form.busy)
                        .on_press(|s: &mut AppState| s.submit_competition_form()),
                ),
        );
    widgets::dialog(|s: &mut AppState| s.close_competition_form(), content)
}

fn form_text(
    edit: &TextEdit,
    key: &str,
    label: &str,
    get: fn(&mut AppState) -> &mut TextEdit,
) -> El {
    widgets::text_field(edit, key, label).on_edit(get)
}

fn form_area(
    edit: &TextEdit,
    key: &str,
    label: &str,
    height: f32,
    get: fn(&mut AppState) -> &mut TextEdit,
) -> El {
    widgets::text_area(edit, key, label, height).on_edit(get)
}

fn date_field(
    label: &str,
    edit: &TextEdit,
    key: &str,
    get: fn(&mut AppState) -> &mut TextEdit,
) -> El {
    col()
        .grow(1.0)
        .min_w(0.0)
        .gap(4.0)
        .child(widgets::label(label))
        .child(form_text(edit, key, label, get))
}

fn number_field(
    label: &str,
    edit: &TextEdit,
    key: &str,
    get: fn(&mut AppState) -> &mut TextEdit,
) -> El {
    col()
        .grow(1.0)
        .min_w(0.0)
        .gap(4.0)
        .child(widgets::label(label))
        .child(form_text(edit, key, label, get))
}

fn confirm_dialog(action: &ConfirmAction, confirm_busy: bool) -> El {
    let p = theme::palette();
    let content = col()
        .w(460.0)
        .gap(12.0)
        .padding(20.0)
        .radius(theme::radius::LG)
        .fill(p.panel)
        .border(1.0, p.hairline)
        .child(widgets::title("Please confirm"))
        .child(widgets::body(action.message()))
        .child(
            row()
                .w_full()
                .justify_end()
                .gap(8.0)
                .child(
                    widgets::secondary_button("Keep")
                        .key("confirm-keep")
                        .on_press(|s: &mut AppState| s.close_confirm()),
                )
                .child(
                    widgets::danger_button(action.confirm_label())
                        .key("confirm-ok")
                        .disabled(confirm_busy)
                        .on_press(|s: &mut AppState| s.submit_confirm()),
                ),
        );
    widgets::dialog(|s: &mut AppState| s.close_confirm(), content)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn competition(id: &str, title: &str, status: &str) -> AdminCompetition {
        AdminCompetition {
            id: id.into(),
            title: title.into(),
            description: Some("Logic puzzles".into()),
            status: status.into(),
            ..AdminCompetition::default()
        }
    }

    fn list() -> Vec<AdminCompetition> {
        vec![
            competition("1", "Weekly Sprint", "live"),
            competition("2", "Python Basics", "upcoming"),
            competition("3", "Old Round", "completed"),
            competition("4", "Rainy Day", "cancelled"),
        ]
    }

    #[test]
    fn filter_competitions_by_tab_and_query() {
        assert_eq!(filter_competitions(&list(), CompTab::All, "").len(), 4);
        assert_eq!(filter_competitions(&list(), CompTab::Live, "").len(), 1);
        assert_eq!(filter_competitions(&list(), CompTab::Past, "").len(), 1);
        assert_eq!(
            filter_competitions(&list(), CompTab::Cancelled, "").len(),
            1
        );
        let found = filter_competitions(&list(), CompTab::All, "WEEKLY");
        assert_eq!(found.len(), 1);
        assert_eq!(found[0].id, "1");
        let found = filter_competitions(&list(), CompTab::Upcoming, "python");
        assert_eq!(found.len(), 1);
        assert_eq!(found[0].id, "2");
        assert!(filter_competitions(&list(), CompTab::Live, "python").is_empty());
        // The description is searched too.
        assert_eq!(filter_competitions(&list(), CompTab::All, "logic").len(), 4);
    }

    #[test]
    fn form_input_validates_and_parses_numbers() {
        let mut form = CompetitionForm::new();
        form.title = TextEdit::new("Weekly");
        form.start_at = TextEdit::new("2026-12-20T10:00");
        form.end_at = TextEdit::new("2026-12-20T12:00");
        form.registration_deadline = TextEdit::new("2026-12-20T09:00");
        form.points_available = TextEdit::new("100");
        form.prize_inr = TextEdit::new("500");
        let input = form.input().unwrap();
        assert_eq!(input.points_available, 100);
        assert_eq!(input.prize_inr, 500);
        form.points_available = TextEdit::new("ten");
        assert!(form.input().unwrap_err().contains("whole number"));
        form.points_available = TextEdit::new("10");
        form.end_at = TextEdit::new("2026-12-20T09:00");
        assert!(form.input().is_err());
    }

    #[test]
    fn form_from_competition_prefills_ist_dates() {
        let competition = AdminCompetition {
            id: "1".into(),
            title: "Weekly".into(),
            start_at: Some("2026-12-20T10:00:00+05:30".into()),
            end_at: Some("2026-12-20T12:00:00+05:30".into()),
            registration_deadline: Some("2026-12-20T09:00:00+05:30".into()),
            points_available: 100,
            ..AdminCompetition::default()
        };
        let form = CompetitionForm::from_competition(&competition);
        assert_eq!(form.editing.as_deref(), Some("1"));
        assert_eq!(form.start_at.text, "2026-12-20T10:00");
        assert_eq!(form.points_available.text, "100");
    }
}
