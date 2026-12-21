//! Supabase PostgREST RPC client used by every screen.
//!
//! Every call maps server failures to [`ApiError`]: a 401 refreshes the session once and
//! retries; a missing RPC becomes [`ApiError::BackendPending`] naming the migration to apply;
//! anything else becomes a readable message or a network error.

use std::sync::{Arc, Mutex};

use serde::de::DeserializeOwned;
use serde_json::Value;

use crate::api_types::{
    AdminAnnouncement, AdminCompetition, AdminCourse, AdminQuestion, CompetitionEntry,
    CompetitionInput, ContentRow, Overview, QuestionInput, StudentRow, ist_rfc3339,
    options_to_json, validate_announcement, validate_question_input,
};
use crate::auth::{AuthClient, TokenStore, Tokens};

/// The migration adding the desktop-only RPCs.
pub const MIGRATION: &str = "20261219120000_admin_desktop_control.sql";

/// A failed RPC, already classified for the screen to show.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ApiError {
    /// No usable session: sign in again.
    Unauthorized,
    /// The backend has not had the desktop migration applied yet.
    BackendPending { feature: String, migration: String },
    /// The server refused the call with a readable reason.
    Message(String),
    /// The request never reached the server.
    Network(String),
}

impl ApiError {
    /// The text a screen should show.
    pub fn user_message(&self) -> String {
        match self {
            ApiError::Unauthorized => "Your session expired. Sign in again.".to_string(),
            ApiError::BackendPending { feature, migration } => format!(
                "Backend update pending for {feature}. Apply {migration} to Supabase, then retry."
            ),
            ApiError::Message(text) | ApiError::Network(text) => text.clone(),
        }
    }
}

impl std::fmt::Display for ApiError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(&self.user_message())
    }
}

impl std::error::Error for ApiError {}

/// Blocking RPC client. Holds the current session in memory; the refresh token lives in the
/// shared [`TokenStore`].
pub struct SupabaseClient {
    base_url: String,
    publishable_key: String,
    auth: Arc<AuthClient>,
    store: Arc<dyn TokenStore>,
    http: reqwest::blocking::Client,
    session: Mutex<Option<Tokens>>,
    /// Serializes the refresh-on-401 so concurrent RPCs never burn one rotating token.
    refresh_lock: Mutex<()>,
    /// Set when the session is gone; the app shell signs out on the next poll.
    expired: std::sync::atomic::AtomicBool,
}

impl SupabaseClient {
    pub fn new(
        base_url: String,
        publishable_key: String,
        auth: Arc<AuthClient>,
        store: Arc<dyn TokenStore>,
        http: reqwest::blocking::Client,
    ) -> Self {
        SupabaseClient {
            base_url: base_url.trim_end_matches('/').to_string(),
            publishable_key,
            auth,
            store,
            http,
            session: Mutex::new(None),
            refresh_lock: Mutex::new(()),
            expired: std::sync::atomic::AtomicBool::new(false),
        }
    }

    /// True once the session died (a 401 that could not be refreshed); resets the flag.
    pub fn take_expired(&self) -> bool {
        self.expired
            .swap(false, std::sync::atomic::Ordering::SeqCst)
    }

    fn mark_expired(&self) {
        self.expired
            .store(true, std::sync::atomic::Ordering::SeqCst);
    }

    /// Remembers the signed-in session.
    pub fn set_session(&self, tokens: Tokens) {
        if let Ok(mut guard) = self.session.lock() {
            *guard = Some(tokens);
        }
    }

    /// Forgets the session (sign out or an expired refresh token).
    pub fn clear_session(&self) {
        if let Ok(mut guard) = self.session.lock() {
            *guard = None;
        }
    }

    /// The current access token, if signed in.
    #[cfg(test)]
    pub fn access_token(&self) -> Option<String> {
        self.session
            .lock()
            .ok()
            .and_then(|guard| guard.as_ref().map(|tokens| tokens.access_token.clone()))
    }

    fn send(&self, name: &str, body: &Value, access: &str) -> Result<(u16, String), ApiError> {
        let response = self
            .http
            .post(format!("{}/rest/v1/rpc/{name}", self.base_url))
            .header("apikey", &self.publishable_key)
            .bearer_auth(access)
            .json(body)
            .send()
            .map_err(|error| ApiError::Network(network_message(&error)))?;
        let status = response.status().as_u16();
        let text = response.text().unwrap_or_default();
        Ok((status, text))
    }

    fn map_response(&self, feature: &str, status: u16, text: String) -> Result<String, ApiError> {
        if (200..300).contains(&status) {
            return Ok(text);
        }
        if status == 404
            || text.contains("PGRST202")
            || text.contains("Could not find the function")
        {
            return Err(ApiError::BackendPending {
                feature: feature.to_string(),
                migration: MIGRATION.to_string(),
            });
        }
        if status == 401 {
            self.clear_session();
            self.store.clear();
            self.mark_expired();
            return Err(ApiError::Unauthorized);
        }
        Err(ApiError::Message(extract_message(&text)))
    }

    /// Runs one RPC with the current session, refreshing once on a 401.
    fn rpc_raw(&self, feature: &str, name: &str, body: &Value) -> Result<String, ApiError> {
        let (access, refresh) = {
            let guard = self
                .session
                .lock()
                .map_err(|_| ApiError::Message("The session lock was poisoned.".into()))?;
            let tokens = guard.as_ref().ok_or(ApiError::Unauthorized)?;
            (tokens.access_token.clone(), tokens.refresh_token.clone())
        };
        let (status, text) = self.send(name, body, &access)?;
        if status != 401 {
            return self.map_response(feature, status, text);
        }
        // One refresh at a time: a concurrent call may already have replaced the token.
        let _guard = self
            .refresh_lock
            .lock()
            .map_err(|_| ApiError::Message("The session lock was poisoned.".into()))?;
        let current = self
            .session
            .lock()
            .map_err(|_| ApiError::Message("The session lock was poisoned.".into()))?
            .clone();
        if let Some(tokens) = &current {
            if tokens.access_token != access {
                let (status, text) = self.send(name, body, &tokens.access_token)?;
                return self.map_response(feature, status, text);
            }
        }
        let refresh_token = if refresh.is_empty() {
            self.store.load()
        } else {
            Some(refresh)
        };
        let Some(refresh_token) = refresh_token else {
            self.clear_session();
            self.store.clear();
            self.mark_expired();
            return Err(ApiError::Unauthorized);
        };
        let tokens = match self.auth.refresh(&refresh_token) {
            Ok(tokens) => tokens,
            Err(_) => {
                self.clear_session();
                self.store.clear();
                self.mark_expired();
                return Err(ApiError::Unauthorized);
            }
        };
        let access = tokens.access_token.clone();
        self.set_session(tokens);
        let (status, text) = self.send(name, body, &access)?;
        self.map_response(feature, status, text)
    }

    /// One RPC decoded from its JSON answer (an empty answer decodes to `()`).
    pub fn rpc<T: DeserializeOwned>(
        &self,
        feature: &str,
        name: &str,
        body: Value,
    ) -> Result<T, ApiError> {
        let text = self.rpc_raw(feature, name, &body)?;
        let text = if text.trim().is_empty() {
            "null".to_string()
        } else {
            text
        };
        serde_json::from_str(&text)
            .map_err(|error| ApiError::Message(format!("Unexpected answer from {name}: {error}")))
    }

    /// One RPC whose answer is a table (rows).
    pub fn rpc_list<T: DeserializeOwned>(
        &self,
        feature: &str,
        name: &str,
        body: Value,
    ) -> Result<Vec<T>, ApiError> {
        let text = self.rpc_raw(feature, name, &body)?;
        let trimmed = text.trim();
        if trimmed.is_empty() || trimmed == "null" {
            return Ok(Vec::new());
        }
        serde_json::from_str(trimmed)
            .map_err(|error| ApiError::Message(format!("Unexpected answer from {name}: {error}")))
    }

    /// Whether the signed-in account is a course admin.
    pub fn is_admin(&self) -> Result<bool, ApiError> {
        self.rpc("sign-in", "is_course_admin", serde_json::json!({}))
    }

    /// Counts for the Overview screen.
    pub fn overview(&self) -> Result<Overview, ApiError> {
        let rows: Vec<Overview> =
            self.rpc_list("overview", "admin_overview", serde_json::json!({}))?;
        first_row(rows, "The overview")
    }

    /// Every competition with counts.
    pub fn list_competitions(&self) -> Result<Vec<AdminCompetition>, ApiError> {
        self.rpc_list(
            "competitions",
            "admin_list_competitions",
            serde_json::json!({}),
        )
    }

    /// Creates a competition and returns its id.
    pub fn create_competition(
        &self,
        input: &CompetitionInput,
        slug: &str,
    ) -> Result<String, ApiError> {
        let body = competition_body(input)?;
        let mut body = body;
        body["p_title"] = Value::String(input.title.trim().to_string());
        body["p_slug"] = Value::String(slug.to_string());
        self.rpc("competitions", "admin_create_competition", body)
    }

    /// Edits an existing competition.
    pub fn update_competition(&self, id: &str, input: &CompetitionInput) -> Result<(), ApiError> {
        let mut body = competition_body(input)?;
        body["p_competition_id"] = Value::String(id.to_string());
        body["p_title"] = Value::String(input.title.trim().to_string());
        self.rpc("competitions", "admin_update_competition", body)
    }

    /// Cancels or restores a competition (never deletes it).
    pub fn set_competition_cancelled(&self, id: &str, cancelled: bool) -> Result<(), ApiError> {
        self.rpc(
            "competitions",
            "admin_set_competition_cancelled",
            serde_json::json!({ "p_competition_id": id, "p_cancelled": cancelled }),
        )
    }

    /// The exam questions of one competition, in display order.
    pub fn list_questions(&self, competition_id: &str) -> Result<Vec<AdminQuestion>, ApiError> {
        self.rpc_list(
            "questions",
            "admin_list_competition_questions",
            serde_json::json!({ "p_competition_id": competition_id }),
        )
    }

    /// Creates (`id == None`) or updates one question and returns its id.
    pub fn save_question(
        &self,
        id: Option<&str>,
        competition_id: &str,
        input: &QuestionInput,
        sort_order: i64,
    ) -> Result<String, ApiError> {
        validate_question_input(input).map_err(ApiError::Message)?;
        if sort_order < 0 {
            return Err(ApiError::Message("Sort order cannot be negative.".into()));
        }
        let p_id = match id {
            Some(id) => Value::String(id.to_string()),
            None => Value::Null,
        };
        self.rpc(
            "questions",
            "admin_save_competition_question",
            serde_json::json!({
                "p_id": p_id,
                "p_competition_id": competition_id,
                "p_question_text": input.question_text.trim(),
                "p_options": options_to_json(&input.options),
                "p_correct_answer": input.correct_value,
                "p_points": input.points,
                "p_sort_order": sort_order,
            }),
        )
    }

    /// Reorders every question of a competition in one atomic call.
    pub fn reorder_questions(
        &self,
        competition_id: &str,
        question_ids: &[String],
    ) -> Result<(), ApiError> {
        self.rpc(
            "questions",
            "admin_reorder_competition_questions",
            serde_json::json!({
                "p_competition_id": competition_id,
                "p_question_ids": question_ids,
            }),
        )
    }

    /// Deletes one question.
    pub fn delete_question(&self, id: &str) -> Result<(), ApiError> {
        self.rpc(
            "questions",
            "admin_delete_competition_question",
            serde_json::json!({ "p_id": id }),
        )
    }

    /// Every registration/attempt of one competition.
    pub fn list_entries(&self, competition_id: &str) -> Result<Vec<CompetitionEntry>, ApiError> {
        self.rpc_list(
            "entries",
            "admin_list_competition_entries",
            serde_json::json!({ "p_competition_id": competition_id }),
        )
    }

    /// All students (read-only).
    pub fn list_students(&self) -> Result<Vec<StudentRow>, ApiError> {
        self.rpc_list("students", "admin_list_students", serde_json::json!({}))
    }

    /// Every announcement, active or not.
    pub fn list_announcements(&self) -> Result<Vec<AdminAnnouncement>, ApiError> {
        self.rpc_list(
            "announcements",
            "admin_list_announcements",
            serde_json::json!({}),
        )
    }

    /// Creates an announcement and returns its id.
    pub fn create_announcement(&self, title: &str, body: &str) -> Result<String, ApiError> {
        validate_announcement(title, body).map_err(ApiError::Message)?;
        self.rpc(
            "announcements",
            "admin_create_announcement",
            serde_json::json!({ "p_title": title.trim(), "p_body": body.trim() }),
        )
    }

    /// Shows or hides an announcement on the student site.
    pub fn set_announcement_active(&self, id: &str, active: bool) -> Result<(), ApiError> {
        self.rpc(
            "announcements",
            "admin_set_announcement_active",
            serde_json::json!({ "p_id": id, "p_active": active }),
        )
    }

    /// Deletes an announcement.
    pub fn delete_announcement(&self, id: &str) -> Result<(), ApiError> {
        self.rpc(
            "announcements",
            "admin_delete_announcement",
            serde_json::json!({ "p_id": id }),
        )
    }

    /// The course catalog.
    pub fn list_courses(&self) -> Result<Vec<AdminCourse>, ApiError> {
        self.rpc_list("courses", "admin_list_courses", serde_json::json!({}))
    }

    /// One course's modules and lessons.
    pub fn get_course_content(&self, course_id: &str) -> Result<Vec<ContentRow>, ApiError> {
        self.rpc_list(
            "courses",
            "admin_get_course_content",
            serde_json::json!({ "p_course_id": course_id }),
        )
    }

    /// Sets a course price (needs approval afterwards).
    pub fn set_course_price(&self, course_id: &str, price_inr: i64) -> Result<(), ApiError> {
        self.rpc(
            "courses",
            "admin_set_course_price",
            serde_json::json!({ "p_course_id": course_id, "p_price_inr": price_inr }),
        )
    }

    /// Approves the current price.
    pub fn approve_course_price(&self, course_id: &str) -> Result<(), ApiError> {
        self.rpc(
            "courses",
            "admin_approve_course_price",
            serde_json::json!({ "p_course_id": course_id }),
        )
    }

    /// Publishes or unpublishes a course.
    pub fn set_course_published(&self, course_id: &str, published: bool) -> Result<(), ApiError> {
        self.rpc(
            "courses",
            "admin_set_course_published",
            serde_json::json!({ "p_course_id": course_id, "p_is_published": published }),
        )
    }

    /// Edits a module's title/description/order.
    pub fn update_course_module(
        &self,
        module_id: &str,
        title: &str,
        description: &str,
        sort_order: i64,
    ) -> Result<(), ApiError> {
        self.rpc(
            "courses",
            "admin_update_course_module",
            serde_json::json!({
                "p_module_id": module_id,
                "p_title": title,
                "p_description": description,
                "p_sort_order": sort_order,
            }),
        )
    }

    /// Edits a lesson's title/content/order/published flag.
    pub fn update_course_lesson(
        &self,
        lesson_id: &str,
        title: &str,
        content: &str,
        sort_order: i64,
        is_published: bool,
    ) -> Result<(), ApiError> {
        self.rpc(
            "courses",
            "admin_update_course_lesson",
            serde_json::json!({
                "p_lesson_id": lesson_id,
                "p_title": title,
                "p_content": content,
                "p_sort_order": sort_order,
                "p_is_published": is_published,
            }),
        )
    }
}

fn first_row<T>(rows: Vec<T>, what: &str) -> Result<T, ApiError> {
    rows.into_iter()
        .next()
        .ok_or_else(|| ApiError::Message(format!("{what} returned no data.")))
}

fn competition_body(input: &CompetitionInput) -> Result<Value, ApiError> {
    let start = ist_rfc3339(&input.start_at).map_err(ApiError::Message)?;
    let end = ist_rfc3339(&input.end_at).map_err(ApiError::Message)?;
    let deadline = ist_rfc3339(&input.registration_deadline).map_err(ApiError::Message)?;
    let image = if input.image_url.trim().is_empty() {
        Value::Null
    } else {
        Value::String(input.image_url.trim().to_string())
    };
    Ok(serde_json::json!({
        "p_description": input.description.trim(),
        "p_start_at": start,
        "p_end_at": end,
        "p_registration_deadline": deadline,
        "p_points_available": input.points_available,
        "p_prize_inr": input.prize_inr,
        "p_entry_fee_inr": input.entry_fee_inr,
        "p_image_url": image,
    }))
}

fn network_message(error: &reqwest::Error) -> String {
    if error.is_timeout() {
        "EduNexa took too long to answer. Check your connection and try again.".to_string()
    } else {
        "Could not reach EduNexa. Check your internet connection and try again.".to_string()
    }
}

fn extract_message(body: &str) -> String {
    let json: Option<Value> = serde_json::from_str(body).ok();
    if let Some(json) = json {
        for key in ["message", "error_description", "error", "msg"] {
            if let Some(text) = json.get(key).and_then(Value::as_str) {
                if !text.trim().is_empty() {
                    return text.trim().to_string();
                }
            }
        }
    }
    let trimmed = body.trim();
    if trimmed.is_empty() {
        "The server refused the request.".to_string()
    } else {
        trimmed.to_string()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::api_types::QuestionOption;
    use crate::auth::MemoryStore;
    use crate::test_support::MockServer;

    fn client(server: &MockServer, store: Arc<MemoryStore>) -> SupabaseClient {
        let auth = Arc::new(AuthClient::new(
            server.url().to_string(),
            "test-key".into(),
            Arc::clone(&store) as Arc<dyn TokenStore>,
        ));
        let client = SupabaseClient::new(
            server.url().to_string(),
            "test-key".into(),
            auth,
            store,
            reqwest::blocking::Client::new(),
        );
        client.set_session(Tokens {
            access_token: "at".into(),
            refresh_token: "rt".into(),
            expires_at: 0,
        });
        client
    }

    fn competition_input() -> CompetitionInput {
        CompetitionInput {
            title: " Weekly Sprint ".into(),
            description: "Logic".into(),
            start_at: "2026-12-20T10:00".into(),
            end_at: "2026-12-20T12:00".into(),
            registration_deadline: "2026-12-20T09:00".into(),
            points_available: 100,
            prize_inr: 500,
            entry_fee_inr: 0,
            image_url: String::new(),
        }
    }

    #[test]
    fn rpc_success_decodes_overview_and_void() {
        let server = MockServer::start();
        server.expect(
            "POST",
            "/rest/v1/rpc/admin_overview",
            200,
            r#"[{"students":3,"courses":4,"published_courses":2,"live_competitions":1,"upcoming_competitions":2,"registrations":10,"attempts":5}]"#,
        );
        let supabase = client(&server, Arc::new(MemoryStore::new()));
        let overview = supabase.overview().unwrap();
        assert_eq!(overview.students, 3);
        assert_eq!(overview.published_courses, 2);
        let requests = server.requests();
        assert_eq!(requests[0].path, "/rest/v1/rpc/admin_overview");
        assert_eq!(requests[0].header("apikey"), Some("test-key"));
        assert_eq!(requests[0].header("authorization"), Some("Bearer at"));
        drop(server);

        let server = MockServer::start();
        server.expect("POST", "/rest/v1/rpc/admin_delete_announcement", 200, "");
        let supabase = client(&server, Arc::new(MemoryStore::new()));
        supabase.delete_announcement("a1").unwrap();
    }

    #[test]
    fn create_competition_sends_ist_dates_and_null_image() {
        let server = MockServer::start();
        server.expect(
            "POST",
            "/rest/v1/rpc/admin_create_competition",
            200,
            r#""comp-1""#,
        );
        let supabase = client(&server, Arc::new(MemoryStore::new()));
        let id = supabase
            .create_competition(&competition_input(), "weekly-sprint")
            .unwrap();
        assert_eq!(id, "comp-1");
        let request = server.requests().remove(0);
        let body: Value = serde_json::from_str(&request.body).unwrap();
        assert_eq!(body["p_title"], "Weekly Sprint");
        assert_eq!(body["p_slug"], "weekly-sprint");
        assert_eq!(body["p_start_at"], "2026-12-20T10:00:00+05:30");
        assert_eq!(body["p_registration_deadline"], "2026-12-20T09:00:00+05:30");
        assert_eq!(body["p_image_url"], Value::Null);
        assert_eq!(body["p_points_available"], 100);
    }

    #[test]
    fn update_competition_sends_id_title_and_dates() {
        let server = MockServer::start();
        server.expect("POST", "/rest/v1/rpc/admin_update_competition", 200, "");
        let supabase = client(&server, Arc::new(MemoryStore::new()));
        supabase
            .update_competition("comp-1", &competition_input())
            .unwrap();
        let request = server.requests().remove(0);
        let body: Value = serde_json::from_str(&request.body).unwrap();
        assert_eq!(body["p_competition_id"], "comp-1");
        assert_eq!(body["p_title"], "Weekly Sprint");
        assert_eq!(body["p_start_at"], "2026-12-20T10:00:00+05:30");
        assert_eq!(body["p_image_url"], Value::Null);
    }

    #[test]
    fn save_question_sends_null_id_options_and_correct_answer() {
        let server = MockServer::start();
        server.expect(
            "POST",
            "/rest/v1/rpc/admin_save_competition_question",
            200,
            r#""q-1""#,
        );
        let supabase = client(&server, Arc::new(MemoryStore::new()));
        let input = QuestionInput {
            question_text: " 2 + 2? ".into(),
            options: vec![
                QuestionOption {
                    label: "Four".into(),
                    value: "4".into(),
                },
                QuestionOption {
                    label: "Five".into(),
                    value: "5".into(),
                },
            ],
            correct_value: "4".into(),
            points: 10,
        };
        let id = supabase.save_question(None, "comp-1", &input, 0).unwrap();
        assert_eq!(id, "q-1");
        let request = server.requests().remove(0);
        let body: Value = serde_json::from_str(&request.body).unwrap();
        assert_eq!(body["p_id"], Value::Null);
        assert_eq!(body["p_question_text"], "2 + 2?");
        assert_eq!(body["p_options"][0]["value"], "4");
        assert_eq!(body["p_options"][0]["label"], "Four");
        assert_eq!(body["p_correct_answer"], "4");
        assert_eq!(body["p_sort_order"], 0);
    }

    #[test]
    fn missing_rpc_maps_to_backend_pending() {
        let server = MockServer::start();
        server.expect(
            "POST",
            "/rest/v1/rpc/admin_overview",
            404,
            r#"{"code":"PGRST202","message":"Could not find the function public.admin_overview"}"#,
        );
        let supabase = client(&server, Arc::new(MemoryStore::new()));
        let error = supabase.overview().unwrap_err();
        assert_eq!(
            error,
            ApiError::BackendPending {
                feature: "overview".into(),
                migration: MIGRATION.into(),
            }
        );
        assert!(matches!(error, ApiError::BackendPending { .. }));
    }

    #[test]
    fn error_message_is_extracted() {
        let server = MockServer::start();
        server.expect(
            "POST",
            "/rest/v1/rpc/admin_overview",
            400,
            r#"{"message":"Administrator access is required."}"#,
        );
        let supabase = client(&server, Arc::new(MemoryStore::new()));
        assert_eq!(
            supabase.overview().unwrap_err(),
            ApiError::Message("Administrator access is required.".into())
        );
    }

    #[test]
    fn unauthorized_refreshes_once_then_succeeds() {
        let server = MockServer::start();
        server.expect(
            "POST",
            "/rest/v1/rpc/admin_overview",
            401,
            r#"{"message":"JWT expired"}"#,
        );
        server.expect(
            "POST",
            "/auth/v1/token?grant_type=refresh_token",
            200,
            r#"{"access_token":"at2","refresh_token":"rt2","expires_at":456}"#,
        );
        server.expect(
            "POST",
            "/rest/v1/rpc/admin_overview",
            200,
            r#"[{"students":1}]"#,
        );
        let store = Arc::new(MemoryStore::new());
        let supabase = client(&server, Arc::clone(&store));
        let overview = supabase.overview().unwrap();
        assert_eq!(overview.students, 1);
        let requests = server.requests();
        assert_eq!(requests.len(), 3);
        assert_eq!(requests[0].path, "/rest/v1/rpc/admin_overview");
        assert_eq!(requests[1].path, "/auth/v1/token?grant_type=refresh_token");
        assert_eq!(requests[2].path, "/rest/v1/rpc/admin_overview");
        assert_eq!(requests[2].header("authorization"), Some("Bearer at2"));
        assert_eq!(store.get().as_deref(), Some("rt2"));
        drop(server);

        let server = MockServer::start();
        server.expect(
            "POST",
            "/rest/v1/rpc/admin_overview",
            401,
            r#"{"message":"JWT expired"}"#,
        );
        server.expect(
            "POST",
            "/auth/v1/token?grant_type=refresh_token",
            400,
            r#"{"error":"invalid_grant","error_description":"Invalid Refresh Token"}"#,
        );
        let store = Arc::new(MemoryStore::new());
        let supabase = client(&server, Arc::clone(&store));
        assert_eq!(supabase.overview().unwrap_err(), ApiError::Unauthorized);
        assert!(supabase.access_token().is_none());
        assert_eq!(store.get(), None);
    }

    #[test]
    fn second_unauthorized_gives_up() {
        let server = MockServer::start();
        server.expect("POST", "/rest/v1/rpc/admin_overview", 401, "{}");
        server.expect(
            "POST",
            "/auth/v1/token?grant_type=refresh_token",
            200,
            r#"{"access_token":"at2","refresh_token":"rt2"}"#,
        );
        server.expect("POST", "/rest/v1/rpc/admin_overview", 401, "{}");
        let store = Arc::new(MemoryStore::new());
        let supabase = client(&server, Arc::clone(&store));
        assert_eq!(supabase.overview().unwrap_err(), ApiError::Unauthorized);
        assert_eq!(store.get(), None);
    }

    #[test]
    fn network_error_maps_to_network() {
        let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let port = listener.local_addr().unwrap().port();
        drop(listener);
        let store = Arc::new(MemoryStore::new());
        let auth = Arc::new(AuthClient::new(
            format!("http://127.0.0.1:{port}"),
            "test-key".into(),
            Arc::clone(&store) as Arc<dyn TokenStore>,
        ));
        let supabase = SupabaseClient::new(
            format!("http://127.0.0.1:{port}"),
            "test-key".into(),
            auth,
            store,
            reqwest::blocking::Client::new(),
        );
        supabase.set_session(Tokens {
            access_token: "at".into(),
            refresh_token: "rt".into(),
            expires_at: 0,
        });
        match supabase.overview() {
            Err(ApiError::Network(text)) => assert!(text.to_lowercase().contains("reach")),
            other => panic!("expected Network, got {other:?}"),
        }
    }

    #[test]
    fn no_session_is_unauthorized_without_a_request() {
        let server = MockServer::start();
        let store = Arc::new(MemoryStore::new());
        let auth = Arc::new(AuthClient::new(
            server.url().to_string(),
            "test-key".into(),
            Arc::clone(&store) as Arc<dyn TokenStore>,
        ));
        let supabase = SupabaseClient::new(
            server.url().to_string(),
            "test-key".into(),
            auth,
            store,
            reqwest::blocking::Client::new(),
        );
        assert_eq!(supabase.overview().unwrap_err(), ApiError::Unauthorized);
        assert!(server.requests().is_empty());
    }
}
