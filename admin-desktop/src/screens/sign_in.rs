//! Sign in screen: email and password, Google PKCE, forgot password.

use rune::tok::type_;
use rune::{El, TextEdit, col, el, row, text};

use crate::app::{AppState, StartupState};
use crate::auth::AuthError;
use crate::theme;
use crate::ui::widgets;

/// Which form the sign-in screen shows.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum AuthMode {
    #[default]
    SignIn,
    CreateAccount,
}

/// Form state of the sign-in screen.
pub struct SignInState {
    pub mode: AuthMode,
    pub email: TextEdit,
    pub password: TextEdit,
    /// Only used by the create-account form.
    pub confirm_password: TextEdit,
    pub busy: bool,
    pub error: Option<String>,
    pub notice: Option<String>,
}

impl Default for SignInState {
    fn default() -> Self {
        SignInState {
            mode: AuthMode::SignIn,
            email: TextEdit::new(""),
            password: TextEdit::new(""),
            confirm_password: TextEdit::new(""),
            busy: false,
            error: None,
            notice: None,
        }
    }
}

/// A light email check before the server's own validation: a local part before '@', a
/// domain with a dot, no whitespace.
fn valid_email_input(email: &str) -> bool {
    let email = email.trim();
    if email.is_empty() || email.contains(char::is_whitespace) {
        return false;
    }
    match email.split_once('@') {
        Some((local, domain)) => {
            !local.is_empty()
                && domain.contains('.')
                && !domain.starts_with('.')
                && !domain.ends_with('.')
        }
        None => false,
    }
}

/// Checks the form before any request: a valid-looking email and a non-empty password.
pub fn validate_sign_in(state: &SignInState) -> Result<(), String> {
    let email = state.email.text.trim();
    if !valid_email_input(email) {
        return Err("Enter your email address.".into());
    }
    if state.password.text.is_empty() {
        return Err("Enter your password.".into());
    }
    Ok(())
}

/// Checks the create-account form: an email with '@', a password of 6+ characters and a
/// matching confirmation.
pub fn validate_create_account(state: &SignInState) -> Result<(), String> {
    let email = state.email.text.trim();
    if !valid_email_input(email) {
        return Err("Enter your email address.".into());
    }
    // GoTrue counts the minimum length in bytes.
    if state.password.text.len() < 6 {
        return Err("Use a password of at least 6 characters.".into());
    }
    if state.password.text != state.confirm_password.text {
        return Err("The passwords do not match.".into());
    }
    Ok(())
}

/// The line shown under the form when sign-in fails.
pub fn sign_in_error_line(error: &AuthError) -> String {
    match error {
        AuthError::InvalidCredentials(_) => "Email or password is incorrect.".into(),
        AuthError::RedirectNotAllowed(message) => {
            let lower = message.to_lowercase();
            if lower.contains("password") && lower.contains("redirect") {
                message.clone()
            } else {
                format!(
                    "{message} You can use email and password instead, or ask for the redirect allowlist to be updated."
                )
            }
        }
        AuthError::RateLimited(_) => "Too many attempts. Wait a minute and try again.".into(),
        AuthError::Network(message) => message.clone(),
        AuthError::Message(message) => message.clone(),
    }
}

/// The whole sign-in page (no sidebar).
pub fn view(state: &AppState) -> El {
    let p = theme::palette();
    let restoring = state.startup == StartupState::Restoring;
    let body = if restoring {
        col()
            .gap(6.0)
            .child(widgets::loading_line("Restoring your session…"))
            .child(widgets::muted(
                "Checking the saved sign-in and administrator access.",
            ))
    } else if state.sign_in.mode == AuthMode::CreateAccount {
        create_account_form(state)
    } else {
        form(state)
    };
    col().w_full().h_full().center().fill(p.canvas).child(
        col()
            .w(400.0)
            .gap(14.0)
            .padding(28.0)
            .radius(theme::radius::LG)
            .fill(p.panel)
            .border(1.0, p.hairline)
            .child(lockup())
            .child(if restoring { el() } else { mode_tabs(state) })
            .child(
                text(if state.sign_in.mode == AuthMode::CreateAccount {
                    "Create your account"
                } else {
                    "Sign in to Admin"
                })
                .font(crate::theme::type_::HEADING)
                .color(p.text),
            )
            .child(body),
    )
}

fn mode_tabs(state: &AppState) -> El {
    let p = theme::palette();
    let tab = |label: &str, mode: AuthMode, key: &str| {
        let selected = state.sign_in.mode == mode;
        el().key(key)
            .role("tab")
            .checked(selected)
            .focusable(true)
            .h(26.0)
            .px(10.0)
            .center()
            .radius(theme::radius::MD)
            .fill(if selected {
                p.hover
            } else {
                p.canvas.alpha(0.0)
            })
            .hover(p.hover)
            .disabled(state.sign_in.busy)
            .on_press(move |s: &mut AppState| {
                if s.sign_in.busy || s.sign_in.mode == mode {
                    return;
                }
                s.sign_in.mode = mode;
                s.sign_in.error = None;
                s.sign_in.notice = None;
                s.sign_in.confirm_password = TextEdit::new("");
            })
            .child(
                text(label.to_string())
                    .font(type_::LABEL)
                    .color(if selected { p.text } else { p.muted }),
            )
    };
    row()
        .w_full()
        .gap(4.0)
        .child(tab("Sign in", AuthMode::SignIn, "auth-mode-sign-in"))
        .child(tab(
            "Create account",
            AuthMode::CreateAccount,
            "auth-mode-create",
        ))
}

fn create_account_form(state: &AppState) -> El {
    let busy = state.sign_in.busy;
    let mut form = col()
        .w_full()
        .gap(8.0)
        .child(widgets::label("Email"))
        .child(
            widgets::text_field(&state.sign_in.email, "signup-email", "Email")
                .read_only(busy)
                .on_edit(|s: &mut AppState| &mut s.sign_in.email)
                .on_submit(|s: &mut AppState, _| s.submit_create_account()),
        )
        .child(widgets::label("Password"))
        .child(
            widgets::password_field(
                &state.sign_in.password,
                "signup-password",
                "Password (6+ characters)",
            )
            .read_only(busy)
            .on_edit(|s: &mut AppState| &mut s.sign_in.password)
            .on_submit(|s: &mut AppState, _| s.submit_create_account()),
        )
        .child(widgets::label("Confirm password"))
        .child(
            widgets::password_field(
                &state.sign_in.confirm_password,
                "signup-confirm",
                "Confirm password",
            )
            .read_only(busy)
            .on_edit(|s: &mut AppState| &mut s.sign_in.confirm_password)
            .on_submit(|s: &mut AppState, _| s.submit_create_account()),
        )
        .child(widgets::muted(
            "Admin access is granted separately: the owner adds the account to course_admins.",
        ));
    if busy {
        form = form.child(widgets::loading_line("Creating the account…"));
    }
    if let Some(error) = &state.sign_in.error {
        form = form.child(widgets::error_line(error.clone()));
    }
    if let Some(notice) = &state.sign_in.notice {
        form = form.child(widgets::info_line(notice.clone()));
    }
    form.child(
        widgets::primary_button("Create account")
            .key("create-account")
            .disabled(busy)
            .on_press(|s: &mut AppState| s.submit_create_account()),
    )
}

fn lockup() -> El {
    let p = theme::palette();
    row()
        .gap(8.0)
        .center_y()
        .child(el().size(10.0, 10.0).radius(3.0).fill(p.accent))
        .child(text("EduNexa").font(type_::TITLE).color(p.text))
        .child(widgets::pill("Admin", p.accent))
}

fn form(state: &AppState) -> El {
    let busy = state.sign_in.busy;
    let mut form = col()
        .w_full()
        .gap(8.0)
        .child(widgets::label("Email"))
        .child(
            widgets::text_field(&state.sign_in.email, "email", "Email")
                .read_only(busy)
                .on_edit(|s: &mut AppState| &mut s.sign_in.email)
                .on_submit(|s: &mut AppState, _| s.submit_sign_in()),
        )
        .child(widgets::label("Password"))
        .child(
            widgets::password_field(&state.sign_in.password, "password", "Password")
                .read_only(busy)
                .on_edit(|s: &mut AppState| &mut s.sign_in.password)
                .on_submit(|s: &mut AppState, _| s.submit_sign_in()),
        )
        .child(
            row().w_full().justify_end().child(
                widgets::ghost_button("Forgot password?")
                    .key("forgot-password")
                    .on_press(|s: &mut AppState| s.submit_recover()),
            ),
        );
    if busy {
        form = form.child(widgets::loading_line("Signing in…"));
    }
    if let Some(error) = &state.sign_in.error {
        form = form.child(widgets::error_line(error.clone()));
    }
    if let Some(notice) = &state.sign_in.notice {
        form = form.child(widgets::info_line(notice.clone()));
    }
    form.child(
        widgets::primary_button("Sign in")
            .key("sign-in")
            .disabled(busy)
            .on_press(|s: &mut AppState| s.submit_sign_in()),
    )
    .child(
        widgets::secondary_button("Continue with Google")
            .key("google-sign-in")
            .disabled(busy)
            .on_press(|s: &mut AppState| s.submit_google()),
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    fn state(email: &str, password: &str) -> SignInState {
        SignInState {
            email: TextEdit::new(email),
            password: TextEdit::new(password),
            ..SignInState::default()
        }
    }

    #[test]
    fn validate_sign_in_requires_email_and_password() {
        assert!(validate_sign_in(&state("", "")).is_err());
        assert!(validate_sign_in(&state("admin", "pw")).is_err());
        assert!(validate_sign_in(&state("admin@example.com", "")).is_err());
        assert_eq!(validate_sign_in(&state("admin@example.com", "pw")), Ok(()));
    }

    #[test]
    fn validate_create_account_requires_email_password_and_match() {
        let state = |email: &str, password: &str, confirm: &str| SignInState {
            email: TextEdit::new(email),
            password: TextEdit::new(password),
            confirm_password: TextEdit::new(confirm),
            ..SignInState::default()
        };
        assert!(validate_create_account(&state("", "secret1", "secret1")).is_err());
        assert!(validate_create_account(&state("admin", "secret1", "secret1")).is_err());
        assert!(validate_create_account(&state("a@b.c", "short", "short")).is_err());
        assert!(validate_create_account(&state("a@b.c", "secret1", "other")).is_err());
        assert_eq!(
            validate_create_account(&state("a@b.c", "secret1", "secret1")),
            Ok(())
        );
    }

    #[test]
    fn sign_in_error_line_explains_redirect_not_allowed() {
        let line = sign_in_error_line(&AuthError::RedirectNotAllowed(
            "Google sign-in is not allowed for this app yet.".into(),
        ));
        assert!(line.to_lowercase().contains("password"), "{line}");
        assert!(line.to_lowercase().contains("redirect"), "{line}");
    }
}
