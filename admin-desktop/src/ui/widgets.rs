//! Shared building blocks: `LoadState`, the `Task` worker slot and small themed widgets.

use rune::tok::type_;
use rune::{Color, El, Latest, ScrollSpec, TextEdit, Waker, col, el, row, text, text_input};

use crate::theme::{self, palette};

/// What a screen's data is doing right now.
#[derive(Debug, Clone, PartialEq, Eq, Default)]
pub enum LoadState<T> {
    /// Nothing requested yet.
    #[default]
    Idle,
    /// A request is running.
    Loading,
    /// Data arrived.
    Ready(T),
    /// The request failed with a readable message.
    Error(String),
    /// The backend RPC is missing; the message names the migration to apply.
    BackendPending(String),
}

impl<T> LoadState<T> {
    pub fn ready(&self) -> Option<&T> {
        match self {
            LoadState::Ready(value) => Some(value),
            _ => None,
        }
    }

    /// Classifies an RPC failure for the screen: missing migration, expired session or message.
    pub fn from_api(result: Result<T, crate::supabase::ApiError>) -> Self {
        use crate::supabase::ApiError;
        match result {
            Ok(value) => LoadState::Ready(value),
            Err(error @ ApiError::BackendPending { .. }) => {
                LoadState::BackendPending(error.user_message())
            }
            Err(ApiError::Unauthorized) => {
                LoadState::Error("Your session expired. Sign in again.".to_string())
            }
            Err(error) => LoadState::Error(error.user_message()),
        }
    }
}

/// One `Latest` worker slot: submit a blocking job, take its answer on the UI thread.
pub struct Task<T: Send + 'static> {
    latest: Latest<T>,
}

impl<T: Send + 'static> Default for Task<T> {
    fn default() -> Self {
        Task {
            latest: Latest::default(),
        }
    }
}

impl<T: Send + 'static> Task<T> {
    /// Runs `job` on the worker pool; a newer submission supersedes an unanswered older one.
    pub fn submit(&mut self, job: impl FnOnce() -> T + Send + 'static) {
        self.latest.request((), |_| job());
    }

    /// The newest finished answer, if one landed.
    pub fn poll(&mut self) -> Option<T> {
        self.latest.take()
    }

    /// Lets the worker wake the app when an answer lands.
    pub fn set_waker(&self, waker: &Waker) {
        self.latest.set_waker(waker.clone());
    }
}

/// A raised surface: panel fill, hairline border, 10 pt radius.
pub fn card() -> El {
    let p = palette();
    col()
        .w_full()
        .gap(12.0)
        .padding(16.0)
        .radius(theme::radius::LG)
        .fill(p.panel)
        .border(1.0, p.hairline)
}

/// A card or dialog title (13 pt semibold).
pub fn title(label: impl Into<String>) -> El {
    text(label.into()).font(type_::TITLE).color(palette().text)
}

/// A field label / small caption (12 pt medium, muted).
pub fn label(label: impl Into<String>) -> El {
    text(label.into()).font(type_::LABEL).color(palette().muted)
}

/// Body text.
pub fn body(label: impl Into<String>) -> El {
    text(label.into())
        .font(type_::BODY)
        .color(palette().text)
        .w_full()
        .wrap()
}

/// Secondary explanatory text.
pub fn muted(label: impl Into<String>) -> El {
    text(label.into())
        .font(type_::LABEL)
        .color(palette().muted)
        .w_full()
        .wrap()
}

/// A red error line; wraps instead of clipping.
pub fn error_line(message: impl Into<String>) -> El {
    text(message.into())
        .font(type_::LABEL)
        .color(palette().cancelled)
        .w_full()
        .wrap()
}

/// A neutral information line.
pub fn info_line(message: impl Into<String>) -> El {
    text(message.into())
        .font(type_::LABEL)
        .color(palette().muted)
        .w_full()
        .wrap()
}

/// A short "working…" line.
pub fn loading_line(message: impl Into<String>) -> El {
    text(message.into())
        .font(type_::LABEL)
        .color(palette().muted)
}

/// A rounded tinted tag.
pub fn pill(label: impl Into<String>, color: Color) -> El {
    el().h(20.0)
        .px(8.0)
        .center()
        .radius(999.0)
        .fill(color.alpha(0.16))
        .child(text(label.into()).font(type_::LABEL).color(color))
}

/// The pill for a `competition_effective_status` value.
pub fn status_pill(status: &str) -> El {
    let label = if status.is_empty() { "unknown" } else { status };
    pill(label, theme::status_color(label))
}

/// The primary (accent) action button; add `.key(..)` and `.on_press(..)` at the call site.
pub fn primary_button(label: &str) -> El {
    let p = palette();
    el().role("button")
        .focusable(true)
        .h(32.0)
        .px(14.0)
        .center()
        .radius(8.0)
        .fill(p.accent)
        .hover(p.hover)
        .press(p.press)
        .child(text(label).font(type_::LABEL).color(p.on_accent))
}

/// A neutral action button.
pub fn secondary_button(label: &str) -> El {
    let p = palette();
    el().role("button")
        .focusable(true)
        .h(32.0)
        .px(14.0)
        .center()
        .radius(8.0)
        .fill(p.field)
        .border(1.0, p.hairline)
        .hover(p.hover)
        .press(p.press)
        .child(text(label).font(type_::LABEL).color(p.text))
}

/// A destructive action button.
pub fn danger_button(label: &str) -> El {
    let p = palette();
    el().role("button")
        .focusable(true)
        .h(32.0)
        .px(14.0)
        .center()
        .radius(8.0)
        .fill(p.cancelled.alpha(0.14))
        .hover(p.cancelled.alpha(0.22))
        .press(p.cancelled.alpha(0.3))
        .child(text(label).font(type_::LABEL).color(p.cancelled))
}

/// A borderless, muted action (links, row actions).
pub fn ghost_button(label: &str) -> El {
    let p = palette();
    el().role("button")
        .focusable(true)
        .h(28.0)
        .px(8.0)
        .center()
        .radius(6.0)
        .hover(p.hover)
        .press(p.press)
        .child(text(label).font(type_::LABEL).color(p.muted))
}

/// A single-line text field bound with `.on_edit(..)` at the call site.
pub fn text_field(edit: &TextEdit, key: &str, label_text: &str) -> El {
    let p = palette();
    text_input(edit, type_::BODY)
        .key(key)
        .label(label_text)
        .placeholder(label_text, p.muted)
        .color(p.text)
        .single_line()
        .w_full()
        .h(36.0)
        .px(10.0)
        .radius(theme::radius::MD)
        .fill(p.field)
        .border(1.0, p.hairline)
        .focus_ring(2.0, 1.0, p.accent)
}

/// A masked single-line field (password / secret).
pub fn password_field(edit: &TextEdit, key: &str, label_text: &str) -> El {
    text_field(edit, key, label_text).secure()
}

/// A multiline editable area.
pub fn text_area(edit: &TextEdit, key: &str, label_text: &str, height: f32) -> El {
    let p = palette();
    text_input(edit, type_::BODY)
        .key(key)
        .label(label_text)
        .placeholder(label_text, p.muted)
        .color(p.text)
        .w_full()
        .h(height)
        .padding(10.0)
        .radius(theme::radius::MD)
        .fill(p.field)
        .border(1.0, p.hairline)
        .focus_ring(2.0, 1.0, p.accent)
}

/// A centered empty state.
pub fn empty_state(headline: &str, hint: &str) -> El {
    col()
        .w_full()
        .center()
        .gap(4.0)
        .padding(32.0)
        .child(text(headline).font(type_::TITLE).color(palette().text))
        .child(text(hint).font(type_::LABEL).color(palette().muted))
}

/// The "backend update pending" notice naming the migration file.
pub fn pending_notice(message: &str) -> El {
    let p = palette();
    row()
        .w_full()
        .gap(8.0)
        .padding(12.0)
        .radius(theme::radius::MD)
        .fill(p.upcoming.alpha(0.12))
        .border(1.0, p.upcoming.alpha(0.35))
        .child(text(message).font(type_::LABEL).color(p.text).wrap())
}

/// A full page: heading row, optional actions, then the body.
pub fn page(headline: &str, subtitle: &str, body: El) -> El {
    page_with_actions(headline, subtitle, None, body)
}

/// A full page with right-aligned header actions.
pub fn page_with_actions(headline: &str, subtitle: &str, actions: Option<El>, body: El) -> El {
    let p = palette();
    let mut header = row().w_full().center_y().gap(12.0).child(
        col()
            .gap(2.0)
            .grow(1.0)
            .child(
                text(headline)
                    .font(crate::theme::type_::HEADING)
                    .color(p.text),
            )
            .child(text(subtitle).font(type_::LABEL).color(p.muted)),
    );
    if let Some(actions) = actions {
        header = header.child(actions);
    }
    col()
        .w_full()
        .h_full()
        .min_w(0.0)
        .gap(18.0)
        .padding(24.0)
        .fill(p.canvas)
        .child(header)
        .child(body)
}

/// A scrollable vertical body.
pub fn scroll_body() -> El {
    col()
        .w_full()
        .grow(1.0)
        .min_h(0.0)
        .gap(16.0)
        .scroll(ScrollSpec::default())
        .scroll_edge_fade(16.0)
}

/// A centered modal dialog with a dimmed backdrop; \`dismiss\` runs on Escape or an outside click.
pub fn dialog<S: 'static>(dismiss: impl Fn(&mut S) + 'static, content: El) -> El {
    el().absolute(0.0, 0.0)
        .w_full()
        .h_full()
        .center()
        .fill(Color::srgba(0x000000A6))
        .child(content.modal(true, dismiss))
}

/// A small dot used as an unread/presence marker.
pub fn dot(color: Color) -> El {
    el().size(8.0, 8.0).radius(4.0).fill(color)
}
