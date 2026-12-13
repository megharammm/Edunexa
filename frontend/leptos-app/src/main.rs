#![recursion_limit = "1024"]

#[cfg(feature = "ssr")]
#[tokio::main]
async fn main() {
    use axum::{middleware, Router};
    use leptos::logging::log;
    use leptos::prelude::*;
    use leptos_axum::{generate_route_list, LeptosRoutes};
    use edunexa::app::*;

    fn is_slug(segment: &str) -> bool {
        !segment.is_empty()
            && segment.split('-').all(|part| {
                !part.is_empty()
                    && part
                        .chars()
                        .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit())
            })
    }

    const SUPABASE_URL: &str = "https://yloagrmcpgpaxeohinzh.supabase.co";
    const SUPABASE_PUBLISHABLE_KEY: &str = "sb_publishable_si6qPzCE5_q8wZ-W1EaxsA_S9lhBCJX";

    fn percent_decode(input: &str) -> String {
        let bytes = input.as_bytes();
        let mut out: Vec<u8> = Vec::with_capacity(bytes.len());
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

    fn percent_encode(input: &str) -> String {
        let mut out = String::new();
        for &byte in input.as_bytes() {
            let ch = byte as char;
            if ch.is_ascii_alphanumeric() || matches!(ch, '-' | '.' | '_' | '~' | '/') {
                out.push(ch);
            } else {
                out.push_str(&format!("%{byte:02X}"));
            }
        }
        out
    }

    fn session_json_from_cookie(header: &str) -> Option<(String, String)> {
        let mut single: Option<(String, String)> = None;
        let mut chunks: Vec<(usize, String)> = Vec::new();
        let mut base_name = String::new();
        for part in header.split(';') {
            let part = part.trim();
            let Some(eq) = part.find('=') else { continue; };
            let name = &part[..eq];
            let value = &part[eq + 1..];
            if name.ends_with("-auth-token") {
                single = Some((name.to_string(), value.to_string()));
            } else if let Some(dot) = name.rfind("-auth-token.") {
                if let Ok(idx) = name[dot + 12..].parse::<usize>() {
                    base_name = name[..dot + 11].to_string();
                    chunks.push((idx, value.to_string()));
                }
            }
        }
        if let Some((name, raw)) = single {
            return Some((name, percent_decode(&raw)));
        }
        if chunks.is_empty() {
            return None;
        }
        chunks.sort_by_key(|(idx, _)| *idx);
        if chunks[0].0 != 0 {
            return None;
        }
        let joined = chunks.iter().map(|(_, v)| v.as_str()).collect::<String>();
        Some((base_name, percent_decode(&joined)))
    }

    fn session_from_headers(
        headers: &axum::http::HeaderMap,
    ) -> Option<(String, String, String)> {
        use base64::Engine;
        let cookie_header = headers.get(axum::http::header::COOKIE)?.to_str().ok()?;
        let (cookie_name, raw) = session_json_from_cookie(cookie_header)?;
        let session: serde_json::Value = serde_json::from_str(&raw).ok()?;
        let token = session.get("access_token")?.as_str()?.to_string();
        let segments: Vec<&str> = token.split('.').collect();
        if segments.len() != 3 {
            return None;
        }
        let payload = base64::engine::general_purpose::URL_SAFE_NO_PAD
            .decode(segments[1])
            .ok()?;
        let claims: serde_json::Value = serde_json::from_slice(&payload).ok()?;
        let exp = claims.get("exp")?.as_i64()?;
        let now = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .ok()?
            .as_secs() as i64;
        if exp <= now {
            return None;
        }
        let sub = claims.get("sub")?.as_str()?.to_string();
        Some((token, sub, cookie_name))
    }

    async fn logout_handler(
        req: axum::http::Request<axum::body::Body>,
    ) -> axum::response::Response {
        use axum::response::IntoResponse;
        let headers_clone = req.headers().clone();
        let body_bytes = axum::body::to_bytes(req.into_body(), 65536).await.unwrap_or_default();
        let logout_form = parse_form(&String::from_utf8_lossy(&body_bytes));
        let scope_global = logout_form.get("scope").map(|v| v == "global").unwrap_or(false);
        let mut clear_cookie = "sb-yloagrmcpgpaxeohinzh-auth-token=; path=/; max-age=0; SameSite=Lax".to_string();
        if let Some((token, _sub, cookie_name)) = session_from_headers(&headers_clone) {
            clear_cookie = format!("{cookie_name}=; path=/; max-age=0; SameSite=Lax");
            let logout_url = if scope_global {
                format!("{SUPABASE_URL}/auth/v1/logout?scope=global")
            } else {
                format!("{SUPABASE_URL}/auth/v1/logout")
            };
            let _ = reqwest::Client::new()
                .post(&logout_url)
                .header("apikey", SUPABASE_PUBLISHABLE_KEY)
                .bearer_auth(token)
                .send()
                .await;
        }
        let mut response = axum::response::Response::builder()
            .status(axum::http::StatusCode::SEE_OTHER)
            .header(axum::http::header::LOCATION, "/login")
            .header(axum::http::header::SET_COOKIE, &clear_cookie)
            .body(axum::body::Body::empty())
            .expect("valid logout response");
        response.headers_mut().append(
            axum::http::header::SET_COOKIE,
            "sb-yloagrmcpgpaxeohinzh-auth-loggedout=1; path=/; max-age=1800; SameSite=Lax"
                .parse()
                .expect("valid marker cookie"),
        );
        response.into_response()
    }

    async fn enroll_handler(
        req: axum::http::Request<axum::body::Body>,
    ) -> axum::response::Response {
        let redirect = |location: &str| redirect_to(location);
        let Some((token, sub, _name)) = session_from_headers(req.headers()) else {
            return redirect("/login");
        };
        let bytes = axum::body::to_bytes(req.into_body(), 4096).await.unwrap_or_default();
        let body = String::from_utf8_lossy(&bytes);
        let course_id = body
            .split('&')
            .filter_map(|pair| pair.split_once('='))
            .find(|(key, _)| *key == "course_id")
            .map(|(_, value)| percent_decode(value));
        let Some(course_id) = course_id else {
            return redirect("/courses");
        };
        let _ = reqwest::Client::new()
            .post(format!("{SUPABASE_URL}/rest/v1/enrollments"))
            .header("apikey", SUPABASE_PUBLISHABLE_KEY)
            .bearer_auth(token)
            .header("Prefer", "return=minimal")
            .json(&serde_json::json!({ "student_id": sub, "course_id": course_id }))
            .send()
            .await;
        redirect("/courses")
    }

    fn slugify_main(value: &str) -> String {
        let mut out = String::new();
        let mut last_dash = true;
        for ch in value.chars() {
            if ch.is_ascii_alphanumeric() {
                out.push(ch.to_ascii_lowercase());
                last_dash = false;
            } else if !last_dash {
                out.push('-');
                last_dash = true;
            }
        }
        while out.ends_with('-') {
            out.pop();
        }
        out
    }

    fn iso_now() -> String {
        let secs = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap_or_default()
            .as_secs() as i64;
        let days = secs.div_euclid(86400);
        let tod = secs.rem_euclid(86400);
        let z = days + 719468;
        let era = z.div_euclid(146097);
        let doe = z.rem_euclid(146097);
        let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
        let year = yoe + era * 400;
        let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
        let mp = (5 * doy + 2) / 153;
        let day = doy - (153 * mp + 2) / 5 + 1;
        let month = if mp < 10 { mp + 3 } else { mp - 9 };
        let year = if month <= 2 { year + 1 } else { year };
        format!(
            "{year:04}-{month:02}-{day:02}T{:02}:{:02}:{:02}Z",
            tod / 3600,
            (tod % 3600) / 60,
            tod % 60
        )
    }

    async fn sb_get_value(token: &str, path: &str) -> Option<serde_json::Value> {
        reqwest::Client::new()
            .get(format!("{SUPABASE_URL}{path}"))
            .header("apikey", SUPABASE_PUBLISHABLE_KEY)
            .bearer_auth(token)
            .send()
            .await
            .ok()?
            .error_for_status()
            .ok()?
            .json::<serde_json::Value>()
            .await
            .ok()
    }

    async fn resolve_lesson(
        token: &str,
        course_slug: &str,
        lesson_slug: &str,
    ) -> Option<(String, String)> {
        let courses = sb_get_value(
            token,
            "/rest/v1/courses?select=id,title,slug&is_published=eq.true",
        )
        .await?;
        let course = courses.as_array()?.iter().find(|c| {
            let source = c
                .get("slug")
                .and_then(|v| v.as_str())
                .filter(|s| !s.is_empty())
                .unwrap_or_else(|| c.get("title").and_then(|v| v.as_str()).unwrap_or(""));
            slugify_main(source) == course_slug
        })?;
        let course_id = course.get("id")?.as_str()?.to_string();
        let modules = sb_get_value(
            token,
            &format!(
                "/rest/v1/course_modules?select=lessons(id,title,sort_order,is_published)&course_id=eq.{course_id}&order=sort_order.asc"
            ),
        )
        .await?;
        for module in modules.as_array()? {
            if let Some(lessons) = module.get("lessons").and_then(|v| v.as_array()) {
                for lesson in lessons {
                    let title = lesson.get("title").and_then(|v| v.as_str()).unwrap_or("");
                    if slugify_main(title) == lesson_slug {
                        let lesson_id = lesson.get("id")?.as_str()?.to_string();
                        return Some((course_id, lesson_id));
                    }
                }
            }
        }
        None
    }

    fn parse_form(body: &str) -> std::collections::HashMap<String, String> {
        let mut map = std::collections::HashMap::new();
        for pair in body.split('&') {
            if let Some((key, value)) = pair.split_once('=') {
                map.insert(
                    percent_decode(key),
                    percent_decode(&value.replace('+', " ")),
                );
            }
        }
        map
    }

    fn redirect_to(location: &str) -> axum::response::Response {
        use axum::response::IntoResponse;
        // 303 (not 307) so POST handlers land back on a GET page instead of
        // re-POSTing to a GET-only route and hitting a 405 error page.
        (axum::http::StatusCode::SEE_OTHER, [(axum::http::header::LOCATION, location)]).into_response()
    }

    async fn complete_lesson_handler(
        req: axum::http::Request<axum::body::Body>,
        course_slug: &str,
        lesson_slug: &str,
    ) -> axum::response::Response {
        use axum::response::IntoResponse;
        let wants_json_header = req
            .headers()
            .get(axum::http::header::ACCEPT)
            .and_then(|v| v.to_str().ok())
            .map(|v| v.contains("application/json"))
            .unwrap_or(false);
        let lesson_url = format!("/courses/{course_slug}/{lesson_slug}");
        let Some((token, sub, _)) = session_from_headers(req.headers()) else {
            return redirect_to("/login");
        };
        let Some((_course_id, lesson_id)) =
            resolve_lesson(&token, course_slug, lesson_slug).await
        else {
            return redirect_to("/courses");
        };
        let bytes = axum::body::to_bytes(req.into_body(), 65536)
            .await
            .unwrap_or_default();
        let form = parse_form(&String::from_utf8_lossy(&bytes));
        let wants_json = wants_json_header
            || form.get("format").map(|v| v == "json").unwrap_or(false);
        let saved = reqwest::Client::new()
            .post(format!(
                "{SUPABASE_URL}/rest/v1/lesson_progress?on_conflict=student_id,lesson_id"
            ))
            .header("apikey", SUPABASE_PUBLISHABLE_KEY)
            .bearer_auth(token)
            .header("Prefer", "resolution=merge-duplicates,return=minimal")
            .json(&serde_json::json!({
                "student_id": sub,
                "lesson_id": lesson_id,
                "completed_at": iso_now()
            }))
            .send()
            .await;
        // AJAX path (course-lesson-nav.js): report inline so marking a
        // lesson complete does not reload the page. Regular form posts keep
        // the redirect flow below.
        match saved {
            Ok(response) if response.status().is_success() => {
                if wants_json {
                    axum::Json(serde_json::json!({ "ok": true })).into_response()
                } else {
                    redirect_to(&lesson_url)
                }
            }
            _ => {
                if wants_json {
                    axum::Json(serde_json::json!({ "ok": false })).into_response()
                } else {
                    redirect_to(&format!("{lesson_url}?complete_error=1"))
                }
            }
        }
    }

    async fn practice_handler(
        req: axum::http::Request<axum::body::Body>,
        course_slug: &str,
        lesson_slug: &str,
    ) -> axum::response::Response {
        use axum::response::IntoResponse;
        use base64::Engine;
        let wants_json = req
            .headers()
            .get(axum::http::header::ACCEPT)
            .and_then(|v| v.to_str().ok())
            .map(|v| v.contains("application/json"))
            .unwrap_or(false);
        let lesson_url = format!("/courses/{course_slug}/{lesson_slug}");
        let Some((_token, _sub, _)) = session_from_headers(req.headers()) else {
            return redirect_to("/login");
        };
        let bytes = axum::body::to_bytes(req.into_body(), 1_000_000)
            .await
            .unwrap_or_default();
        let form = parse_form(&String::from_utf8_lossy(&bytes));
        let get = |k: &str| form.get(k).cloned().unwrap_or_default();
        let practice_id = get("practice_id");
        let action = get("action");
        let source = get("source");
        let answer = get("answer");
        let wants_json = wants_json || get("format") == "json";
        if action == "reset" {
            return redirect_to(&lesson_url);
        }
        let Some(practice) = edunexa::app::python_practice_by_id(&practice_id) else {
            return redirect_to(&lesson_url);
        };
        let (output, error, feedback, passed, checked) = match practice.kind {
            edunexa::app::PracticeKind::Code => {
                let result = edunexa::app::run_python_sandbox(&source).await;
                let err = if result.ok { String::new() } else { result.error.clone() };
                if action == "run" {
                    let fb = if result.ok {
                        "Code ran. Review the output, then check your answer.".to_string()
                    } else {
                        "Your code reported an error. Read the output above and fix it.".to_string()
                    };
                    (result.stdout.clone(), err, fb, false, false)
                } else {
                    let (p, f) = edunexa::app::validate_practice(
                        &practice,
                        &answer,
                        &source,
                        &result.stdout,
                        &err,
                    );
                    (result.stdout.clone(), err, f, p, true)
                }
            }
            _ => {
                let (p, f) = edunexa::app::validate_practice(&practice, &answer, &source, "", "");
                (String::new(), String::new(), f, p, true)
            }
        };
        let state = serde_json::json!({
            "s": source, "a": answer, "o": output, "e": error,
            "f": feedback, "p": passed, "c": checked
        });
        // AJAX path (python-practice-ajax.js): return the result inline so
        // checking an answer does not reload the whole lesson page. Regular
        // form posts keep the redirect-with-pstate flow below.
        if wants_json {
            return axum::Json(state).into_response();
        }
        let encoded = base64::engine::general_purpose::URL_SAFE_NO_PAD
            .encode(state.to_string().as_bytes());
        redirect_to(&format!("{lesson_url}?pstate={encoded}"))
    }

    async fn project_handler(
        req: axum::http::Request<axum::body::Body>,
        course_slug: &str,
        lesson_slug: &str,
    ) -> axum::response::Response {
        let lesson_url = format!("/courses/{course_slug}/{lesson_slug}");
        let Some((token, sub, _)) = session_from_headers(req.headers()) else {
                return redirect_to("/login");
        };
        let Some((_course_id, lesson_id)) =
            resolve_lesson(&token, course_slug, lesson_slug).await
        else {
            return redirect_to("/courses");
        };
        let bytes = axum::body::to_bytes(req.into_body(), 1_000_000)
            .await
            .unwrap_or_default();
        let form = parse_form(&String::from_utf8_lossy(&bytes));
        let get = |k: &str| form.get(k).cloned().unwrap_or_default();
        let action = get("action");
        let code: String = get("code").chars().take(edunexa::app::MAX_STUDENT_CODE_LENGTH).collect();
        let key = format!("{sub}:{lesson_id}");
        let mut state = edunexa::app::project_state_get(&key);
        let project_url = format!("{lesson_url}?project=1");
        if action == "exit" {
            state.draft = code;
            edunexa::app::project_state_put(&key, &state);
            return redirect_to(&lesson_url);
        }
        match action.as_str() {
            "run" | "check" => {
                state.draft = code.clone();
                let result = edunexa::app::run_python_sandbox(&code).await;
                state.output = result.stdout.clone();
                state.error_text = if result.ok { String::new() } else { result.error.clone() };
                if action == "run" {
                    if result.ok {
                        state.feedback = "Code ran. Review the output, then check the requirements.".to_string();
                        state.feedback_kind = String::new();
                    } else {
                        state.feedback = "Python reported an error. Read the console, correct the code, and run it again.".to_string();
                        state.feedback_kind = "error".to_string();
                    }
                } else {
                    let (passed, fb) = edunexa::app::validate_project_step(
                        state.active_step,
                        &code,
                        &result.stdout,
                        &state.error_text.clone(),
                    );
                    if passed {
                        if state.active_step < state.completed_code.len() {
                            state.completed_code[state.active_step] = code.clone();
                        } else {
                            state.completed_code.push(code.clone());
                        }
                        state.feedback = fb;
                        state.feedback_kind = "success".to_string();
                        if state.active_step == edunexa::app::PROJECT_STEPS.len() - 1 {
                            let snapshots = state.completed_code.clone();
                            let mut failed_at: Option<usize> = None;
                            let mut fail_output = String::new();
                            let mut fail_error = String::new();
                            let mut fail_fb = String::new();
                            for (i, snapshot) in snapshots.iter().enumerate() {
                                let r = edunexa::app::run_python_sandbox(snapshot).await;
                                let err = if r.ok { String::new() } else { r.error.clone() };
                                let (p, f) = edunexa::app::validate_project_step(i, snapshot, &r.stdout, &err);
                                if !p {
                                    failed_at = Some(i);
                                    fail_output = r.stdout.clone();
                                    fail_error = err;
                                    fail_fb = f;
                                    break;
                                }
                            }
                            match failed_at {
                                Some(i) => {
                                    state.completed_code.truncate(i);
                                    state.active_step = i;
                                    state.draft = snapshots[i].clone();
                                    state.output = fail_output;
                                    state.error_text = fail_error;
                                    state.feedback = format!(
                                        "Step {} needs another check before the project can be completed. {}",
                                        i + 1,
                                        fail_fb
                                    );
                                    state.feedback_kind = "error".to_string();
                                }
                                None => {
                                    state.feedback = "All project steps passed. You completed the Final Project. Its checkpoints are saved on the server.".to_string();
                                    state.feedback_kind = "success".to_string();
                                }
                            }
                        }
                    } else {
                        state.feedback = fb;
                        state.feedback_kind = "error".to_string();
                    }
                }
            }
            "reset-code" => {
                state.draft = if state.active_step > 0 {
                    state
                        .completed_code
                        .get(state.active_step - 1)
                        .cloned()
                        .unwrap_or_else(|| edunexa::app::PROJECT_INITIAL_CODE.to_string())
                } else {
                    edunexa::app::PROJECT_INITIAL_CODE.to_string()
                };
                state.output = String::new();
                state.error_text = String::new();
                state.feedback = "Code reset to the previous checkpoint. Add this step’s changes and run it.".to_string();
                state.feedback_kind = String::new();
            }
            "reset-storage" => {
                state = edunexa::app::ProjectState::default();
                state.feedback = "Saved project data was reset. Start again with the first step.".to_string();
            }
            _ if action == "previous" || action == "next" || action.starts_with("select-step") => {
                state.draft = code.clone();
                let target: Option<usize> = match action.as_str() {
                    "previous" => state.active_step.checked_sub(1),
                    "next" => Some(state.active_step + 1),
                    _ => action
                        .strip_prefix("select-step:")
                        .and_then(|v| v.parse::<usize>().ok())
                        .or_else(|| get("step").parse::<usize>().ok()),
                };
                if let Some(target) = target {
                    if target <= state.completed_code.len() && target < edunexa::app::PROJECT_STEPS.len() {
                        state.active_step = target;
                        if target < state.completed_code.len() {
                            state.draft = state.completed_code[target].clone();
                        }
                        state.output = String::new();
                        state.error_text = String::new();
                        state.feedback = String::new();
                        state.feedback_kind = String::new();
                    }
                }
            }
            _ => {}
        }
        edunexa::app::project_state_put(&key, &state);
        redirect_to(&project_url)
    }

    fn append_session_cookies(headers: &mut axum::http::HeaderMap, session_json: &str) {
        let encoded = percent_encode(session_json);
        let base = "sb-yloagrmcpgpaxeohinzh-auth-token";
        let mut append = |name: &str, value: &str| {
            let cookie = format!("{name}={value}; path=/; max-age=2592000; SameSite=Lax");
            if let Ok(v) = cookie.parse() {
                headers.append(axum::http::header::SET_COOKIE, v);
            }
        };
        if encoded.len() <= 3000 {
            append(base, &encoded);
        } else {
            let mut idx = 0;
            let mut rest = encoded.as_str();
            while !rest.is_empty() {
                let end = rest.len().min(3000);
                append(&format!("{base}.{idx}"), &rest[..end]);
                rest = &rest[end..];
                idx += 1;
            }
        }
    }

    fn valid_email(value: &str) -> bool {
        if value.chars().any(|c| c.is_whitespace()) {
            return false;
        }
        let mut parts = value.split('@');
        let Some(local) = parts.next() else { return false };
        let Some(domain) = parts.next() else { return false };
        if parts.next().is_some() || local.is_empty() {
            return false;
        }
        match domain.rsplit_once('.') {
            Some((host, tld)) => !host.is_empty() && tld.len() >= 2,
            None => false,
        }
    }

    fn valid_mobile(value: &str) -> bool {
        let cleaned: String = value.chars().filter(|c| !c.is_whitespace() && *c != '-').collect();
        let digits = cleaned.strip_prefix("+91").unwrap_or(&cleaned);
        digits.len() == 10
            && digits.chars().all(|c| c.is_ascii_digit())
            && digits.chars().next().map(|c| ('6'..='9').contains(&c)).unwrap_or(false)
    }

    fn validated_redirect(raw: &str) -> String {
        let trimmed = raw.trim();
        if trimmed.starts_with('/') && !trimmed.starts_with("//") {
            trimmed.to_string()
        } else {
            "/dashboard".to_string()
        }
    }

    fn with_session_cookies(
        target: &str,
        session_json: &str,
    ) -> axum::response::Response {
        let mut response = redirect_to(target);
        append_session_cookies(response.headers_mut(), session_json);
        response
    }

    fn session_json_with_expiry(mut value: serde_json::Value) -> String {
        if let Some(obj) = value.as_object_mut() {
            if !obj.contains_key("expires_at") {
                let expires_in = obj.get("expires_in").and_then(|v| v.as_i64()).unwrap_or(3600);
                let now = std::time::SystemTime::now()
                    .duration_since(std::time::UNIX_EPOCH)
                    .map(|d| d.as_secs() as i64)
                    .unwrap_or(0);
                obj.insert("expires_at".to_string(), serde_json::json!(now + expires_in));
            }
        }
        value.to_string()
    }

    fn auth_error_message(value: &serde_json::Value) -> String {
        value
            .get("error_description")
            .and_then(|v| v.as_str())
            .or_else(|| value.get("message").and_then(|v| v.as_str()))
            .or_else(|| value.get("msg").and_then(|v| v.as_str()))
            .or_else(|| value.get("error").and_then(|v| v.as_str()))
            .unwrap_or("Unable to sign in. Please try again.")
            .to_string()
    }

    async fn login_handler(
        req: axum::http::Request<axum::body::Body>,
    ) -> axum::response::Response {
        let headers = req.headers().clone();
        let bytes = axum::body::to_bytes(req.into_body(), 65536).await.unwrap_or_default();
        let form = parse_form(&String::from_utf8_lossy(&bytes));
        let get = |k: &str| form.get(k).cloned().unwrap_or_default();
        let email = get("email").trim().to_string();
        let password = get("password");
        let redirect = validated_redirect(&get("redirect"));
        let redirect_q = percent_encode(&redirect);
        if get("mode") == "recovery" {
            if password.len() < 6 || password.trim().is_empty() {
                return redirect_to("/login?mode=recovery&err_pw=1");
            }
            let Some((token, _sub, _)) = session_from_headers(&headers) else {
                return redirect_to("/login?mode=recovery&err_pw=1");
            };
            let result = reqwest::Client::new()
                .put(format!("{SUPABASE_URL}/auth/v1/user"))
                .header("apikey", SUPABASE_PUBLISHABLE_KEY)
                .bearer_auth(token)
                .json(&serde_json::json!({ "password": password }))
                .send()
                .await;
            return match result {
                Ok(resp) if resp.status().is_success() => redirect_to("/dashboard"),
                Ok(resp) => {
                    let msg = resp
                        .json::<serde_json::Value>()
                        .await
                        .map(|v| auth_error_message(&v))
                        .unwrap_or_else(|_| "Could not update your password.".to_string());
                    redirect_to(&format!(
                        "/login?mode=recovery&err_auth={}",
                        percent_encode(&msg)
                    ))
                }
                Err(_) => redirect_to("/login?mode=recovery&err_pw=1"),
            };
        }
        let err_email = !valid_email(&email);
        let err_pw = password.len() < 6 || password.trim().is_empty();
        if err_email || err_pw {
            return redirect_to(&format!(
                "/login?err_email={}&err_pw={}&email={}&redirect={}",
                if err_email { 1 } else { 0 },
                if err_pw { 1 } else { 0 },
                percent_encode(&email),
                redirect_q
            ));
        }
        let result = reqwest::Client::new()
            .post(format!("{SUPABASE_URL}/auth/v1/token?grant_type=password"))
            .header("apikey", SUPABASE_PUBLISHABLE_KEY)
            .json(&serde_json::json!({ "email": email, "password": password }))
            .send()
            .await;
        match result {
            Ok(resp) if resp.status().is_success() => {
                match resp.json::<serde_json::Value>().await {
                    Ok(value) => {
                        let session = session_json_with_expiry(value);
                        with_session_cookies(&redirect, &session)
                    }
                    Err(_) => redirect_to(&format!(
                        "/login?err_auth={}&email={}&redirect={}",
                        percent_encode("Unable to sign in. Please try again."),
                        percent_encode(&email),
                        redirect_q
                    )),
                }
            }
            Ok(resp) => {
                let msg = resp
                    .json::<serde_json::Value>()
                    .await
                    .map(|v| auth_error_message(&v))
                    .unwrap_or_else(|_| "Unable to sign in. Please try again.".to_string());
                redirect_to(&format!(
                    "/login?err_auth={}&email={}&redirect={}",
                    percent_encode(&msg),
                    percent_encode(&email),
                    redirect_q
                ))
            }
            Err(_) => redirect_to(&format!(
                "/login?err_auth={}&email={}&redirect={}",
                percent_encode("Unable to sign in. Please try again."),
                percent_encode(&email),
                redirect_q
            )),
        }
    }

    async fn reset_handler(
        req: axum::http::Request<axum::body::Body>,
    ) -> axum::response::Response {
        let headers = req.headers().clone();
        let bytes = axum::body::to_bytes(req.into_body(), 65536).await.unwrap_or_default();
        let form = parse_form(&String::from_utf8_lossy(&bytes));
        let get = |k: &str| form.get(k).cloned().unwrap_or_default();
        let email = get("email").trim().to_string();
        let redirect = validated_redirect(&get("redirect"));
        let redirect_q = percent_encode(&redirect);
        if !valid_email(&email) {
            return redirect_to(&format!(
                "/login?reset=1&reset_err=1&reset_email={}&redirect={}",
                percent_encode(&email),
                redirect_q
            ));
        }
        let host = headers
            .get(axum::http::header::HOST)
            .and_then(|v| v.to_str().ok())
            .unwrap_or("127.0.0.1:3000");
        let _ = reqwest::Client::new()
            .post(format!("{SUPABASE_URL}/auth/v1/recover"))
            .header("apikey", SUPABASE_PUBLISHABLE_KEY)
            .json(&serde_json::json!({
                "email": email,
                "redirect_to": format!("http://{host}/login?mode=recovery")
            }))
            .send()
            .await;
        redirect_to(&format!(
            "/login?reset_sent=1&reset_email={}&redirect={}",
            percent_encode(&email),
            redirect_q
        ))
    }

    async fn register_handler(
        req: axum::http::Request<axum::body::Body>,
    ) -> axum::response::Response {
        let headers = req.headers().clone();
        let bytes = axum::body::to_bytes(req.into_body(), 65536).await.unwrap_or_default();
        let form = parse_form(&String::from_utf8_lossy(&bytes));
        let get = |k: &str| form.get(k).cloned().unwrap_or_default();
        let name = get("name").trim().to_string();
        let email = get("email").trim().to_string();
        let mobile = get("mobile").trim().to_string();
        let college = get("college").trim().to_string();
        let degree = get("degree").trim().to_string();
        let password = get("password");
        let confirm = get("confirm");
        let terms_ok = form.contains_key("terms");
        let mut errs: Vec<String> = Vec::new();
        if name.chars().count() < 2 { errs.push("err_name=1".to_string()); }
        if !valid_email(&email) { errs.push("err_email=1".to_string()); }
        if !valid_mobile(&mobile) { errs.push("err_mobile=1".to_string()); }
        if college.chars().count() < 2 { errs.push("err_college=1".to_string()); }
        if degree.chars().count() < 2 { errs.push("err_degree=1".to_string()); }
        if password.len() < 6 { errs.push("err_pw=1".to_string()); }
        if confirm.trim() != password.trim() || confirm.trim().is_empty() {
            errs.push("err_confirm=1".to_string());
        }
        if !terms_ok { errs.push("err_terms=1".to_string()); }
        let preserved = format!(
            "name={}&email={}&mobile={}&college={}&degree={}",
            percent_encode(&name),
            percent_encode(&email),
            percent_encode(&mobile),
            percent_encode(&college),
            percent_encode(&degree)
        );
        if !errs.is_empty() {
            return redirect_to(&format!("/register?{}&{}", errs.join("&"), preserved));
        }
        let host = headers
            .get(axum::http::header::HOST)
            .and_then(|v| v.to_str().ok())
            .unwrap_or("127.0.0.1:3000");
        let result = reqwest::Client::new()
            .post(format!("{SUPABASE_URL}/auth/v1/signup"))
            .header("apikey", SUPABASE_PUBLISHABLE_KEY)
            .json(&serde_json::json!({
                "email": email,
                "password": password,
                "data": {
                    "full_name": name,
                    "mobile": mobile,
                    "college": college,
                    "degree": degree
                },
                "email_redirect_to": format!("http://{host}/login")
            }))
            .send()
            .await;
        match result {
            Ok(resp) if resp.status().is_success() => {
                match resp.json::<serde_json::Value>().await {
                    Ok(value) if value.get("access_token").and_then(|v| v.as_str()).is_some() => {
                        let session = session_json_with_expiry(value);
                        with_session_cookies("/dashboard", &session)
                    }
                    Ok(_) => redirect_to("/register?check_email=1"),
                    Err(_) => redirect_to(&format!(
                        "/register?err_auth={}&{}",
                        percent_encode("Registration failed. Please try again."),
                        preserved
                    )),
                }
            }
            Ok(resp) => {
                let msg = resp
                    .json::<serde_json::Value>()
                    .await
                    .map(|v| auth_error_message(&v))
                    .unwrap_or_else(|_| "Registration failed. Please try again.".to_string());
                redirect_to(&format!(
                    "/register?err_auth={}&{}",
                    percent_encode(&msg),
                    preserved
                ))
            }
            Err(_) => redirect_to(&format!(
                "/register?err_auth={}&{}",
                percent_encode("Registration failed. Please try again."),
                preserved
            )),
        }
    }

    async fn admin_rpc(
        token: &str,
        name: &str,
        body: serde_json::Value,
    ) -> Result<serde_json::Value, String> {
        let resp = reqwest::Client::new()
            .post(format!("{SUPABASE_URL}/rest/v1/rpc/{name}"))
            .header("apikey", SUPABASE_PUBLISHABLE_KEY)
            .bearer_auth(token)
            .json(&body)
            .send()
            .await
            .map_err(|_| "Could not reach the server.".to_string())?;
        if resp.status().is_success() {
            resp.json::<serde_json::Value>()
                .await
                .map_err(|_| "Unexpected response from the server.".to_string())
        } else {
            let msg = resp
                .json::<serde_json::Value>()
                .await
                .map(|v| auth_error_message(&v))
                .unwrap_or_else(|_| "The administrator action failed.".to_string());
            Err(msg)
        }
    }

    async fn require_admin(token: &str) -> bool {
        admin_rpc(token, "is_course_admin", serde_json::json!({}))
            .await
            .map(|v| v.as_bool().unwrap_or(false))
            .unwrap_or(false)
    }

    fn notice_redirect(path: &str, notice: &str) -> axum::response::Response {
        redirect_to(&format!("{path}?notice={}", percent_encode(notice)))
    }

    fn parse_int_field(form: &std::collections::HashMap<String, String>, key: &str, field: &str) -> Result<i64, String> {
        let raw = form.get(key).cloned().unwrap_or_default();
        if raw.trim().is_empty() {
            return Err(format!("{field} is required."));
        }
        let value: i64 = raw.trim().parse().map_err(|_| format!("{field} must be a non-negative whole number."))?;
        if value < 0 || value > 2147483647 {
            return Err(format!("{field} must be a non-negative whole number."));
        }
        Ok(value)
    }

    async fn profile_handler(
        req: axum::http::Request<axum::body::Body>,
    ) -> axum::response::Response {
        let headers = req.headers().clone();
        let bytes = axum::body::to_bytes(req.into_body(), 65536).await.unwrap_or_default();
        let form = parse_form(&String::from_utf8_lossy(&bytes));
        let get = |k: &str| form.get(k).cloned().unwrap_or_default();
        let Some((token, sub, _)) = session_from_headers(&headers) else {
            return redirect_to("/login?redirect=/profile");
        };
        let name = get("name").trim().to_string();
        let mobile = get("mobile").trim().to_string();
        let college = get("college").trim().to_string();
        let degree = get("degree").trim().to_string();
        let mut errs: Vec<String> = Vec::new();
        if name.chars().count() < 2 { errs.push("err_name=1".to_string()); }
        if !valid_mobile(&mobile) { errs.push("err_mobile=1".to_string()); }
        if college.chars().count() < 2 { errs.push("err_college=1".to_string()); }
        if degree.chars().count() < 2 { errs.push("err_degree=1".to_string()); }
        let preserved = format!(
            "name={}&mobile={}&college={}&degree={}",
            percent_encode(&name),
            percent_encode(&mobile),
            percent_encode(&college),
            percent_encode(&degree)
        );
        if !errs.is_empty() {
            return redirect_to(&format!("/profile?{}&{}", errs.join("&"), preserved));
        }
        let result = reqwest::Client::new()
            .patch(format!("{SUPABASE_URL}/rest/v1/student_profiles?id=eq.{sub}"))
            .header("apikey", SUPABASE_PUBLISHABLE_KEY)
            .bearer_auth(&token)
            .header("Prefer", "return=representation")
            .json(&serde_json::json!({
                "full_name": name,
                "mobile": mobile,
                "college": college,
                "degree": degree,
                "updated_at": iso_now()
            }))
            .send()
            .await;
        match result {
            Ok(resp) if resp.status().is_success() => redirect_to("/profile?saved=1"),
            Ok(resp) => {
                let msg = resp
                    .json::<serde_json::Value>()
                    .await
                    .map(|v| auth_error_message(&v))
                    .unwrap_or_else(|_| "Could not save your profile. Try again.".to_string());
                redirect_to(&format!("/profile?err_auth={}&{}", percent_encode(&msg), preserved))
            }
            Err(_) => redirect_to(&format!(
                "/profile?err_auth={}&{}",
                percent_encode("Could not save your profile. Try again."),
                preserved
            )),
        }
    }

    fn append_pref_cookie(response: &mut axum::response::Response, name: &str, value: &str) {
        let cookie = format!("{name}={value}; path=/; max-age=31536000; SameSite=Lax");
        if let Ok(v) = cookie.parse() {
            response
                .headers_mut()
                .append(axum::http::header::SET_COOKIE, v);
        }
    }

    async fn settings_prefs_handler(
        req: axum::http::Request<axum::body::Body>,
    ) -> axum::response::Response {
        let headers = req.headers().clone();
        let bytes = axum::body::to_bytes(req.into_body(), 65536).await.unwrap_or_default();
        if session_from_headers(&headers).is_none() {
            return redirect_to("/login?redirect=/settings");
        }
        let form = parse_form(&String::from_utf8_lossy(&bytes));
        let mut response = redirect_to("/settings?notice=prefs_saved");
        for key in ["courseUpdates", "competitionAlerts", "weeklyDigest", "communityReplies", "productNews", "showEmail", "reduceMotion"] {
            let value = if form.contains_key(key) { "1" } else { "0" };
            append_pref_cookie(&mut response, &format!("pref_{key}"), value);
        }
        let visibility = form
            .get("visibility")
            .map(|v| v.as_str())
            .filter(|v| matches!(*v, "public" | "college" | "private"))
            .unwrap_or("public");
        append_pref_cookie(&mut response, "pref_visibility", visibility);
        response
    }

    fn jwt_email(token: &str) -> Option<String> {
        use base64::Engine;
        let segments: Vec<&str> = token.split('.').collect();
        if segments.len() != 3 {
            return None;
        }
        let payload = base64::engine::general_purpose::URL_SAFE_NO_PAD.decode(segments[1]).ok()?;
        let claims: serde_json::Value = serde_json::from_slice(&payload).ok()?;
        claims.get("email").and_then(|v| v.as_str()).map(|s| s.to_string())
    }

    async fn settings_password_handler(
        req: axum::http::Request<axum::body::Body>,
    ) -> axum::response::Response {
        let headers = req.headers().clone();
        let Some((token, _sub, _)) = session_from_headers(&headers) else {
            return redirect_to("/login?redirect=/settings");
        };
        let Some(email) = jwt_email(&token) else {
            return redirect_to("/settings?notice=reset_failed");
        };
        let host = headers
            .get(axum::http::header::HOST)
            .and_then(|v| v.to_str().ok())
            .unwrap_or("127.0.0.1:3000");
        let result = reqwest::Client::new()
            .post(format!("{SUPABASE_URL}/auth/v1/recover"))
            .header("apikey", SUPABASE_PUBLISHABLE_KEY)
            .json(&serde_json::json!({
                "email": email,
                "redirect_to": format!("http://{host}/login")
            }))
            .send()
            .await;
        match result {
            Ok(resp) if resp.status().is_success() => redirect_to("/settings?notice=reset_sent"),
            _ => redirect_to("/settings?notice=reset_failed"),
        }
    }

    async fn settings_delete_handler(
        req: axum::http::Request<axum::body::Body>,
    ) -> axum::response::Response {
        if session_from_headers(req.headers()).is_none() {
            return redirect_to("/login?redirect=/settings");
        }
        redirect_to("/settings?notice=delete_disabled")
    }

    async fn register_competition_handler(
        req: axum::http::Request<axum::body::Body>,
    ) -> axum::response::Response {
        let headers = req.headers().clone();
        let bytes = axum::body::to_bytes(req.into_body(), 65536).await.unwrap_or_default();
        let form = parse_form(&String::from_utf8_lossy(&bytes));
        let Some((token, sub, _)) = session_from_headers(&headers) else {
            return redirect_to("/login?redirect=/competitions");
        };
        let competition_id = form.get("competition_id").cloned().unwrap_or_default();
        let result = reqwest::Client::new()
            .post(format!("{SUPABASE_URL}/rest/v1/competition_registrations"))
            .header("apikey", SUPABASE_PUBLISHABLE_KEY)
            .bearer_auth(&token)
            .header("Prefer", "return=minimal")
            .json(&serde_json::json!({
                "competition_id": competition_id,
                "student_id": sub
            }))
            .send()
            .await;
        match result {
            Ok(resp) if resp.status().is_success() => {
                notice_redirect("/competitions", "Competition registration confirmed.")
            }
            Ok(_) => {
                let already = admin_rpc(&token, "list_competitions", serde_json::json!({}))
                    .await
                    .map(|v| {
                        v.as_array()
                            .map(|rows| {
                                rows.iter().any(|r| {
                                    r.get("id").and_then(|i| i.as_str()) == Some(competition_id.as_str())
                                        && r.get("is_registered").and_then(|b| b.as_bool()) == Some(true)
                                })
                            })
                            .unwrap_or(false)
                    })
                    .unwrap_or(false);
                if already {
                    notice_redirect("/competitions", "You are already registered for this competition.")
                } else {
                    notice_redirect("/competitions", "Could not register for this competition.")
                }
            }
            Err(_) => notice_redirect("/competitions", "Could not register for this competition."),
        }
    }

    async fn submit_exam_handler(
        req: axum::http::Request<axum::body::Body>,
        competition_id: &str,
    ) -> axum::response::Response {
        let headers = req.headers().clone();
        let bytes = axum::body::to_bytes(req.into_body(), 1_000_000).await.unwrap_or_default();
        let Some((token, _sub, _)) = session_from_headers(&headers) else {
            return redirect_to("/login");
        };
        let form = parse_form(&String::from_utf8_lossy(&bytes));
        let mut answers = serde_json::Map::new();
        for (key, value) in &form {
            if let Some(qid) = key.strip_prefix("q_") {
                answers.insert(qid.to_string(), serde_json::Value::String(value.clone()));
            }
        }
        let result = admin_rpc(
            &token,
            "submit_competition_attempt",
            serde_json::json!({
                "p_competition_id": competition_id,
                "p_answers": serde_json::Value::Object(answers)
            }),
        )
        .await;
        match result {
            Ok(_) => redirect_to(&format!("/competitions/{competition_id}/result")),
            Err(_) => redirect_to(&format!("/competitions/{competition_id}/exam?err=1")),
        }
    }

    async fn admin_guard(
        headers: &axum::http::HeaderMap,
        body: &[u8],
    ) -> Result<(String, String, std::collections::HashMap<String, String>), axum::response::Response> {
        let Some((token, _sub, _)) = session_from_headers(headers) else {
            return Err(redirect_to("/login?redirect=/admin/courses"));
        };
        if !require_admin(&token).await {
            return Err(notice_redirect("/admin/courses", "Administrator access is required."));
        }
        Ok((token, String::new(), parse_form(&String::from_utf8_lossy(body))))
    }

    async fn admin_price_handler(
        req: axum::http::Request<axum::body::Body>,
    ) -> axum::response::Response {
        let headers = req.headers().clone();
        let bytes = axum::body::to_bytes(req.into_body(), 65536).await.unwrap_or_default();
        let (token, _x, form) = match admin_guard(&headers, &bytes).await {
            Ok(v) => v,
            Err(resp) => return resp,
        };
        let get = |k: &str| form.get(k).cloned().unwrap_or_default();
        let course_id = get("course_id");
        let price = match parse_int_field(&form, "price", "Price") {
            Ok(v) => v,
            Err(msg) => return notice_redirect("/admin/courses", &msg),
        };
        let current = admin_rpc(&token, "admin_list_courses", serde_json::json!({}))
            .await
            .ok()
            .and_then(|v| {
                v.as_array().and_then(|rows| {
                    rows.iter()
                        .find(|r| r.get("id").and_then(|i| i.as_str()) == Some(course_id.as_str()))
                        .and_then(|r| r.get("price_inr"))
                        .and_then(|p| p.as_f64())
                })
            });
        let changed = current.map(|c| c.round() as i64 != price).unwrap_or(true);
        match admin_rpc(
            &token,
            "admin_set_course_price",
            serde_json::json!({ "p_course_id": course_id, "p_price_inr": price }),
        )
        .await
        {
            Ok(_) => notice_redirect(
                "/admin/courses",
                if changed {
                    "Price updated. Prior approval was cleared and the course unpublished."
                } else {
                    "Price saved. Approval is still required if it has not been approved."
                },
            ),
            Err(msg) => notice_redirect("/admin/courses", &msg),
        }
    }

    async fn admin_approve_handler(
        req: axum::http::Request<axum::body::Body>,
    ) -> axum::response::Response {
        let headers = req.headers().clone();
        let bytes = axum::body::to_bytes(req.into_body(), 65536).await.unwrap_or_default();
        let (token, _x, form) = match admin_guard(&headers, &bytes).await {
            Ok(v) => v,
            Err(resp) => return resp,
        };
        let get = |k: &str| form.get(k).cloned().unwrap_or_default();
        let course_id = get("course_id");
        let price = match parse_int_field(&form, "price", "Price") {
            Ok(v) => v,
            Err(msg) => return notice_redirect("/admin/courses", &msg),
        };
        let current = admin_rpc(&token, "admin_list_courses", serde_json::json!({}))
            .await
            .ok()
            .and_then(|v| {
                v.as_array().and_then(|rows| {
                    rows.iter()
                        .find(|r| r.get("id").and_then(|i| i.as_str()) == Some(course_id.as_str()))
                        .and_then(|r| r.get("price_inr"))
                        .and_then(|p| p.as_f64())
                })
            });
        if current.map(|c| c.round() as i64) != Some(price) {
            return notice_redirect("/admin/courses", "Save the changed price before approving it.");
        }
        match admin_rpc(
            &token,
            "admin_approve_course_price",
            serde_json::json!({ "p_course_id": course_id }),
        )
        .await
        {
            Ok(_) => notice_redirect(
                "/admin/courses",
                &format!("Explicit approval recorded for ₹{}.", edunexa::app::indian_grouped(price)),
            ),
            Err(msg) => notice_redirect("/admin/courses", &msg),
        }
    }

    async fn admin_publish_handler(
        req: axum::http::Request<axum::body::Body>,
    ) -> axum::response::Response {
        let headers = req.headers().clone();
        let bytes = axum::body::to_bytes(req.into_body(), 65536).await.unwrap_or_default();
        let (token, _x, form) = match admin_guard(&headers, &bytes).await {
            Ok(v) => v,
            Err(resp) => return resp,
        };
        let get = |k: &str| form.get(k).cloned().unwrap_or_default();
        let course_id = get("course_id");
        let publish = get("published") == "1";
        if publish {
            let approved = admin_rpc(&token, "admin_list_courses", serde_json::json!({}))
                .await
                .ok()
                .and_then(|v| {
                    v.as_array().and_then(|rows| {
                        rows.iter()
                            .find(|r| r.get("id").and_then(|i| i.as_str()) == Some(course_id.as_str()))
                            .and_then(|r| r.get("price_approved"))
                            .and_then(|b| b.as_bool())
                    })
                })
                .unwrap_or(false);
            if !approved {
                return notice_redirect("/admin/courses", "Approve the course price before publishing.");
            }
        }
        match admin_rpc(
            &token,
            "admin_set_course_published",
            serde_json::json!({ "p_course_id": course_id, "p_is_published": publish }),
        )
        .await
        {
            Ok(_) => notice_redirect(
                "/admin/courses",
                if publish { "Course published." } else { "Course unpublished." },
            ),
            Err(msg) => notice_redirect("/admin/courses", &msg),
        }
    }

    async fn admin_module_handler(
        req: axum::http::Request<axum::body::Body>,
    ) -> axum::response::Response {
        let headers = req.headers().clone();
        let bytes = axum::body::to_bytes(req.into_body(), 1_000_000).await.unwrap_or_default();
        let (token, _x, form) = match admin_guard(&headers, &bytes).await {
            Ok(v) => v,
            Err(resp) => return resp,
        };
        let get = |k: &str| form.get(k).cloned().unwrap_or_default();
        let course_id = get("course_id");
        let sort_order = match parse_int_field(&form, "sort_order", "Module order") {
            Ok(v) => v,
            Err(msg) => return notice_redirect(&format!("/admin/courses?course={course_id}"), &msg),
        };
        match admin_rpc(
            &token,
            "admin_update_course_module",
            serde_json::json!({
                "p_module_id": get("module_id"),
                "p_title": get("title"),
                "p_description": get("description"),
                "p_sort_order": sort_order
            }),
        )
        .await
        {
            Ok(_) => notice_redirect(
                &format!("/admin/courses?course={course_id}"),
                "Module changes saved.",
            ),
            Err(msg) => notice_redirect(
                &format!("/admin/courses?course={course_id}"),
                &msg,
            ),
        }
    }

    async fn admin_lesson_handler(
        req: axum::http::Request<axum::body::Body>,
    ) -> axum::response::Response {
        let headers = req.headers().clone();
        let bytes = axum::body::to_bytes(req.into_body(), 1_000_000).await.unwrap_or_default();
        let (token, _x, form) = match admin_guard(&headers, &bytes).await {
            Ok(v) => v,
            Err(resp) => return resp,
        };
        let get = |k: &str| form.get(k).cloned().unwrap_or_default();
        let course_id = get("course_id");
        let sort_order = match parse_int_field(&form, "sort_order", "Lesson order") {
            Ok(v) => v,
            Err(msg) => return notice_redirect(&format!("/admin/courses?course={course_id}"), &msg),
        };
        let published = form.contains_key("published");
        match admin_rpc(
            &token,
            "admin_update_course_lesson",
            serde_json::json!({
                "p_lesson_id": get("lesson_id"),
                "p_title": get("title"),
                "p_content": get("content"),
                "p_sort_order": sort_order,
                "p_is_published": published
            }),
        )
        .await
        {
            Ok(_) => notice_redirect(
                &format!("/admin/courses?course={course_id}"),
                if published {
                    "Lesson changes saved and published."
                } else {
                    "Lesson changes saved."
                },
            ),
            Err(msg) => notice_redirect(
                &format!("/admin/courses?course={course_id}"),
                &msg,
            ),
        }
    }

    fn session_cookie_strings(session_json: &str) -> Vec<String> {
        let encoded = percent_encode(session_json);
        let base = "sb-yloagrmcpgpaxeohinzh-auth-token";
        let mut out = Vec::new();
        if encoded.len() <= 3000 {
            out.push(format!("{base}={encoded}; path=/; max-age=2592000; SameSite=Lax"));
        } else {
            let mut idx = 0;
            let mut rest = encoded.as_str();
            while !rest.is_empty() {
                let end = rest.len().min(3000);
                out.push(format!(
                    "{base}.{idx}={}; path=/; max-age=2592000; SameSite=Lax",
                    &rest[..end]
                ));
                rest = &rest[end..];
                idx += 1;
            }
        }
        out
    }

    async fn maybe_refresh_session(
        headers: &mut axum::http::HeaderMap,
    ) -> Option<Vec<String>> {
        let cookie_header = headers.get(axum::http::header::COOKIE)?.to_str().ok()?.to_string();
        let (_name, raw) = session_json_from_cookie(&cookie_header)?;
        let session: serde_json::Value = serde_json::from_str(&raw).ok()?;
        let expires_at = session.get("expires_at").and_then(|v| v.as_i64()).unwrap_or(0);
        let now = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .ok()?
            .as_secs() as i64;
        // Refresh slightly before expiry so handlers never see a dead token.
        if expires_at > now + 300 {
            return None;
        }
        let refresh_token = session.get("refresh_token")?.as_str()?.to_string();
        if refresh_token.is_empty() {
            return None;
        }
        // Serialize refreshes: concurrent requests presenting the same
        // one-time refresh token must not race, or Supabase rotation
        // revokes the session family and the user is logged out mid-flow.
        // Requests arriving with an already-redeemed token reuse the
        // cached result instead of calling Supabase again.
        static REFRESH_LOCK: std::sync::OnceLock<tokio::sync::Mutex<()>> =
            std::sync::OnceLock::new();
        static LAST_REFRESH: std::sync::OnceLock<
            std::sync::Mutex<Option<(String, std::time::Instant, Vec<String>)>>,
        > = std::sync::OnceLock::new();
        let _guard = REFRESH_LOCK
            .get_or_init(|| tokio::sync::Mutex::new(()))
            .lock()
            .await;
        let last = LAST_REFRESH.get_or_init(|| std::sync::Mutex::new(None));
        let cookie_strings = match last.lock().ok().and_then(|guard| {
            guard.as_ref().and_then(|(old, at, cookies)| {
                (*old == refresh_token
                    && at.elapsed() < std::time::Duration::from_secs(600))
                .then(|| cookies.clone())
            })
        }) {
            Some(cookies) => cookies,
            None => {
                let resp = reqwest::Client::new()
                    .post(format!("{SUPABASE_URL}/auth/v1/token?grant_type=refresh_token"))
                    .header("apikey", SUPABASE_PUBLISHABLE_KEY)
                    .json(&serde_json::json!({ "refresh_token": refresh_token.clone() }))
                    .send()
                    .await
                    .ok()?;
                if !resp.status().is_success() {
                    return None;
                }
                let value = resp.json::<serde_json::Value>().await.ok()?;
                let new_json = session_json_with_expiry(value);
                let cookies = session_cookie_strings(&new_json);
                if let Ok(mut guard) = last.lock() {
                    *guard = Some((
                        refresh_token.clone(),
                        std::time::Instant::now(),
                        cookies.clone(),
                    ));
                }
                cookies
            }
        };
        // Rewrite the request Cookie header with the fresh session chunks.
        let kept: Vec<String> = cookie_header
            .split(';')
            .map(|p| p.trim().to_string())
            .filter(|p| {
                let name = p.split('=').next().unwrap_or("");
                !name.starts_with("sb-") || !name.contains("-auth-token")
            })
            .collect();
        let mut parts = kept;
        for cookie in &cookie_strings {
            parts.push(cookie.split(';').next().unwrap_or("").to_string());
        }
        if let Ok(value) = axum::http::HeaderValue::from_str(&parts.join("; ")) {
            headers.insert(axum::http::header::COOKIE, value);
        }
        Some(cookie_strings)
    }

    async fn legacy_redirects(
        mut req: axum::http::Request<axum::body::Body>,
        next: middleware::Next,
    ) -> axum::response::Response {
        use axum::response::IntoResponse;
        if req.uri().path() == "/favicon.ico" {
            return axum::response::Response::builder()
                .status(axum::http::StatusCode::NO_CONTENT)
                .body(axum::body::Body::empty())
                .expect("valid favicon response");
        }
        let path = req.uri().path().to_string();
        if req.method() == axum::http::Method::POST {
            edunexa::app::invalidate_user_caches();
        }
        // Asset requests never need a session; skip refresh there so page
        // loads do not fan out into concurrent token rotations.
        let refresh_cookies = if path.starts_with("/assets/") || path.starts_with("/pkg/") {
            None
        } else {
            maybe_refresh_session(req.headers_mut()).await
        };
        let mut response = legacy_inner(req, next).await;
        if let Some(cookies) = refresh_cookies {
            for cookie in cookies {
                if let Ok(value) = cookie.parse() {
                    response.headers_mut().append(axum::http::header::SET_COOKIE, value);
                }
            }
        }
        // Fixed-name wasm/js/css must revalidate so new builds are never masked by heuristic cache.
        if path.starts_with("/pkg/") || path.starts_with("/assets/") {
            response.headers_mut().insert(
                axum::http::header::CACHE_CONTROL,
                axum::http::HeaderValue::from_static("no-cache"),
            );
        }
        response.into_response()
    }

    async fn legacy_inner(
        req: axum::http::Request<axum::body::Body>,
        next: middleware::Next,
    ) -> axum::response::Response {
        use axum::response::IntoResponse;
        let path = req.uri().path().to_string();
        if path == "/favicon.ico" {
            return axum::response::Response::builder()
                .status(axum::http::StatusCode::NO_CONTENT)
                .body(axum::body::Body::empty())
                .expect("valid favicon response");
        }
        let segments: Vec<&str> = path.split('/').filter(|s| !s.is_empty()).collect();
        let target: Option<String> = match segments.as_slice() {
            ["overview"] => Some("/dashboard".to_string()),
            ["my-courses"] => Some("/courses".to_string()),
            ["dashboard", rest @ ..]
                if matches!(rest.len(), 1 | 2) && rest.iter().all(|s| is_slug(s)) =>
            {
                Some(format!("/courses/{}", rest.join("/")))
            }
            _ => None,
        };
        if let Some(target) = target {
            let query_suffix = req
                .uri()
                .query()
                .map(|q| format!("?{q}"))
                .unwrap_or_default();
            return axum::response::Redirect::temporary(&format!("{target}{query_suffix}"))
                .into_response();
        }
        if req.method() == axum::http::Method::POST {
            match segments.as_slice() {
                ["login"] => {
                    return login_handler(req).await;
                }
                ["login", "reset"] => {
                    return reset_handler(req).await;
                }
                ["register"] => {
                    return register_handler(req).await;
                }
                ["competitions", "register"] => {
                    return register_competition_handler(req).await;
                }
                ["competitions", id, "submit"] => {
                    return submit_exam_handler(req, id).await;
                }
                ["profile"] => {
                    return profile_handler(req).await;
                }
                ["settings", "prefs"] => {
                    return settings_prefs_handler(req).await;
                }
                ["settings", "password"] => {
                    return settings_password_handler(req).await;
                }
                ["settings", "delete"] => {
                    return settings_delete_handler(req).await;
                }
                ["admin", "courses", "price"] => {
                    return admin_price_handler(req).await;
                }
                ["admin", "courses", "approve"] => {
                    return admin_approve_handler(req).await;
                }
                ["admin", "courses", "publish"] => {
                    return admin_publish_handler(req).await;
                }
                ["admin", "modules", "update"] => {
                    return admin_module_handler(req).await;
                }
                ["admin", "lessons", "update"] => {
                    return admin_lesson_handler(req).await;
                }
                ["courses", c, l, "complete"] => {
                    return complete_lesson_handler(req, c, l).await;
                }
                ["courses", c, l, "practice"] => {
                    return practice_handler(req, c, l).await;
                }
                ["courses", c, l, "project"] => {
                    return project_handler(req, c, l).await;
                }
                _ => {}
            }
            return next.run(req).await;
        }
        let protected = matches!(
            segments.first().copied(),
            Some("dashboard" | "courses" | "competitions" | "profile" | "settings" | "admin" | "search")
        );
        if protected && session_from_headers(req.headers()).is_none() {
            let target = req
                .uri()
                .path_and_query()
                .map(|pq| pq.as_str().to_string())
                .unwrap_or_else(|| path.clone());
            let location = format!("/login?redirect={}", percent_encode(&target));
            return axum::response::Redirect::temporary(&location).into_response();
        }
        if req.method() == axum::http::Method::GET
            && (path == "/login" || path == "/register")
            && session_from_headers(req.headers()).is_some()
        {
            let query_str = req.uri().query().unwrap_or("");
            let is_recovery = query_str.split('&').any(|pair| pair == "mode=recovery");
            if !is_recovery {
                let target = if path == "/login" {
                    let raw_redirect = query_str
                        .split('&')
                        .filter_map(|pair| pair.split_once('='))
                        .find(|(k, _)| *k == "redirect")
                        .map(|(_, v)| percent_decode(v))
                        .unwrap_or_default();
                    validated_redirect(&raw_redirect)
                } else {
                    "/dashboard".to_string()
                };
                return axum::response::Redirect::temporary(&target).into_response();
            }
        }
        // Buffer course/lesson pages until the streamed dialog fragment has
        // rendered. Sending the shell first paints the courses list for ~1s
        // before the lesson dialog replaces it (visible flash on navigation).
        let buffer_course_page = req.method() == axum::http::Method::GET
            && matches!(segments.as_slice(), ["courses", _slug, ..]);
        let response = next.run(req).await;
        if buffer_course_page {
            let (mut parts, body) = response.into_parts();
            let bytes = axum::body::to_bytes(body, 4_000_000).await.unwrap_or_default();
            parts.headers.remove(axum::http::header::CONTENT_LENGTH);
            return axum::http::Response::from_parts(parts, axum::body::Body::from(bytes))
                .into_response();
        }
        response
    }

    let conf = get_configuration(None).unwrap();
    let addr = conf.leptos_options.site_addr;
    let leptos_options = conf.leptos_options;
    let routes = generate_route_list(App);

    let assets_dir = std::env::var("EDUNEXA_STATIC_DIR")
        .map(std::path::PathBuf::from)
        .unwrap_or_else(|_| {
            std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
                .join("..")
                .join("static")
                .join("assets")
        });

    let app = Router::new()
        .route("/logout", axum::routing::post(logout_handler))
        .route("/courses/enroll", axum::routing::post(enroll_handler))
        .nest_service("/assets", tower_http::services::ServeDir::new(assets_dir))
        .leptos_routes(&leptos_options, routes, {
            let leptos_options = leptos_options.clone();
            move || shell(leptos_options.clone())
        })
        .fallback(leptos_axum::file_and_error_handler(shell))
        .with_state(leptos_options)
        .layer(middleware::from_fn(legacy_redirects));

    log!("listening on http://{}", &addr);
    let listener = tokio::net::TcpListener::bind(&addr).await.unwrap();
    axum::serve(listener, app.into_make_service())
        .await
        .unwrap();
}

#[cfg(not(feature = "ssr"))]
pub fn main() {
    // no client-side main function
    // unless we want this to work with e.g., Trunk for pure client-side testing
    // see lib.rs for hydration function instead
}
