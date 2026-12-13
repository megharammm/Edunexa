//! EduNexa static site server (Rust/Axum). Drop-in replacement for
//! frontend/server.mjs: same routes, redirects, guards, etag handling.
//! Default port 3100 so it can run beside the Node server on 3000.

use axum::{
    body::Body,
    http::{header, Request, StatusCode},
    response::Response,
};
use std::{
    path::{Path, PathBuf},
    time::UNIX_EPOCH,
};

fn static_root() -> PathBuf {
    if let Ok(root) = std::env::var("STATIC_ROOT") {
        return PathBuf::from(root);
    }
    Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("..")
        .join("frontend")
        .join("static")
}

fn mime_for(path: &Path) -> &'static str {
    match path.extension().and_then(|e| e.to_str()).unwrap_or("")
        .to_ascii_lowercase().as_str() {
        "html" => "text/html; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "js" | "mjs" => "text/javascript; charset=utf-8",
        "json" => "application/json; charset=utf-8",
        "svg" => "image/svg+xml",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "gif" => "image/gif",
        "webp" => "image/webp",
        "avif" => "image/avif",
        "woff" => "font/woff",
        "woff2" => "font/woff2",
        "ttf" => "font/ttf",
        "otf" => "font/otf",
        "map" => "application/json; charset=utf-8",
        "md" => "text/markdown; charset=utf-8",
        "webmanifest" => "application/manifest+json",
        "ico" => "image/x-icon",
        _ => "application/octet-stream",
    }
}

fn percent_decode(input: &str) -> String {
    let bytes = input.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == 37 && i + 2 < bytes.len() {
            let hex = std::str::from_utf8(&bytes[i + 1..i + 3]).unwrap_or("");
            if let Ok(value) = u8::from_str_radix(hex, 16) {
                out.push(value);
                i += 3;
                continue;
            }
        }
        out.push(bytes[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

fn is_slug_segment(segment: &str) -> bool {
    !segment.is_empty()
        && segment.split('-').all(|part| {
            !part.is_empty()
                && part.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit())
        })
}

fn segments_of(path: &str) -> Vec<&str> {
    path.split('/').filter(|s| !s.is_empty()).collect()
}

fn redirect_target(path: &str) -> Option<String> {
    let segments = segments_of(path);
    match segments.as_slice() {
        ["overview"] => Some("/dashboard".to_string()),
        ["my-courses"] => Some("/courses".to_string()),
        ["dashboard", rest @ ..]
            if matches!(rest.len(), 1 | 2) && rest.iter().all(|s| is_slug_segment(s)) =>
        {
            Some(format!("/courses/{}", rest.join("/")))
        }
        _ => None,
    }
}

fn page_route(path: &str) -> Option<&'static str> {
    let segments = segments_of(path);
    match segments.as_slice() {
        ["admin"] | ["admin", "courses"] => Some("admin-courses.html"),
        ["dashboard"] => Some("overview.html"),
        ["courses"] => Some("dashboard.html"),
        ["competitions"] => Some("competitions.html"),
        ["profile"] => Some("profile.html"),
        ["settings"] => Some("settings.html"),
        ["register"] | ["signup"] | ["sign-up"] | ["create-account"] => Some("register.html"),
        ["login"] | ["signin"] | ["sign-in"] | ["account"] => Some("login.html"),
        ["courses", a] if is_slug_segment(a) => Some("dashboard.html"),
        ["courses", a, b] if is_slug_segment(a) && is_slug_segment(b) => Some("dashboard.html"),
        _ => None,
    }
}

fn empty_response(status: StatusCode) -> Response {
    Response::builder().status(status).body(Body::empty()).expect("valid empty response")
}

async fn serve_file(file: &Path, if_none_match: Option<&str>) -> Response {
    let metadata = match tokio::fs::metadata(file).await {
        Ok(m) => m,
        Err(_) => return empty_response(StatusCode::NOT_FOUND),
    };
    if metadata.is_dir() {
        let index = file.join("index.html");
        return Box::pin(serve_file(&index, if_none_match)).await;
    }
    let mtime_ms = metadata.modified().ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_millis()).unwrap_or(0);
    let etag = format!("W/\"{}-{}\"", metadata.len(), mtime_ms);
    if if_none_match == Some(etag.as_str()) {
        return Response::builder().status(StatusCode::NOT_MODIFIED)
            .header(header::ETAG, &etag).body(Body::empty()).expect("valid 304");
    }
    match tokio::fs::read(file).await {
        Ok(bytes) => Response::builder().status(StatusCode::OK)
            .header(header::CONTENT_TYPE, mime_for(file))
            .header(header::CACHE_CONTROL, "no-cache")
            .header(header::ETAG, &etag)
            .body(Body::from(bytes)).expect("valid file response"),
        Err(_) => empty_response(StatusCode::NOT_FOUND),
    }
}

async fn handle(request: Request<Body>) -> Response {
    let root = static_root();
    let uri = request.uri();
    let path = percent_decode(uri.path());
    let query_suffix = uri.query().map(|q| format!("?{q}")).unwrap_or_default();
    if path == "/favicon.ico" {
        return empty_response(StatusCode::NO_CONTENT);
    }
    if let Some(target) = redirect_target(&path) {
        return Response::builder().status(StatusCode::FOUND)
            .header(header::LOCATION, format!("{target}{query_suffix}"))
            .body(Body::empty()).expect("valid redirect");
    }
    let if_none_match = request.headers().get(header::IF_NONE_MATCH)
        .and_then(|v| v.to_str().ok()).map(|s| s.to_string());
    let pages_dir = root.join("pages");
    if let Some(page) = page_route(&path) {
        return serve_file(&pages_dir.join(page), if_none_match.as_deref()).await;
    }
    let home = pages_dir.join("edu-home.html");
    let mut resolved = if path == "/" { home.clone() } else { root.join(path.trim_start_matches('/')) };
    let has_extension = Path::new(&path).extension().map(|e| !e.is_empty()).unwrap_or(false);
    if !resolved.exists() && !has_extension && !path.starts_with("/assets/") {
        resolved = home;
    }
    if path.split('/').any(|seg| seg == "..") {
        return empty_response(StatusCode::FORBIDDEN);
    }
    let canonical_root = match tokio::fs::canonicalize(&root).await {
        Ok(r) => r,
        Err(_) => return empty_response(StatusCode::NOT_FOUND),
    };
    if let Ok(canonical) = tokio::fs::canonicalize(&resolved).await {
        if !canonical.starts_with(&canonical_root) {
            return empty_response(StatusCode::FORBIDDEN);
        }
        if let Ok(rel) = canonical.strip_prefix(&canonical_root) {
            if let Some(top) = rel.components().next() {
                let top = top.as_os_str().to_string_lossy();
                if top != "pages" && top != "assets" {
                    return empty_response(StatusCode::NOT_FOUND);
                }
            }
        }
        return serve_file(&canonical, if_none_match.as_deref()).await;
    }
    empty_response(StatusCode::NOT_FOUND)
}

#[tokio::main]
async fn main() {
    let port: u16 = std::env::var("PORT").ok().and_then(|p| p.parse().ok()).unwrap_or(3100);
    let app = axum::Router::new().fallback(handle);
    let listener = tokio::net::TcpListener::bind(("127.0.0.1", port)).await.expect("bind port");
    println!("EduNexa server (Rust): http://127.0.0.1:{port}");
    axum::serve(listener, app).await.expect("serve");
}
