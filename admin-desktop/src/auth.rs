//! Supabase auth: email+password, refresh, recover, logout and Google PKCE loopback.
//!
//! Access tokens stay in memory; the refresh token lives in the OS credential store
//! (`KeyringStore`) or an in-memory `MemoryStore` in tests. Error messages never carry
//! tokens or passwords.

use std::io::{BufRead, BufReader, Write};
use std::net::TcpListener;
use std::sync::Arc;
use std::time::{Duration, Instant};

use base64::Engine as _;
use serde::Deserialize;
use serde_json::Value;
use sha2::{Digest, Sha256};

/// Production Supabase project (public values, same as the website).
pub const SUPABASE_URL: &str = "https://yloagrmcpgpaxeohinzh.supabase.co";
pub const SUPABASE_PUBLISHABLE_KEY: &str = "sb_publishable_si6qPzCE5_q8wZ-W1EaxsA_S9lhBCJX";

const KEYRING_SERVICE: &str = "EduNexaAdmin";
const KEYRING_ACCOUNT: &str = "supabase-refresh";
const HTTP_TIMEOUT: Duration = Duration::from_secs(20);
const GOOGLE_TIMEOUT: Duration = Duration::from_secs(180);

/// A Supabase session. `Debug` redacts both tokens.
#[derive(Clone, PartialEq, Eq)]
pub struct Tokens {
    pub access_token: String,
    pub refresh_token: String,
    /// Unix seconds; `0` when the server did not say.
    pub expires_at: i64,
}

impl std::fmt::Debug for Tokens {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("Tokens")
            .field("access_token", &"<redacted>")
            .field("refresh_token", &"<redacted>")
            .field("expires_at", &self.expires_at)
            .finish()
    }
}

#[derive(Deserialize)]
struct TokenResponse {
    access_token: String,
    #[serde(default)]
    refresh_token: String,
    #[serde(default)]
    expires_at: Option<i64>,
}

/// Where the refresh token is kept between launches.
pub trait TokenStore: Send + Sync {
    fn load(&self) -> Option<String>;
    fn save(&self, refresh: &str) -> Result<(), String>;
    fn clear(&self);
}

/// Windows Credential Manager: service "EduNexaAdmin", account "supabase-refresh".
pub struct KeyringStore;

impl KeyringStore {
    fn entry(&self) -> Result<keyring::Entry, String> {
        keyring::Entry::new(KEYRING_SERVICE, KEYRING_ACCOUNT)
            .map_err(|error| format!("The credential store is unavailable: {error}"))
    }
}

impl TokenStore for KeyringStore {
    fn load(&self) -> Option<String> {
        self.entry()
            .ok()?
            .get_password()
            .ok()
            .filter(|text| !text.is_empty())
    }

    fn save(&self, refresh: &str) -> Result<(), String> {
        self.entry()?
            .set_password(refresh)
            .map_err(|error| format!("Could not save the session: {error}"))
    }

    fn clear(&self) {
        if let Ok(entry) = self.entry() {
            let _ = entry.delete_credential();
        }
    }
}

/// In-memory store for tests; never touches the OS credential store.
#[derive(Default)]
pub struct MemoryStore {
    refresh: std::sync::Mutex<Option<String>>,
}

#[allow(dead_code)] // tests and headless snapshot fixtures
impl MemoryStore {
    pub fn new() -> Self {
        Self::default()
    }

    /// The stored refresh token, if any.
    pub fn get(&self) -> Option<String> {
        self.refresh.lock().ok().and_then(|guard| guard.clone())
    }
}

impl TokenStore for MemoryStore {
    fn load(&self) -> Option<String> {
        self.get()
    }

    fn save(&self, refresh: &str) -> Result<(), String> {
        *self
            .refresh
            .lock()
            .map_err(|_| "The session store was poisoned.".to_string())? =
            Some(refresh.to_string());
        Ok(())
    }

    fn clear(&self) {
        if let Ok(mut guard) = self.refresh.lock() {
            *guard = None;
        }
    }
}

/// What creating an account returned.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum SignUpOutcome {
    /// Signed in right away (email confirmation is off).
    Session(Tokens),
    /// Supabase sent a confirmation email; the user signs in after confirming.
    NeedsEmailConfirmation,
}

/// A readable auth failure; every variant already carries a message a screen can show.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum AuthError {
    InvalidCredentials(String),
    RedirectNotAllowed(String),
    RateLimited(String),
    Network(String),
    Message(String),
}

impl AuthError {
    /// The text a screen should show.
    pub fn user_message(&self) -> String {
        match self {
            AuthError::InvalidCredentials(text)
            | AuthError::RedirectNotAllowed(text)
            | AuthError::RateLimited(text)
            | AuthError::Network(text)
            | AuthError::Message(text) => text.clone(),
        }
    }
}

impl std::fmt::Display for AuthError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(&self.user_message())
    }
}

impl std::error::Error for AuthError {}

/// Blocking Supabase auth client. Cheap to clone behind an `Arc`.
pub struct AuthClient {
    base_url: String,
    publishable_key: String,
    store: Arc<dyn TokenStore>,
    http: reqwest::blocking::Client,
}

impl AuthClient {
    pub fn new(base_url: String, publishable_key: String, store: Arc<dyn TokenStore>) -> Self {
        let http = reqwest::blocking::Client::builder()
            .timeout(HTTP_TIMEOUT)
            .build()
            .unwrap_or_else(|_| reqwest::blocking::Client::new());
        AuthClient {
            base_url: base_url.trim_end_matches('/').to_string(),
            publishable_key,
            store,
            http,
        }
    }

    /// The refresh token kept from an earlier launch, if any.
    pub fn stored_refresh(&self) -> Option<String> {
        self.store.load()
    }

    /// Forgets the stored refresh token (sign out).
    pub fn clear_store(&self) {
        self.store.clear();
    }

    fn post(
        &self,
        path: &str,
        body: Value,
        access_token: Option<&str>,
    ) -> Result<(u16, String), AuthError> {
        let mut request = self
            .http
            .post(format!("{}{path}", self.base_url))
            .header("apikey", &self.publishable_key)
            .json(&body);
        if let Some(token) = access_token {
            request = request.bearer_auth(token);
        }
        let response = request
            .send()
            .map_err(|error| AuthError::Network(network_message(&error)))?;
        let status = response.status().as_u16();
        let text = response.text().unwrap_or_default();
        Ok((status, text))
    }

    /// Parses a successful token response and stores the refresh token.
    fn finish_tokens(&self, status: u16, body: &str) -> Result<Tokens, AuthError> {
        if !(200..300).contains(&status) {
            return Err(map_auth_error(status, body));
        }
        let parsed: TokenResponse = serde_json::from_str(body).map_err(|_| {
            AuthError::Message("The sign-in response was not understood. Try again.".into())
        })?;
        if parsed.access_token.is_empty() {
            return Err(AuthError::Message(
                "The sign-in response was incomplete. Try again.".into(),
            ));
        }
        let tokens = Tokens {
            access_token: parsed.access_token,
            refresh_token: parsed.refresh_token,
            expires_at: parsed
                .expires_at
                .unwrap_or_else(|| chrono::Utc::now().timestamp() + 3600),
        };
        if !tokens.refresh_token.is_empty() {
            self.store
                .save(&tokens.refresh_token)
                .map_err(AuthError::Message)?;
        }
        Ok(tokens)
    }

    /// `POST /auth/v1/token?grant_type=password`.
    pub fn sign_in_password(&self, email: &str, password: &str) -> Result<Tokens, AuthError> {
        let (status, body) = self.post(
            "/auth/v1/token?grant_type=password",
            serde_json::json!({ "email": email.trim(), "password": password }),
            None,
        )?;
        self.finish_tokens(status, &body)
    }

    /// `POST /auth/v1/token?grant_type=refresh_token`; stores the rotated refresh token.
    pub fn refresh(&self, refresh_token: &str) -> Result<Tokens, AuthError> {
        let (status, body) = self.post(
            "/auth/v1/token?grant_type=refresh_token",
            serde_json::json!({ "refresh_token": refresh_token }),
            None,
        )?;
        let mut tokens = self.finish_tokens(status, &body)?;
        if tokens.refresh_token.is_empty() {
            tokens.refresh_token = refresh_token.to_string();
        }
        Ok(tokens)
    }

    /// `POST /auth/v1/recover`: asks Supabase to email a reset link.
    pub fn recover(&self, email: &str) -> Result<(), AuthError> {
        let (status, body) = self.post(
            "/auth/v1/recover",
            serde_json::json!({ "email": email.trim() }),
            None,
        )?;
        if (200..300).contains(&status) {
            Ok(())
        } else {
            Err(map_auth_error(status, &body))
        }
    }

    /// `POST /auth/v1/signup`: creates the account (and signs in when Supabase does not
    /// require email confirmation).
    pub fn sign_up(&self, email: &str, password: &str) -> Result<SignUpOutcome, AuthError> {
        let (status, body) = self.post(
            "/auth/v1/signup",
            serde_json::json!({ "email": email.trim(), "password": password }),
            None,
        )?;
        if !(200..300).contains(&status) {
            return Err(map_auth_error(status, &body));
        }
        let value: Value = serde_json::from_str(&body).unwrap_or(Value::Null);
        let has_session = value
            .get("access_token")
            .and_then(Value::as_str)
            .map(|token| !token.is_empty())
            .unwrap_or(false);
        if has_session {
            self.finish_tokens(status, &body)
                .map(SignUpOutcome::Session)
        } else {
            Ok(SignUpOutcome::NeedsEmailConfirmation)
        }
    }

    /// `POST /auth/v1/logout` best-effort: an expired session still counts as signed out.
    pub fn logout(&self, access_token: &str) -> Result<(), AuthError> {
        let (status, body) =
            self.post("/auth/v1/logout", serde_json::json!({}), Some(access_token))?;
        if (200..300).contains(&status) || matches!(status, 401 | 403) {
            Ok(())
        } else {
            Err(map_auth_error(status, &body))
        }
    }

    /// Opens the system browser for Google sign-in, waits for the loopback callback and
    /// exchanges the code (PKCE S256). Times out after three minutes.
    pub fn google_flow(&self) -> Result<Tokens, AuthError> {
        let (verifier, challenge) = pkce_pair();
        let listener = TcpListener::bind("127.0.0.1:0").map_err(|error| {
            AuthError::Network(format!(
                "Could not open the local sign-in listener: {error}"
            ))
        })?;
        let port = listener
            .local_addr()
            .map_err(|error| {
                AuthError::Network(format!("Could not read the listener address: {error}"))
            })?
            .port();
        let redirect = format!("http://127.0.0.1:{port}/callback");
        let url = format!(
            "{}/auth/v1/authorize?provider=google&redirect_to={}&code_challenge={}&code_challenge_method=S256&flow_type=pkce",
            self.base_url,
            percent_encode(&redirect),
            percent_encode(&challenge)
        );
        // Fail fast when Supabase rejects the loopback redirect instead of waiting for a
        // callback that will never come.
        let probe = reqwest::blocking::Client::builder()
            .timeout(HTTP_TIMEOUT)
            .redirect(reqwest::redirect::Policy::none())
            .build();
        if let Ok(response) = probe.and_then(|http| http.get(&url).send()) {
            let status = response.status().as_u16();
            if status >= 400 {
                let body = response.text().unwrap_or_default();
                return Err(map_auth_error(status, &body));
            }
        }
        open_browser(&url);
        let query = wait_for_callback(&listener)?;
        let code = parse_callback_code(&query)?;
        let (status, body) = self.post(
            "/auth/v1/token?grant_type=pkce",
            pkce_exchange_body(&code, &verifier),
            None,
        )?;
        self.finish_tokens(status, &body)
    }
}

fn network_message(error: &reqwest::Error) -> String {
    if error.is_timeout() {
        "EduNexa took too long to answer. Check your connection and try again.".to_string()
    } else {
        "Could not reach EduNexa. Check your internet connection and try again.".to_string()
    }
}

/// Base64url (no padding) of the SHA-256 of `verifier` (RFC 7636 S256).
pub fn s256_challenge(verifier: &str) -> String {
    base64::engine::general_purpose::URL_SAFE_NO_PAD.encode(Sha256::digest(verifier.as_bytes()))
}

/// A fresh PKCE pair: a 64-character URL-safe verifier and its S256 challenge.
pub fn pkce_pair() -> (String, String) {
    use rand::Rng as _;
    let verifier: String = rand::thread_rng()
        .sample_iter(&rand::distributions::Alphanumeric)
        .take(64)
        .map(char::from)
        .collect();
    let challenge = s256_challenge(&verifier);
    (verifier, challenge)
}

/// The form Supabase expects for the PKCE exchange.
pub fn pkce_exchange_body(code: &str, verifier: &str) -> Value {
    serde_json::json!({ "auth_code": code, "code_verifier": verifier })
}

/// Reads `code` (or a readable error) from the loopback callback query string.
pub fn parse_callback_code(query: &str) -> Result<String, AuthError> {
    let mut code = None;
    let mut error = None;
    let mut description = None;
    for pair in query.split('&').filter(|pair| !pair.is_empty()) {
        let (key, value) = pair.split_once('=').unwrap_or((pair, ""));
        let value = percent_decode(value);
        match key {
            "code" => code = Some(value),
            "error" => error = Some(value),
            "error_description" => description = Some(value),
            _ => {}
        }
    }
    if let Some(error) = error {
        let detail = description
            .filter(|text| !text.is_empty())
            .unwrap_or_else(|| error.clone());
        return Err(AuthError::Message(if error == "access_denied" {
            format!("Google sign-in was denied: {detail}")
        } else {
            format!("Google sign-in failed: {detail}")
        }));
    }
    match code.filter(|text| !text.is_empty()) {
        Some(code) => Ok(code),
        None => Err(AuthError::Message(
            "Google sign-in returned no code. Try again.".to_string(),
        )),
    }
}

/// Maps a Supabase auth HTTP failure to an actionable error.
pub fn map_auth_error(status: u16, body: &str) -> AuthError {
    let json: Option<Value> = serde_json::from_str(body).ok();
    let field = |name: &str| {
        json.as_ref()
            .and_then(|value| value.get(name))
            .and_then(Value::as_str)
            .map(str::to_string)
    };
    let description = field("error_description")
        .or_else(|| field("message"))
        .or_else(|| field("msg"))
        .or_else(|| field("error"))
        .unwrap_or_else(|| body.trim().to_string());
    let lower = description.to_ascii_lowercase();
    let error_code = field("error").unwrap_or_default().to_ascii_lowercase();
    if status == 429 {
        return AuthError::RateLimited("Too many attempts. Wait a minute and try again.".into());
    }
    if status == 400
        && lower.contains("redirect")
        && (lower.contains("not allowed") || lower.contains("invalid"))
    {
        return AuthError::RedirectNotAllowed(
            "Google sign-in is not allowed for this app yet. Use email and password instead, or ask the admin to allow http://127.0.0.1 redirects in Supabase Auth.".into(),
        );
    }
    if lower.contains("email not confirmed") {
        return AuthError::Message(
            "Confirm your email first: open the confirmation link we sent, then sign in.".into(),
        );
    }
    if lower.contains("already registered") || lower.contains("user already exists") {
        return AuthError::Message(
            "An account with this email already exists. Sign in instead.".into(),
        );
    }
    if matches!(status, 400 | 422)
        && (error_code == "invalid_grant"
            || lower.contains("invalid login credentials")
            || lower.contains("invalid email or password")
            || lower.contains("invalid credentials"))
    {
        return AuthError::InvalidCredentials("Email or password is incorrect.".into());
    }
    if status >= 500 {
        return AuthError::Message(
            "EduNexa is having trouble right now. Try again in a moment.".into(),
        );
    }
    AuthError::Message(if description.is_empty() {
        format!("Sign-in failed ({status}). Try again.")
    } else {
        description
    })
}

/// Percent-encodes everything except RFC 3986 unreserved characters.
pub(crate) fn percent_encode(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    for byte in input.bytes() {
        match byte {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'.' | b'_' | b'~' => {
                out.push(byte as char)
            }
            _ => out.push_str(&format!("%{byte:02X}")),
        }
    }
    out
}

/// Decodes `%XX` escapes and `+` as space (form encoding).
fn percent_decode(input: &str) -> String {
    let bytes = input.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut index = 0;
    while index < bytes.len() {
        match bytes[index] {
            b'+' => {
                out.push(b' ');
                index += 1;
            }
            b'%' if index + 2 < bytes.len() => {
                let hex = std::str::from_utf8(&bytes[index + 1..index + 3])
                    .ok()
                    .and_then(|text| u8::from_str_radix(text, 16).ok());
                match hex {
                    Some(byte) => {
                        out.push(byte);
                        index += 3;
                    }
                    None => {
                        out.push(b'%');
                        index += 1;
                    }
                }
            }
            byte => {
                out.push(byte);
                index += 1;
            }
        }
    }
    String::from_utf8_lossy(&out).into_owned()
}

fn open_browser(url: &str) {
    #[cfg(target_os = "windows")]
    {
        // No cmd.exe: it re-parses the URL ('&' splits the command, quotes get mangled).
        // rundll32 hands the whole URL to the shell's default handler as one argument.
        let _ = std::process::Command::new("rundll32")
            .args(["url.dll,FileProtocolHandler", url])
            .spawn();
    }
    #[cfg(target_os = "macos")]
    {
        let _ = std::process::Command::new("open").arg(url).spawn();
    }
    #[cfg(all(unix, not(target_os = "macos")))]
    {
        let _ = std::process::Command::new("xdg-open").arg(url).spawn();
    }
}

/// Waits up to three minutes for the browser to hit the loopback callback.
fn wait_for_callback(listener: &TcpListener) -> Result<String, AuthError> {
    listener.set_nonblocking(true).map_err(|error| {
        AuthError::Network(format!("Could not configure the listener: {error}"))
    })?;
    let deadline = Instant::now() + GOOGLE_TIMEOUT;
    loop {
        match listener.accept() {
            Ok((mut stream, _)) => {
                let _ = stream.set_read_timeout(Some(Duration::from_secs(5)));
                let mut query = String::new();
                if let Ok(clone) = stream.try_clone() {
                    let mut reader = BufReader::new(clone);
                    let mut request_line = String::new();
                    let _ = reader.read_line(&mut request_line);
                    query = request_line
                        .split_whitespace()
                        .nth(1)
                        .and_then(|target| target.split_once('?'))
                        .map(|(_, query)| query.to_string())
                        .unwrap_or_default();
                }
                let page = "<!doctype html><title>EduNexa Admin</title><p>You can close this window and return to EduNexa Admin.</p>";
                let response = format!(
                    "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{page}",
                    page.len()
                );
                let _ = stream.write_all(response.as_bytes());
                let _ = stream.flush();
                if !query.is_empty() {
                    return Ok(query);
                }
                // A preconnect or favicon request: keep waiting for the real callback.
            }
            Err(error) if error.kind() == std::io::ErrorKind::WouldBlock => {
                if Instant::now() >= deadline {
                    return Err(AuthError::Message(
                        "Google sign-in timed out after 3 minutes. Try again or use email and password."
                            .into(),
                    ));
                }
                std::thread::sleep(Duration::from_millis(50));
            }
            Err(error) => {
                return Err(AuthError::Network(format!(
                    "The local sign-in listener failed: {error}"
                )));
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_support::MockServer;

    fn client(server: &MockServer, store: Arc<MemoryStore>) -> AuthClient {
        AuthClient::new(server.url().to_string(), "test-key".into(), store)
    }

    #[test]
    fn pkce_challenge_is_s256_of_verifier() {
        assert_eq!(
            s256_challenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"),
            "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM"
        );
        let (verifier, challenge) = pkce_pair();
        assert!(
            (43..=128).contains(&verifier.len()),
            "verifier length {}",
            verifier.len()
        );
        assert_eq!(challenge, s256_challenge(&verifier));
    }

    #[test]
    fn parse_callback_code_maps_errors() {
        assert_eq!(parse_callback_code("code=abc&state=x").unwrap(), "abc");
        let denied =
            parse_callback_code("error=access_denied&error_description=User+denied").unwrap_err();
        assert!(denied.user_message().contains("denied"), "{denied:?}");
        assert!(parse_callback_code("state=x").is_err());
        assert!(parse_callback_code("code=&state=x").is_err());
    }

    #[test]
    fn redirect_not_allowed_maps_to_redirect_error() {
        let error = map_auth_error(
            400,
            r#"{"error":"invalid_request","error_description":"redirect_uri is not allowed"}"#,
        );
        match &error {
            AuthError::RedirectNotAllowed(text) => {
                assert!(text.to_lowercase().contains("password"), "{text}");
                assert!(text.to_lowercase().contains("redirect"), "{text}");
            }
            other => panic!("expected RedirectNotAllowed, got {other:?}"),
        }
    }

    #[test]
    fn password_sign_in_stores_refresh_and_maps_invalid_credentials() {
        let server = MockServer::start();
        server.expect(
            "POST",
            "/auth/v1/token",
            200,
            r#"{"access_token":"at","token_type":"bearer","expires_in":3600,"expires_at":123,"refresh_token":"rt","user":{"id":"u1"}}"#,
        );
        let store = Arc::new(MemoryStore::new());
        let auth = client(&server, Arc::clone(&store));
        let tokens = auth.sign_in_password("admin@example.com", "pw").unwrap();
        assert_eq!(tokens.access_token, "at");
        assert_eq!(tokens.expires_at, 123);
        assert_eq!(store.get().as_deref(), Some("rt"));
        let debug = format!("{tokens:?}");
        assert!(
            debug.contains("<redacted>") && !debug.contains("\"at\"") && !debug.contains("\"rt\""),
            "Debug must redact tokens: {debug}"
        );
        let requests = server.requests();
        assert_eq!(requests.len(), 1);
        assert_eq!(requests[0].path, "/auth/v1/token?grant_type=password");
        assert_eq!(requests[0].header("apikey"), Some("test-key"));
        assert!(requests[0].body.contains(r#""email":"admin@example.com""#));
        drop(server);

        let server = MockServer::start();
        server.expect(
            "POST",
            "/auth/v1/token",
            400,
            r#"{"error":"invalid_grant","error_description":"Invalid login credentials"}"#,
        );
        let auth = client(&server, Arc::new(MemoryStore::new()));
        match auth.sign_in_password("admin@example.com", "wrong") {
            Err(AuthError::InvalidCredentials(text)) => {
                assert!(text.to_lowercase().contains("password"))
            }
            other => panic!("expected InvalidCredentials, got {other:?}"),
        }
    }

    #[test]
    fn refresh_recover_logout_hit_expected_endpoints() {
        let server = MockServer::start();
        server.expect(
            "POST",
            "/auth/v1/token?grant_type=refresh_token",
            200,
            r#"{"access_token":"at2","refresh_token":"rt2","expires_at":456}"#,
        );
        server.expect("POST", "/auth/v1/recover", 200, "{}");
        server.expect("POST", "/auth/v1/logout", 204, "");
        let store = Arc::new(MemoryStore::new());
        let auth = client(&server, Arc::clone(&store));
        let tokens = auth.refresh("rt1").unwrap();
        assert_eq!(tokens.access_token, "at2");
        assert_eq!(store.get().as_deref(), Some("rt2"));
        auth.recover("admin@example.com").unwrap();
        auth.logout("at2").unwrap();
        let requests = server.requests();
        assert_eq!(requests.len(), 3);
        assert_eq!(requests[0].path, "/auth/v1/token?grant_type=refresh_token");
        assert_eq!(requests[1].path, "/auth/v1/recover");
        assert_eq!(requests[2].path, "/auth/v1/logout");
        assert!(
            requests
                .iter()
                .all(|request| request.header("apikey").is_some())
        );
        assert_eq!(requests[2].header("authorization"), Some("Bearer at2"));
        assert!(requests[0].body.contains(r#""refresh_token":"rt1""#));
    }

    #[test]
    fn sign_up_returns_session_or_needs_confirmation() {
        let server = MockServer::start();
        server.expect(
            "POST",
            "/auth/v1/signup",
            200,
            r#"{"access_token":"at","refresh_token":"rt","expires_at":9,"user":{"id":"u1"}}"#,
        );
        let store = Arc::new(MemoryStore::new());
        let auth = client(&server, Arc::clone(&store));
        match auth.sign_up("new@example.com", "secret1").unwrap() {
            SignUpOutcome::Session(tokens) => assert_eq!(tokens.access_token, "at"),
            other => panic!("expected a session, got {other:?}"),
        }
        assert_eq!(store.get().as_deref(), Some("rt"));
        assert_eq!(server.requests()[0].path, "/auth/v1/signup");
        assert!(
            server.requests()[0]
                .body
                .contains(r#""email":"new@example.com""#)
        );
        drop(server);

        let server = MockServer::start();
        server.expect(
            "POST",
            "/auth/v1/signup",
            200,
            r#"{"id":"u2","email":"new@example.com"}"#,
        );
        let auth = client(&server, Arc::new(MemoryStore::new()));
        assert_eq!(
            auth.sign_up("new@example.com", "secret1").unwrap(),
            SignUpOutcome::NeedsEmailConfirmation
        );
        drop(server);

        let server = MockServer::start();
        server.expect(
            "POST",
            "/auth/v1/signup",
            422,
            r#"{"code":422,"error_code":"user_already_exists","msg":"User already registered"}"#,
        );
        let auth = client(&server, Arc::new(MemoryStore::new()));
        let error = auth.sign_up("new@example.com", "secret1").unwrap_err();
        assert!(
            error.user_message().to_lowercase().contains("already"),
            "{error:?}"
        );
    }

    #[test]
    #[ignore = "hits the real Supabase auth endpoint with bogus credentials; needs no account"]
    fn live_supabase_rejects_bad_credentials() {
        let auth = AuthClient::new(
            SUPABASE_URL.to_string(),
            SUPABASE_PUBLISHABLE_KEY.to_string(),
            Arc::new(MemoryStore::new()),
        );
        match auth.sign_in_password("not-a-real-admin@example.invalid", "definitely-wrong") {
            Err(AuthError::InvalidCredentials(text)) => {
                assert!(
                    text.to_lowercase().contains("password")
                        || text.to_lowercase().contains("incorrect"),
                    "{text}"
                )
            }
            other => panic!("expected InvalidCredentials from the real Supabase, got {other:?}"),
        }
    }

    #[test]
    #[ignore = "writes and deletes a temporary entry in the real Windows Credential Manager"]
    fn live_keyring_round_trip() {
        let store = KeyringStore;
        store.save("edunexa-round-trip").expect("save");
        assert_eq!(store.load().as_deref(), Some("edunexa-round-trip"));
        // A different store instance (as on the next launch) reads the same entry.
        assert_eq!(KeyringStore.load().as_deref(), Some("edunexa-round-trip"));
        store.clear();
        assert_eq!(store.load(), None);
    }

    #[test]
    fn google_preflight_maps_rejected_redirect_without_opening_a_browser() {
        let server = MockServer::start();
        server.expect(
            "GET",
            "/auth/v1/authorize",
            400,
            r#"{"error":"invalid_request","error_description":"redirect_uri is not allowed"}"#,
        );
        let auth = AuthClient::new(
            server.url().to_string(),
            "test-key".into(),
            Arc::new(MemoryStore::new()),
        );
        match auth.google_flow() {
            Err(AuthError::RedirectNotAllowed(text)) => {
                assert!(text.to_lowercase().contains("redirect"), "{text}")
            }
            other => panic!("expected RedirectNotAllowed, got {other:?}"),
        }
    }

    #[test]
    fn network_failure_is_network_error() {
        let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let port = listener.local_addr().unwrap().port();
        drop(listener);
        let auth = AuthClient::new(
            format!("http://127.0.0.1:{port}"),
            "key".into(),
            Arc::new(MemoryStore::new()),
        );
        match auth.sign_in_password("a@b.c", "pw") {
            Err(AuthError::Network(text)) => {
                let lower = text.to_lowercase();
                assert!(
                    lower.contains("connection") || lower.contains("reach"),
                    "{text}"
                );
            }
            other => panic!("expected Network, got {other:?}"),
        }
    }

    #[test]
    fn map_auth_error_covers_rate_limit_and_plain_messages() {
        assert!(matches!(map_auth_error(429, ""), AuthError::RateLimited(_)));
        match map_auth_error(400, r#"{"message":"Administrator access is required."}"#) {
            AuthError::Message(text) => assert!(text.contains("Administrator access")),
            other => panic!("expected Message, got {other:?}"),
        }
        assert!(matches!(map_auth_error(500, ""), AuthError::Message(_)));
    }

    #[test]
    fn pkce_exchange_body_shape() {
        let body = pkce_exchange_body("code-1", "verifier-1");
        assert_eq!(body["auth_code"], "code-1");
        assert_eq!(body["code_verifier"], "verifier-1");
    }
}
