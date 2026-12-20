//! Settings screen: folders, OpenCode service status and the session.

use rune::{El, TextEdit, row};

use crate::app::AppState;
use crate::auth::SUPABASE_URL;
use crate::config::Config;
use crate::ui::widgets::{self, LoadState, Task};

/// State of the Settings screen.
pub struct SettingsState {
    /// Editable copy of `Config::static_assets_dir`.
    pub static_assets_dir: TextEdit,
    /// Editable copy of `Config::opencode_dir`.
    pub opencode_dir: TextEdit,
    /// "Saved." confirmation.
    pub notice: Option<String>,
    /// Save or service error.
    pub error: Option<String>,
    /// OpenCode service status line.
    pub service: LoadState<String>,
    /// Worker slot for the service check.
    pub task: Task<Result<String, String>>,
}

impl Default for SettingsState {
    fn default() -> Self {
        SettingsState {
            static_assets_dir: TextEdit::new(""),
            opencode_dir: TextEdit::new(""),
            notice: None,
            error: None,
            service: LoadState::Idle,
            task: Task::default(),
        }
    }
}

/// The Settings page body.
pub fn view(state: &AppState) -> El {
    let account = widgets::card()
        .child(widgets::title("Account"))
        .child(widgets::muted(if state.admin_email.is_empty() {
            "Not signed in.".to_string()
        } else {
            format!("Signed in as {}", state.admin_email)
        }))
        .child(widgets::muted(format!("Supabase project: {SUPABASE_URL}")))
        .child(widgets::muted(format!(
            "EduNexa Admin v{}",
            env!("CARGO_PKG_VERSION")
        )));
    let folders = widgets::card()
        .child(widgets::title("Folders"))
        .child(widgets::label("Competition images folder"))
        .child(
            widgets::text_field(
                &state.settings.static_assets_dir,
                "static-assets-dir",
                "Competition images folder",
            )
            .on_edit(|s: &mut AppState| &mut s.settings.static_assets_dir),
        )
        .child(widgets::label("OpenCode project directory"))
        .child(
            widgets::text_field(
                &state.settings.opencode_dir,
                "opencode-dir",
                "OpenCode project directory",
            )
            .on_edit(|s: &mut AppState| &mut s.settings.opencode_dir),
        )
        .child(
            row()
                .w_full()
                .gap(8.0)
                .center_y()
                .child(
                    widgets::primary_button("Save")
                        .key("save-settings")
                        .on_press(|s: &mut AppState| s.save_settings()),
                )
                .child(
                    widgets::ghost_button("Reset to defaults")
                        .key("reset-settings")
                        .on_press(|s: &mut AppState| {
                            s.settings.static_assets_dir =
                                TextEdit::new(Config::default().static_assets_dir);
                            s.settings.opencode_dir = TextEdit::new(Config::default().opencode_dir);
                        }),
                ),
        );
    let service_status = match &state.settings.service {
        LoadState::Idle => widgets::muted("Not checked yet."),
        LoadState::Loading => widgets::loading_line("Checking the OpenCode service…"),
        LoadState::Ready(text) => widgets::info_line(text.clone()),
        LoadState::Error(error) => widgets::error_line(error.clone()),
        LoadState::BackendPending(message) => widgets::info_line(message.clone()),
    };
    let opencode = widgets::card()
        .child(widgets::title("OpenCode service"))
        .child(widgets::muted(
            "The chat screen connects to the local OpenCode service.",
        ))
        .child(service_status)
        .child(
            row().w_full().child(
                widgets::secondary_button("Check again")
                    .key("check-opencode")
                    .on_press(|s: &mut AppState| s.check_opencode_service()),
            ),
        );
    let session = widgets::card()
        .child(widgets::title("Session"))
        .child(widgets::muted(
            "Signing out forgets the saved refresh token on this computer.",
        ))
        .child(
            row().w_full().child(
                widgets::danger_button("Sign out")
                    .key("settings-sign-out")
                    .on_press(|s: &mut AppState| s.sign_out()),
            ),
        );
    let mut body = widgets::scroll_body()
        .child(account)
        .child(folders)
        .child(opencode)
        .child(session);
    if let Some(notice) = &state.settings.notice {
        body = body.child(widgets::info_line(notice.clone()));
    }
    if let Some(error) = &state.settings.error {
        body = body.child(widgets::error_line(error.clone()));
    }
    widgets::page("Settings", "Connection, folders and session", body)
}
