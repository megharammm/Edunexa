//! Test-only loopback HTTP mock shared by the auth, Supabase and OpenCode tests.
//!
//! ```ignore
//! let server = MockServer::start();
//! server.expect("POST", "/auth/v1/token", 200, r#"{"access_token":"at"}"#);
//! let auth = AuthClient::new(server.url().to_string(), "key".into(), Arc::new(MemoryStore::new()));
//! // ... call the client ...
//! let requests = server.requests();
//! assert_eq!(requests[0].path, "/auth/v1/token?grant_type=password");
//! assert_eq!(requests[0].header("apikey"), Some("key"));
//! ```
//!
//! Responses are served in the order they were queued; every request is recorded with its
//! method, path (including the query string), lower-cased headers and body. A queued response
//! whose method/path prefix does not match the request is answered with status 599 so a test
//! fails loudly instead of silently reading the wrong fixture.

use std::collections::{HashMap, VecDeque};
use std::io::{BufRead, BufReader, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::thread::JoinHandle;

/// One request the mock received. Later task tests read different fields, so the whole
/// helper struct is allowed to be partially unused in any one test build.
#[allow(dead_code)]
#[derive(Clone, Debug, Default)]
pub struct RecordedRequest {
    /// Upper-case HTTP method (`GET`, `POST`, ...).
    pub method: String,
    /// Request target including the query string (`/auth/v1/token?grant_type=password`).
    pub path: String,
    /// Header names lower-cased.
    pub headers: HashMap<String, String>,
    /// Request body decoded as UTF-8.
    pub body: String,
}

impl RecordedRequest {
    /// Header value by case-insensitive name.
    pub fn header(&self, name: &str) -> Option<&str> {
        self.headers
            .get(&name.to_ascii_lowercase())
            .map(String::as_str)
    }
}

struct Scripted {
    method: String,
    path_prefix: String,
    status: u16,
    body: String,
}

struct Shared {
    queue: Mutex<VecDeque<Scripted>>,
    requests: Mutex<Vec<RecordedRequest>>,
    errors: Mutex<Vec<String>>,
    shutdown: AtomicBool,
}

/// Tests that open loopback servers run one at a time: parallel servers under load made
/// connections fail intermittently on Windows.
static SERIAL: Mutex<()> = Mutex::new(());

/// A loopback HTTP/1.1 mock server; joins its worker thread on drop.
pub struct MockServer {
    url: String,
    shared: Arc<Shared>,
    handle: Option<JoinHandle<()>>,
    /// Held for the server's lifetime so only one network test runs at a time.
    _serial: std::sync::MutexGuard<'static, ()>,
}

impl MockServer {
    /// Binds `127.0.0.1:0` and starts the accept loop.
    pub fn start() -> Self {
        let serial = SERIAL
            .lock()
            .unwrap_or_else(|poisoned| poisoned.into_inner());
        let listener = TcpListener::bind("127.0.0.1:0").expect("bind mock server");
        let addr = listener.local_addr().expect("mock server address");
        listener
            .set_nonblocking(true)
            .expect("non-blocking listener");
        let shared = Arc::new(Shared {
            queue: Mutex::new(VecDeque::new()),
            requests: Mutex::new(Vec::new()),
            errors: Mutex::new(Vec::new()),
            shutdown: AtomicBool::new(false),
        });
        let worker = Arc::clone(&shared);
        let handle = std::thread::spawn(move || {
            while !worker.shutdown.load(Ordering::SeqCst) {
                match listener.accept() {
                    Ok((stream, _)) => serve(stream, &worker),
                    Err(error) if error.kind() == std::io::ErrorKind::WouldBlock => {
                        std::thread::sleep(std::time::Duration::from_millis(5));
                    }
                    Err(_) => break,
                }
            }
        });
        MockServer {
            url: format!("http://{addr}"),
            shared,
            handle: Some(handle),
            _serial: serial,
        }
    }

    /// The server root, e.g. `http://127.0.0.1:53412` (no trailing slash).
    pub fn url(&self) -> &str {
        &self.url
    }

    /// Queues the next response. `method` and `path_prefix` must match the request.
    pub fn expect(&self, method: &str, path_prefix: &str, status: u16, body: impl Into<String>) {
        self.shared.queue.lock().unwrap().push_back(Scripted {
            method: method.to_string(),
            path_prefix: path_prefix.to_string(),
            status,
            body: body.into(),
        });
    }

    /// Every request received so far, oldest first.
    pub fn requests(&self) -> Vec<RecordedRequest> {
        self.shared.requests.lock().unwrap().clone()
    }
}

impl Drop for MockServer {
    fn drop(&mut self) {
        self.shared.shutdown.store(true, Ordering::SeqCst);
        if let Some(handle) = self.handle.take() {
            let _ = handle.join();
        }
        let errors = self.shared.errors.lock().unwrap();
        if !errors.is_empty() {
            eprintln!("mock server {} errors: {errors:?}", self.url);
        }
    }
}

fn serve(mut stream: TcpStream, shared: &Shared) {
    // Windows accepts in the listener's non-blocking mode; reads must block (with a timeout).
    let _ = stream.set_nonblocking(false);
    let _ = stream.set_read_timeout(Some(std::time::Duration::from_secs(5)));
    let Ok(clone) = stream.try_clone() else {
        return;
    };
    let mut reader = BufReader::new(clone);
    let mut request_line = String::new();
    if let Err(error) = reader.read_line(&mut request_line) {
        shared
            .errors
            .lock()
            .unwrap()
            .push(format!("request line: {error}"));
        return;
    }
    let mut parts = request_line.split_whitespace();
    let method = parts.next().unwrap_or_default().to_string();
    let path = parts.next().unwrap_or_default().to_string();
    let mut headers = HashMap::new();
    loop {
        let mut line = String::new();
        if reader.read_line(&mut line).is_err() {
            break;
        }
        let line = line.trim_end_matches(['\r', '\n']);
        if line.is_empty() {
            break;
        }
        if let Some((name, value)) = line.split_once(':') {
            headers.insert(name.trim().to_ascii_lowercase(), value.trim().to_string());
        }
    }
    let length: usize = headers
        .get("content-length")
        .and_then(|v| v.parse().ok())
        .unwrap_or(0);
    let mut body = vec![0u8; length];
    if length > 0 {
        if let Err(error) = reader.read_exact(&mut body) {
            shared
                .errors
                .lock()
                .unwrap()
                .push(format!("body ({length}): {error}"));
        }
    } else if headers.contains_key("transfer-encoding") {
        shared.errors.lock().unwrap().push(format!(
            "chunked body: {:?}",
            headers.get("transfer-encoding")
        ));
    }
    shared.requests.lock().unwrap().push(RecordedRequest {
        method: method.clone(),
        path: path.clone(),
        headers,
        body: String::from_utf8_lossy(&body).into_owned(),
    });
    let next = shared.queue.lock().unwrap().pop_front();
    let (status, body) = match next {
        Some(scripted) if scripted.method == method && path.starts_with(&scripted.path_prefix) => {
            (scripted.status, scripted.body)
        }
        Some(scripted) => (
            599,
            format!(
                "mock: expected {} {}, got {method} {path}",
                scripted.method, scripted.path_prefix
            ),
        ),
        None => (599, format!("mock: no response queued for {method} {path}")),
    };
    let reason = match status {
        200 => "OK",
        201 => "Created",
        204 => "No Content",
        400 => "Bad Request",
        401 => "Unauthorized",
        403 => "Forbidden",
        404 => "Not Found",
        409 => "Conflict",
        429 => "Too Many Requests",
        500 => "Internal Server Error",
        _ => "Mock",
    };
    let response = format!(
        "HTTP/1.1 {status} {reason}\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
        body.len()
    );
    if let Err(error) = stream.write_all(response.as_bytes()) {
        shared
            .errors
            .lock()
            .unwrap()
            .push(format!("write: {error}"));
    }
    let _ = stream.flush();
}
