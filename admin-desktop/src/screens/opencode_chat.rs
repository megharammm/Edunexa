//! OpenCode chat screen: local service status, sessions and the conversation.

use std::time::Duration;

use rune::tok::type_;
use rune::{El, ScrollSpec, TextEdit, Tx, Waker, col, row, text, text_input};

use crate::api_types::fmt_ist;
use crate::app::{AppState, Screen};
use crate::opencode::{
    ChatItem, ChatRole, OpencodeClient, ServiceInfo, SessionSummary, default_service_path,
    read_service_info,
};
use crate::theme;
use crate::ui::widgets::{self, LoadState, Task};

/// How the local OpenCode service looks right now.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ServiceStatus {
    Connecting,
    Online(String),
    Offline(String),
}

impl ServiceStatus {
    pub fn is_online(&self) -> bool {
        matches!(self, ServiceStatus::Online(_))
    }

    pub fn is_offline(&self) -> bool {
        matches!(self, ServiceStatus::Offline(_))
    }
}

/// A readable offline line: what to do, then the technical detail.
pub fn offline_message(error: &str) -> String {
    format!("OpenCode service is not running. Start OpenCode, then press Retry. ({error})")
}

/// How long between message polls while a session is open.
pub const POLL_INTERVAL: Duration = Duration::from_millis(1500);

/// Latest server list wins; consecutive identical bubbles are collapsed, and an empty
/// answer keeps the previous history (a transient answer never blanks the chat).
pub fn merge_chat_items(prev: &[ChatItem], next: Vec<ChatItem>) -> Vec<ChatItem> {
    if next.is_empty() {
        return prev.to_vec();
    }
    let mut merged: Vec<ChatItem> = Vec::with_capacity(next.len());
    for item in next {
        let duplicate = merged
            .last()
            .map(|last: &ChatItem| last.role == item.role && last.text == item.text)
            .unwrap_or(false);
        if !duplicate {
            merged.push(item);
        }
    }
    merged
}

/// Whether the composer can send right now.
pub fn can_send(chat: &ChatState) -> bool {
    chat.selected.is_some() && !chat.composer.text.trim().is_empty() && !chat.sending
}

/// Chat screen state and worker slots.
pub struct ChatState {
    pub service: ServiceStatus,
    pub sessions: LoadState<Vec<SessionSummary>>,
    pub selected: Option<String>,
    pub messages: Vec<ChatItem>,
    /// The selected session is running a turn.
    pub active: bool,
    /// Permission requests waiting in the selected session.
    pub pending_permissions: usize,
    pub composer: TextEdit,
    pub sending: bool,
    pub last_error: Option<String>,
    /// The prompt text that was sent; the composer clears only if it is unchanged.
    pub last_sent: String,
    /// Next message poll time (frame clock seconds).
    pub next_poll_at: f64,
    pub connect_task: Task<Result<(ServiceInfo, String), String>>,
    pub sessions_task: Task<Result<Vec<SessionSummary>, String>>,
    pub create_task: Task<Result<SessionSummary, String>>,
    pub messages_task: Task<Result<(String, Vec<ChatItem>), String>>,
    pub active_task: Task<Result<Vec<String>, String>>,
    pub permission_task: Task<Result<(String, usize), String>>,
    pub send_task: Task<Result<(), String>>,
    pub interrupt_task: Task<Result<(), String>>,
}

impl Default for ChatState {
    fn default() -> Self {
        ChatState {
            service: ServiceStatus::Connecting,
            sessions: LoadState::Idle,
            selected: None,
            messages: Vec::new(),
            active: false,
            pending_permissions: 0,
            composer: TextEdit::new(""),
            sending: false,
            last_error: None,
            last_sent: String::new(),
            next_poll_at: 0.0,
            connect_task: Task::default(),
            sessions_task: Task::default(),
            create_task: Task::default(),
            messages_task: Task::default(),
            active_task: Task::default(),
            permission_task: Task::default(),
            send_task: Task::default(),
            interrupt_task: Task::default(),
        }
    }
}

impl ChatState {
    pub fn set_waker(&self, waker: &Waker) {
        self.connect_task.set_waker(waker);
        self.sessions_task.set_waker(waker);
        self.create_task.set_waker(waker);
        self.messages_task.set_waker(waker);
        self.active_task.set_waker(waker);
        self.permission_task.set_waker(waker);
        self.send_task.set_waker(waker);
        self.interrupt_task.set_waker(waker);
    }

    /// Title of the selected session.
    pub fn selected_title(&self) -> Option<String> {
        let selected = self.selected.as_deref()?;
        self.sessions
            .ready()
            .and_then(|list| list.iter().find(|session| session.id == selected))
            .map(|session| session.title.clone())
    }
}

fn http_client() -> reqwest::blocking::Client {
    reqwest::blocking::Client::builder()
        .timeout(Duration::from_secs(15))
        .build()
        .unwrap_or_else(|_| reqwest::blocking::Client::new())
}

impl AppState {
    /// Shows the chat screen, connecting (or polling) as needed.
    pub fn open_opencode(&mut self) {
        self.screen = Screen::Opencode;
        if self.chat.service.is_online() {
            self.poll_chat_now();
        } else {
            self.connect_opencode();
        }
    }

    /// Discovers the local service and checks it.
    pub fn connect_opencode(&mut self) {
        self.chat.service = ServiceStatus::Connecting;
        self.chat.last_error = None;
        self.chat.connect_task.submit(|| {
            let info = read_service_info(&default_service_path())?;
            let client = OpencodeClient::new(info.clone(), http_client());
            let info_json = client.info()?;
            let version = info_json
                .get("version")
                .and_then(serde_json::Value::as_str)
                .unwrap_or("unknown version")
                .to_string();
            Ok((info, version))
        });
    }

    /// Reloads the session list for the configured directory.
    pub fn reload_chat_sessions(&mut self) {
        let Some(client) = self.opencode.clone() else {
            return;
        };
        let directory = self.config.opencode_dir.clone();
        self.chat.sessions = LoadState::Loading;
        self.chat
            .sessions_task
            .submit(move || client.list_sessions(&directory));
    }

    /// Starts a new root session in the configured directory.
    pub fn new_chat_session(&mut self) {
        let Some(client) = self.opencode.clone() else {
            return;
        };
        let directory = self.config.opencode_dir.clone();
        self.chat
            .create_task
            .submit(move || client.create_session(&directory));
    }

    /// Selects a session and loads it right away.
    pub fn select_chat_session(&mut self, id: &str) {
        if self.chat.selected.as_deref() == Some(id) {
            return;
        }
        self.chat.selected = Some(id.to_string());
        self.chat.messages.clear();
        self.chat.active = false;
        self.chat.pending_permissions = 0;
        self.chat.last_error = None;
        self.poll_chat_now();
    }

    /// Asks for messages/active/permissions on the next frame.
    pub fn poll_chat_now(&mut self) {
        self.chat.next_poll_at = 0.0;
    }

    fn poll_chat_messages(&mut self) {
        let (Some(client), Some(session)) = (self.opencode.clone(), self.chat.selected.clone())
        else {
            return;
        };
        let messages_client = client.clone();
        let session_for_messages = session.clone();
        self.chat.messages_task.submit(move || {
            messages_client
                .messages(&session_for_messages)
                .map(|items| (session_for_messages, items))
        });
        self.chat
            .active_task
            .submit(move || client.active_sessions());
        let permission_client = self.opencode.clone().expect("checked above");
        self.chat.permission_task.submit(move || {
            permission_client
                .pending_permissions(&session)
                .map(|count| (session, count))
        });
    }

    /// Sends the composer text to the selected session.
    pub fn send_chat(&mut self) {
        if !can_send(&self.chat) {
            return;
        }
        let Some(client) = self.opencode.clone() else {
            return;
        };
        let Some(session) = self.chat.selected.clone() else {
            return;
        };
        let message = self.chat.composer.text.trim().to_string();
        self.chat.last_sent = message.clone();
        self.chat.sending = true;
        self.chat.last_error = None;
        self.chat
            .send_task
            .submit(move || client.send_prompt(&session, &message));
    }

    /// Stops the running turn of the selected session.
    pub fn stop_chat(&mut self) {
        let Some(client) = self.opencode.clone() else {
            return;
        };
        let Some(session) = self.chat.selected.clone() else {
            return;
        };
        self.chat
            .interrupt_task
            .submit(move || client.interrupt(&session));
    }

    /// Drains chat work and keeps the 1.5 s poll going while a session is open.
    pub fn poll_chat(&mut self, now: f64, tx: &mut Tx) -> bool {
        let mut changed = false;
        if let Some(result) = self.chat.connect_task.poll() {
            match result {
                Ok((info, version)) => {
                    self.opencode = Some(OpencodeClient::new(info, http_client()));
                    self.chat.service = ServiceStatus::Online(version);
                    self.reload_chat_sessions();
                }
                Err(error) => self.chat.service = ServiceStatus::Offline(offline_message(&error)),
            }
            changed = true;
        }
        if let Some(result) = self.chat.sessions_task.poll() {
            self.chat.sessions = match result {
                Ok(list) => LoadState::Ready(list),
                Err(error) => LoadState::Error(error),
            };
            changed = true;
        }
        if let Some(result) = self.chat.create_task.poll() {
            match result {
                Ok(summary) => {
                    self.chat.selected = Some(summary.id);
                    self.chat.messages.clear();
                    self.reload_chat_sessions();
                    self.poll_chat_now();
                }
                Err(error) => self.chat.last_error = Some(error),
            }
            changed = true;
        }
        if let Some(result) = self.chat.messages_task.poll() {
            match result {
                Ok((session, items)) => {
                    if self.chat.selected.as_deref() == Some(session.as_str()) {
                        self.chat.messages = merge_chat_items(&self.chat.messages, items);
                        self.chat.last_error = None;
                    }
                }
                Err(error) => self.chat.last_error = Some(error),
            }
            changed = true;
        }
        if let Some(result) = self.chat.active_task.poll() {
            if let (Ok(active), Some(selected)) = (result, &self.chat.selected) {
                self.chat.active = active.contains(selected);
            }
            changed = true;
        }
        if let Some(result) = self.chat.permission_task.poll() {
            if let (Ok((session, count)), Some(selected)) = (result, &self.chat.selected) {
                if &session == selected {
                    self.chat.pending_permissions = count;
                }
            }
            changed = true;
        }
        if let Some(result) = self.chat.send_task.poll() {
            match result {
                Ok(()) => {
                    self.chat.sending = false;
                    // Keep anything typed while the request was in flight.
                    if self.chat.composer.text == self.chat.last_sent {
                        self.chat.composer.clear();
                    }
                    self.poll_chat_now();
                }
                Err(error) => {
                    self.chat.sending = false;
                    self.chat.last_error = Some(error);
                }
            }
            changed = true;
        }
        if let Some(result) = self.chat.interrupt_task.poll() {
            if let Err(error) = result {
                self.chat.last_error = Some(error);
            }
            self.poll_chat_now();
            changed = true;
        }
        if self.screen == Screen::Opencode
            && self.chat.service.is_online()
            && self.chat.selected.is_some()
            && now >= self.chat.next_poll_at
        {
            self.poll_chat_messages();
            self.chat.next_poll_at = now + POLL_INTERVAL.as_secs_f64();
            tx.wake_after(POLL_INTERVAL);
        }
        changed
    }
}

/// The OpenCode chat page.
pub fn view(state: &AppState) -> El {
    let p = theme::palette();
    let chat = &state.chat;
    let mut sessions = col()
        .w_full()
        .grow(1.0)
        .min_h(0.0)
        .gap(2.0)
        .scroll(ScrollSpec::default());
    match &chat.sessions {
        LoadState::Idle | LoadState::Loading if chat.service.is_offline() => {
            sessions = sessions.child(widgets::muted("Connect to OpenCode to list sessions."));
        }
        LoadState::Idle | LoadState::Loading => {
            sessions = sessions.child(widgets::loading_line("Loading sessions…"));
        }
        LoadState::BackendPending(message) | LoadState::Error(message) => {
            sessions = sessions.child(widgets::error_line(message.clone()));
        }
        LoadState::Ready(list) => {
            if list.is_empty() {
                sessions = sessions.child(widgets::muted("No sessions yet. Start a new chat."));
            }
            for session in list {
                let selected = chat.selected.as_deref() == Some(session.id.as_str());
                let id = session.id.clone();
                let updated = session
                    .updated_at
                    .as_deref()
                    .map(fmt_ist)
                    .unwrap_or_else(|| "No date".to_string());
                sessions = sessions.child(
                    col()
                        .key(format!("session-{}", session.id))
                        .role("button")
                        .focusable(true)
                        .w_full()
                        .gap(1.0)
                        .padding(8.0)
                        .radius(theme::radius::MD)
                        .fill(if selected {
                            p.hover
                        } else {
                            p.canvas.alpha(0.0)
                        })
                        .hover(p.hover)
                        .on_press(move |s: &mut AppState| s.select_chat_session(&id))
                        .child(
                            text(session.title.clone())
                                .font(type_::LABEL)
                                .color(if selected { p.text } else { p.muted })
                                .w_full()
                                .wrap(),
                        )
                        .child(text(updated).font(type_::LABEL).color(p.muted)),
                );
            }
        }
    }
    let left = col()
        .w(280.0)
        .h_full()
        .gap(8.0)
        .padding(12.0)
        .fill(p.sidebar)
        .border_sides([0.0, 1.0, 0.0, 0.0], p.hairline)
        .child(
            row()
                .w_full()
                .center_y()
                .gap(8.0)
                .child(text("Sessions").font(type_::TITLE).color(p.text).grow(1.0))
                .child(
                    widgets::secondary_button("New chat")
                        .key("chat-new")
                        .on_press(|s: &mut AppState| s.new_chat_session()),
                ),
        )
        .child(sessions)
        .child(widgets::muted(format!(
            "Project: {}",
            state.config.opencode_dir
        )));
    let mut right = col()
        .w_full()
        .grow(1.0)
        .min_h(0.0)
        .h_full()
        .gap(8.0)
        .padding(12.0);
    right = match &chat.service {
        ServiceStatus::Connecting => right.child(widgets::loading_line("Connecting to OpenCode…")),
        ServiceStatus::Offline(error) => right.child(widgets::error_line(error.clone())).child(
            row().w_full().child(
                widgets::primary_button("Retry")
                    .key("chat-retry")
                    .on_press(|s: &mut AppState| s.connect_opencode()),
            ),
        ),
        ServiceStatus::Online(_) => {
            let title = chat
                .selected_title()
                .unwrap_or_else(|| "Pick a session".to_string());
            let status = if chat.active {
                widgets::pill("Running", p.live)
            } else {
                widgets::pill("Idle", p.muted)
            };
            let header = row()
                .w_full()
                .center_y()
                .gap(8.0)
                .child(text(title).font(type_::TITLE).color(p.text).grow(1.0))
                .child(status)
                .child(
                    widgets::danger_button("Stop")
                        .key("chat-stop")
                        .disabled(!chat.active)
                        .on_press(|s: &mut AppState| s.stop_chat()),
                );
            let mut history = col().w_full().gap(8.0).padding(8.0);
            if chat.messages.is_empty() {
                history = history.child(widgets::empty_state(
                    "No messages yet",
                    "Type below to start the conversation.",
                ));
            }
            for (index, item) in chat.messages.iter().enumerate() {
                let (fill, color, headline) = match item.role {
                    ChatRole::User => (p.accent.alpha(0.16), p.text, "You"),
                    ChatRole::Assistant => (p.panel, p.text, "Assistant"),
                };
                history = history.child(
                    col()
                        .key(format!("chat-item-{index}"))
                        .w_full()
                        .gap(2.0)
                        .padding(10.0)
                        .radius(theme::radius::MD)
                        .fill(fill)
                        .child(text(headline.to_string()).font(type_::LABEL).color(p.muted))
                        .child(
                            text(item.text.clone())
                                .font(type_::BODY)
                                .color(color)
                                .w_full()
                                .wrap(),
                        ),
                );
            }
            let mut pane = col().w_full().grow(1.0).min_h(0.0).gap(8.0).child(header);
            if chat.pending_permissions > 0 {
                pane = pane.child(widgets::pending_notice(&format!(
                    "Waiting for approval ({} request). Open OpenCode to approve.",
                    chat.pending_permissions
                )));
            }
            if let Some(error) = &chat.last_error {
                pane = pane.child(widgets::error_line(error.clone()));
            }
            let composer = text_input(&chat.composer, type_::BODY)
                .key("chat-composer")
                .label("Message")
                .placeholder(
                    "Message OpenCode (Enter sends, Shift+Enter adds a line)",
                    p.muted,
                )
                .color(p.text)
                .w_full()
                .grow(1.0)
                .h(64.0)
                .padding(10.0)
                .radius(theme::radius::MD)
                .fill(p.field)
                .border(1.0, p.hairline)
                .on_edit(|s: &mut AppState| &mut s.chat.composer)
                .on_submit(|s: &mut AppState, _| s.send_chat());
            let send = widgets::primary_button("Send")
                .key("chat-send")
                .disabled(!can_send(chat))
                .on_press(|s: &mut AppState| s.send_chat());
            pane.child(
                col()
                    .w_full()
                    .grow(1.0)
                    .min_h(0.0)
                    .scroll(ScrollSpec::stick_bottom())
                    .child(history),
            )
            .child(
                row()
                    .w_full()
                    .gap(8.0)
                    .center_y()
                    .child(composer)
                    .child(send),
            )
        }
    };
    row()
        .w_full()
        .h_full()
        .fill(p.canvas)
        .child(left)
        .child(right)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn merge_chat_items_dedupes_and_replaces() {
        let prev = vec![
            ChatItem {
                role: ChatRole::User,
                text: "hi".into(),
            },
            ChatItem {
                role: ChatRole::Assistant,
                text: "hello".into(),
            },
        ];
        let next = vec![
            ChatItem {
                role: ChatRole::User,
                text: "hi".into(),
            },
            ChatItem {
                role: ChatRole::Assistant,
                text: "hello".into(),
            },
            ChatItem {
                role: ChatRole::Assistant,
                text: "hello".into(),
            },
            ChatItem {
                role: ChatRole::Assistant,
                text: "world".into(),
            },
        ];
        assert_eq!(
            merge_chat_items(&prev, next),
            vec![
                ChatItem {
                    role: ChatRole::User,
                    text: "hi".into()
                },
                ChatItem {
                    role: ChatRole::Assistant,
                    text: "hello".into()
                },
                ChatItem {
                    role: ChatRole::Assistant,
                    text: "world".into()
                },
            ]
        );
        // The latest list wins: an older longer history is replaced.
        let shorter = vec![ChatItem {
            role: ChatRole::User,
            text: "hi".into(),
        }];
        assert_eq!(
            merge_chat_items(&prev, shorter),
            vec![ChatItem {
                role: ChatRole::User,
                text: "hi".into()
            }]
        );
        // An empty answer keeps what is on screen.
        assert_eq!(merge_chat_items(&prev, Vec::new()), prev);
    }

    #[test]
    fn send_blocked_when_empty_or_no_session() {
        let mut chat = ChatState::default();
        assert!(!can_send(&chat), "no session and empty");
        chat.selected = Some("s1".into());
        assert!(!can_send(&chat), "empty composer");
        chat.composer = TextEdit::new("hello");
        assert!(can_send(&chat));
        chat.sending = true;
        assert!(!can_send(&chat), "already sending");
    }

    #[test]
    fn offline_state_from_missing_service_file_is_readable() {
        let dir = tempfile::tempdir().unwrap();
        let missing = dir.path().join("service.json");
        let error = read_service_info(&missing).unwrap_err();
        let status = ServiceStatus::Offline(offline_message(&error));
        assert!(status.is_offline());
        let ServiceStatus::Offline(text) = &status else {
            panic!("expected offline")
        };
        let message = text.to_lowercase();
        assert!(message.contains("opencode"), "{message}");
        assert!(
            message.contains("start") && message.contains("retry"),
            "{message}"
        );
    }

    #[test]
    #[ignore = "needs the local OpenCode service; read-only, lists sessions only"]
    fn live_opencode_lists_sessions() {
        let client = OpencodeClient::connect_default().expect("OpenCode service");
        let sessions = client.list_sessions(r"D:\EduNexa").expect("sessions");
        println!("{} sessions", sessions.len());
    }
}
