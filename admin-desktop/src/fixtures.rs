//! Deterministic sample states for headless snapshot scenes and interaction tests.
//!
//! Never used by the normal run: `main` starts from `AppState::production`.

use std::sync::Arc;

use rune::TextEdit;

use crate::api_types::{
    AdminAnnouncement, AdminCompetition, AdminCourse, AdminQuestion, CompetitionEntry, ContentRow,
    Overview, StudentRow,
};
use crate::app::{AppState, Screen, StartupState};
use crate::auth::MemoryStore;
use crate::opencode::{ChatItem, ChatRole, SessionSummary};
use crate::screens::announcements::ComposeForm;
use crate::screens::competitions::{CompetitionForm, ConfirmAction, DetailTab};
use crate::screens::opencode_chat::{ServiceStatus, offline_message};
use crate::screens::questions::QuestionForm;
use crate::screens::sign_in::AuthMode;
use crate::supabase::MIGRATION;
use crate::ui::widgets::LoadState;

/// A signed-out state backed by an in-memory token store (no keyring, no network).
#[allow(dead_code)] // used by the Rune runtime tests
pub fn test_state() -> AppState {
    let mut state = AppState::with_store(Arc::new(MemoryStore::new()));
    state.screen = Screen::SignIn;
    state
}

/// A signed-in shell state (no real session; for layout and interaction tests only).
#[allow(dead_code)] // used by the Rune runtime tests
pub fn signed_in_state() -> AppState {
    let mut state = test_state();
    state.screen = Screen::Overview;
    state.admin_email = "admin@edunexa.example".to_string();
    state
}

/// Sample competitions covering every status pill.
pub fn competitions() -> Vec<AdminCompetition> {
    vec![
        AdminCompetition {
            id: "c-live".into(),
            title: "Weekly Logic Sprint".into(),
            description: Some("Five quick puzzles against the clock.".into()),
            start_at: Some("2026-12-19T18:00:00+05:30".into()),
            end_at: Some("2026-12-19T19:00:00+05:30".into()),
            registration_deadline: Some("2026-12-19T17:30:00+05:30".into()),
            status: "live".into(),
            points_available: 100,
            prize_inr: 500,
            entry_fee_inr: 0,
            image_url: None,
            registered_count: 42,
            attempt_count: 17,
            question_count: 5,
        },
        AdminCompetition {
            id: "c-next".into(),
            title: "Python Basics Round 2".into(),
            description: Some("Loops, lists and functions.".into()),
            start_at: Some("2026-12-21T10:00:00+05:30".into()),
            end_at: Some("2026-12-21T11:30:00+05:30".into()),
            registration_deadline: Some("2026-12-21T09:00:00+05:30".into()),
            status: "upcoming".into(),
            points_available: 150,
            prize_inr: 750,
            entry_fee_inr: 49,
            image_url: Some("/assets/competition-images/comp-0123456789abcdef.png".into()),
            registered_count: 18,
            attempt_count: 0,
            question_count: 8,
        },
        AdminCompetition {
            id: "c-past".into(),
            title: "November General Round".into(),
            description: Some("Mixed programming and aptitude.".into()),
            start_at: Some("2026-11-28T10:00:00+05:30".into()),
            end_at: Some("2026-11-28T11:00:00+05:30".into()),
            registration_deadline: Some("2026-11-28T09:00:00+05:30".into()),
            status: "completed".into(),
            points_available: 120,
            prize_inr: 600,
            entry_fee_inr: 0,
            image_url: None,
            registered_count: 63,
            attempt_count: 51,
            question_count: 10,
        },
        AdminCompetition {
            id: "c-cancelled".into(),
            title: "Rainy Day Special".into(),
            description: Some("Cancelled after the venue closed.".into()),
            start_at: Some("2026-12-10T10:00:00+05:30".into()),
            end_at: Some("2026-12-10T11:00:00+05:30".into()),
            registration_deadline: Some("2026-12-10T09:00:00+05:30".into()),
            status: "cancelled".into(),
            points_available: 80,
            prize_inr: 400,
            entry_fee_inr: 0,
            image_url: None,
            registered_count: 9,
            attempt_count: 0,
            question_count: 3,
        },
    ]
}

/// The seven real overview counts (fixture values for snapshots only).
pub fn overview() -> Overview {
    Overview {
        students: 128,
        courses: 6,
        published_courses: 4,
        live_competitions: 1,
        upcoming_competitions: 1,
        registrations: 132,
        attempts: 68,
    }
}

/// Sample exam questions (one string-option question, one legacy object-option question).
pub fn questions() -> Vec<AdminQuestion> {
    vec![
        AdminQuestion {
            id: "q-1".into(),
            question_text: "What does 2 + 2 equal?".into(),
            options: serde_json::json!(["3", "4", "5"]),
            correct_answer: "4".into(),
            points: 10,
            sort_order: 0,
        },
        AdminQuestion {
            id: "q-2".into(),
            question_text: "Which Rust type is a growable list?".into(),
            options: serde_json::json!([
                { "value": "vec", "label": "Vec<T>" },
                { "value": "array", "label": "[T; N]" }
            ]),
            correct_answer: "vec".into(),
            points: 15,
            sort_order: 1,
        },
    ]
}

/// Sample entries mixing submitted and unsubmitted registrations.
pub fn entries() -> Vec<CompetitionEntry> {
    vec![
        CompetitionEntry {
            full_name: "Asha Menon".into(),
            email: "asha@example.com".into(),
            registration_status: "registered".into(),
            registered_at: "2026-12-19T16:40:00+05:30".into(),
            submitted_at: Some("2026-12-19T18:20:00+05:30".into()),
            score: Some(40),
            correct_answers: Some(4),
            total_questions: Some(5),
            points_awarded: Some(40),
        },
        CompetitionEntry {
            full_name: "Ravi Kumar".into(),
            email: "ravi@example.com".into(),
            registration_status: "registered".into(),
            registered_at: "2026-12-19T17:05:00+05:30".into(),
            submitted_at: None,
            score: None,
            correct_answers: None,
            total_questions: None,
            points_awarded: None,
        },
        CompetitionEntry {
            full_name: "Meera Iyer".into(),
            email: "meera@example.com".into(),
            registration_status: "registered".into(),
            registered_at: "2026-12-19T16:10:00+05:30".into(),
            submitted_at: Some("2026-12-19T18:05:00+05:30".into()),
            score: Some(50),
            correct_answers: Some(5),
            total_questions: Some(5),
            points_awarded: Some(50),
        },
    ]
}

/// Sample announcements, one active and one hidden.
pub fn announcements() -> Vec<AdminAnnouncement> {
    vec![
        AdminAnnouncement {
            id: "a-1".into(),
            title: "New competition this weekend".into(),
            body: "The Weekly Logic Sprint starts Saturday at 6 PM IST. Register from the competitions page.".into(),
            is_active: true,
            created_at: "2026-12-18T10:00:00+05:30".into(),
        },
        AdminAnnouncement {
            id: "a-2".into(),
            title: "Platform maintenance".into(),
            body: "EduNexa will be read-only on Sunday morning while we upgrade the database.".into(),
            is_active: false,
            created_at: "2026-12-15T21:30:00+05:30".into(),
        },
    ]
}

/// Sample students.
pub fn students() -> Vec<StudentRow> {
    vec![
        StudentRow {
            full_name: "Asha Menon".into(),
            email: "asha@example.com".into(),
            joined_at: Some("2026-06-14T09:10:00+05:30".into()),
            enrollment_count: 3,
            attempt_count: 12,
            total_points: 480,
        },
        StudentRow {
            full_name: "Ravi Kumar".into(),
            email: "ravi@example.com".into(),
            joined_at: Some("2026-07-02T18:45:00+05:30".into()),
            enrollment_count: 1,
            attempt_count: 4,
            total_points: 130,
        },
        StudentRow {
            full_name: "Meera Iyer".into(),
            email: "meera@example.com".into(),
            joined_at: None,
            enrollment_count: 2,
            attempt_count: 7,
            total_points: 260,
        },
    ]
}

/// Sample courses.
pub fn courses() -> Vec<AdminCourse> {
    vec![
        AdminCourse {
            id: "c-1".into(),
            title: "Python Basics".into(),
            programming_language: "Python".into(),
            level: "Beginner".into(),
            price_inr: Some(499),
            price_approved: true,
            is_published: true,
            module_count: 2,
            lesson_count: 3,
        },
        AdminCourse {
            id: "c-2".into(),
            title: "Rust for Web".into(),
            programming_language: "Rust".into(),
            level: "Intermediate".into(),
            price_inr: Some(899),
            price_approved: false,
            is_published: false,
            module_count: 1,
            lesson_count: 1,
        },
    ]
}

/// Sample content rows for the content editor (module B sorts after module A).
pub fn content_rows() -> Vec<ContentRow> {
    let row = |module: &str,
               module_title: &str,
               module_order: i64,
               lesson: Option<&str>,
               lesson_title: &str,
               lesson_order: Option<i64>| ContentRow {
        module_id: module.into(),
        module_title: module_title.into(),
        module_description: format!("{module_title} description"),
        module_sort_order: module_order,
        lesson_id: lesson.map(str::to_string),
        lesson_title: lesson.map(|_| lesson_title.to_string()),
        lesson_content: lesson.map(|_| format!("{lesson_title} body")),
        lesson_sort_order: lesson_order,
        lesson_is_published: lesson.map(|_| true),
    };
    vec![
        row(
            "m-1",
            "Getting started",
            1,
            Some("l-1"),
            "Install Python",
            Some(1),
        ),
        row(
            "m-1",
            "Getting started",
            1,
            Some("l-2"),
            "Your first program",
            Some(2),
        ),
        row("m-2", "Empty module", 2, None, "", None),
    ]
}

/// Sample OpenCode sessions, newest first.
pub fn chat_sessions() -> Vec<SessionSummary> {
    vec![
        SessionSummary {
            id: "s-2".into(),
            title: "Debug the competition filter".into(),
            updated_at: Some("2026-12-19T11:42:00+05:30".into()),
        },
        SessionSummary {
            id: "s-1".into(),
            title: "Draft the admin desktop plan".into(),
            updated_at: Some("2026-12-18T20:10:00+05:30".into()),
        },
        SessionSummary {
            id: "s-0".into(),
            title: "Migration review notes".into(),
            updated_at: None,
        },
    ]
}

fn open_live_detail(state: &mut AppState, tab: DetailTab) {
    state.screen = Screen::Competitions;
    state.admin_email = "admin@edunexa.example".to_string();
    state.competitions.list = LoadState::Ready(competitions());
    state.open_competition_detail("c-live");
    if let Some(detail) = &mut state.competitions.detail {
        detail.tab = tab;
        detail.questions = LoadState::Ready(questions());
        detail.entries = LoadState::Ready(entries());
    }
}

fn pending<T>(message: &str) -> LoadState<T> {
    LoadState::BackendPending(message.to_string())
}

/// Applies one named snapshot scene.
pub fn apply_scene(state: &mut AppState, name: &str) {
    match name {
        "sign_in" => {
            state.screen = Screen::SignIn;
            state.startup = StartupState::Idle;
        }
        "sign_in_error" => {
            state.screen = Screen::SignIn;
            state.sign_in.email = TextEdit::new("admin@edunexa.example");
            state.sign_in.error = Some("Email or password is incorrect.".to_string());
        }
        "sign_up" => {
            state.screen = Screen::SignIn;
            state.sign_in.mode = AuthMode::CreateAccount;
            state.sign_in.email = TextEdit::new("admin@edunexa.example");
        }
        "settings" => {
            state.screen = Screen::Settings;
            state.admin_email = "admin@edunexa.example".to_string();
            state.settings.static_assets_dir =
                TextEdit::new(state.config.static_assets_dir.clone());
            state.settings.opencode_dir = TextEdit::new(state.config.opencode_dir.clone());
            state.settings.service = LoadState::Ready("Online · 0.0.0-dev-1496".to_string());
        }
        "shell_overview_fixture" => {
            state.screen = Screen::Overview;
            state.admin_email = "admin@edunexa.example".to_string();
        }
        "overview" => {
            state.screen = Screen::Overview;
            state.admin_email = "admin@edunexa.example".to_string();
            state.overview.overview = LoadState::Ready(overview());
            state.overview.competitions = LoadState::Ready(competitions());
        }
        "overview_pending" => {
            state.screen = Screen::Overview;
            state.admin_email = "admin@edunexa.example".to_string();
            state.overview.overview = pending(&format!(
                "Backend update pending for overview. Apply {MIGRATION} to Supabase, then retry."
            ));
        }
        "competitions" => {
            state.screen = Screen::Competitions;
            state.admin_email = "admin@edunexa.example".to_string();
            state.competitions.list = LoadState::Ready(competitions());
        }
        "competitions_launch" => {
            apply_scene(state, "competitions");
            state.competitions.form = Some(CompetitionForm::new());
        }
        "competitions_edit" => {
            apply_scene(state, "competitions");
            let first = competitions().remove(0);
            state.competitions.form = Some(CompetitionForm::from_competition(&first));
        }
        "competitions_cancelled" => {
            apply_scene(state, "competitions");
            state.competitions.confirm = Some(ConfirmAction::SetCancelled {
                id: "c-next".into(),
                title: "Python Basics Round 2".into(),
                cancelled: true,
            });
        }
        "questions" => open_live_detail(state, DetailTab::Questions),
        "question_edit" => {
            open_live_detail(state, DetailTab::Questions);
            if let Some(detail) = &mut state.competitions.detail {
                detail.question_form = Some(QuestionForm::from_question(&questions()[0]));
            }
        }
        "questions_pending" => {
            open_live_detail(state, DetailTab::Questions);
            if let Some(detail) = &mut state.competitions.detail {
                detail.questions = pending(&format!(
                    "Backend update pending for questions. Apply {MIGRATION} to Supabase, then retry."
                ));
            }
        }
        "entries" => open_live_detail(state, DetailTab::Entries),
        "entries_pending" => {
            open_live_detail(state, DetailTab::Entries);
            if let Some(detail) = &mut state.competitions.detail {
                detail.entries = pending(&format!(
                    "Backend update pending for entries. Apply {MIGRATION} to Supabase, then retry."
                ));
            }
        }
        "announcements" => {
            state.screen = Screen::Announcements;
            state.admin_email = "admin@edunexa.example".to_string();
            state.announcements.list = LoadState::Ready(announcements());
        }
        "announcements_compose" => {
            apply_scene(state, "announcements");
            state.announcements.compose = Some(ComposeForm::new());
        }
        "announcements_pending" => {
            state.screen = Screen::Announcements;
            state.admin_email = "admin@edunexa.example".to_string();
            state.announcements.list = pending(&format!(
                "Backend update pending for announcements. Apply {MIGRATION} to Supabase, then retry."
            ));
        }
        "students" => {
            state.screen = Screen::Students;
            state.admin_email = "admin@edunexa.example".to_string();
            state.students.list = LoadState::Ready(students());
        }
        "courses" => {
            state.screen = Screen::Courses;
            state.admin_email = "admin@edunexa.example".to_string();
            state.courses.list = LoadState::Ready(courses());
        }
        "opencode_sessions" => {
            state.screen = Screen::Opencode;
            state.admin_email = "admin@edunexa.example".to_string();
            state.chat.service = ServiceStatus::Online("0.0.0-dev-1496".to_string());
            state.chat.sessions = LoadState::Ready(chat_sessions());
        }
        "opencode_chat" => {
            apply_scene(state, "opencode_sessions");
            state.chat.selected = Some("s-2".to_string());
            state.chat.messages = vec![
                ChatItem { role: ChatRole::User, text: "The competition list shows a cancelled row twice. Can you look?".into() },
                ChatItem { role: ChatRole::Assistant, text: "I checked the filter: cancelled rows are only listed once, in the Cancelled tab and in All. If you still see a duplicate, send me the row title and I will trace it.".into() },
                ChatItem { role: ChatRole::User, text: "It was a stale window. Thanks!".into() },
            ];
            state.chat.active = true;
            state.chat.pending_permissions = 1;
            state.chat.composer = TextEdit::new("One more question: ");
        }
        "opencode_offline" => {
            state.screen = Screen::Opencode;
            state.admin_email = "admin@edunexa.example".to_string();
            state.chat.service = ServiceStatus::Offline(offline_message(
                "Could not read C:\\Users\\you\\.local\\state\\opencode\\service.json: file not found",
            ));
        }
        "courses_content" => {
            apply_scene(state, "courses");
            state.courses.content_for = Some("c-1".to_string());
            state.courses.content = LoadState::Ready(content_rows());
            state.courses.rebuild_edits();
        }
        _ => {}
    }
}
