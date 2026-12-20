//! Root state, navigation, auth/startup flow and the Rune entry points.

use std::sync::Arc;
use std::time::Duration;

use rune::tok::type_;
use rune::{Cx, El, TextEdit, Tx, Waker, col, el, row, text};

use crate::auth::{
    AuthClient, AuthError, KeyringStore, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, SignUpOutcome,
    TokenStore, Tokens,
};
use crate::config::Config;
use crate::opencode::{OpencodeClient, default_service_path, read_service_info};
use crate::screens::announcements::AnnouncementsState;
use crate::screens::competitions::CompetitionsState;
use crate::screens::courses::CoursesState;
use crate::screens::opencode_chat::ChatState;
use crate::screens::overview::OverviewState;
use crate::screens::settings::SettingsState;
use crate::screens::sign_in::{self, SignInState};
use crate::screens::students::StudentsState;
use crate::supabase::{ApiError, SupabaseClient};
use crate::theme;
use crate::ui::widgets::{self, LoadState, Task};

/// One page of the desktop app.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Screen {
    SignIn,
    Overview,
    Competitions,
    Announcements,
    Courses,
    Students,
    Opencode,
    Settings,
}

impl Screen {
    /// The sidebar order (Sign in is not in the sidebar).
    pub const NAV: [Screen; 7] = [
        Screen::Overview,
        Screen::Competitions,
        Screen::Announcements,
        Screen::Courses,
        Screen::Students,
        Screen::Opencode,
        Screen::Settings,
    ];

    pub fn label(self) -> &'static str {
        match self {
            Screen::SignIn => "Sign in",
            Screen::Overview => "Overview",
            Screen::Competitions => "Competitions",
            Screen::Announcements => "Announcements",
            Screen::Courses => "Courses",
            Screen::Students => "Students",
            Screen::Opencode => "OpenCode",
            Screen::Settings => "Settings",
        }
    }

    /// Stable key for the sidebar item (used by tests and focus).
    pub fn nav_key(self) -> &'static str {
        match self {
            Screen::SignIn => "nav-sign-in",
            Screen::Overview => "nav-overview",
            Screen::Competitions => "nav-competitions",
            Screen::Announcements => "nav-announcements",
            Screen::Courses => "nav-courses",
            Screen::Students => "nav-students",
            Screen::Opencode => "nav-opencode",
            Screen::Settings => "nav-settings",
        }
    }
}

/// What startup does with the stored refresh token.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum StartupStep {
    /// A refresh token is stored: refresh, then check administrator access.
    RefreshThenGate,
    /// Nothing stored: show Sign in.
    ShowSignIn,
}

/// Pure startup decision.
pub fn startup_step(has_stored_refresh: bool) -> StartupStep {
    if has_stored_refresh {
        StartupStep::RefreshThenGate
    } else {
        StartupStep::ShowSignIn
    }
}

/// Where startup is right now (drives the "Restoring your session…" view).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum StartupState {
    #[default]
    Idle,
    Restoring,
}

/// Answers delivered by the auth worker slot.
pub enum AuthDone {
    StartupRefresh(Result<Tokens, AuthError>),
    SignIn(Result<Tokens, AuthError>),
    Google(Result<Tokens, AuthError>),
    Recover(Result<(), AuthError>),
    /// Create-account answer: a session or “confirm your email”.
    SignUp(Result<SignUpOutcome, AuthError>),
    AdminGate(Result<bool, ApiError>),
    /// Best-effort server logout finished; the local session is already gone.
    LoggedOut,
}

/// Everything the app remembers between frames.
pub struct AppState {
    pub screen: Screen,
    pub config: Config,
    pub auth: Arc<AuthClient>,
    pub supabase: Arc<SupabaseClient>,
    pub opencode: Option<OpencodeClient>,
    /// Email from the signed-in access token, shown in the sidebar.
    pub admin_email: String,
    /// The current session, if signed in.
    pub session: Option<Tokens>,
    pub startup: StartupState,
    pub sign_in: SignInState,
    pub settings: SettingsState,
    pub overview: OverviewState,
    pub competitions: CompetitionsState,
    pub announcements: AnnouncementsState,
    pub students: StudentsState,
    pub courses: CoursesState,
    pub chat: ChatState,
    /// One-line confirmation shown above the content.
    pub toast: Option<String>,
    /// Auth/startup worker slot.
    pub auth_task: Task<AuthDone>,
    /// The app waker, kept so worker slots created later can be wired too.
    pub waker: Option<Waker>,
}

impl AppState {
    /// The shipped state: refresh token in Windows Credential Manager.
    pub fn production() -> Self {
        Self::with_store(Arc::new(KeyringStore))
    }

    /// A state with a chosen token store (tests use `MemoryStore`).
    pub fn with_store(store: Arc<dyn TokenStore>) -> Self {
        let auth = Arc::new(AuthClient::new(
            SUPABASE_URL.to_string(),
            SUPABASE_PUBLISHABLE_KEY.to_string(),
            Arc::clone(&store),
        ));
        let http = reqwest::blocking::Client::builder()
            .timeout(Duration::from_secs(20))
            .build()
            .unwrap_or_else(|_| reqwest::blocking::Client::new());
        let supabase = Arc::new(SupabaseClient::new(
            SUPABASE_URL.to_string(),
            SUPABASE_PUBLISHABLE_KEY.to_string(),
            Arc::clone(&auth),
            Arc::clone(&store),
            http,
        ));
        AppState {
            screen: Screen::SignIn,
            config: Config::load(),
            auth,
            supabase,
            opencode: None,
            admin_email: String::new(),
            session: None,
            startup: StartupState::Idle,
            sign_in: SignInState::default(),
            settings: SettingsState::default(),
            overview: OverviewState::default(),
            competitions: CompetitionsState::default(),
            announcements: AnnouncementsState::default(),
            students: StudentsState::default(),
            courses: CoursesState::default(),
            chat: ChatState::default(),
            toast: None,
            auth_task: Task::default(),
            waker: None,
        }
    }

    /// Gives every worker slot the app waker.
    pub fn wire_tasks(&self, waker: &Waker) {
        self.auth_task.set_waker(waker);
        self.settings.task.set_waker(waker);
        self.overview.set_waker(waker);
        self.competitions.set_waker(waker);
        self.announcements.set_waker(waker);
        self.students.set_waker(waker);
        self.courses.set_waker(waker);
        self.chat.set_waker(waker);
    }

    /// First step after launch: refresh a stored session, or show Sign in.
    pub fn begin_startup(&mut self) {
        let stored = self.auth.stored_refresh();
        match startup_step(stored.is_some()) {
            StartupStep::ShowSignIn => self.screen = Screen::SignIn,
            StartupStep::RefreshThenGate => {
                let refresh = stored.unwrap_or_default();
                self.startup = StartupState::Restoring;
                let auth = Arc::clone(&self.auth);
                self.auth_task
                    .submit(move || AuthDone::StartupRefresh(auth.refresh(&refresh)));
            }
        }
    }

    /// Switches page, loading it if it needs data.
    pub fn navigate(&mut self, screen: Screen) {
        self.toast = None;
        match screen {
            Screen::Overview => self.open_overview(),
            Screen::Competitions => self.open_competitions(),
            Screen::Announcements => self.open_announcements(),
            Screen::Courses => self.open_courses(),
            Screen::Students => self.open_students(),
            Screen::Opencode => self.open_opencode(),
            Screen::Settings => self.open_settings(),
            _ => self.screen = screen,
        }
    }

    pub fn submit_sign_in(&mut self) {
        if self.sign_in.busy {
            return;
        }
        if let Err(message) = sign_in::validate_sign_in(&self.sign_in) {
            self.sign_in.error = Some(message);
            return;
        }
        let email = self.sign_in.email.text.trim().to_string();
        let password = self.sign_in.password.text.clone();
        let auth = Arc::clone(&self.auth);
        self.sign_in.busy = true;
        self.sign_in.error = None;
        self.sign_in.notice = None;
        self.auth_task
            .submit(move || AuthDone::SignIn(auth.sign_in_password(&email, &password)));
    }

    pub fn submit_google(&mut self) {
        if self.sign_in.busy {
            return;
        }
        let auth = Arc::clone(&self.auth);
        self.sign_in.busy = true;
        self.sign_in.error = None;
        self.sign_in.notice = None;
        self.auth_task
            .submit(move || AuthDone::Google(auth.google_flow()));
    }

    pub fn submit_recover(&mut self) {
        if self.sign_in.busy {
            return;
        }
        let email = self.sign_in.email.text.trim().to_string();
        if email.is_empty() || !email.contains('@') {
            self.sign_in.error = Some("Enter your email address first.".into());
            return;
        }
        let auth = Arc::clone(&self.auth);
        self.sign_in.notice = None;
        self.sign_in.error = None;
        self.sign_in.busy = true;
        self.auth_task
            .submit(move || AuthDone::Recover(auth.recover(&email)));
    }

    /// Validates and sends the create-account form.
    pub fn submit_create_account(&mut self) {
        if self.sign_in.busy {
            return;
        }
        if let Err(message) = sign_in::validate_create_account(&self.sign_in) {
            self.sign_in.error = Some(message);
            return;
        }
        let email = self.sign_in.email.text.trim().to_string();
        let password = self.sign_in.password.text.clone();
        let auth = Arc::clone(&self.auth);
        self.sign_in.busy = true;
        self.sign_in.error = None;
        self.sign_in.notice = None;
        self.auth_task
            .submit(move || AuthDone::SignUp(auth.sign_up(&email, &password)));
    }

    fn accept_tokens(&mut self, tokens: Tokens) {
        self.admin_email = jwt_email(&tokens.access_token).unwrap_or_default();
        self.supabase.set_session(tokens.clone());
        self.session = Some(tokens);
        self.startup = StartupState::Idle;
        self.sign_in.busy = true;
        // Still busy: the admin gate below decides whether the form unlocks.
        let supabase = Arc::clone(&self.supabase);
        self.auth_task
            .submit(move || AuthDone::AdminGate(supabase.is_admin()));
    }

    fn apply_auth_done(&mut self, done: AuthDone, tx: &mut Tx) {
        match done {
            AuthDone::StartupRefresh(result) => match result {
                Ok(tokens) => {
                    self.accept_tokens(tokens);
                    tx.instant();
                }
                Err(error) => {
                    self.sign_in.busy = false;
                    self.startup = StartupState::Idle;
                    // A rejected stored token would fail on every launch: forget it.
                    if matches!(error, AuthError::InvalidCredentials(_)) {
                        self.auth.clear_store();
                    }
                    self.sign_in.error = Some(sign_in::sign_in_error_line(&error));
                }
            },
            AuthDone::SignIn(result) | AuthDone::Google(result) => match result {
                Ok(tokens) => {
                    self.accept_tokens(tokens);
                    tx.instant();
                }
                Err(error) => {
                    self.sign_in.busy = false;
                    self.startup = StartupState::Idle;
                    self.sign_in.error = Some(sign_in::sign_in_error_line(&error));
                }
            },
            AuthDone::SignUp(result) => match result {
                Ok(SignUpOutcome::Session(tokens)) => {
                    self.accept_tokens(tokens);
                    tx.instant();
                }
                Ok(SignUpOutcome::NeedsEmailConfirmation) => {
                    self.sign_in.busy = false;
                    self.sign_in.mode = sign_in::AuthMode::SignIn;
                    self.sign_in.password = TextEdit::new("");
                    self.sign_in.confirm_password = TextEdit::new("");
                    self.sign_in.notice = Some(
                        "Account created. Check your email to confirm it, then sign in.".into(),
                    );
                }
                Err(error) => {
                    self.sign_in.busy = false;
                    if matches!(&error, AuthError::Message(message) if message.contains("already exists")) {
                        self.sign_in.mode = sign_in::AuthMode::SignIn;
                    }
                    self.sign_in.error = Some(sign_in::sign_in_error_line(&error));
                }
            },
            AuthDone::Recover(result) => {
                self.sign_in.busy = false;
                match result {
                    Ok(()) => {
                        self.sign_in.notice =
                            Some("If that email has an account, a reset link is on its way.".into());
                    }
                    Err(error) => {
                        self.sign_in.error = Some(sign_in::sign_in_error_line(&error));
                    }
                }
            }
            AuthDone::LoggedOut => {}
            AuthDone::AdminGate(result) => match result {
                Ok(true) => {
                    if self.session.is_none() {
                        // A late answer after sign-out must not reopen the shell.
                        return;
                    }
                    self.sign_in.busy = false;
                    self.sign_in.error = None;
                    self.sign_in.password = TextEdit::new("");
                    self.open_overview();
                    tx.instant();
                }
                Ok(false) => self.sign_out_with(
                    "This account is not an administrator. Ask the owner to add it to course_admins.",
                ),
                Err(ApiError::Unauthorized) => {
                    self.sign_out_with("Your session expired. Sign in again.")
                }
                Err(error) => self.sign_out_with(&format!(
                    "Could not verify administrator access: {}",
                    error.user_message()
                )),
            },
        }
    }

    /// Forgets the session and returns to Sign in showing `message`.
    pub fn sign_out_with(&mut self, message: &str) {
        self.reset_session();
        self.sign_in.error = Some(message.to_string());
    }

    /// Forgets the session locally, asks the server to end it best-effort, and returns to Sign in.
    pub fn sign_out(&mut self) {
        let access = self
            .session
            .as_ref()
            .map(|tokens| tokens.access_token.clone());
        self.reset_session();
        self.sign_in.notice = Some("Signed out.".into());
        if let Some(access) = access {
            let auth = Arc::clone(&self.auth);
            self.auth_task.submit(move || {
                let _ = auth.logout(&access);
                AuthDone::LoggedOut
            });
        }
    }

    fn reset_session(&mut self) {
        let _ = self.supabase.take_expired();
        self.auth.clear_store();
        self.supabase.clear_session();
        self.session = None;
        self.admin_email.clear();
        self.sign_in = SignInState::default();
        self.settings = SettingsState::default();
        // Drop everything loaded for the previous account, including chat history.
        self.overview = OverviewState::default();
        self.competitions = CompetitionsState::default();
        self.announcements = AnnouncementsState::default();
        self.students = StudentsState::default();
        self.courses = CoursesState::default();
        self.chat = ChatState::default();
        self.opencode = None;
        self.startup = StartupState::Idle;
        self.toast = None;
        self.screen = Screen::SignIn;
        if let Some(waker) = self.waker.clone() {
            self.wire_tasks(&waker);
        }
    }

    /// Shows Settings, copying the config into its form fields.
    pub fn open_settings(&mut self) {
        self.screen = Screen::Settings;
        self.settings.static_assets_dir = TextEdit::new(self.config.static_assets_dir.clone());
        self.settings.opencode_dir = TextEdit::new(self.config.opencode_dir.clone());
        self.settings.notice = None;
        self.settings.error = None;
        // Headless runs (snapshots, tests) never touch the live service.
        if !rune::is_headless() {
            self.check_opencode_service();
        }
    }

    /// Checks `service.json` and the service on a worker.
    pub fn check_opencode_service(&mut self) {
        self.settings.service = LoadState::Loading;
        self.settings.task.submit(|| {
            let info = read_service_info(&default_service_path())?;
            let http = reqwest::blocking::Client::builder()
                .timeout(Duration::from_secs(5))
                .build()
                .map_err(|error| error.to_string())?;
            let client = OpencodeClient::new(info, http);
            match client.info() {
                Ok(value) => Ok(format!(
                    "Online · {}",
                    value
                        .get("version")
                        .and_then(serde_json::Value::as_str)
                        .unwrap_or("unknown version")
                )),
                Err(error) => Err(error),
            }
        });
    }

    /// Persists the folder settings.
    pub fn save_settings(&mut self) {
        self.config.static_assets_dir = self.settings.static_assets_dir.text.trim().to_string();
        self.config.opencode_dir = self.settings.opencode_dir.text.trim().to_string();
        match self.config.save() {
            Ok(()) => {
                self.settings.notice = Some("Settings saved.".into());
                self.settings.error = None;
            }
            Err(error) => {
                self.settings.error = Some(error);
                self.settings.notice = None;
            }
        }
    }

    /// Drains finished worker answers; true when state changed.
    pub fn poll_tasks(&mut self, now: f64, tx: &mut Tx) -> bool {
        let mut changed = false;
        if let Some(done) = self.auth_task.poll() {
            self.apply_auth_done(done, tx);
            changed = true;
        }
        if let Some(result) = self.settings.task.poll() {
            self.settings.service = match result {
                Ok(text) => LoadState::Ready(text),
                Err(error) => LoadState::Error(error),
            };
            changed = true;
        }
        changed |= self.poll_overview();
        changed |= self.poll_competitions();
        changed |= self.poll_announcements();
        changed |= self.poll_students();
        changed |= self.poll_courses();
        changed |= self.poll_chat(now, tx);
        // A 401 that could not be refreshed signs the shell out once (spec §4).
        if self.supabase.take_expired() {
            self.sign_out_with("Your session expired. Sign in again.");
            changed = true;
        }
        changed
    }
}

/// Reads the email claim from a Supabase access token (never logs the token).
fn jwt_email(access_token: &str) -> Option<String> {
    use base64::Engine as _;
    let payload = access_token.split('.').nth(1)?;
    let bytes = base64::engine::general_purpose::URL_SAFE_NO_PAD
        .decode(payload.trim_end_matches('='))
        .ok()?;
    let value: serde_json::Value = serde_json::from_slice(&bytes).ok()?;
    value
        .get("email")
        .and_then(|v| v.as_str())
        .map(str::to_string)
}

fn sidebar(state: &AppState) -> El {
    let p = theme::palette();
    let mut items = col().w_full().gap(2.0);
    for screen in Screen::NAV {
        let selected = state.screen == screen;
        items = items.child(
            row()
                .key(screen.nav_key())
                .role("button")
                .focusable(true)
                .w_full()
                .h(32.0)
                .px(10.0)
                .gap(9.0)
                .center_y()
                .radius(theme::radius::MD)
                .fill(if selected {
                    p.hover
                } else {
                    p.canvas.alpha(0.0)
                })
                .hover(p.hover)
                .press(p.press)
                .on_press(move |s: &mut AppState| s.navigate(screen))
                .child(el().size(6.0, 6.0).radius(3.0).fill(if selected {
                    p.accent
                } else {
                    p.muted.alpha(0.4)
                }))
                .child(text(screen.label()).font(type_::LABEL).color(if selected {
                    p.text
                } else {
                    p.muted
                })),
        );
    }
    let email = if state.admin_email.is_empty() {
        "Not signed in".to_string()
    } else {
        state.admin_email.clone()
    };
    col()
        .w(232.0)
        .h_full()
        .gap(16.0)
        .padding(16.0)
        .fill(p.sidebar)
        .border_sides([0.0, 0.0, 0.0, 1.0], p.hairline)
        .child(
            row()
                .gap(8.0)
                .center_y()
                .child(el().size(10.0, 10.0).radius(3.0).fill(p.accent))
                .child(text("EduNexa").font(type_::TITLE).color(p.text))
                .child(widgets::pill("Admin", p.accent)),
        )
        .child(items)
        .child(el().grow(1.0))
        .child(
            col().w_full().gap(6.0).child(widgets::muted(email)).child(
                widgets::ghost_button("Sign out")
                    .key("sign-out")
                    .on_press(|s: &mut AppState| s.sign_out()),
            ),
        )
}

fn shell(state: &AppState, content: El) -> El {
    shell_with_overlay(state, content, None)
}

fn shell_with_overlay(state: &AppState, content: El, overlay: Option<El>) -> El {
    let p = theme::palette();
    let mut main = col().grow(1.0).h_full().min_w(0.0);
    if let Some(toast) = &state.toast {
        main = main.child(
            row()
                .w_full()
                .padding(12.0)
                .child(widgets::pill(toast.clone(), p.accent)),
        );
    }
    main = main.child(content);
    let mut root = row()
        .w_full()
        .h_full()
        .fill(p.canvas)
        .child(sidebar(state))
        .child(main);
    if let Some(overlay) = overlay {
        root = root.child(overlay);
    }
    root
}

/// The root view.
pub fn view(state: &AppState, _cx: &mut Cx<AppState>) -> El {
    match state.screen {
        Screen::SignIn => crate::screens::sign_in::view(state),
        Screen::Settings => shell(state, crate::screens::settings::view(state)),
        Screen::Overview => shell(state, crate::screens::overview::view(state)),
        Screen::Competitions => shell_with_overlay(
            state,
            crate::screens::competitions::view(state),
            crate::screens::competitions::overlay(state),
        ),
        Screen::Announcements => shell_with_overlay(
            state,
            crate::screens::announcements::view(state),
            crate::screens::announcements::overlay(state),
        ),
        Screen::Courses => shell_with_overlay(
            state,
            crate::screens::courses::view(state),
            crate::screens::courses::overlay(state),
        ),
        Screen::Students => shell(state, crate::screens::students::view(state)),
        Screen::Opencode => shell(state, crate::screens::opencode_chat::view(state)),
    }
}

pub fn setup(state: &mut AppState, waker: Waker) {
    state.waker = Some(waker.clone());
    state.wire_tasks(&waker);
    if !rune::is_headless() {
        state.begin_startup();
    }
}

pub fn poll(state: &mut AppState, t: f64, tx: &mut Tx) -> bool {
    state.poll_tasks(t, tx)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn startup_step_prefers_refresh_when_stored_token_exists() {
        assert_eq!(startup_step(true), StartupStep::RefreshThenGate);
        assert_eq!(startup_step(false), StartupStep::ShowSignIn);
    }

    #[test]
    fn nav_click_switches_to_settings() {
        let mut rt = rune::Runtime::new(
            crate::fixtures::signed_in_state(),
            view,
            (1280.0, 800.0),
            rune::Env::new(true, 1.0),
        );
        rt.frame(0.0);
        let (x, y) = rt.find("nav-settings").expect("nav-settings is on screen");
        rt.pointer_down(x, y);
        rt.pointer_up(x, y);
        rt.frame(1.0 / 60.0);
        assert_eq!(rt.state.screen, Screen::Settings);
    }
    fn runtime(state: AppState) -> rune::Runtime<AppState> {
        rune::Runtime::new(state, view, (1280.0, 800.0), rune::Env::new(true, 1.0))
    }

    fn click(rt: &mut rune::Runtime<AppState>, key: &str) {
        let (x, y) = rt.find(key).unwrap_or_else(|| panic!("{key} is on screen"));
        rt.pointer_down(x, y);
        rt.pointer_up(x, y);
        rt.frame(1.0 / 60.0);
    }

    fn type_text(rt: &mut rune::Runtime<AppState>, text: &str) {
        for ch in text.chars() {
            rt.key(rune::KeyEvent {
                key: rune::Key::Text(ch.to_string()),
                mods: rune::Mods::default(),
            });
        }
        rt.frame(1.0 / 60.0);
    }

    #[test]
    fn typing_in_sign_in_fields_updates_state() {
        let mut rt = runtime(crate::fixtures::test_state());
        rt.frame(0.0);
        click(&mut rt, "email");
        type_text(&mut rt, "admin");
        assert_eq!(rt.state.sign_in.email.text, "admin");
        click(&mut rt, "password");
        type_text(&mut rt, "secret");
        assert_eq!(rt.state.sign_in.password.text, "secret");
    }

    #[test]
    fn sign_in_with_empty_fields_shows_error_and_stays() {
        let mut rt = runtime(crate::fixtures::test_state());
        rt.frame(0.0);
        click(&mut rt, "sign-in");
        assert_eq!(rt.state.screen, Screen::SignIn);
        let error = rt.state.sign_in.error.clone().unwrap_or_default();
        assert!(error.to_lowercase().contains("email"), "{error}");
    }

    #[test]
    fn escape_closes_the_launch_dialog() {
        let mut state = crate::fixtures::signed_in_state();
        state.screen = Screen::Competitions;
        state.competitions.list = LoadState::Ready(crate::fixtures::competitions());
        let mut rt = runtime(state);
        rt.frame(0.0);
        click(&mut rt, "competitions-launch");
        assert!(rt.state.competitions.form.is_some());
        rt.key(rune::KeyEvent {
            key: rune::Key::Escape,
            mods: rune::Mods::default(),
        });
        rt.frame(1.0 / 60.0);
        assert!(rt.state.competitions.form.is_none());
    }

    #[test]
    fn competition_search_filters_rows() {
        let mut state = crate::fixtures::signed_in_state();
        state.screen = Screen::Competitions;
        state.competitions.list = LoadState::Ready(crate::fixtures::competitions());
        let mut rt = runtime(state);
        rt.frame(0.0);
        assert!(rt.find("competition-c-live").is_some());
        click(&mut rt, "comp-search");
        type_text(&mut rt, "python");
        assert!(rt.find("competition-c-live").is_none());
        assert!(rt.find("competition-c-next").is_some());
    }

    /// Drives the real AppSpec (setup + poll) against a mock backend: sign in, admin gate,
    /// then the Overview loads.
    #[test]
    fn sign_in_flow_reaches_overview_against_a_mock_backend() {
        use crate::auth::{AuthClient, MemoryStore};
        use crate::supabase::SupabaseClient;
        use crate::test_support::MockServer;
        use std::sync::Arc;

        let server = MockServer::start();
        server.expect(
            "POST",
            "/auth/v1/token?grant_type=password",
            200,
            r#"{"access_token":"at","refresh_token":"rt","expires_at":123}"#,
        );
        server.expect("POST", "/rest/v1/rpc/is_course_admin", 200, "true");
        server.expect(
            "POST",
            "/rest/v1/rpc/admin_overview",
            200,
            r#"[{"students":3,"courses":4,"published_courses":2,"live_competitions":1,"upcoming_competitions":0,"registrations":10,"attempts":5}]"#,
        );
        server.expect("POST", "/rest/v1/rpc/admin_list_competitions", 200, "[]");

        let store = Arc::new(MemoryStore::new());
        let mut state = AppState::with_store(store.clone());
        let auth = Arc::new(AuthClient::new(
            server.url().to_string(),
            "test-key".into(),
            store.clone(),
        ));
        let supabase = Arc::new(SupabaseClient::new(
            server.url().to_string(),
            "test-key".into(),
            auth.clone(),
            store,
            reqwest::blocking::Client::new(),
        ));
        state.auth = auth;
        state.supabase = supabase;
        state.sign_in.email = TextEdit::new("admin@example.com");
        state.sign_in.password = TextEdit::new("pw");

        let spec = rune::AppSpec::<AppState> {
            setup: Some(setup),
            poll: Some(poll),
            ..rune::AppSpec::new("test", (1280.0, 800.0), || unreachable!(), view)
        };
        let mut rt = rune::App::new(spec)
            .init(move || state)
            .headless_runtime((1280.0, 800.0), rune::Env::new(true, 1.0));
        rt.frame(0.0);
        click(&mut rt, "sign-in");
        let mut reached = false;
        for _ in 0..400 {
            rt.frame(1.0 / 60.0);
            if rt.state.screen == Screen::Overview && rt.state.overview.overview.ready().is_some() {
                reached = true;
                break;
            }
            std::thread::sleep(std::time::Duration::from_millis(5));
        }
        assert!(
            reached,
            "screen={:?} sign_in_error={:?}",
            rt.state.screen, rt.state.sign_in.error
        );
        assert!(rt.state.session.is_some());
        let paths: Vec<String> = server
            .requests()
            .iter()
            .map(|request| request.path.clone())
            .collect();
        assert_eq!(
            paths,
            vec![
                "/auth/v1/token?grant_type=password",
                "/rest/v1/rpc/is_course_admin",
                "/rest/v1/rpc/admin_overview",
                "/rest/v1/rpc/admin_list_competitions",
            ]
        );
    }

    #[test]
    fn sign_in_failure_shows_error_and_stays() {
        use crate::auth::{AuthClient, MemoryStore};
        use crate::test_support::MockServer;
        use std::sync::Arc;

        let server = MockServer::start();
        server.expect(
            "POST",
            "/auth/v1/token?grant_type=password",
            400,
            r#"{"code":400,"error_code":"invalid_credentials","msg":"Invalid login credentials"}"#,
        );
        let store = Arc::new(MemoryStore::new());
        let mut state = AppState::with_store(store.clone());
        state.auth = Arc::new(AuthClient::new(
            server.url().to_string(),
            "test-key".into(),
            store,
        ));
        state.sign_in.email = TextEdit::new("admin@example.com");
        state.sign_in.password = TextEdit::new("wrong");
        let spec = rune::AppSpec::<AppState> {
            setup: Some(setup),
            poll: Some(poll),
            ..rune::AppSpec::new("test", (1280.0, 800.0), || unreachable!(), view)
        };
        let mut rt = rune::App::new(spec)
            .init(move || state)
            .headless_runtime((1280.0, 800.0), rune::Env::new(true, 1.0));
        rt.frame(0.0);
        click(&mut rt, "sign-in");
        for _ in 0..400 {
            rt.frame(1.0 / 60.0);
            if rt.state.sign_in.error.is_some() {
                break;
            }
            std::thread::sleep(std::time::Duration::from_millis(5));
        }
        assert_eq!(rt.state.screen, Screen::SignIn);
        assert!(!rt.state.sign_in.busy);
        let error = rt.state.sign_in.error.clone().unwrap_or_default();
        assert!(error.to_lowercase().contains("incorrect"), "{error}");
    }
    fn auth_state_with_server(
        server: &crate::test_support::MockServer,
        store: std::sync::Arc<crate::auth::MemoryStore>,
    ) -> AppState {
        use crate::auth::AuthClient;
        use crate::supabase::SupabaseClient;
        let mut state = AppState::with_store(store.clone());
        let auth = std::sync::Arc::new(AuthClient::new(
            server.url().to_string(),
            "test-key".into(),
            store.clone(),
        ));
        let supabase = std::sync::Arc::new(SupabaseClient::new(
            server.url().to_string(),
            "test-key".into(),
            auth.clone(),
            store,
            reqwest::blocking::Client::new(),
        ));
        state.auth = auth;
        state.supabase = supabase;
        state.sign_in.mode = crate::screens::sign_in::AuthMode::CreateAccount;
        state.sign_in.email = TextEdit::new("new@example.com");
        state.sign_in.password = TextEdit::new("secret1");
        state.sign_in.confirm_password = TextEdit::new("secret1");
        state
    }

    fn headless_rt(state: AppState) -> rune::Runtime<AppState> {
        let spec = rune::AppSpec::<AppState> {
            setup: Some(setup),
            poll: Some(poll),
            ..rune::AppSpec::new("test", (1280.0, 800.0), || unreachable!(), view)
        };
        rune::App::new(spec)
            .init(move || state)
            .headless_runtime((1280.0, 800.0), rune::Env::new(true, 1.0))
    }

    fn pump_until(rt: &mut rune::Runtime<AppState>, done: impl Fn(&AppState) -> bool) -> bool {
        for _ in 0..400 {
            rt.frame(1.0 / 60.0);
            if done(&rt.state) {
                return true;
            }
            std::thread::sleep(std::time::Duration::from_millis(5));
        }
        false
    }

    #[test]
    fn sign_up_needs_email_confirmation_shows_notice() {
        use crate::auth::MemoryStore;
        use crate::test_support::MockServer;
        use std::sync::Arc;

        let server = MockServer::start();
        server.expect(
            "POST",
            "/auth/v1/signup",
            200,
            r#"{"id":"u2","email":"new@example.com"}"#,
        );
        let store = Arc::new(MemoryStore::new());
        let mut rt = headless_rt(auth_state_with_server(&server, store));
        rt.frame(0.0);
        click(&mut rt, "create-account");
        assert!(
            pump_until(&mut rt, |s| s.sign_in.notice.is_some()),
            "notice never arrived"
        );
        assert!(!rt.state.sign_in.busy);
        assert_eq!(
            rt.state.sign_in.mode,
            crate::screens::sign_in::AuthMode::SignIn
        );
        let notice = rt.state.sign_in.notice.clone().unwrap_or_default();
        assert!(notice.contains("confirm"), "{notice}");
    }

    #[test]
    fn sign_up_with_non_admin_gate_signs_out_and_clears_the_store() {
        use crate::auth::MemoryStore;
        use crate::test_support::MockServer;
        use std::sync::Arc;

        let server = MockServer::start();
        server.expect(
            "POST",
            "/auth/v1/signup",
            200,
            r#"{"access_token":"at","refresh_token":"rt","expires_at":1}"#,
        );
        server.expect("POST", "/rest/v1/rpc/is_course_admin", 200, "false");
        let store = Arc::new(MemoryStore::new());
        let mut rt = headless_rt(auth_state_with_server(&server, store.clone()));
        rt.frame(0.0);
        click(&mut rt, "create-account");
        assert!(
            pump_until(&mut rt, |s| s
                .sign_in
                .error
                .as_deref()
                .unwrap_or_default()
                .contains("administrator")),
            "no non-admin message: {:?}",
            rt.state.sign_in.error
        );
        assert_eq!(rt.state.screen, Screen::SignIn);
        assert!(rt.state.session.is_none());
        assert_eq!(store.get(), None, "the refresh token must not survive");
    }
}
