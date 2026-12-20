//! Client for the local OpenCode service that powers the embedded chat screen.
//!
//! The service is discovered through `service.json` (`url` + `password`); requests use HTTP
//! Basic `opencode:<password>`. The password is never logged, displayed or put in an error.

use std::path::{Path, PathBuf};
use std::time::Duration;

use base64::Engine as _;
use serde_json::Value;

use crate::auth::percent_encode;

/// How to reach the local OpenCode service.
#[derive(Clone, PartialEq, Eq)]
pub struct ServiceInfo {
    pub url: String,
    pub password: String,
}

impl std::fmt::Debug for ServiceInfo {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("ServiceInfo")
            .field("url", &self.url)
            .field("password", &"<redacted>")
            .finish()
    }
}

/// Reads `service.json`: `{ "url": "http://127.0.0.1:...", "password": "..." }`.
pub fn read_service_info(path: &Path) -> Result<ServiceInfo, String> {
    let text = std::fs::read_to_string(path)
        .map_err(|error| format!("Could not read {}: {error}", path.display()))?;
    let value: Value = serde_json::from_str(&text)
        .map_err(|_| format!("{} is not valid JSON.", path.display()))?;
    let field = |name: &str| {
        value
            .get(name)
            .and_then(Value::as_str)
            .map(str::trim)
            .filter(|text| !text.is_empty())
            .map(str::to_string)
    };
    let url = field("url").ok_or_else(|| format!("{} has no service url.", path.display()))?;
    let password =
        field("password").ok_or_else(|| format!("{} has no service password.", path.display()))?;
    Ok(ServiceInfo {
        url: url.trim_end_matches('/').to_string(),
        password,
    })
}

/// `%USERPROFILE%\.local\state\opencode\service.json`.
pub fn default_service_path() -> PathBuf {
    let home = std::env::var_os("USERPROFILE")
        .or_else(|| std::env::var_os("HOME"))
        .unwrap_or_default();
    PathBuf::from(home)
        .join(".local")
        .join("state")
        .join("opencode")
        .join("service.json")
}

/// `Basic ` + base64("opencode:" + password).
pub fn basic_auth_header(password: &str) -> String {
    let encoded = base64::engine::general_purpose::STANDARD.encode(format!("opencode:{password}"));
    format!("Basic {encoded}")
}

/// Who wrote a chat message.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ChatRole {
    User,
    Assistant,
}

/// One readable chat bubble.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ChatItem {
    pub role: ChatRole,
    pub text: String,
}

/// Flattens the service's message list into text bubbles: user messages carry their text
/// (`payload.text` or `text`), assistant messages keep only `type == "text"` content parts.
/// Tool, reasoning and malformed items are skipped, never a panic.
pub fn extract_chat_items(messages: &Value) -> Vec<ChatItem> {
    let Some(data) = messages.get("data").and_then(Value::as_array) else {
        return Vec::new();
    };
    let mut items = Vec::new();
    for item in data {
        if let Some(content) = item.get("content").and_then(Value::as_array) {
            for part in content {
                if part.get("type").and_then(Value::as_str) != Some("text") {
                    continue;
                }
                if let Some(text) = part
                    .get("text")
                    .and_then(Value::as_str)
                    .filter(|t| !t.trim().is_empty())
                {
                    items.push(ChatItem {
                        role: ChatRole::Assistant,
                        text: text.to_string(),
                    });
                }
            }
            continue;
        }
        let text = item
            .pointer("/payload/text")
            .or_else(|| item.get("text"))
            .and_then(Value::as_str)
            .filter(|text| !text.trim().is_empty());
        if let Some(text) = text {
            items.push(ChatItem {
                role: ChatRole::User,
                text: text.to_string(),
            });
        }
    }
    items
}

/// One row of the session list.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SessionSummary {
    pub id: String,
    pub title: String,
    /// RFC 3339 when the service reported a time.
    pub updated_at: Option<String>,
}

/// Blocking OpenCode HTTP client (cheap to clone: the HTTP client shares its pool).
#[derive(Clone)]
pub struct OpencodeClient {
    info: ServiceInfo,
    http: reqwest::blocking::Client,
}

impl OpencodeClient {
    pub fn new(info: ServiceInfo, http: reqwest::blocking::Client) -> Self {
        OpencodeClient { info, http }
    }

    /// Connects to the service described by the default `service.json`.
    #[allow(dead_code)] // exercised by the ignored live test
    pub fn connect_default() -> Result<Self, String> {
        let info = read_service_info(&default_service_path())?;
        let http = reqwest::blocking::Client::builder()
            .timeout(Duration::from_secs(15))
            .build()
            .map_err(|error| format!("Could not create the OpenCode HTTP client: {error}"))?;
        Ok(Self::new(info, http))
    }

    fn request(
        &self,
        method: reqwest::Method,
        path: &str,
        body: Option<Value>,
    ) -> Result<Value, String> {
        let mut request = self
            .http
            .request(method, format!("{}{path}", self.info.url))
            .header("Authorization", basic_auth_header(&self.info.password));
        if let Some(body) = body {
            request = request.json(&body);
        }
        let response = request
            .send()
            .map_err(|_| "Could not reach the OpenCode service. Is it running?".to_string())?;
        let status = response.status().as_u16();
        if matches!(status, 401 | 403) {
            return Err("OpenCode service rejected the connection".to_string());
        }
        let text = response.text().unwrap_or_default();
        if !(200..300).contains(&status) {
            return Err(format!("OpenCode request failed ({status})."));
        }
        if text.trim().is_empty() {
            return Ok(Value::Null);
        }
        serde_json::from_str(&text)
            .map_err(|_| "The OpenCode service sent an unreadable answer.".to_string())
    }

    fn get(&self, path: &str) -> Result<Value, String> {
        self.request(reqwest::Method::GET, path, None)
    }

    fn post(&self, path: &str, body: Value) -> Result<Value, String> {
        self.request(reqwest::Method::POST, path, Some(body))
    }

    /// `GET /api/info` (version, pid, paths; no secrets).
    pub fn info(&self) -> Result<Value, String> {
        self.get("/api/info")
    }

    /// Root sessions of one project directory, newest first.
    pub fn list_sessions(&self, directory: &str) -> Result<Vec<SessionSummary>, String> {
        let value = self.get(&format!(
            "/api/session?parentID=null&order=desc&directory={}",
            percent_encode(directory)
        ))?;
        let data = value
            .get("data")
            .and_then(Value::as_array)
            .ok_or_else(|| "The OpenCode service sent an unreadable session list.".to_string())?;
        Ok(data
            .iter()
            .filter_map(|item| {
                let id = item.get("id").and_then(Value::as_str)?.to_string();
                let title = item
                    .get("title")
                    .and_then(Value::as_str)
                    .filter(|text| !text.trim().is_empty())
                    .unwrap_or("Untitled chat")
                    .to_string();
                let updated_at = item.pointer("/time/updated").and_then(|value| {
                    value.as_str().map(str::to_string).or_else(|| {
                        value.as_i64().and_then(|millis| {
                            chrono::DateTime::from_timestamp_millis(millis)
                                .map(|date| date.to_rfc3339())
                        })
                    })
                });
                Some(SessionSummary {
                    id,
                    title,
                    updated_at,
                })
            })
            .collect())
    }

    /// Creates a root session for a project directory.
    pub fn create_session(&self, directory: &str) -> Result<SessionSummary, String> {
        let value = self.post(
            "/api/session",
            serde_json::json!({ "location": { "directory": directory } }),
        )?;
        let item = value.get("data").unwrap_or(&value);
        let id = item
            .get("id")
            .and_then(Value::as_str)
            .ok_or_else(|| "The OpenCode service did not return a session id.".to_string())?
            .to_string();
        let title = item
            .get("title")
            .and_then(Value::as_str)
            .unwrap_or("New chat")
            .to_string();
        Ok(SessionSummary {
            id,
            title,
            updated_at: None,
        })
    }

    /// The readable message bubbles of one session, oldest first.
    pub fn messages(&self, session_id: &str) -> Result<Vec<ChatItem>, String> {
        let value = self.get(&format!("/api/session/{session_id}/message?order=asc"))?;
        Ok(extract_chat_items(&value))
    }

    /// Sends a prompt to a session.
    pub fn send_prompt(&self, session_id: &str, text: &str) -> Result<(), String> {
        self.post(
            &format!("/api/session/{session_id}/prompt"),
            serde_json::json!({ "text": text }),
        )
        .map(|_| ())
    }

    /// Asks the session to stop its current turn.
    pub fn interrupt(&self, session_id: &str) -> Result<(), String> {
        self.post(
            &format!("/api/session/{session_id}/interrupt"),
            serde_json::json!({}),
        )
        .map(|_| ())
    }

    /// Ids of sessions that are currently running.
    pub fn active_sessions(&self) -> Result<Vec<String>, String> {
        let value = self.get("/api/session/active")?;
        let data = value
            .get("data")
            .and_then(Value::as_object)
            .ok_or_else(|| "The OpenCode service sent an unreadable active list.".to_string())?;
        Ok(data.keys().cloned().collect())
    }

    /// How many permission requests are waiting in a session.
    pub fn pending_permissions(&self, session_id: &str) -> Result<usize, String> {
        let value = self.get(&format!("/api/session/{session_id}/permission"))?;
        Ok(value
            .get("data")
            .and_then(Value::as_array)
            .map_or(0, Vec::len))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_support::MockServer;

    fn write_service(dir: &Path, body: &str) -> PathBuf {
        let path = dir.join("service.json");
        std::fs::write(&path, body).unwrap();
        path
    }

    #[test]
    fn read_service_info_parses_and_rejects_missing_fields() {
        let dir = tempfile::tempdir().unwrap();
        let path = write_service(
            dir.path(),
            r#"{"url":"http://127.0.0.1:1234/","password":"pw"}"#,
        );
        let info = read_service_info(&path).unwrap();
        assert_eq!(info.url, "http://127.0.0.1:1234");
        assert_eq!(info.password, "pw");
        assert!(
            !format!("{info:?}").contains("pw"),
            "Debug must redact the password"
        );

        let missing = write_service(dir.path(), r#"{"url":"http://127.0.0.1:1234"}"#);
        let error = read_service_info(&missing).unwrap_err();
        assert!(error.contains("password"), "{error}");

        let empty = write_service(dir.path(), r#"{"url":" ","password":"pw"}"#);
        assert!(read_service_info(&empty).is_err());

        let junk = write_service(dir.path(), "not json");
        let error = read_service_info(&junk).unwrap_err();
        assert!(!error.contains("pw"), "{error}");
    }

    #[test]
    fn basic_auth_header_matches_basic_opencode_password() {
        assert_eq!(basic_auth_header("pw"), "Basic b3BlbmNvZGU6cHc=");
    }

    #[test]
    fn extract_chat_items_reads_text_only() {
        let fixture = serde_json::json!({
            "data": [
                { "role": "user", "payload": { "text": "hi" } },
                { "role": "assistant", "content": [
                    { "type": "text", "text": "hello" },
                    { "type": "tool", "name": "x" },
                    { "type": "reasoning", "text": "quiet" }
                ] },
                { "role": "assistant" },
                { "type": "user", "text": "second" },
                "junk",
                42
            ]
        });
        assert_eq!(
            extract_chat_items(&fixture),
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
                    role: ChatRole::User,
                    text: "second".into()
                },
            ]
        );
        assert!(extract_chat_items(&serde_json::json!({})).is_empty());
    }

    #[test]
    fn mock_endpoints_and_auth_header() {
        let server = MockServer::start();
        server.expect("GET", "/api/session?parentID=null&order=desc&directory=D%3A%5CEduNexa", 200,
            r#"{"data":[{"id":"s1","title":"Chat","time":{"updated":1797660244148}}],"cursor":null}"#);
        server.expect(
            "POST",
            "/api/session",
            200,
            r#"{"data":{"id":"s2","title":"New chat","time":{"created":1}}}"#,
        );
        server.expect("GET", "/api/session/s1/message?order=asc", 200,
            r#"{"data":[{"type":"user","text":"hi"},{"type":"assistant","content":[{"type":"text","text":"hello"},{"type":"tool"}]}]}"#);
        server.expect("POST", "/api/session/s1/prompt", 200, "{}");
        server.expect("POST", "/api/session/s1/interrupt", 200, "{}");
        server.expect(
            "GET",
            "/api/session/active",
            200,
            r#"{"data":{"s1":{"type":"running"}}}"#,
        );
        server.expect(
            "GET",
            "/api/session/s1/permission",
            200,
            r#"{"data":[{"id":"p1"}]}"#,
        );

        let info = ServiceInfo {
            url: server.url().to_string(),
            password: "pw".into(),
        };
        let client = OpencodeClient::new(info, reqwest::blocking::Client::new());

        let sessions = client.list_sessions(r"D:\EduNexa").unwrap();
        assert_eq!(sessions.len(), 1);
        assert_eq!(sessions[0].id, "s1");
        assert_eq!(sessions[0].title, "Chat");
        assert!(
            sessions[0]
                .updated_at
                .as_deref()
                .unwrap()
                .starts_with("2026-")
        );

        let created = client.create_session(r"D:\EduNexa").unwrap();
        assert_eq!(
            (created.id.as_str(), created.title.as_str()),
            ("s2", "New chat")
        );

        assert_eq!(
            client.messages("s1").unwrap(),
            vec![
                ChatItem {
                    role: ChatRole::User,
                    text: "hi".into()
                },
                ChatItem {
                    role: ChatRole::Assistant,
                    text: "hello".into()
                },
            ]
        );
        client.send_prompt("s1", "Write a test").unwrap();
        client.interrupt("s1").unwrap();
        assert_eq!(client.active_sessions().unwrap(), vec!["s1".to_string()]);
        assert_eq!(client.pending_permissions("s1").unwrap(), 1);

        let requests = server.requests();
        let paths: Vec<&str> = requests
            .iter()
            .map(|request| request.path.as_str())
            .collect();
        assert_eq!(
            paths,
            vec![
                "/api/session?parentID=null&order=desc&directory=D%3A%5CEduNexa",
                "/api/session",
                "/api/session/s1/message?order=asc",
                "/api/session/s1/prompt",
                "/api/session/s1/interrupt",
                "/api/session/active",
                "/api/session/s1/permission",
            ]
        );
        let methods: Vec<&str> = requests
            .iter()
            .map(|request| request.method.as_str())
            .collect();
        assert_eq!(
            methods,
            vec!["GET", "POST", "GET", "POST", "POST", "GET", "GET"]
        );
        let expected = basic_auth_header("pw");
        assert!(
            requests
                .iter()
                .all(|request| request.header("authorization") == Some(expected.as_str()))
        );
        let prompt: Value = serde_json::from_str(&requests[3].body).unwrap();
        assert_eq!(prompt["text"], "Write a test");
    }

    #[test]
    fn opencode_unauthorized_is_readable() {
        let server = MockServer::start();
        server.expect("GET", "/api/info", 401, "{}");
        let client = OpencodeClient::new(
            ServiceInfo {
                url: server.url().to_string(),
                password: "super-secret".into(),
            },
            reqwest::blocking::Client::new(),
        );
        let error = client.info().unwrap_err();
        assert!(error.contains("rejected the connection"), "{error}");
        assert!(!error.contains("super-secret"), "{error}");

        let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let port = listener.local_addr().unwrap().port();
        drop(listener);
        let client = OpencodeClient::new(
            ServiceInfo {
                url: format!("http://127.0.0.1:{port}"),
                password: "pw".into(),
            },
            reqwest::blocking::Client::new(),
        );
        let error = client.info().unwrap_err();
        assert!(error.to_lowercase().contains("reach"), "{error}");
    }
}
