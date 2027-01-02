#![recursion_limit = "1024"]

#[cfg(feature = "ssr")]
mod publishing;

#[cfg(feature = "ssr")]
fn same_account(rendered: Option<&str>, current: &str) -> bool {
    rendered == Some(current)
}

#[cfg(feature = "ssr")]
fn valid_username(value: &str) -> bool {
    (3..=30).contains(&value.len())
        && value.bytes().all(|b| b.is_ascii_alphanumeric() || matches!(b, b'_' | b'.'))
}

#[cfg(feature = "ssr")]
fn admin_destination(path: &str, admin_only: bool) -> Option<&'static str> {
    if admin_only {
        if path == "/logout" || path == "/admin" || (path.starts_with("/admin/") && path != "/admin/login") {
            None
        } else {
            Some("/admin")
        }
    } else {
        (path == "/auth/continue").then_some("/dashboard")
    }
}

#[cfg(feature = "ssr")]
fn admin_only_token(token: &str) -> bool {
    use base64::Engine;
    // Routing only. Supabase checks the bearer token and course_admins separately.
    static EMAIL: std::sync::OnceLock<String> = std::sync::OnceLock::new();
    let email = EMAIL.get_or_init(|| std::env::var("EDUNEXA_ADMIN_ONLY_EMAIL")
        .or_else(|_| std::fs::read_to_string(".env.admin-only"))
        .unwrap_or_default().trim().to_owned());
    !email.is_empty() && token.split('.').nth(1)
        .and_then(|part| base64::engine::general_purpose::URL_SAFE_NO_PAD.decode(part).ok())
        .and_then(|bytes| serde_json::from_slice::<serde_json::Value>(&bytes).ok())
        .is_some_and(|v| v["email"].as_str().is_some_and(|s| s.eq_ignore_ascii_case(email)))
}

#[cfg(all(test, feature = "ssr"))]
#[test]
fn admin_only_routes_precede_student_onboarding() {
    for path in ["/", "/dashboard", "/username", "/courses/x", "/settings", "/login", "/auth/continue"] {
        assert_eq!(admin_destination(path, true), Some("/admin"));
    }
    for path in ["/admin", "/admin/courses", "/admin/competitions", "/logout"] {
        assert_eq!(admin_destination(path, true), None);
    }
    assert_eq!(admin_destination("/dashboard", false), None);
    assert_eq!(admin_destination("/auth/continue", false), Some("/dashboard"));
    assert_eq!(admin_destination("/administrator", true), Some("/admin"));
}

#[cfg(feature = "ssr")]
fn requires_username(section: &str) -> bool {
    matches!(section, "dashboard" | "courses" | "competitions" | "settings" | "profile" | "search")
}

#[cfg(feature = "ssr")]
fn parse_identity(value: &serde_json::Value) -> Result<Option<(String, bool, i64)>, ()> {
    if value.as_object().is_some_and(|obj| obj.is_empty()) {
        return Ok(None);
    }
    let name = value["username"].as_str().filter(|s| valid_username(s)).ok_or(())?;
    // Only an explicit zero permits a rename. Older databases omit the deadline.
    let unlock_at_ms = match value.get("unlock_at_ms") {
        None => -1,
        Some(time) => time.as_i64().filter(|t| *t >= 0).ok_or(())?,
    };
    Ok(Some((name.to_owned(), value["announcements"].as_bool().ok_or(())?, unlock_at_ms)))
}

#[cfg(all(test, feature = "ssr"))]
mod username_tests {
    use super::*;
    #[test]
    fn username_rejects_switched_account() {
        assert!(!same_account(Some("student-a"), "student-b"));
        assert!(!same_account(None, "student-b"));
        assert!(same_account(Some("student-b"), "student-b"));
    }
    #[test]
    fn username_rules() {
        assert!(valid_username("A.b_9"));
        assert!(valid_username(&"x".repeat(30)));
        for invalid in ["ab", "a@bc", "a b", "éab", &"x".repeat(31)] {
            assert!(!valid_username(invalid));
        }
    }
    #[test]
    fn username_gate() {
        for page in ["dashboard","profile","settings","courses","competitions","search"] {
            assert!(requires_username(page));
        }
        for page in ["username","login","logout","register","assets","admin"] {
            assert!(!requires_username(page));
        }
    }
    #[test]
    fn username_lookup() {
        let locked = serde_json::json!({"username":"sam","announcements":true,"unlock_at_ms":1800000000000_i64});
        assert_eq!(parse_identity(&locked), Ok(Some(("sam".into(), true, 1800000000000))));
        assert_eq!(parse_identity(&serde_json::json!({})), Ok(None));
        assert!(parse_identity(&serde_json::json!({"error":"unavailable"})).is_err());
        assert_eq!(parse_identity(&serde_json::json!({"username":"sam","announcements":false})), Ok(Some(("sam".to_string(),false,-1))));
        assert_eq!(parse_identity(&serde_json::json!({"username":"sam","announcements":false,"unlock_at_ms":0})), Ok(Some(("sam".to_string(),false,0))));
    }
}



#[cfg(feature = "ssr")]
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

/// Resolves a published lesson within the selected course only. Progress
/// rows are keyed by lesson_id, so each course's own lesson row separates
/// progress even when two courses share module numbers or lesson titles.
#[cfg(feature = "ssr")]
fn resolve_lesson_from_payloads(
    courses: &serde_json::Value,
    modules: &serde_json::Value,
    course_slug: &str,
    lesson_slug: &str,
) -> Option<(String, String, i64, i64)> {
    let course = courses.as_array()?.iter().find(|c| {
        let source = c
            .get("slug")
            .and_then(|v| v.as_str())
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| c.get("title").and_then(|v| v.as_str()).unwrap_or(""));
        slugify_main(source) == course_slug
    })?;
    let course_id = course.get("id")?.as_str()?.to_string();
    for module in modules.as_array()? {
        let Some(module_sort) = module.get("sort_order").and_then(|v| v.as_i64()) else {
            continue;
        };
        if let Some(lessons) = module.get("lessons").and_then(|v| v.as_array()) {
            for lesson in lessons {
                if lesson.get("is_published").and_then(|v| v.as_bool()) != Some(true) {
                    continue;
                }
                let title = lesson.get("title").and_then(|v| v.as_str()).unwrap_or("");
                if slugify_main(title) == lesson_slug {
                    let lesson_id = lesson.get("id")?.as_str()?.to_string();
                    let lesson_sort = lesson.get("sort_order").and_then(|v| v.as_i64())?;
                    return Some((course_id, lesson_id, module_sort, lesson_sort));
                }
            }
        }
    }
    None
}

/// Old lesson slugs map to the current lessons so bookmarks and shared
/// links keep working. New slugs return None and load normally.
#[cfg(feature = "ssr")]
fn legacy_lesson_redirect(slug: &str) -> Option<&'static str> {
    match slug {
        // Module 2/3 assessment lessons were renamed when projects moved to
        // their own cards. Ids, order and completion records are unchanged.
        "module-2-assessment-and-project" => Some("module-2-assessment"),
        "assessment-and-study-progress-tracker" => Some("module-3-assessment"),
        "what-is-programming" => Some("understanding-programming-and-algorithms"),
        "introduction-to-python" | "real-world-applications-of-python" | "understanding-programming-languages" => {
            Some("introduction-to-python-and-its-applications")
        }
        "installing-python" | "setting-up-vs-code" | "writing-your-first-python-program" => {
            Some("installing-and-running-python")
        }
        "understanding-print" | "comments-in-python" => Some("print-comments-and-clean-output"),
        "python-syntax-and-indentation" => Some("indentation-decisions-and-errors"),
        _ => None,
    }
}

#[cfg(feature = "ssr")]
fn json_response(
    status: axum::http::StatusCode,
    value: &serde_json::Value,
) -> axum::response::Response {
    axum::response::Response::builder()
        .status(status)
        .header(axum::http::header::CONTENT_TYPE, "application/json")
        .body(axum::body::Body::from(value.to_string()))
        .expect("json response")
}

#[cfg(feature = "ssr")]
enum SignOut {
    Logout,
    AccountDeleted,
}

#[cfg(feature = "ssr")]
fn signed_out_response(clear_cookies: Vec<String>, base: &str, reason: SignOut) -> axum::response::Response {
    use axum::response::IntoResponse;
    let mut response = axum::response::Response::builder()
        .status(axum::http::StatusCode::SEE_OTHER)
        .header(axum::http::header::LOCATION, match reason {
            SignOut::Logout => "/login",
            SignOut::AccountDeleted => "/",
        })
        .body(axum::body::Body::empty())
        .expect("valid logout response");
    for name in clear_cookies {
        let cookie = format!("{name}=; path=/; max-age=0; SameSite=Lax");
        if let Ok(value) = cookie.parse() {
            response
                .headers_mut()
                .append(axum::http::header::SET_COOKIE, value);
        }
    }
    response.headers_mut().append(
        axum::http::header::SET_COOKIE,
        format!(
            "{}-loggedout=1; path=/; max-age=1800; SameSite=Lax",
            base
        )
            .parse()
            .expect("valid marker cookie"),
    );
    response.into_response()
}

#[cfg(all(test, feature = "ssr"))]
#[test]
fn deletion_returns_home_signed_out() {
    use axum::http::header::{LOCATION, SET_COOKIE};
    let base = "sb-x-auth-token";
    let mut response = signed_out_response(vec![base.into()], base, SignOut::AccountDeleted);
    append_refresh_cookies(&mut response, vec![format!("{base}=fresh; path=/")]);
    assert_eq!(response.status(), axum::http::StatusCode::SEE_OTHER);
    assert_eq!(response.headers()[LOCATION], "/");
    let cookies: Vec<_> = response.headers().get_all(SET_COOKIE).iter()
        .map(|h| h.to_str().unwrap()).collect();
    assert_eq!(cookies, [
        "sb-x-auth-token=; path=/; max-age=0; SameSite=Lax",
        "sb-x-auth-token-loggedout=1; path=/; max-age=1800; SameSite=Lax",
    ]);
    let logout = signed_out_response(vec![base.into()], base, SignOut::Logout);
    assert_eq!(logout.headers()[LOCATION], "/login");
}

#[cfg(feature = "ssr")]
fn append_refresh_cookies(response: &mut axum::response::Response, cookies: Vec<String>) {
    // A logout, deletion or new sign-in takes precedence over a pre-handler refresh.
    if response.headers().get_all(axum::http::header::SET_COOKIE).iter().any(|header| {
        header.to_str().ok().and_then(|s| s.split_once('=')).is_some_and(|(name, _)| {
            name.starts_with("sb-") && name.contains("-auth-token")
        })
    }) {
        return;
    }
    for cookie in cookies {
        if let Ok(value) = cookie.parse() {
            response.headers_mut().append(axum::http::header::SET_COOKIE, value);
        }
    }
}

#[cfg(all(test, feature = "ssr"))]
#[test]
fn refresh_cannot_restore_signed_out_session() {
    use axum::http::header::SET_COOKIE;
    let mut response = axum::response::Response::default();
    let cookie = "sb-x-auth-token.0=fresh; path=/".to_string();
    append_refresh_cookies(&mut response, vec![cookie.clone()]);
    assert_eq!(response.headers()[SET_COOKIE], cookie.as_str());
    response.headers_mut().insert(SET_COOKIE, "sb-x-auth-token.0=; path=/; max-age=0".parse().unwrap());
    append_refresh_cookies(&mut response, vec![cookie]);
    assert_eq!(response.headers().get_all(SET_COOKIE).iter().count(), 1);
}

/// Every cookie name that can hold the Supabase session: the unchunked
/// base cookie plus each chunk (".0", ".1", ...). Supabase splits large
/// session cookies, so clearing only the base name leaves the session alive.
#[cfg(feature = "ssr")]
fn auth_cookie_names(cookie_header: &str) -> Vec<String> {
    let mut names: std::collections::BTreeSet<String> = std::collections::BTreeSet::new();
    for part in cookie_header.split(';') {
        let name = part.trim().split('=').next().unwrap_or("");
        if name.ends_with("-auth-token") || name.contains("-auth-token.") {
            names.insert(name.to_string());
        }
    }
    names.into_iter().collect()
}

#[cfg(feature = "ssr")]
struct SandboxRequest {
    action: String,
    step_id: String,
    answer: String,
    source: String,
}

#[cfg(feature = "ssr")]
async fn parse_sandbox_request(
    req: axum::http::Request<axum::body::Body>,
) -> Result<SandboxRequest, axum::response::Response> {
    let bytes = axum::body::to_bytes(req.into_body(), 1_000_000)
        .await
        .unwrap_or_default();
    let value: serde_json::Value = serde_json::from_slice(&bytes).map_err(|_| {
        json_response(
            axum::http::StatusCode::BAD_REQUEST,
            &serde_json::json!({"ok": false, "error": "invalid request body"}),
        )
    })?;
    let get_str = |key: &str| {
        value
            .get(key)
            .and_then(|v| v.as_str())
            .unwrap_or_default()
            .to_string()
    };
    Ok(SandboxRequest {
        action: {
            let a = get_str("action");
            if a.is_empty() {
                "check".to_string()
            } else {
                a
            }
        },
        step_id: get_str("step_id"),
        answer: get_str("answer"),
        source: get_str("source")
            .chars()
            .take(edunexa::app::MAX_STUDENT_CODE_LENGTH)
            .collect(),
    })
}

#[cfg(feature = "ssr")]
fn sandbox_result_json(
    run: &edunexa::app::RunResult,
    passed: bool,
    feedback: &str,
) -> serde_json::Value {
    serde_json::json!({
        "ok": run.ok,
        "stdout": run.stdout,
        "stderr": run.stderr,
        "error": run.error,
        "passed": passed,
        "feedback": feedback,
    })
}

#[cfg(feature = "ssr")]
mod guided_lesson {
    use axum::body::Body;
    use axum::http::{Request, StatusCode};
    use axum::response::Response;
    use serde_json::{json, Value};

    use super::{json_response, parse_sandbox_request, sandbox_result_json, slugify_main};

    #[derive(Clone, Copy, Debug, PartialEq, Eq)]
    pub(super) enum GuidedLessonError {
        NotFound,
        Forbidden,
        Unavailable,
    }

    impl GuidedLessonError {
        fn status(self) -> StatusCode {
            match self {
                Self::NotFound => StatusCode::NOT_FOUND,
                Self::Forbidden => StatusCode::FORBIDDEN,
                Self::Unavailable => StatusCode::BAD_GATEWAY,
            }
        }

        fn code(self) -> &'static str {
            match self {
                Self::NotFound => "lesson not found",
                Self::Forbidden => "forbidden",
                Self::Unavailable => "lesson lookup unavailable",
            }
        }

        fn feedback(self) -> &'static str {
            match self {
                Self::NotFound => "Lesson not found.",
                Self::Forbidden => "Enroll in this course to access this lesson.",
                Self::Unavailable => {
                    "Lesson lookup is temporarily unavailable. Please try again."
                }
            }
        }
    }

    fn guided_course_id(
        courses: &Value,
        course_slug: &str,
    ) -> Result<String, GuidedLessonError> {
        if !edunexa::app::is_guided_course_slug(Some(course_slug)) {
            return Err(GuidedLessonError::NotFound);
        }
        let courses = courses.as_array().ok_or(GuidedLessonError::NotFound)?;
        let course = courses
            .iter()
            .find(|course| {
                let source = course
                    .get("slug")
                    .and_then(Value::as_str)
                    .filter(|slug| !slug.is_empty())
                    .or_else(|| course.get("title").and_then(Value::as_str))
                    .unwrap_or("");
                slugify_main(source) == course_slug
            })
            .ok_or(GuidedLessonError::NotFound)?;
        course
            .get("id")
            .and_then(Value::as_str)
            .map(str::to_string)
            .ok_or(GuidedLessonError::NotFound)
    }

    fn has_active_enrollment(enrollments: &Value, course_id: &str) -> bool {
        enrollments
            .as_array()
            .map(|rows| {
                rows.iter().any(|row| {
                    row.get("course_id").and_then(Value::as_str) == Some(course_id)
                        && matches!(
                            row.get("status").and_then(Value::as_str),
                            Some("active" | "completed")
                        )
                })
            })
            .unwrap_or(false)
    }

    fn guided_lesson_sort(
        modules: &Value,
        lesson_slug: &str,
        course_slug: &str,
    ) -> Result<(u32, u32), GuidedLessonError> {
        let modules = modules.as_array().ok_or(GuidedLessonError::NotFound)?;
        for module in modules {
            let module_sort = match module
                .get("sort_order")
                .and_then(Value::as_i64)
                .and_then(|value| u32::try_from(value).ok())
            {
                Some(value) => value,
                None => continue,
            };
            let Some(lessons) = module.get("lessons").and_then(Value::as_array) else {
                continue;
            };
            for lesson in lessons {
                if lesson.get("is_published").and_then(Value::as_bool) != Some(true) {
                    continue;
                }
                let title = lesson
                    .get("title")
                    .and_then(Value::as_str)
                    .unwrap_or("");
                if slugify_main(title) != lesson_slug {
                    continue;
                }
                let sort_order = lesson
                    .get("sort_order")
                    .and_then(Value::as_i64)
                    .and_then(|value| u32::try_from(value).ok())
                    .ok_or(GuidedLessonError::NotFound)?;
                // A project host may not be a guided lesson (Module 1's
                // project sits on lesson 10). The project-run endpoint needs
                // to resolve it; guided-run validates the kind again later.
                // Projects belong to Python Basics only, so an Intermediate
                // lesson at the same module/lesson numbers is never a host.
                let is_guided = edunexa::app::guided_lesson_for_course(
                    Some(course_slug),
                    module_sort,
                    sort_order,
                )
                .is_some();
                // Project hosts are course-scoped. Intermediate has its own
                // final-project host, and must not share Basic project definitions.
                let is_project_host = edunexa::app::project_def_for_course_module_lesson(
                    Some(course_slug),
                    module_sort,
                    sort_order,
                )
                .is_some();
                if !is_guided && !is_project_host {
                    return Err(GuidedLessonError::NotFound);
                }
                return Ok((module_sort, sort_order));
            }
        }
        Err(GuidedLessonError::NotFound)
    }

    pub(super) async fn resolve_with<F, Fut>(
        course_slug: &str,
        lesson_slug: &str,
        fetch: F,
    ) -> Result<(u32, u32), GuidedLessonError>
    where
        F: Fn(String) -> Fut,
        Fut: std::future::Future<Output = Option<Value>>,
    {
        if !edunexa::app::is_guided_course_slug(Some(course_slug)) {
            return Err(GuidedLessonError::NotFound);
        }
        let courses = fetch(
            "/rest/v1/courses?select=id,title,slug&is_published=eq.true".to_string(),
        )
        .await
        .ok_or(GuidedLessonError::Unavailable)?;
        let course_id = guided_course_id(&courses, course_slug)?;
        let enrollments = fetch(format!(
            "/rest/v1/enrollments?select=course_id,status&course_id=eq.{course_id}&status=in.(active,completed)&limit=1"
        ))
        .await
        .ok_or(GuidedLessonError::Unavailable)?;
        if !has_active_enrollment(&enrollments, &course_id) {
            return Err(GuidedLessonError::Forbidden);
        }
        let modules = fetch(format!(
            "/rest/v1/course_modules?select=sort_order,lessons(id,title,sort_order,is_published)&course_id=eq.{course_id}&order=sort_order.asc"
        ))
        .await
        .ok_or(GuidedLessonError::Unavailable)?;
        guided_lesson_sort(&modules, lesson_slug, course_slug)
    }

    fn error_body(error: &str, feedback: &str, include_failed_step: bool) -> Value {
        let mut body = json!({
            "ok": false,
            "error": error,
            "stdout": "",
            "stderr": "",
            "passed": false,
            "feedback": feedback,
        });
        if include_failed_step {
            body["failed_step"] = Value::Null;
        }
        body
    }

    fn unauthorized_response(include_failed_step: bool) -> Response {
        json_response(
            StatusCode::UNAUTHORIZED,
            &error_body("unauthorized", "Sign in to run code.", include_failed_step),
        )
    }

    fn lesson_error_response(error: GuidedLessonError, include_failed_step: bool) -> Response {
        json_response(
            error.status(),
            &error_body(error.code(), error.feedback(), include_failed_step),
        )
    }

    pub(super) async fn guided_run_with_session<R, Fut>(
        req: Request<Body>,
        session: Option<(String, String, String)>,
        course_slug: &str,
        lesson_slug: &str,
        resolve: R,
    ) -> Response
    where
        R: FnOnce(String, String, String) -> Fut,
        Fut: std::future::Future<Output = Result<(u32, u32), GuidedLessonError>>,
    {
        let Some((token, _sub, _)) = session else {
            return unauthorized_response(false);
        };
        // C/Java execution is not wired: refuse before any lesson lookup or
        // sandbox call so C/Java source can never reach the Python runner.
        if !edunexa::app::course_code_execution_available(Some(course_slug)) {
            return json_response(
                StatusCode::OK,
                &error_body(
                    "unavailable",
                    "Code execution is not available for this course yet.",
                    false,
                ),
            );
        }
        let (module_sort, lesson_sort) = match resolve(token, course_slug.to_string(), lesson_slug.to_string()).await
        {
            Ok(pair) => pair,
            Err(error) => return lesson_error_response(error, false),
        };
        let parsed = match parse_sandbox_request(req).await {
            Ok(parsed) => parsed,
            Err(response) => return response,
        };
        let Some(lesson) =
            edunexa::app::guided_lesson_for_course(Some(course_slug), module_sort, lesson_sort)
        else {
            return json_response(
                StatusCode::NOT_FOUND,
                &error_body(
                    "guided lesson not found",
                    "This lesson is not part of the guided Python module.",
                    false,
                ),
            );
        };
        if let Some(activity) = edunexa::app::authored_code_activity(
            Some(course_slug),
            module_sort,
            lesson_sort,
            &parsed.step_id,
        ) {
            let run = edunexa::app::run_python_sandbox(&parsed.source).await;
            let (passed, feedback) = if parsed.action == "run" {
                let feedback = if run.ok {
                    "Code ran. Review the output, then check your answer."
                } else {
                    "Your code reported an error. Read the output above and fix it."
                };
                (false, feedback.to_string())
            } else if !run.ok || !run.error.is_empty() {
                edunexa::app::validate_authored_code(activity, &parsed.source, &run)
            } else {
                match edunexa::app::authored_code_test_sources(activity, &parsed.source) {
                    Ok(test_sources) => {
                        let mut test_runs = Vec::with_capacity(test_sources.len());
                        for test_source in test_sources {
                            test_runs.push(edunexa::app::run_python_sandbox(&test_source).await);
                        }
                        edunexa::app::validate_authored_code_with_test_runs(
                            activity,
                            &parsed.source,
                            &run,
                            &test_runs,
                        )
                    }
                    Err(feedback) => (false, feedback),
                }
            };
            return json_response(
                StatusCode::OK,
                &sandbox_result_json(&run, passed, &feedback),
            );
        }
        let Some(step) = lesson.steps.iter().find(|step| step.id == parsed.step_id) else {
            return json_response(
                StatusCode::NOT_FOUND,
                &error_body("step not found", "Step not found.", false),
            );
        };
        let (run, passed, feedback) = match step.kind {
            edunexa::app::GuidedKind::Code | edunexa::app::GuidedKind::Debug => {
                let run = edunexa::app::run_python_sandbox(&parsed.source).await;
                if parsed.action == "run" {
                    let feedback = if run.ok {
                        "Code ran. Review the output, then check your answer."
                    } else {
                        "Your code reported an error. Read the output above and fix it."
                    };
                    (run, false, feedback.to_string())
                } else {
                    let (passed, feedback) =
                        edunexa::app::validate_guided_activity_with_behavior_for_course(
                            Some(course_slug),
                            module_sort,
                            lesson_sort,
                            step,
                            &parsed.answer,
                            &parsed.source,
                            &run,
                        )
                        .await;
                    (run, passed, feedback)
                }
            }
            _ => {
                let run = edunexa::app::RunResult {
                    ok: true,
                    stdout: String::new(),
                    stderr: String::new(),
                    error: String::new(),
                };
                let (passed, feedback) = edunexa::app::validate_guided_activity_for_course(
                    Some(course_slug),
                    module_sort,
                    lesson_sort,
                    step,
                    &parsed.answer,
                    &parsed.source,
                    &run,
                );
                (run, passed, feedback)
            }
        };
        json_response(
            StatusCode::OK,
            &sandbox_result_json(&run, passed, &feedback),
        )
    }

    pub(super) async fn project_run_with_session<R, Fut>(
        req: Request<Body>,
        session: Option<(String, String, String)>,
        course_slug: &str,
        lesson_slug: &str,
        resolve: R,
    ) -> Response
    where
        R: FnOnce(String, String, String) -> Fut,
        Fut: std::future::Future<Output = Result<(u32, u32), GuidedLessonError>>,
    {
        let Some((token, _sub, _)) = session else {
            return unauthorized_response(true);
        };
        let (module_sort, lesson_sort) = match resolve(token, course_slug.to_string(), lesson_slug.to_string()).await
        {
            Ok(pair) => pair,
            Err(error) => return lesson_error_response(error, true),
        };
        let Some(project) =
            edunexa::app::project_def_for_course_module_lesson(Some(course_slug), module_sort, lesson_sort)
        else {
            return json_response(
                StatusCode::NOT_FOUND,
                &error_body(
                    "project lesson not found",
                    "Project lesson not found.",
                    true,
                ),
            );
        };
        let bytes = axum::body::to_bytes(req.into_body(), 1_000_000)
            .await
            .unwrap_or_default();
        let value: Value = match serde_json::from_slice(&bytes) {
            Ok(value) => value,
            Err(_) => {
                return json_response(
                    StatusCode::BAD_REQUEST,
                    &error_body("invalid request body", "", true),
                )
            }
        };
        let action = value
            .get("action")
            .and_then(Value::as_str)
            .unwrap_or("check");
        let step_index = value
            .get("step_index")
            .and_then(Value::as_u64)
            .unwrap_or(0) as usize;
        let code: String = value
            .get("code")
            .and_then(Value::as_str)
            .unwrap_or_default()
            .chars()
            .take(edunexa::app::MAX_STUDENT_CODE_LENGTH)
            .collect();
        if action == "finish" {
            let completed: Vec<String> = value
                .get("completed_code")
                .and_then(Value::as_array)
                .map(|arr| {
                    arr.iter()
                        .filter_map(Value::as_str)
                        .map(|code| {
                            code.chars()
                                .take(edunexa::app::MAX_STUDENT_CODE_LENGTH)
                                .collect::<String>()
                        })
                        .collect()
                })
                .unwrap_or_default();
            if completed.len() != project.steps.len() {
                let failed_step = if completed.len() < project.steps.len() {
                    Some(completed.len())
                } else {
                    None
                };
                return json_response(
                    StatusCode::OK,
                    &json!({
                        "ok": false,
                        "stdout": "",
                        "stderr": "",
                        "error": "",
                        "passed": false,
                        "failed_step": failed_step,
                        "feedback": format!(
                            "All {} project steps need a saved checkpoint before the project can be completed. This request had {} checkpoint(s).",
                            project.steps.len(),
                            completed.len()
                        ),
                    }),
                );
            }
            let mut last_stdout = String::new();
            for (index, step_code) in completed.iter().enumerate() {
                let run = edunexa::app::run_python_sandbox(step_code).await;
                last_stdout = run.stdout.clone();
                let (passed, feedback) = edunexa::app::validate_project_step_for_with_behavior(
                    project,
                    index,
                    step_code,
                    &run,
                )
                .await;
                if !passed {
                    return json_response(
                        StatusCode::OK,
                        &json!({
                            "ok": run.ok,
                            "stdout": run.stdout,
                            "stderr": run.stderr,
                            "error": run.error,
                            "passed": false,
                            "failed_step": index,
                            "feedback": format!("Step {} needs another check before the project can be completed. {}", index + 1, feedback),
                        }),
                    );
                }
            }
            return json_response(
                StatusCode::OK,
                &json!({
                    "ok": true,
                    "stdout": last_stdout,
                    "stderr": "",
                    "error": "",
                    "passed": true,
                    "failed_step": null,
                    "feedback": "",
                }),
            );
        }
        if step_index >= project.steps.len() {
            return json_response(
                StatusCode::BAD_REQUEST,
                &error_body("step out of range", "Project step is out of range.", true),
            );
        }
        let run = edunexa::app::run_python_sandbox(&code).await;
        let (passed, feedback) = if action == "run" {
            let feedback = if run.ok {
                "Code ran. Review the output, then check the requirements."
            } else {
                "Python reported an error. Read the console, correct the code, and run it again."
            };
            (false, feedback.to_string())
        } else {
            edunexa::app::validate_project_step_for_with_behavior(project, step_index, &code, &run).await
        };
        json_response(
            StatusCode::OK,
            &json!({
                "ok": run.ok,
                "stdout": run.stdout,
                "stderr": run.stderr,
                "error": run.error,
                "passed": passed,
                "failed_step": null,
                "feedback": feedback,
            }),
        )
    }

    #[cfg(test)]
    mod tests {
        use super::*;
        use std::cell::RefCell;
        use std::future::{ready, Future, Ready};
        use std::rc::Rc;

        use axum::body::Body;
        use axum::http::header::CONTENT_TYPE;
        use axum::http::{Request, StatusCode};
        use axum::response::Response;

        fn run<F: Future>(future: F) -> F::Output {
            tokio::runtime::Builder::new_current_thread()
                .enable_all()
                .build()
                .expect("test runtime")
                .block_on(future)
        }

        fn post(body: &str) -> Request<Body> {
            Request::builder()
                .method("POST")
                .header(CONTENT_TYPE, "application/json")
                .body(Body::from(body.to_string()))
                .expect("request")
        }

        fn session() -> Option<(String, String, String)> {
            Some((
                "test-token".to_string(),
                "student-1".to_string(),
                "sb-test-auth-token".to_string(),
            ))
        }

        #[test]
        fn authenticated_root_target_preserves_query() {
            assert_eq!(crate::authenticated_root_target(""), "/dashboard");
            assert_eq!(
                crate::authenticated_root_target("utm=qa"),
                "/dashboard?utm=qa"
            );
        }

        #[test]
        fn avatar_save_error_redirect_detects_missing_column() {
            assert_eq!(
                crate::avatar_save_error_redirect(
                    "Could not find the 'avatar_id' column of 'student_profiles' in the schema cache"
                ),
                "/profile?err_avatar_schema=1"
            );
            assert_eq!(
                crate::avatar_save_error_redirect("permission denied"),
                "/profile?err_avatar=1"
            );
        }

        fn course_payload() -> Value {
            json!([{
                "id": "course-1",
                "title": "Python Programming Basic",
                "slug": "python-programming-basic"
            }])
        }

        fn enrollment_payload(status: &str) -> Value {
            json!([{ "course_id": "course-1", "status": status }])
        }

        fn module_payload(sort_order: i64, lesson_sort: i64, published: bool) -> Value {
            json!([{
                "sort_order": sort_order,
                "lessons": [{
                    "id": "lesson-1",
                    "title": "What is Programming?",
                    "sort_order": lesson_sort,
                    "is_published": published
                }]
            }])
        }

        fn fake_fetch(
            courses: Value,
            enrollments: Value,
            modules: Value,
        ) -> impl Fn(String) -> Ready<Option<Value>> {
            move |path: String| {
                let value = if path.starts_with("/rest/v1/courses?") {
                    Some(courses.clone())
                } else if path.starts_with("/rest/v1/enrollments?") {
                    Some(enrollments.clone())
                } else if path.starts_with("/rest/v1/course_modules?") {
                    Some(modules.clone())
                } else {
                    None
                };
                ready(value)
            }
        }

        fn ok_resolver(
            sort_order: u32,
        ) -> impl FnOnce(String, String, String) -> Ready<Result<(u32, u32), GuidedLessonError>> {
            move |_, _, _| ready(Ok((1, sort_order)))
        }

        fn ok_resolver_for(
            module_sort: u32,
            sort_order: u32,
        ) -> impl FnOnce(String, String, String) -> Ready<Result<(u32, u32), GuidedLessonError>> {
            move |_, _, _| ready(Ok((module_sort, sort_order)))
        }

        fn error_resolver(
            error: GuidedLessonError,
        ) -> impl FnOnce(String, String, String) -> Ready<Result<(u32, u32), GuidedLessonError>> {
            move |_, _, _| ready(Err(error))
        }

        async fn response_json(response: Response) -> Value {
            let bytes = axum::body::to_bytes(response.into_body(), 200_000)
                .await
                .expect("response body");
            serde_json::from_slice(&bytes).expect("response json")
        }

        #[test]
        fn resolves_valid_guided_lesson() {
            let result = run(resolve_with(
                "python-programming-basic",
                "what-is-programming",
                fake_fetch(
                    course_payload(),
                    enrollment_payload("active"),
                    module_payload(1, 1, true),
                ),
            ));
            assert_eq!(result, Ok((1, 1)));
        }

        #[test]
        fn resolves_project_host_lesson_that_is_not_guided() {
            let modules = json!([{
                "sort_order": 1,
                "lessons": [{
                    "id": "project-lesson",
                    "title": "Module 1 Project: Personal Introduction Generator",
                    "sort_order": 10,
                    "is_published": true
                }]
            }]);
            let result = run(resolve_with(
                "python-programming-basic",
                "module-1-project-personal-introduction-generator",
                fake_fetch(course_payload(), enrollment_payload("active"), modules),
            ));
            assert_eq!(result, Ok((1, 10)));
        }

        #[test]
        fn rejects_lesson_that_is_neither_guided_nor_project() {
            let modules = json!([{
                "sort_order": 1,
                "lessons": [{
                    "id": "draft-lesson",
                    "title": "Unrelated Draft Lesson",
                    "sort_order": 9,
                    "is_published": true
                }]
            }]);
            let result = run(resolve_with(
                "python-programming-basic",
                "unrelated-draft-lesson",
                fake_fetch(course_payload(), enrollment_payload("active"), modules),
            ));
            assert_eq!(result, Err(GuidedLessonError::NotFound));
        }

        #[test]
        fn resolves_lesson_for_completed_enrollment() {
            let result = run(resolve_with(
                "python-programming-basic",
                "what-is-programming",
                fake_fetch(
                    course_payload(),
                    enrollment_payload("completed"),
                    module_payload(1, 1, true),
                ),
            ));
            assert_eq!(result, Ok((1, 1)));
        }

        #[test]
        fn rejects_unknown_lesson_slug() {
            let result = run(resolve_with(
                "python-programming-basic",
                "not-a-real-lesson",
                fake_fetch(
                    course_payload(),
                    enrollment_payload("active"),
                    module_payload(1, 1, true),
                ),
            ));
            assert_eq!(result, Err(GuidedLessonError::NotFound));
        }

        #[test]
        fn rejects_unpublished_lesson() {
            let result = run(resolve_with(
                "python-programming-basic",
                "what-is-programming",
                fake_fetch(
                    course_payload(),
                    enrollment_payload("active"),
                    module_payload(1, 1, false),
                ),
            ));
            assert_eq!(result, Err(GuidedLessonError::NotFound));
        }

        #[test]
        fn rejects_unknown_course() {
            let result = run(resolve_with(
                "another-course",
                "what-is-programming",
                fake_fetch(
                    course_payload(),
                    enrollment_payload("active"),
                    module_payload(1, 1, true),
                ),
            ));
            assert_eq!(result, Err(GuidedLessonError::NotFound));
        }

        #[test]
        fn rejects_invalid_module_sort_order() {
            let result = run(resolve_with(
                "python-programming-basic",
                "what-is-programming",
                fake_fetch(
                    course_payload(),
                    enrollment_payload("active"),
                    module_payload(9, 1, true),
                ),
            ));
            assert_eq!(result, Err(GuidedLessonError::NotFound));
        }

        #[test]
        fn rejects_lesson_outside_guided_curriculum() {
            let result = run(resolve_with(
                "python-programming-basic",
                "what-is-programming",
                fake_fetch(
                    course_payload(),
                    enrollment_payload("active"),
                    module_payload(1, 99, true),
                ),
            ));
            assert_eq!(result, Err(GuidedLessonError::NotFound));
        }

        #[test]
        fn rejects_unenrolled_student() {
            let result = run(resolve_with(
                "python-programming-basic",
                "what-is-programming",
                fake_fetch(course_payload(), json!([]), module_payload(1, 1, true)),
            ));
            assert_eq!(result, Err(GuidedLessonError::Forbidden));
        }

        #[test]
        fn rejects_cancelled_enrollment() {
            let result = run(resolve_with(
                "python-programming-basic",
                "what-is-programming",
                fake_fetch(
                    course_payload(),
                    enrollment_payload("cancelled"),
                    module_payload(1, 1, true),
                ),
            ));
            assert_eq!(result, Err(GuidedLessonError::Forbidden));
        }

        #[test]
        fn rejects_enrollment_for_another_course() {
            let result = run(resolve_with(
                "python-programming-basic",
                "what-is-programming",
                fake_fetch(
                    course_payload(),
                    json!([{ "course_id": "another-course", "status": "active" }]),
                    module_payload(1, 1, true),
                ),
            ));
            assert_eq!(result, Err(GuidedLessonError::Forbidden));
        }

        #[test]
        fn reports_unavailable_when_course_lookup_fails() {
            let result = run(resolve_with(
                "python-programming-basic",
                "what-is-programming",
                |_: String| ready(None::<Value>),
            ));
            assert_eq!(result, Err(GuidedLessonError::Unavailable));
        }

        #[test]
        fn lookup_is_scoped_to_published_course_and_enrollment() {
            let seen = Rc::new(RefCell::new(Vec::<String>::new()));
            let courses = course_payload();
            let enrollments = enrollment_payload("active");
            let modules = module_payload(1, 1, true);
            let seen_for_fetch = Rc::clone(&seen);
            let fetch = move |path: String| {
                seen_for_fetch.borrow_mut().push(path.clone());
                let value = if path.starts_with("/rest/v1/courses?") {
                    Some(courses.clone())
                } else if path.starts_with("/rest/v1/enrollments?") {
                    Some(enrollments.clone())
                } else if path.starts_with("/rest/v1/course_modules?") {
                    Some(modules.clone())
                } else {
                    None
                };
                ready(value)
            };

            let result = run(resolve_with(
                "python-programming-basic",
                "what-is-programming",
                fetch,
            ));
            assert_eq!(result, Ok((1, 1)));
            let paths = seen.borrow();
            assert_eq!(paths.len(), 3);
            assert!(paths[0].contains("is_published=eq.true"));
            assert!(paths[1].contains("status=in.(active,completed)"));
            assert!(paths[1].contains("course_id=eq.course-1"));
            assert!(paths[2].contains("order=sort_order.asc"));
        }

        #[test]
        fn legacy_lesson_urls_redirect_to_current_lessons() {
            assert_eq!(
                crate::legacy_lesson_redirect("what-is-programming"),
                Some("understanding-programming-and-algorithms")
            );
            assert_eq!(
                crate::legacy_lesson_redirect("real-world-applications-of-python"),
                Some("introduction-to-python-and-its-applications")
            );
            assert_eq!(
                crate::legacy_lesson_redirect("comments-in-python"),
                Some("print-comments-and-clean-output")
            );
            assert_eq!(
                crate::legacy_lesson_redirect("module-2-assessment-and-project"),
                Some("module-2-assessment")
            );
            assert_eq!(
                crate::legacy_lesson_redirect("assessment-and-study-progress-tracker"),
                Some("module-3-assessment")
            );
            assert_eq!(
                crate::legacy_lesson_redirect("putting-it-all-together"),
                None
            );
        }

        #[test]
        fn logout_clears_every_chunked_auth_cookie() {
            let header = "theme=dark; sb-x-auth-token.0=abc; sb-x-auth-token.1=def; sb-x-auth-loggedout=1";
            let names = crate::auth_cookie_names(header);
            assert_eq!(
                names,
                vec!["sb-x-auth-token.0".to_string(), "sb-x-auth-token.1".to_string()]
            );
            let single = crate::auth_cookie_names("sb-x-auth-token=xyz");
            assert_eq!(single, vec!["sb-x-auth-token".to_string()]);
            assert!(crate::auth_cookie_names("theme=dark").is_empty());
        }

        #[test]
        fn guided_endpoint_requires_a_session() {
            let response = run(guided_run_with_session(
                post("{}"),
                None,
                "python-programming-basic",
                "what-is-programming",
                ok_resolver(1),
            ));
            assert_eq!(response.status(), StatusCode::UNAUTHORIZED);
        }

        #[test]
        fn sandbox_request_ignores_client_supplied_assessment_data() {
            let payload = r#"{"action":"check","step_id":"guided-function","answer":"","source":"print(1)","expected_output":"25","test_cases":[{"inputs":[{"variable":"side","value":5}],"expected_output":"25"}],"passed":true}"#;
            let parsed = run(parse_sandbox_request(post(payload))).expect("request parses");
            assert_eq!(parsed.action, "check");
            assert_eq!(parsed.step_id, "guided-function");
            assert_eq!(parsed.source, "print(1)");
            assert!(parsed.answer.is_empty());
        }

        #[test]
        fn guided_endpoint_returns_not_found_for_unknown_lesson() {
            let response = run(guided_run_with_session(
                post("{}"),
                session(),
                "python-programming-basic",
                "not-a-real-lesson",
                error_resolver(GuidedLessonError::NotFound),
            ));
            assert_eq!(response.status(), StatusCode::NOT_FOUND);
        }

        #[test]
        fn guided_endpoint_returns_forbidden_for_unenrolled_student() {
            let response = run(guided_run_with_session(
                post("{}"),
                session(),
                "python-programming-basic",
                "what-is-programming",
                error_resolver(GuidedLessonError::Forbidden),
            ));
            assert_eq!(response.status(), StatusCode::FORBIDDEN);
        }

        #[test]
        fn guided_endpoint_returns_bad_gateway_for_lookup_failure() {
            let response = run(guided_run_with_session(
                post("{}"),
                session(),
                "python-programming-basic",
                "what-is-programming",
                error_resolver(GuidedLessonError::Unavailable),
            ));
            assert_eq!(response.status(), StatusCode::BAD_GATEWAY);
        }

        #[test]
        fn guided_endpoint_accepts_correct_choice_answer() {
            let response = run(guided_run_with_session(
                post(r#"{"action":"check","step_id":"check-algorithm","answer":"plan"}"#),
                session(),
                "python-programming-basic",
                "what-is-programming",
                ok_resolver(1),
            ));
            assert_eq!(response.status(), StatusCode::OK);
            let body = run(response_json(response));
            assert_eq!(body["passed"], Value::Bool(true));
        }

        #[test]
        fn guided_endpoint_refuses_c_and_java_execution_before_the_sandbox() {
            for slug in ["c-programming-basic", "java-programming-basic"] {
                let response = run(guided_run_with_session(
                    post(r#"{"action":"check","step_id":"guided-hello","source":"int main(void) { return 0; }","answer":""}"#),
                    session(),
                    slug,
                    "from-source-to-running-program",
                    ok_resolver(1),
                ));
                assert_eq!(response.status(), StatusCode::OK, "{slug} must refuse cleanly");
                let body = run(response_json(response));
                assert_eq!(body["ok"], Value::Bool(false), "{slug} must not execute");
                assert_eq!(body["error"], "unavailable", "{slug} refusal reason");
                assert_eq!(body["passed"], Value::Bool(false), "{slug} must never pass unchecked");
            }
        }

        #[test]
        fn project_endpoint_requires_a_session() {
            let response = run(project_run_with_session(
                post("{}"),
                None,
                "python-programming-basic",
                "what-is-programming",
                ok_resolver(10),
            ));
            assert_eq!(response.status(), StatusCode::UNAUTHORIZED);
        }

        #[test]
        fn project_endpoint_returns_not_found_for_unknown_lesson() {
            let response = run(project_run_with_session(
                post("{}"),
                session(),
                "python-programming-basic",
                "not-a-real-lesson",
                error_resolver(GuidedLessonError::NotFound),
            ));
            assert_eq!(response.status(), StatusCode::NOT_FOUND);
        }

        #[test]
        fn project_endpoint_rejects_a_non_project_lesson() {
            let response = run(project_run_with_session(
                post("{}"),
                session(),
                "python-programming-basic",
                "what-is-programming",
                ok_resolver(9),
            ));
            assert_eq!(response.status(), StatusCode::NOT_FOUND);
            let body = run(response_json(response));
            assert_eq!(body["error"], "project lesson not found");
        }

        #[test]
        fn project_finish_requires_all_seven_checkpoints() {
            let response = run(project_run_with_session(
                post(r#"{"action":"finish","completed_code":["print(1)"]}"#),
                session(),
                "python-programming-basic",
                "python-syntax-and-indentation",
                ok_resolver(10),
            ));
            assert_eq!(response.status(), StatusCode::OK);
            let body = run(response_json(response));
            assert_eq!(body["passed"], Value::Bool(false));
            let feedback = body["feedback"].as_str().unwrap_or_default();
            assert!(feedback.contains("7 project steps"), "{feedback}");
            assert_eq!(body["failed_step"], Value::from(1));
        }

        #[test]
        fn project_endpoint_runs_module_project_lesson() {
            let response = run(project_run_with_session(
                post(r#"{"action":"run","step_index":0,"code":"print(\"STUDY SESSION TRACKER\")"}"#),
                session(),
                "python-programming-basic",
                "module-2-assessment-and-project",
                ok_resolver_for(2, 5),
            ));
            assert_eq!(response.status(), StatusCode::OK);
            let body = run(response_json(response));
            assert_eq!(body["ok"], Value::Bool(true));
            assert_eq!(body["passed"], Value::Bool(false));
        }

        #[test]
        fn project_endpoint_runs_intermediate_final_project() {
            let code = "class Transaction:\n    def __init__(self, description, amount, category):\n        self.description = description\n        self.amount = amount\n        self.category = category\n    def __str__(self):\n        return f\"{self.description} {self.amount} {self.category}\"\n\nprint(\"PERSONAL FINANCE MANAGER\")\nprint(Transaction(\"Salary\", 3000, \"income\"))\n";
            let body = serde_json::to_string(
                &serde_json::json!({"action": "check", "step_index": 0, "code": code}),
            )
            .expect("encode project request");
            let response = run(project_run_with_session(
                post(&body),
                session(),
                "python-programming-intermediate",
                "final-project",
                ok_resolver_for(6, 7),
            ));
            assert_eq!(response.status(), StatusCode::OK);
            let body = run(response_json(response));
            assert_eq!(body["ok"], Value::Bool(true));
            assert_eq!(body["passed"], Value::Bool(true));

            // The same host position is not a project for Python Basics.
            let basic_body = serde_json::to_string(
                &serde_json::json!({"action": "check", "step_index": 0, "code": code}),
            )
            .expect("encode project request");
            let basic_response = run(project_run_with_session(
                post(&basic_body),
                session(),
                "python-programming-basic",
                "final-project",
                ok_resolver_for(6, 7),
            ));
            assert_eq!(basic_response.status(), StatusCode::NOT_FOUND);
        }

        #[test]
        fn project_endpoint_runs_project_lesson_code() {
            let response = run(project_run_with_session(
                post(r#"{"action":"run","step_index":0,"code":"print(\"hello\")"}"#),
                session(),
                "python-programming-basic",
                "python-syntax-and-indentation",
                ok_resolver(10),
            ));
            assert_eq!(response.status(), StatusCode::OK);
            let body = run(response_json(response));
            assert_eq!(body["ok"], Value::Bool(true));
            assert_eq!(body["passed"], Value::Bool(false));
        }

        fn intermediate_course_payload() -> Value {
            json!([{
                "id": "course-intermediate",
                "title": "Python Intermediate",
                "slug": "python-programming-intermediate"
            }])
        }

        fn intermediate_enrollment_payload(status: &str) -> Value {
            json!([{ "course_id": "course-intermediate", "status": status }])
        }

        fn titled_module_payload(
            sort_order: i64,
            lesson_sort: i64,
            title: &str,
            published: bool,
        ) -> Value {
            json!([{
                "sort_order": sort_order,
                "lessons": [{
                    "id": format!("lesson-{sort_order}-{lesson_sort}"),
                    "title": title,
                    "sort_order": lesson_sort,
                    "is_published": published
                }]
            }])
        }

        #[test]
        fn resolves_intermediate_guided_lesson_in_its_own_course() {
            let result = run(resolve_with(
                "python-programming-intermediate",
                "classes-and-objects",
                fake_fetch(
                    intermediate_course_payload(),
                    intermediate_enrollment_payload("active"),
                    titled_module_payload(2, 1, "Classes and Objects", true),
                ),
            ));
            assert_eq!(result, Ok((2, 1)));
        }

        #[test]
        fn resolves_shared_module_two_assessment_slug_in_each_course() {
            let intermediate = run(resolve_with(
                "python-programming-intermediate",
                "module-2-assessment",
                fake_fetch(
                    intermediate_course_payload(),
                    intermediate_enrollment_payload("active"),
                    titled_module_payload(2, 6, "Module 2 Assessment", true),
                ),
            ));
            assert_eq!(intermediate, Ok((2, 6)));

            let basic = run(resolve_with(
                "python-programming-basic",
                "module-2-assessment",
                fake_fetch(
                    course_payload(),
                    enrollment_payload("active"),
                    titled_module_payload(2, 5, "Module 2 Assessment", true),
                ),
            ));
            assert_eq!(basic, Ok((2, 5)));
        }

        #[test]
        fn intermediate_course_does_not_resolve_basic_only_module_positions() {
            // Module 7 is not registered for Intermediate (or Basics).
            let result = run(resolve_with(
                "python-programming-intermediate",
                "functions-and-return-values",
                fake_fetch(
                    intermediate_course_payload(),
                    intermediate_enrollment_payload("active"),
                    titled_module_payload(7, 1, "Functions and Return Values", true),
                ),
            ));
            assert_eq!(result, Err(GuidedLessonError::NotFound));

            // Intermediate Module 1 ends at lesson 7.
            let beyond = run(resolve_with(
                "python-programming-intermediate",
                "module-1-extra",
                fake_fetch(
                    intermediate_course_payload(),
                    intermediate_enrollment_payload("active"),
                    titled_module_payload(1, 8, "Module 1 Extra", true),
                ),
            ));
            assert_eq!(beyond, Err(GuidedLessonError::NotFound));

            let unpublished = run(resolve_with(
                "python-programming-intermediate",
                "classes-and-objects",
                fake_fetch(
                    intermediate_course_payload(),
                    intermediate_enrollment_payload("active"),
                    titled_module_payload(2, 1, "Classes and Objects", false),
                ),
            ));
            assert_eq!(unpublished, Err(GuidedLessonError::NotFound));
        }

        #[test]
        fn project_endpoint_rejects_intermediate_lesson_at_basic_project_numbers() {
            let response = run(project_run_with_session(
                post(r#"{"action":"run","step_index":0,"code":"print(1)"}"#),
                session(),
                "python-programming-intermediate",
                "composition-and-dataclasses",
                ok_resolver_for(2, 5),
            ));
            assert_eq!(response.status(), StatusCode::NOT_FOUND);
            let body = run(response_json(response));
            assert_eq!(body["error"], "project lesson not found");
        }

        #[test]
        fn guided_endpoint_runs_intermediate_code_with_server_runner() {
            let lesson = edunexa::app::PYTHON_INTERMEDIATE_MODULE_TWO_LESSONS
                .iter()
                .find(|lesson| lesson.sort_order == 1)
                .expect("intermediate lesson");
            let step = lesson
                .steps
                .iter()
                .find(|step| step.id == "guided-rectangle")
                .expect("guided-rectangle step");
            let payload = json!({
                "action": "check",
                "step_id": "guided-rectangle",
                "answer": "",
                "source": step.solution_code,
            })
            .to_string();
            let response = run(guided_run_with_session(
                post(&payload),
                session(),
                "python-programming-intermediate",
                "classes-and-objects",
                ok_resolver_for(2, 1),
            ));
            assert_eq!(response.status(), StatusCode::OK);
            let body = run(response_json(response));
            assert_eq!(body["ok"], Value::Bool(true));
            assert_eq!(body["passed"], Value::Bool(true));
            assert_eq!(
                body["stdout"]
                    .as_str()
                    .map(edunexa::app::normalize_guided_output),
                Some("12".to_string())
            );
        }

        #[test]
        fn lesson_resolution_uses_each_courses_own_lesson_id_for_progress_keys() {
            let courses = json!([
                {
                    "id": "course-basic",
                    "title": "Python Beginner",
                    "slug": "python-programming-basic"
                },
                {
                    "id": "course-intermediate",
                    "title": "Python Intermediate",
                    "slug": "python-programming-intermediate"
                }
            ]);
            let basic_modules = json!([{
                "sort_order": 2,
                "lessons": [{
                    "id": "basic-m2-l5",
                    "title": "Module 2 Assessment",
                    "sort_order": 5,
                    "is_published": true
                }]
            }]);
            let intermediate_modules = json!([{
                "sort_order": 2,
                "lessons": [{
                    "id": "intermediate-m2-l6",
                    "title": "Module 2 Assessment",
                    "sort_order": 6,
                    "is_published": true
                }]
            }]);
            assert_eq!(
                crate::resolve_lesson_from_payloads(
                    &courses,
                    &basic_modules,
                    "python-programming-basic",
                    "module-2-assessment",
                ),
                Some((
                    "course-basic".to_string(),
                    "basic-m2-l5".to_string(),
                    2,
                    5,
                ))
            );
            assert_eq!(
                crate::resolve_lesson_from_payloads(
                    &courses,
                    &intermediate_modules,
                    "python-programming-intermediate",
                    "module-2-assessment",
                ),
                Some((
                    "course-intermediate".to_string(),
                    "intermediate-m2-l6".to_string(),
                    2,
                    6,
                ))
            );
            assert!(crate::resolve_lesson_from_payloads(
                &courses,
                &intermediate_modules,
                "python-programming-intermediate",
                "understanding-programming-and-algorithms",
            )
            .is_none());
        }
    }
}

/// Avatar upload rules. The file type comes from the bytes themselves, not
/// from what the browser claims, and the size is capped before anything is
/// sent to storage.
#[cfg(feature = "ssr")]
mod avatar_upload {
    pub const MAX_BYTES: usize = 2 * 1024 * 1024;

    // Uploads replace one file per format; a previous format can still be public.
    pub fn cleanup_paths(id: &str) -> Option<[String; 4]> {
        if id.len() != 36 || !id.bytes().enumerate().all(|(i, b)| {
            if matches!(i, 8 | 13 | 18 | 23) { b == b'-' } else { b.is_ascii_hexdigit() }
        }) {
            return None;
        }
        Some(["png", "jpg", "webp", "gif"].map(|ext| format!("{id}/avatar.{ext}")))
    }

    /// (file extension, content type) for the image formats we accept.
    pub fn image_kind(bytes: &[u8]) -> Option<(&'static str, &'static str)> {
        if bytes.starts_with(&[0x89, b'P', b'N', b'G', 0x0d, 0x0a, 0x1a, 0x0a]) {
            return Some(("png", "image/png"));
        }
        if bytes.starts_with(&[0xff, 0xd8, 0xff]) {
            return Some(("jpg", "image/jpeg"));
        }
        if bytes.len() > 12 && bytes.starts_with(b"RIFF") && &bytes[8..12] == b"WEBP" {
            return Some(("webp", "image/webp"));
        }
        if bytes.starts_with(b"GIF87a") || bytes.starts_with(b"GIF89a") {
            return Some(("gif", "image/gif"));
        }
        None
    }

    /// Why an upload cannot be saved, if it cannot.
    pub fn problem(bytes: &[u8]) -> Option<&'static str> {
        if bytes.is_empty() {
            return Some("empty");
        }
        if bytes.len() > MAX_BYTES {
            return Some("too_large");
        }
        if image_kind(bytes).is_none() {
            return Some("bad_type");
        }
        None
    }
}

#[cfg(all(test, feature = "ssr"))]
mod avatar_upload_tests {
    use super::avatar_upload::{image_kind, problem, MAX_BYTES};

    #[test]
    fn cleanup_targets_only_the_signed_in_users_avatar_files() {
        let id = "00000000-0000-0000-0000-000000000011";
        let paths = super::avatar_upload::cleanup_paths(id).unwrap();
        assert_eq!(paths, ["png", "jpg", "webp", "gif"].map(|ext| format!("{id}/avatar.{ext}")));
        assert!(super::avatar_upload::cleanup_paths("../other").is_none());
        assert!(super::avatar_upload::cleanup_paths("").is_none());
    }

    #[test]
    fn detects_supported_image_types_from_their_own_bytes() {
        assert_eq!(
            image_kind(b"\x89PNG\r\n\x1a\nrest"),
            Some(("png", "image/png"))
        );
        assert_eq!(image_kind(b"\xff\xd8\xffrest"), Some(("jpg", "image/jpeg")));
        assert_eq!(
            image_kind(b"RIFF____WEBPrest"),
            Some(("webp", "image/webp"))
        );
        assert_eq!(image_kind(b"GIF89arest"), Some(("gif", "image/gif")));
        assert_eq!(image_kind(b"not an image"), None);
        assert_eq!(image_kind(b""), None);
    }

    #[test]
    fn rejects_empty_oversized_and_non_image_uploads() {
        assert_eq!(problem(b""), Some("empty"));
        assert_eq!(problem(b"not an image"), Some("bad_type"));
        assert_eq!(problem(&vec![0u8; MAX_BYTES + 1]), Some("too_large"));
        assert_eq!(problem(b"\x89PNG\r\n\x1a\n"), None);
    }
}

#[cfg(feature = "ssr")]
fn authenticated_root_target(query: &str) -> String {
    if query.is_empty() {
        "/dashboard".to_string()
    } else {
        format!("/dashboard?{query}")
    }
}

#[cfg(feature = "ssr")]
fn avatar_save_error_redirect(message: &str) -> &'static str {
    let lowered = message.to_lowercase();
    if lowered.contains("avatar_id") && lowered.contains("column") {
        "/profile?err_avatar_schema=1"
    } else {
        "/profile?err_avatar=1"
    }
}

#[cfg(feature = "ssr")]
fn exam_session(
    session: Option<(String, String, String)>,
    headers: &axum::http::HeaderMap,
) -> Result<String, axum::response::Response> {
    use axum::{http::StatusCode, response::IntoResponse, Json};
    let Some((token, sub, _)) = session else {
        return Err((StatusCode::UNAUTHORIZED, Json(serde_json::json!({"error":"login_required"}))).into_response());
    };
    // Require a custom header and reject stale tabs after an account switch.
    if headers.get("x-exam-user").and_then(|v| v.to_str().ok()) != Some(sub.as_str()) {
        return Err((StatusCode::FORBIDDEN, Json(serde_json::json!({"error":"account_changed"}))).into_response());
    }
    Ok(token)
}

#[cfg(all(test, feature = "ssr"))]
#[test]
fn exam_event_requires_session() {
    let headers = axum::http::HeaderMap::new();
    assert_eq!(exam_session(None, &headers).unwrap_err().status(), axum::http::StatusCode::UNAUTHORIZED);
    let session = Some(("test".into(), "student".into(), "cookie".into()));
    assert_eq!(exam_session(session, &headers).unwrap_err().status(), axum::http::StatusCode::FORBIDDEN);
}

#[cfg(feature = "ssr")]
#[tokio::main]
async fn main() {
    use axum::{middleware, Router};
    use leptos::logging::log;
    use leptos::prelude::*;
    use leptos_axum::{generate_route_list, LeptosRoutes};
    use edunexa::app::*;

    fn supabase_url() -> &'static str {
        edunexa::runtime_config::supabase_url()
    }

    fn supabase_key() -> &'static str {
        edunexa::runtime_config::supabase_publishable_key()
    }

    fn auth_cookie_base() -> String {
        edunexa::runtime_config::auth_cookie_base()
    }

    fn is_slug(segment: &str) -> bool {
        !segment.is_empty()
            && segment.split('-').all(|part| {
                !part.is_empty()
                    && part
                        .chars()
                        .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit())
            })
    }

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
        let headers_clone = req.headers().clone();
        let cookie_header = headers_clone
            .get(axum::http::header::COOKIE)
            .and_then(|v| v.to_str().ok())
            .unwrap_or("")
            .to_string();
        let body_bytes = axum::body::to_bytes(req.into_body(), 65536).await.unwrap_or_default();
        let logout_form = parse_form(&String::from_utf8_lossy(&body_bytes));
        let scope_global = logout_form.get("scope").map(|v| v == "global").unwrap_or(false);
        let mut clear_cookies = auth_cookie_names(&cookie_header);
        clear_cookies.push(auth_cookie_base());
        if let Some((token, _sub, cookie_name)) = session_from_headers(&headers_clone) {
            if !clear_cookies.contains(&cookie_name) {
                clear_cookies.push(cookie_name);
            }
            let logout_url = if scope_global {
                format!("{}/auth/v1/logout?scope=global", supabase_url())
            } else {
                format!("{}/auth/v1/logout?scope=local", supabase_url())
            };
            let _ = reqwest::Client::new()
                .post(&logout_url)
                .header("apikey", supabase_key())
                .bearer_auth(token)
                .send()
                .await;
        }
        let admin = clear_cookies.iter().any(|name| name.contains("-admin-auth-token"));
        let mut response = signed_out_response(clear_cookies, &auth_cookie_base(), SignOut::Logout);
        if admin {
            response.headers_mut().insert(axum::http::header::LOCATION,
                axum::http::HeaderValue::from_static("/admin/login"));
        }
        response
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
            .post(format!("{}/rest/v1/enrollments", supabase_url()))
            .header("apikey", supabase_key())
            .bearer_auth(token)
            .header("Prefer", "return=minimal")
            .json(&serde_json::json!({ "student_id": sub, "course_id": course_id }))
            .send()
            .await;
        redirect("/courses")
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
            .get(format!("{}{path}", supabase_url()))
            .header("apikey", supabase_key())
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
    ) -> Option<(String, String, i64, i64)> {
        let courses = sb_get_value(
            token,
            "/rest/v1/courses?select=id,title,slug&is_published=eq.true",
        )
        .await?;
        // Look up the selected course's id first, then load only its modules.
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
                "/rest/v1/course_modules?select=sort_order,lessons(id,title,sort_order,is_published)&course_id=eq.{course_id}&order=sort_order.asc"
            ),
        )
        .await?;
        resolve_lesson_from_payloads(&courses, &modules, course_slug, lesson_slug)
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
            .unwrap_or(false)
            || req
                .headers()
                .get(axum::http::header::CONTENT_TYPE)
                .and_then(|v| v.to_str().ok())
                .map(|v| v.contains("application/json"))
                .unwrap_or(false);
        let lesson_url = format!("/courses/{course_slug}/{lesson_slug}");
        let Some((token, sub, _)) = session_from_headers(req.headers()) else {
            return redirect_to("/login");
        };
        let Some((_course_id, lesson_id, _module_sort, _lesson_sort)) =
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
                "{}/rest/v1/lesson_progress?on_conflict=student_id,lesson_id",
                supabase_url()
            ))
            .header("apikey", supabase_key())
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

    /// Account-scoped learning state (project drafts/checkpoints and guided
    /// step state). The browser's localStorage is only an offline cache.
    /// All Supabase calls use the student's own JWT, so RLS still decides access;
    /// this handler never uses a service-role key.
    async fn learning_state_handler(
        req: axum::http::Request<axum::body::Body>,
        course_slug: &str,
        lesson_slug: &str,
    ) -> axum::response::Response {
        let unauthorized = serde_json::json!({
            "ok": false,
            "error": "Sign in to save your learning progress."
        });
        let Some((token, sub, _)) = session_from_headers(req.headers()) else {
            return json_response(axum::http::StatusCode::UNAUTHORIZED, &unauthorized);
        };
        let Some((_course_id, lesson_id, _module_sort, _lesson_sort)) =
            resolve_lesson(&token, course_slug, lesson_slug).await
        else {
            return json_response(
                axum::http::StatusCode::NOT_FOUND,
                &serde_json::json!({ "ok": false, "error": "Lesson not found." }),
            );
        };
        let bytes = axum::body::to_bytes(req.into_body(), 400_000)
            .await
            .unwrap_or_default();
        let payload: serde_json::Value = match serde_json::from_slice(&bytes) {
            Ok(value) => value,
            Err(_) => {
                return json_response(
                    axum::http::StatusCode::BAD_REQUEST,
                    &serde_json::json!({ "ok": false, "error": "Invalid request." }),
                )
            }
        };
        let kind = payload.get("kind").and_then(|v| v.as_str()).unwrap_or("");
        if !matches!(kind, "guided" | "project" | "v2") {
            return json_response(
                axum::http::StatusCode::BAD_REQUEST,
                &serde_json::json!({ "ok": false, "error": "Unknown learning state kind." }),
            );
        }
        let action = payload.get("action").and_then(|v| v.as_str()).unwrap_or("load");
        let client = reqwest::Client::new();
        if action == "load" {
            let url = format!(
                "{}/rest/v1/learning_state?select=state&student_id=eq.{sub}&lesson_id=eq.{lesson_id}&kind=eq.{kind}",
                supabase_url()
            );
            let result = client
                .get(url)
                .header("apikey", supabase_key())
                .bearer_auth(&token)
                .send()
                .await;
            return match result {
                Ok(resp) if resp.status().is_success() => {
                    let rows: serde_json::Value =
                        resp.json().await.unwrap_or_else(|_| serde_json::json!([]));
                    let state = rows
                        .get(0)
                        .and_then(|row| row.get("state"))
                        .cloned()
                        .unwrap_or(serde_json::Value::Null);
                    json_response(
                        axum::http::StatusCode::OK,
                        &serde_json::json!({ "ok": true, "state": state }),
                    )
                }
                Ok(resp) => {
                    let status = resp.status();
                    let body = resp.text().await.unwrap_or_default();
                    eprintln!("learning-state load failed: upstream {status}: {body}");
                    json_response(
                        axum::http::StatusCode::BAD_GATEWAY,
                        &serde_json::json!({ "ok": false, "error": "Could not load saved progress." }),
                    )
                }
                Err(error) => {
                    eprintln!("learning-state load failed: {error}");
                    json_response(
                        axum::http::StatusCode::BAD_GATEWAY,
                        &serde_json::json!({ "ok": false, "error": "Could not load saved progress." }),
                    )
                }
            };
        }
        if action != "save" {
            return json_response(
                axum::http::StatusCode::BAD_REQUEST,
                &serde_json::json!({ "ok": false, "error": "Unknown learning state action." }),
            );
        }
        let state = payload
            .get("state")
            .cloned()
            .unwrap_or(serde_json::Value::Null);
        if !state.is_object() {
            return json_response(
                axum::http::StatusCode::BAD_REQUEST,
                &serde_json::json!({ "ok": false, "error": "Learning state must be an object." }),
            );
        }
        if state.to_string().len() > 200_000 {
            return json_response(
                axum::http::StatusCode::PAYLOAD_TOO_LARGE,
                &serde_json::json!({ "ok": false, "error": "Learning state is too large." }),
            );
        }
        let result = client
            .post(format!(
                "{}/rest/v1/learning_state?on_conflict=student_id,lesson_id,kind",
                supabase_url()
            ))
            .header("apikey", supabase_key())
            .bearer_auth(&token)
            .header("Prefer", "resolution=merge-duplicates,return=minimal")
            .json(&serde_json::json!({
                "student_id": sub,
                "lesson_id": lesson_id,
                "kind": kind,
                "state": state,
                "updated_at": iso_now(),
            }))
            .send()
            .await;
        match result {
            Ok(resp) if resp.status().is_success() => json_response(
                axum::http::StatusCode::OK,
                &serde_json::json!({ "ok": true }),
            ),
            Ok(resp) => {
                let status = resp.status();
                let body = resp.text().await.unwrap_or_default();
                eprintln!("learning-state save failed: upstream {status}: {body}");
                json_response(
                    axum::http::StatusCode::BAD_GATEWAY,
                    &serde_json::json!({ "ok": false, "error": "Could not save progress." }),
                )
            }
            Err(error) => {
                eprintln!("learning-state save failed: {error}");
                json_response(
                    axum::http::StatusCode::BAD_GATEWAY,
                    &serde_json::json!({ "ok": false, "error": "Could not save progress." }),
                )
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
        if !edunexa::app::course_code_execution_available(Some(course_slug)) {
            return redirect_to(&lesson_url);
        }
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
        let Some((_course_id, lesson_id, module_sort, lesson_sort)) =
            resolve_lesson(&token, course_slug, lesson_slug).await
        else {
            return redirect_to("/courses");
        };
        let (Ok(module_sort), Ok(lesson_sort)) = (
            u32::try_from(module_sort),
            u32::try_from(lesson_sort),
        ) else {
            return redirect_to("/courses");
        };
        let Some(project) = edunexa::app::project_def_for_course_module_lesson(
            Some(course_slug),
            module_sort,
            lesson_sort,
        ) else {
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
        if state.draft == edunexa::app::PROJECT_INITIAL_CODE && project.id != "personal-introduction" {
            state.draft = project.initial_code.to_string();
        }
        let project_url = format!("{lesson_url}?project={}", project.id);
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
                    let (passed, fb) = edunexa::app::validate_project_step_for(
                        project,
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
                        if state.active_step == project.steps.len() - 1 {
                            let snapshots = state.completed_code.clone();
                            let mut failed_at: Option<usize> = None;
                            let mut fail_output = String::new();
                            let mut fail_error = String::new();
                            let mut fail_fb = String::new();
                            for (i, snapshot) in snapshots.iter().enumerate() {
                                let r = edunexa::app::run_python_sandbox(snapshot).await;
                                let err = if r.ok { String::new() } else { r.error.clone() };
                                let (p, f) = edunexa::app::validate_project_step_for(project, i, snapshot, &r.stdout, &err);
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
                                    state.feedback = format!("All project steps passed. You completed the {}. Its checkpoints are saved for this session.", project.title);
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
                        .unwrap_or_else(|| project.initial_code.to_string())
                } else {
                    project.initial_code.to_string()
                };
                state.output = String::new();
                state.error_text = String::new();
                state.feedback = "Code reset to the previous checkpoint. Add this step’s changes and run it.".to_string();
                state.feedback_kind = String::new();
            }
            "reset-storage" => {
                state = edunexa::app::ProjectState {
                    draft: project.initial_code.to_string(),
                    ..edunexa::app::ProjectState::default()
                };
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
                    if target <= state.completed_code.len() && target < project.steps.len() {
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
        let base = auth_cookie_base();
        let mut append = |name: &str, value: &str| {
            let cookie = format!("{name}={value}; path=/; max-age=2592000; SameSite=Lax");
            if let Ok(v) = cookie.parse() {
                headers.append(axum::http::header::SET_COOKIE, v);
            }
        };
        if encoded.len() <= 3000 {
            append(&base, &encoded);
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
        let second = trimmed.chars().nth(1);
        if trimmed.starts_with('/') && second != Some('/') && second != Some(92 as char) {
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

    async fn resolve_guided_lesson_sort(
        token: &str,
        course_slug: &str,
        lesson_slug: &str,
    ) -> Result<(u32, u32), guided_lesson::GuidedLessonError> {
        // Local draft preview: resolve straight from the compiled curriculum so
        // all eight Module 3 lessons can run code without production rows. It is
        // enabled only by the local env switch, never in production.
        if edunexa::app::local_draft_preview_enabled() && require_admin(token).await {
            if let Some(pair) = resolve_local_draft_lesson(course_slug, lesson_slug) {
                return Ok(pair);
            }
        }
        // Admins may review unpublished lessons in the draft preview. The
        // lessons RLS policy hides drafts from the normal embed, so the
        // preview resolves through the admin RPC instead.
        if require_admin(token).await {
            if let Some(pair) = resolve_admin_preview_lesson(token, course_slug, lesson_slug).await {
                return Ok(pair);
            }
        }
        let token = token.to_string();
        guided_lesson::resolve_with(course_slug, lesson_slug, move |path| {
            let token = token.clone();
            async move { sb_get_value(&token, &path).await }
        })
        .await
    }

    /// Resolves a lesson slug against the compiled curriculum for the local
    /// draft preview. It performs no database lookup at all.
    fn resolve_local_draft_lesson(course_slug: &str, lesson_slug: &str) -> Option<(u32, u32)> {
        let lesson = edunexa::app::guided_lesson_by_route_slug(course_slug, lesson_slug)?;
        Some((lesson.module_sort_order, lesson.sort_order))
    }

    /// Resolves a draft lesson for the admin preview using the
    /// administrator-authorised content RPC. Enrollment is not required here:
    /// the caller has already proved administrator access.
    async fn resolve_admin_preview_lesson(
        token: &str,
        course_slug: &str,
        lesson_slug: &str,
    ) -> Option<(u32, u32)> {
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
        let course_id = course.get("id")?.as_str()?;
        let modules = edunexa::app::load_admin_content(token, course_id).await;
        for module in &modules {
            for lesson in &module.lessons {
                if slugify_main(&lesson.title) != lesson_slug {
                    continue;
                }
                let module_sort = u32::try_from(module.sort_order).ok()?;
                let lesson_sort = u32::try_from(lesson.sort_order).ok()?;
                if edunexa::app::guided_lesson_for_course(
                    Some(course_slug),
                    module_sort,
                    lesson_sort,
                )
                .is_none()
                {
                    return None;
                }
                return Some((module_sort, lesson_sort));
            }
        }
        None
    }

    async fn project_run_handler(
        req: axum::http::Request<axum::body::Body>,
        course_slug: &str,
        lesson_slug: &str,
    ) -> axum::response::Response {
        let session = session_from_headers(req.headers());
        guided_lesson::project_run_with_session(
            req,
            session,
            course_slug,
            lesson_slug,
            |token, course, lesson| async move {
                resolve_guided_lesson_sort(&token, &course, &lesson).await
            },
        )
        .await
    }

    async fn guided_run_handler(
        req: axum::http::Request<axum::body::Body>,
        course_slug: &str,
        lesson_slug: &str,
    ) -> axum::response::Response {
        let session = session_from_headers(req.headers());
        guided_lesson::guided_run_with_session(
            req,
            session,
            course_slug,
            lesson_slug,
            |token, course, lesson| async move {
                resolve_guided_lesson_sort(&token, &course, &lesson).await
            },
        )
        .await
    }

    async fn playground_run_handler(
        req: axum::http::Request<axum::body::Body>,
    ) -> axum::response::Response {
        let unauthorized_body = serde_json::json!({"ok": false, "error": "unauthorized", "stdout": "", "stderr": "", "passed": false, "feedback": "Sign in to run code."});
        let Some((token, _sub, _)) = session_from_headers(req.headers()) else {
            return json_response(axum::http::StatusCode::UNAUTHORIZED, &unauthorized_body);
        };
        let verified = reqwest::Client::new()
            .get(format!("{}/auth/v1/user", supabase_url()))
            .header("apikey", supabase_key())
            .bearer_auth(&token)
            .send()
            .await;
        if !matches!(verified, Ok(resp) if resp.status().is_success()) {
            return json_response(axum::http::StatusCode::UNAUTHORIZED, &unauthorized_body);
        }
        let parsed = match parse_sandbox_request(req).await {
            Ok(p) => p,
            Err(resp) => return resp,
        };
        let run = edunexa::app::run_python_sandbox(&parsed.source).await;
        json_response(
            axum::http::StatusCode::OK,
            &sandbox_result_json(&run, false, ""),
        )
    }
    async fn login_handler(
        req: axum::http::Request<axum::body::Body>,
    ) -> axum::response::Response {
        let admin_login = req.uri().path() == "/admin/login";
        let login = if admin_login { "/admin/login" } else { "/login" };
        let headers = req.headers().clone();
        let bytes = axum::body::to_bytes(req.into_body(), 65536).await.unwrap_or_default();
        let form = parse_form(&String::from_utf8_lossy(&bytes));
        let get = |k: &str| form.get(k).cloned().unwrap_or_default();
        let email = get("email").trim().to_string();
        let password = get("password");
        let redirect = if admin_login { "/admin".to_string() } else { validated_redirect(&get("redirect")) };
        let redirect_q = percent_encode(&redirect);
        if get("mode") == "recovery" {
            if password.len() < 6 || password.trim().is_empty() {
                return redirect_to("/login?mode=recovery&err_pw=1");
            }
            let Some((token, _sub, _)) = session_from_headers(&headers) else {
                return redirect_to("/login?mode=recovery&err_pw=1");
            };
            let result = reqwest::Client::new()
                .put(format!("{}/auth/v1/user", supabase_url()))
                .header("apikey", supabase_key())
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
                "{login}?err_email={}&err_pw={}&email={}&redirect={}",
                if err_email { 1 } else { 0 },
                if err_pw { 1 } else { 0 },
                percent_encode(&email),
                redirect_q
            ));
        }
        let result = reqwest::Client::new()
            .post(format!("{}/auth/v1/token?grant_type=password", supabase_url()))
            .header("apikey", supabase_key())
            .json(&serde_json::json!({ "email": email, "password": password }))
            .send()
            .await;
        match result {
            Ok(resp) if resp.status().is_success() => {
                match resp.json::<serde_json::Value>().await {
                    Ok(value) => {
                        let only = value["access_token"].as_str().is_some_and(admin_only_token);
                        let session = session_json_with_expiry(value);
                        with_session_cookies(if only { "/admin" } else { &redirect }, &session)
                    }
                    Err(_) => redirect_to(&format!(
                        "{login}?err_auth={}&email={}&redirect={}",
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
                    "{login}?err_auth={}&email={}&redirect={}",
                    percent_encode(&msg),
                    percent_encode(&email),
                    redirect_q
                ))
            }
            Err(_) => redirect_to(&format!(
                "{login}?err_auth={}&email={}&redirect={}",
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
        let login = if redirect == "/admin" { "/admin/login" } else { "/login" };
        let redirect_q = percent_encode(&redirect);
        if !valid_email(&email) {
            return redirect_to(&format!(
                "{login}?reset=1&reset_err=1&reset_email={}&redirect={}",
                percent_encode(&email),
                redirect_q
            ));
        }
        let host = headers
            .get(axum::http::header::HOST)
            .and_then(|v| v.to_str().ok())
            .unwrap_or("127.0.0.1:3000");
        let _ = reqwest::Client::new()
            .post(format!("{}/auth/v1/recover", supabase_url()))
            .header("apikey", supabase_key())
            .json(&serde_json::json!({
                "email": email,
                "redirect_to": format!("http://{host}/login?mode=recovery")
            }))
            .send()
            .await;
        redirect_to(&format!(
            "{login}?reset_sent=1&reset_email={}&redirect={}",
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
            .post(format!("{}/auth/v1/signup", supabase_url()))
            .header("apikey", supabase_key())
            .json(&serde_json::json!({
                "email": email,
                "password": password,
                "data": {
                    "full_name": name.clone(),
                    "name": name,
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
                        // Persist registration details directly: which metadata
                        // key the profile trigger reads varies by database, and
                        // the new session token can always write its own row.
                        if let (Some(token), Some(uid)) = (
                            value.get("access_token").and_then(|v| v.as_str()),
                            value.get("user").and_then(|u| u.get("id")).and_then(|v| v.as_str()),
                        ) {
                            let _ = reqwest::Client::new()
                                .patch(format!("{}/rest/v1/student_profiles?id=eq.{}", supabase_url(), uid))
                                .header("apikey", supabase_key())
                                .bearer_auth(token)
                                .json(&serde_json::json!({
                                    "full_name": name,
                                    "mobile": mobile,
                                    "college": college,
                                    "degree": degree
                                }))
                                .send()
                                .await;
                        }
                        let session = session_json_with_expiry(value);
                        with_session_cookies("/dashboard", &session)
                    }
                    Ok(value) => {
                        // Only claim verification is pending when Supabase
                        // actually left the account unconfirmed.
                        let confirmed = value
                            .get("user")
                            .and_then(|u| u.get("email_confirmed_at"))
                            .and_then(|v| v.as_str())
                            .is_some_and(|s| !s.is_empty());
                        if confirmed {
                            redirect_to("/login")
                        } else {
                            redirect_to("/register?check_email=1")
                        }
                    },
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

    async fn lesson_v2_publish_context(
        token: &str,
        lesson_id: &str,
    ) -> Result<(String, u32, u32), String> {
        if lesson_id.trim().is_empty() {
            return Err("Lesson not found.".to_string());
        }
        // Use the security-definer admin RPCs: direct REST embeds of lessons
        // are filtered by student RLS policies and hide draft lessons.
        let courses = admin_rpc(token, "admin_list_courses", serde_json::json!({})).await?;
        let courses = courses
            .as_array()
            .ok_or_else(|| "Could not verify lesson publish eligibility.".to_string())?;
        for course in courses {
            let Some(course_id) = course.get("id").and_then(|v| v.as_str()) else {
                continue;
            };
            let slug = course
                .get("slug")
                .and_then(|v| v.as_str())
                .unwrap_or_default()
                .to_string();
            let rows = admin_rpc(
                token,
                "admin_get_course_content",
                serde_json::json!({ "p_course_id": course_id }),
            )
            .await?;
            let Some(rows) = rows.as_array() else {
                continue;
            };
            for row in rows {
                if row.get("lesson_id").and_then(|v| v.as_str()) != Some(lesson_id) {
                    continue;
                }
                let module_sort = row
                    .get("module_sort_order")
                    .and_then(|v| v.as_i64())
                    .and_then(|v| u32::try_from(v).ok())
                    .ok_or_else(|| "Module order is invalid.".to_string())?;
                let lesson_sort = row
                    .get("lesson_sort_order")
                    .and_then(|v| v.as_i64())
                    .and_then(|v| u32::try_from(v).ok())
                    .ok_or_else(|| "Lesson order is invalid.".to_string())?;
                return Ok((slug, module_sort, lesson_sort));
            }
        }
        Err("Lesson not found.".to_string())
    }

    async fn admin_rpc(
        token: &str,
        name: &str,
        body: serde_json::Value,
    ) -> Result<serde_json::Value, String> {
        let resp = reqwest::Client::new()
            .post(format!("{}/rest/v1/rpc/{name}", supabase_url()))
            .header("apikey", supabase_key())
            .bearer_auth(token)
            .json(&body)
            .send()
            .await
            .map_err(|_| "Could not reach the server.".to_string())?;
        if resp.status().is_success() {
            // Supabase RPCs that return void send an empty success body.
            // Treating that as invalid JSON showed a false error after a real save.
            let body = resp
                .text()
                .await
                .map_err(|_| "Unexpected response from the server.".to_string())?;
            if body.trim().is_empty() {
                return Ok(serde_json::Value::Null);
            }
            serde_json::from_str(&body)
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
        // Paths such as /admin/courses?course=... already carry a query string.
        // Using a second '?' folded the course id and notice into one broken value.
        let separator = if path.contains('?') { '&' } else { '?' };
        redirect_to(&format!("{path}{separator}notice={}", percent_encode(notice)))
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
        // Degree is optional on profile edit: a blank degree must not block
        // saving contact fields (registration still requires it).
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
            .patch(format!("{}/rest/v1/student_profiles?id=eq.{sub}", supabase_url()))
            .header("apikey", supabase_key())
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

    async fn profile_avatar_handler(
        req: axum::http::Request<axum::body::Body>,
    ) -> axum::response::Response {
        let headers = req.headers().clone();
        let bytes = axum::body::to_bytes(req.into_body(), 65536).await.unwrap_or_default();
        let form = parse_form(&String::from_utf8_lossy(&bytes));
        let Some((token, sub, _)) = session_from_headers(&headers) else {
            return redirect_to("/login?redirect=/profile");
        };
        let avatar_id = form.get("avatar_id").cloned().unwrap_or_default();
        let avatar_id = avatar_id.trim().to_string();
        if !edunexa::inkfolk_studio::is_valid_preset_id(&avatar_id) {
            return redirect_to("/profile?err_avatar=1");
        }
        let result = reqwest::Client::new()
            .patch(format!("{}/rest/v1/student_profiles?id=eq.{sub}", supabase_url()))
            .header("apikey", supabase_key())
            .bearer_auth(&token)
            .json(&serde_json::json!({
                "avatar_id": avatar_id,
                // shortcut: the previously uploaded file stays in the bucket
                // when the extension changes; delete it if avatars pile up.
                "avatar_image_path": serde_json::Value::Null,
                "updated_at": iso_now()
            }))
            .send()
            .await;
        match result {
            Ok(resp) if resp.status().is_success() => redirect_to("/profile?avatar_saved=1"),
            Ok(resp) => {
                let msg = resp
                    .json::<serde_json::Value>()
                    .await
                    .map(|v| auth_error_message(&v))
                    .unwrap_or_else(|_| "Could not save the profile picture.".to_string());
                eprintln!("avatar preset save failed: {msg}");
                redirect_to(avatar_save_error_redirect(&msg))
            }
            Err(_) => {
                eprintln!("avatar preset save failed: request error");
                redirect_to("/profile?err_avatar=1")
            }
        }
    }

    async fn profile_avatar_upload_handler(
        headers: axum::http::HeaderMap,
        mut multipart: axum::extract::Multipart,
    ) -> axum::response::Response {
        let Some((token, sub, _)) = session_from_headers(&headers) else {
            return redirect_to("/login?redirect=/profile");
        };
        let mut photo: Option<Vec<u8>> = None;
        loop {
            match multipart.next_field().await {
                Ok(Some(field)) => {
                    if field.name().unwrap_or("") == "photo" {
                        photo = Some(field.bytes().await.unwrap_or_default().to_vec());
                    }
                }
                Ok(None) => break,
                Err(_) => {
                    eprintln!("avatar upload could not be read");
                    return redirect_to("/profile?err_avatar=1");
                }
            }
        }
        let Some(photo) = photo else {
            return redirect_to("/profile?err_avatar=1");
        };
        if let Some(reason) = avatar_upload::problem(&photo) {
            eprintln!("avatar upload rejected: {reason}");
            return redirect_to("/profile?err_avatar=1");
        }
        let Some((ext, content_type)) = avatar_upload::image_kind(&photo) else {
            return redirect_to("/profile?err_avatar=1");
        };
        let path = format!("avatars/{sub}/avatar.{ext}");
        let uploaded = reqwest::Client::new()
            .post(format!("{}/storage/v1/object/{path}", supabase_url()))
            .header("apikey", supabase_key())
            .bearer_auth(&token)
            .header("content-type", content_type)
            .header("x-upsert", "true")
            .body(photo)
            .send()
            .await;
        match uploaded {
            Ok(resp) if resp.status().is_success() => {}
            Ok(resp) => {
                let status = resp.status();
                let body = resp.text().await.unwrap_or_default();
                let detail: String = body.chars().take(300).collect();
                eprintln!("avatar upload to storage failed: status {status}: {detail}");
                return redirect_to("/profile?err_avatar=1");
            }
            Err(_) => {
                eprintln!("avatar upload to storage failed: request error");
                return redirect_to("/profile?err_avatar=1");
            }
        }
        let result = reqwest::Client::new()
            .patch(format!("{}/rest/v1/student_profiles?id=eq.{sub}", supabase_url()))
            .header("apikey", supabase_key())
            .bearer_auth(&token)
            .json(&serde_json::json!({
                "avatar_id": serde_json::Value::Null,
                "avatar_image_path": path,
                "updated_at": iso_now()
            }))
            .send()
            .await;
        match result {
            Ok(resp) if resp.status().is_success() => redirect_to("/profile?avatar_saved=1"),
            Ok(resp) => {
                let msg = resp
                    .json::<serde_json::Value>()
                    .await
                    .map(|v| auth_error_message(&v))
                    .unwrap_or_else(|_| "Could not save the profile picture.".to_string());
                eprintln!("avatar photo save failed: {msg}");
                redirect_to(avatar_save_error_redirect(&msg))
            }
            Err(_) => {
                eprintln!("avatar photo save failed: request error");
                redirect_to("/profile?err_avatar=1")
            }
        }
    }

    async fn account_rpc(token: &str, name: &str, body: serde_json::Value) -> Result<reqwest::Response, reqwest::Error> {
        static CLIENT: std::sync::OnceLock<reqwest::Client> = std::sync::OnceLock::new();
        CLIENT.get_or_init(reqwest::Client::new)
            .post(format!("{}/rest/v1/rpc/{name}", supabase_url()))
            .timeout(std::time::Duration::from_secs(8))
            .header("apikey", supabase_key())
            .bearer_auth(token)
            .json(&body)
            .send().await?.error_for_status()
    }

    async fn account_form(req: axum::http::Request<axum::body::Body>, action: &str) -> axum::response::Response {
        use axum::response::IntoResponse;
        use axum::http::StatusCode;
        let Some((token, sub, _)) = session_from_headers(req.headers()) else {
            return redirect_to("/login");
        };
        if req.headers().get("sec-fetch-site").is_some_and(|v| v != "same-origin") {
            return StatusCode::FORBIDDEN.into_response();
        }
        let Ok(bytes) = axum::body::to_bytes(req.into_body(), 8192).await else {
            return StatusCode::BAD_REQUEST.into_response();
        };
        let form = parse_form(&String::from_utf8_lossy(&bytes));
        if action != "check" && !same_account(form.get("account").map(String::as_str), &sub) {
            return redirect_to("/settings?notice=switched");
        }
        if action == "prefs" {
            let payload = serde_json::json!({"enabled":form.contains_key("announcements")});
            return redirect_to(if account_rpc(&token, "set_student_announcements", payload).await.is_ok() {
                "/settings?notice=prefs_saved"
            } else {
                "/settings?notice=prefs_failed"
            });
        }
        let name = form.get("username").map(String::as_str).unwrap_or("");
        let payload = serde_json::json!({"candidate":name});
        if action == "check" {
            if !valid_username(name) {
                return StatusCode::BAD_REQUEST.into_response();
            }
            if let Ok(res) = account_rpc(&token, "student_handle_available", payload).await {
                if let Ok(available) = res.json::<bool>().await {
                    return axum::Json(available).into_response();
                }
            }
            return StatusCode::SERVICE_UNAVAILABLE.into_response();
        }
        let setup = form.contains_key("next");
        let next = validated_redirect(form.get("next").map(String::as_str).unwrap_or(""));
        let error = if valid_username(name) {
            if !setup {
                // Check the signed-in account again: a tab can predate a rename or migration.
                let identity = match account_rpc(&token, "student_identity", serde_json::json!({})).await {
                    Ok(res) => res.json::<serde_json::Value>().await.ok(),
                    Err(_) => None,
                };
                match identity.as_ref().and_then(|v| parse_identity(v).ok()).flatten() {
                    Some((_, _, 0)) => {}
                    Some((_, _, time)) if time > 0 => return redirect_to("/settings?notice=username_locked"),
                    _ => return redirect_to("/settings?notice=username_unavailable"),
                }
            }
            let rpc = if setup { "save_student_handle" } else { "rename_student_handle" };
            match account_rpc(&token, rpc, payload).await {
                Ok(_) if setup => return redirect_to(&next),
                Ok(_) => return redirect_to("/settings?notice=username_saved"),
                Err(e) if e.status() == Some(StatusCode::TOO_MANY_REQUESTS) =>
                    return redirect_to("/settings?notice=username_locked"),
                Err(e) if e.status() == Some(StatusCode::CONFLICT) => "taken",
                Err(_) => "failed",
            }
        } else {
            "invalid"
        };
        let page = if setup { "/username" } else { "/settings" };
        redirect_to(&format!("{page}?handle_error={error}&candidate={}&next={}", percent_encode(name), percent_encode(&next)))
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
            .post(format!("{}/auth/v1/recover", supabase_url()))
            .header("apikey", supabase_key())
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

    async fn remove_account_avatars(token: &str, paths: &[String; 4]) {
        use std::time::Duration;
        let client = reqwest::Client::new();
        let url = format!("{}/storage/v1/object/avatars", supabase_url());
        for delay in [0, 250, 750] {
            if delay > 0 {
                tokio::time::sleep(Duration::from_millis(delay)).await;
            }
            let response = client.delete(&url)
                .header("apikey", supabase_key())
                .bearer_auth(token)
                .timeout(Duration::from_secs(3))
                .json(&serde_json::json!({"prefixes": paths}))
                .send().await;
            if let Ok(res) = response {
                let status = res.status();
                if status.is_success() {
                    return;
                }
                if status.is_client_error() && status.as_u16() != 429 {
                    break;
                }
            }
        }
        eprintln!("Account deleted; avatar cleanup needs storage review");
    }

    async fn settings_delete_handler(
        req: axum::http::Request<axum::body::Body>,
    ) -> axum::response::Response {
        use axum::response::IntoResponse;
        let headers = req.headers();
        let Some((token, sub, _)) = session_from_headers(headers) else {
            return redirect_to("/login?redirect=/settings");
        };
        if headers.get("sec-fetch-site").and_then(|v| v.to_str().ok()) != Some("same-origin") {
            return axum::http::StatusCode::FORBIDDEN.into_response();
        }
        let mut cookies = auth_cookie_names(headers.get("cookie").and_then(|v| v.to_str().ok()).unwrap_or(""));
        cookies.push(auth_cookie_base());
        let Ok(bytes) = axum::body::to_bytes(req.into_body(), 4096).await else {
            return axum::http::StatusCode::BAD_REQUEST.into_response();
        };
        let form = parse_form(&String::from_utf8_lossy(&bytes));
        if !same_account(form.get("account").map(String::as_str), &sub) {
            return redirect_to("/settings?notice=switched");
        }
        let Some(email) = form.get("confirmation").filter(|s| !s.is_empty()) else {
            return redirect_to("/settings?notice=delete_mismatch");
        };
        let Some(paths) = avatar_upload::cleanup_paths(&sub) else {
            return redirect_to("/settings?notice=delete_failed");
        };
        let body = serde_json::json!({"expected_id": sub, "confirmation": email});
        if let Ok(res) = account_rpc(&token, "delete_my_account", body).await {
            match res.json::<bool>().await {
                Ok(true) => {
                    remove_account_avatars(&token, &paths).await;
                    return signed_out_response(cookies, &auth_cookie_base(), SignOut::AccountDeleted);
                }
                Ok(false) => return redirect_to("/settings?notice=delete_mismatch"),
                Err(_) => {}
            }
        }
        redirect_to("/settings?notice=delete_failed")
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
            .post(format!("{}/rest/v1/competition_registrations", supabase_url()))
            .header("apikey", supabase_key())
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
            Ok(resp) => {
                if let Ok(error) = resp.json::<serde_json::Value>().await {
                    if error["code"] == "23514" && error["message"] == "payment_verification_required" {
                        return notice_redirect(
                            "/competitions",
                            "Paid registration is unavailable until payment verification is enabled.",
                        );
                    }
                }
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

    async fn admin_create_competition_handler(
        headers: axum::http::HeaderMap,
        mut multipart: axum::extract::Multipart,
    ) -> axum::response::Response {
        let Some((token, _sub, _)) = session_from_headers(&headers) else {
            return redirect_to("/login?redirect=/admin/competitions");
        };
        if !require_admin(&token).await {
            return notice_redirect("/admin/competitions", "Administrator access is required.");
        }
        let (mut title, mut description, mut start_at, mut end_at, mut deadline) = (
            String::new(),
            String::new(),
            String::new(),
            String::new(),
            String::new(),
        );
        let (mut points, mut prize, mut fee) = (0i64, 0i64, 0i64);
        let mut bad_number = false;
        let parse_count = |raw: &str| -> Option<i64> {
            let text = raw.trim();
            if text.is_empty() {
                return Some(0);
            }
            match text.parse::<i64>() {
                Ok(v) if (0..=2_147_483_647).contains(&v) => Some(v),
                _ => None,
            }
        };
        let mut image: Option<(Vec<u8>, String)> = None;
        loop {
            match multipart.next_field().await {
                Ok(Some(field)) => {
                    let name = field.name().unwrap_or("").to_string();
                    match name.as_str() {
                        "title" => title = field.text().await.unwrap_or_default(),
                        "description" => description = field.text().await.unwrap_or_default(),
                        "start_at" => start_at = field.text().await.unwrap_or_default(),
                        "end_at" => end_at = field.text().await.unwrap_or_default(),
                        "registration_deadline" => {
                            deadline = field.text().await.unwrap_or_default()
                        }
                        "points_available" => {
                            let raw = field.text().await.unwrap_or_default();
                            match parse_count(&raw) {
                                Some(v) => points = v,
                                None => bad_number = true,
                            }
                        }
                        "prize_inr" => {
                            let raw = field.text().await.unwrap_or_default();
                            match parse_count(&raw) {
                                Some(v) => prize = v,
                                None => bad_number = true,
                            }
                        }
                        "entry_fee_inr" => {
                            let raw = field.text().await.unwrap_or_default();
                            match parse_count(&raw) {
                                Some(v) => fee = v,
                                None => bad_number = true,
                            }
                        }
                        "image" => {
                            let ctype = field.content_type().unwrap_or("").to_string();
                            let bytes = field.bytes().await.unwrap_or_default();
                            if !bytes.is_empty() {
                                image = Some((bytes.to_vec(), ctype));
                            }
                        }
                        _ => {}
                    }
                }
                Ok(None) => break,
                Err(_) => {
                    return notice_redirect("/admin/competitions", "The upload could not be read.");
                }
            }
        }
        if bad_number {
            return notice_redirect(
                "/admin/competitions",
                "Points and ₹ amounts must be whole numbers from 0 upwards.",
            );
        }
        if title.trim().is_empty() {
            return notice_redirect("/admin/competitions", "Title is required.");
        }
        if points < 0 || prize < 0 || fee < 0 {
            return notice_redirect(
                "/admin/competitions",
                "Points and ₹ amounts cannot be negative.",
            );
        }
        let parse_local = |value: &str| -> Option<chrono::NaiveDateTime> {
            chrono::NaiveDateTime::parse_from_str(value, "%Y-%m-%dT%H:%M")
                .ok()
                .or_else(|| chrono::NaiveDateTime::parse_from_str(value, "%Y-%m-%dT%H:%M:%S").ok())
        };
        let (Some(start), Some(end), Some(deadline_at)) = (
            parse_local(start_at.trim()),
            parse_local(end_at.trim()),
            parse_local(deadline.trim()),
        ) else {
            return notice_redirect(
                "/admin/competitions",
                "Start, end and registration deadline need valid dates.",
            );
        };
        if end <= start {
            return notice_redirect("/admin/competitions", "End must be after the start.");
        }
        if deadline_at > start {
            return notice_redirect(
                "/admin/competitions",
                "Registration deadline must be on or before the start.",
            );
        }
        let image_file = match image {
            Some((bytes, ctype)) => {
                let ext = match ctype.as_str() {
                    "image/png" => "png",
                    "image/jpeg" => "jpg",
                    "image/webp" => "webp",
                    _ => {
                        return notice_redirect(
                            "/admin/competitions",
                            "Image must be a PNG, JPEG or WebP file.",
                        );
                    }
                };
                if bytes.len() > 2_000_000 {
                    return notice_redirect(
                        "/admin/competitions",
                        "Image must be 2 MB or smaller.",
                    );
                }
                Some((bytes, ext))
            }
            None => None,
        };
        let mut image_url: Option<String> = None;
        let mut saved_image_path: Option<std::path::PathBuf> = None;
        if let Some((bytes, ext)) = image_file {
            let nanos = std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map(|d| d.as_nanos())
                .unwrap_or(0);
            let filename = format!("comp-{nanos:x}.{ext}");
            let assets_dir = std::env::var("EDUNEXA_STATIC_DIR")
                .map(std::path::PathBuf::from)
                .unwrap_or_else(|_| {
                    std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
                        .join("..")
                        .join("static")
                        .join("assets")
                });
            let dir = assets_dir.join("competition-images");
            let path = dir.join(&filename);
            if std::fs::create_dir_all(&dir).is_ok() && std::fs::write(&path, &bytes).is_ok() {
                saved_image_path = Some(path);
                image_url = Some(format!("/assets/competition-images/{filename}"));
            } else {
                return notice_redirect(
                    "/admin/competitions",
                    "Could not save the uploaded image.",
                );
            }
        }
        let slug_base: String = title
            .to_lowercase()
            .chars()
            .map(|c| if c.is_ascii_alphanumeric() { c } else { '-' })
            .collect::<String>()
            .split('-')
            .filter(|part| !part.is_empty())
            .collect::<Vec<_>>()
            .join("-");
        let slug_base = if slug_base.is_empty() {
            "competition".to_string()
        } else {
            slug_base
        };
        let ist = |value: chrono::NaiveDateTime| format!("{}+05:30", value.format("%Y-%m-%dT%H:%M:%S"));
        match admin_rpc(
            &token,
            "admin_exam_draft",
            serde_json::json!({
                "p_title": title.trim(),
                "p_slug": slug_base,
                "p_description": description.trim(),
                "p_start_at": ist(start),
                "p_end_at": ist(end),
                "p_registration_deadline": ist(deadline_at),
                "p_points_available": points,
                "p_prize_inr": prize,
                "p_entry_fee_inr": fee,
                "p_image_url": image_url,
            }),
        )
        .await
        {
            Ok(id) => redirect_to(&format!("/admin?tab=exams&draft={}", id.as_str().unwrap_or_default())),
            Err(msg) => {
                if let Some(path) = saved_image_path {
                    let _ = std::fs::remove_file(path);
                }
                notice_redirect("/admin/competitions", &msg)
            }
        }
    }

    async fn exam_event_handler(
        req: axum::http::Request<axum::body::Body>,
        competition_id: &str,
    ) -> axum::response::Response {
        use axum::{http::StatusCode, response::IntoResponse, Json};
        let error = |status: StatusCode, code: &str| {
            (status, Json(serde_json::json!({"error":code}))).into_response()
        };
        let token = match exam_session(session_from_headers(req.headers()), req.headers()) {
            Ok(token) => token,
            Err(response) => return response,
        };
        match account_rpc(&token, "student_identity", serde_json::json!({})).await {
            Ok(res) => match res.json::<serde_json::Value>().await.map_err(|_| ()).and_then(|v| parse_identity(&v)) {
                Ok(Some(_)) => {}
                Ok(None) => return error(StatusCode::FORBIDDEN, "username_required"),
                Err(_) => return error(StatusCode::BAD_GATEWAY, "invalid_response"),
            },
            Err(err) if err.status() == Some(StatusCode::UNAUTHORIZED) => return error(StatusCode::UNAUTHORIZED, "login_required"),
            Err(_) => return error(StatusCode::BAD_GATEWAY, "service_unavailable"),
        }
        let Ok(bytes) = axum::body::to_bytes(req.into_body(), 1_000_000).await else {
            return error(StatusCode::PAYLOAD_TOO_LARGE, "event_too_large");
        };
        let Ok(event) = serde_json::from_slice::<serde_json::Value>(&bytes) else {
            return error(StatusCode::BAD_REQUEST, "invalid_event");
        };
        let mut args = serde_json::json!({"p_competition_id":competition_id});
        let rpc = if event["type"] == "questions" {
            "get_competition_questions"
        } else {
            args["p_event"] = event;
            "exam_event"
        };
        match account_rpc(&token, rpc, args).await {
            Ok(res) => match res.json::<serde_json::Value>().await {
                Ok(value) => ([(axum::http::header::CACHE_CONTROL, "no-store")], Json(value)).into_response(),
                Err(_) => error(StatusCode::BAD_GATEWAY, "invalid_response"),
            },
            Err(err) => match err.status().map(|s| s.as_u16()) {
                Some(401) => error(StatusCode::UNAUTHORIZED, "login_required"),
                Some(403) => error(StatusCode::FORBIDDEN, "unavailable"),
                Some(409) => error(StatusCode::CONFLICT, "conflict"),
                Some(400 | 422) => error(StatusCode::BAD_REQUEST, "invalid_event"),
                _ => error(StatusCode::BAD_GATEWAY, "service_unavailable"),
            },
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

    async fn publishing_handler(req: axum::http::Request<axum::body::Body>) -> axum::response::Response {
        use axum::http::StatusCode;
        use axum::response::IntoResponse;
        if req.headers().get("x-publishing").and_then(|v| v.to_str().ok()) != Some("1") {
            return StatusCode::FORBIDDEN.into_response();
        }
        let Some((token, _, _)) = session_from_headers(req.headers()) else {
            return StatusCode::UNAUTHORIZED.into_response();
        };
        if !require_admin(&token).await {
            return StatusCode::FORBIDDEN.into_response();
        }
        let Ok(bytes) = axum::body::to_bytes(req.into_body(), 524288).await else {
            return StatusCode::PAYLOAD_TOO_LARGE.into_response();
        };
        let Ok(mut input) = serde_json::from_slice::<serde_json::Value>(&bytes) else {
            return StatusCode::BAD_REQUEST.into_response();
        };
        let name = match input["action"].as_str() {
            Some("inventory") => "admin_inventory",
            Some("questions") => "admin_questions",
            Some("publish") => "admin_publish_exam",
            Some("tag") => {
                let Ok(tag) = publishing::normalize_tag(input["args"]["p_tag"].as_str().unwrap_or("")) else {
                    return StatusCode::BAD_REQUEST.into_response();
                };
                input["args"]["p_tag"] = tag.into();
                "admin_tag"
            }
            _ => return StatusCode::BAD_REQUEST.into_response(),
        };
        match admin_rpc(&token, name, input["args"].take()).await {
            Ok(value) => ([(axum::http::header::CACHE_CONTROL, "no-store")], axum::Json(value)).into_response(),
            Err(_) if name == "admin_inventory" => {
                // Before the draft migration, keep the existing exams visible in read-only mode.
                match admin_rpc(&token, "admin_list_competitions", serde_json::json!({})).await {
                    Ok(exams) if exams.is_array() => (
                        [(axum::http::header::CACHE_CONTROL, "no-store")],
                        axum::Json(serde_json::json!({"exams":exams,"tags":[],"drafts":[],"readOnly":true})),
                    ).into_response(),
                    _ => StatusCode::SERVICE_UNAVAILABLE.into_response(),
                }
            }
            Err(msg) => (StatusCode::BAD_REQUEST, axum::Json(serde_json::json!({"error":msg}))).into_response(),
        }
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
        let content = get("content");
        if published && content.trim().is_empty() {
            match lesson_v2_publish_context(&token, &get("lesson_id")).await {
                Ok((course_slug, module_sort, lesson_sort)) => {
                    if !edunexa::app::valid_v2_publish_spec(
                        Some(&course_slug),
                        module_sort,
                        lesson_sort,
                    ) {
                        return notice_redirect(
                            &format!("/admin/courses?course={course_id}"),
                            "A lesson needs content before it can be published (or a valid V2 specification).",
                        );
                    }
                }
                Err(msg) => {
                    return notice_redirect(
                        &format!("/admin/courses?course={course_id}"),
                        &msg,
                    );
                }
            }
        }
        match admin_rpc(
            &token,
            "admin_update_course_lesson",
            serde_json::json!({
                "p_lesson_id": get("lesson_id"),
                "p_title": get("title"),
                "p_content": content,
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
        let base = auth_cookie_base();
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
                    .post(format!("{}/auth/v1/token?grant_type=refresh_token", supabase_url()))
                    .header("apikey", supabase_key())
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
        let asset = path.starts_with("/assets/") || path.starts_with("/pkg/");
        let original = req.headers().get("cookie").and_then(|v| v.to_str().ok()).unwrap_or("");
        let admin_base = auth_cookie_base().replace("-auth-token", "-admin-auth-token");
        let admin_cookie = original.split(';').any(|pair| pair.trim().split_once('=')
            .is_some_and(|(n, _)| n == admin_base || n.starts_with(&format!("{admin_base}."))));
        let original_names = if asset { Vec::new() } else { auth_cookie_names(original) };
        let mut refresh_cookies = if asset || path == "/logout" {
            None
        } else {
            maybe_refresh_session(req.headers_mut()).await
        };
        let mut response = if asset {
            next.run(req).await
        } else {
            let admin_path = path == "/admin" || path.starts_with("/admin/");
            let login = path == "/admin/login";
            let recovery = path == "/login" && req.uri().query().unwrap_or("").split('&').any(|q| q == "mode=recovery");
            if let Some((token, _, name)) = session_from_headers(req.headers()) {
                let only = admin_only_token(&token) || admin_cookie;
                if only && !admin_path && !recovery && path != "/logout" && refresh_cookies.is_none() {
                    redirect_to("/admin")
                } else if !recovery && path != "/logout" && (admin_path || only || path == "/auth/continue") {
                    let role = admin_rpc(&token, "is_course_admin", serde_json::json!({})).await;
                    let verified = match role.ok().and_then(|v| v.as_bool()) {
                        Some(value) => value,
                        None => return (axum::http::StatusCode::SERVICE_UNAVAILABLE,
                            axum::response::Html("<p>Unable to verify access. Please retry.</p><form method='post' action='/logout'><button>Sign out</button></form>")).into_response(),
                    };
                    if !verified && (admin_path || only) {
                        return (axum::http::StatusCode::FORBIDDEN, axum::response::Html(
                            "<h1>Administrator access required</h1><p>This account does not have administrator access.</p><form method='post' action='/logout'><button>Sign out</button></form>"
                        )).into_response();
                    }
                    if verified {
                        // Move the verified session out of the student cookie, including all chunks.
                        let base = admin_base;
                        if name != base || refresh_cookies.is_some() {
                            let header = req.headers().get("cookie").and_then(|v| v.to_str().ok()).unwrap_or("");
                            if let Some((_, raw)) = session_json_from_cookie(header) {
                                let mut cookies: Vec<_> = original_names.into_iter()
                                    .map(|n| format!("{n}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax")).collect();
                                cookies.extend(session_cookie_strings(&raw).into_iter().map(|c|
                                    format!("{}; HttpOnly", c.replacen(&auth_cookie_base(), &base, 1))));
                                refresh_cookies = Some(cookies);
                            }
                        }
                    }
                    if let Some(dest) = admin_destination(&path, verified) {
                        redirect_to(dest)
                    } else {
                        legacy_inner(req, next).await
                    }
                } else {
                    legacy_inner(req, next).await
                }
            } else if admin_path && !login {
                redirect_to("/admin/login")
            } else if path == "/auth/continue" {
                redirect_to("/login")
            } else {
                legacy_inner(req, next).await
            }
        };
        if let Some(cookies) = refresh_cookies {
            append_refresh_cookies(&mut response, cookies);
        }
        // Fixed-name wasm/js/css must revalidate so new builds are never masked by heuristic cache.
        if path.starts_with("/pkg/") || path.starts_with("/assets/") || path == "/edunexa-learning-ui.css" || path == "/learn-v2.css" {
            response.headers_mut().insert(
                axum::http::header::CACHE_CONTROL,
                axum::http::HeaderValue::from_static("no-cache"),
            );
        } else if response
            .headers()
            .get(axum::http::header::CONTENT_TYPE)
            .and_then(|value| value.to_str().ok())
            .map(|value| value.starts_with("text/html"))
            .unwrap_or(false)
        {
            // Pages are rendered per student and per database state. Reusing a
            // cached document could show a previous outline or curriculum.
            response.headers_mut().insert(
                axum::http::header::CACHE_CONTROL,
                axum::http::HeaderValue::from_static("no-store"),
            );
        }
        response.into_response()
    }

    async fn legacy_inner(
        mut req: axum::http::Request<axum::body::Body>,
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
            ["courses", "python-programming-basic", slug] => {
                legacy_lesson_redirect(slug).map(|target| {
                    format!("/courses/python-programming-basic/{target}")
                })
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
        let section = segments.first().copied().unwrap_or_default();
        if let ["competitions", id, "event"] = segments.as_slice() {
            if req.method() == axum::http::Method::POST {
                return exam_event_handler(req, id).await;
            }
        }
        if requires_username(section) || section == "username" {
            let target = req.uri().path_and_query().map(|v| v.as_str()).unwrap_or("/dashboard");
            let Some((token, _, _)) = session_from_headers(req.headers()) else {
                return redirect_to(&format!("/login?redirect={}", percent_encode(target)));
            };
            if path == "/username" && req.method() == axum::http::Method::POST {
                return account_form(req, "save").await;
            }
            if path == "/username/check" && req.method() == axum::http::Method::POST {
                return account_form(req, "check").await;
            }
            let identity = match account_rpc(&token, "student_identity", serde_json::json!({})).await {
                Ok(res) => res.json::<serde_json::Value>().await.map_err(|_| ()).and_then(|v| parse_identity(&v)),
                Err(err) if err.status() == Some(axum::http::StatusCode::UNAUTHORIZED) =>
                    return (axum::http::StatusCode::UNAUTHORIZED, axum::response::Html("<p>Session expired.</p><form method='post' action='/logout'><button>Sign in again</button></form>")).into_response(),
                Err(_) => Err(()),
            };
            match identity {
                Ok(Some(_)) if section == "username" => return redirect_to("/dashboard"),
                Ok(Some(account)) => { req.extensions_mut().insert(account); }
                Ok(None) if section == "username" => {}
                Ok(None) => {
                    let dest = if req.method() == axum::http::Method::GET { target } else { "/dashboard" };
                    return redirect_to(&format!("/username?next={}", percent_encode(dest)));
                }
                Err(_) => return (axum::http::StatusCode::SERVICE_UNAVAILABLE,
                    axum::response::Html("<p>We couldn't load your account. Please refresh to try again.</p><form method='post' action='/logout'><button>Sign out</button></form>")).into_response(),
            }
        }
        if req.method() == axum::http::Method::POST {
            match segments.as_slice() {
                ["login"] | ["admin", "login"] => {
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
                ["profile"] => {
                    return profile_handler(req).await;
                }
                ["settings", "prefs"] => {
                    return account_form(req, "prefs").await;
                }
                ["settings", "password"] => {
                    return settings_password_handler(req).await;
                }
                ["settings", "delete"] => {
                    return settings_delete_handler(req).await;
                }
                ["admin", "publishing"] => return publishing_handler(req).await,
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
                ["courses", c, l, "guided-run"] => {
                    return guided_run_handler(req, c, l).await;
                }
                ["courses", c, l, "project-run"] => {
                    return project_run_handler(req, c, l).await;
                }
                ["courses", c, l, "learning-state"] => {
                    return learning_state_handler(req, c, l).await;
                }
                ["playground", "run"] => {
                    return playground_run_handler(req).await;
                }
                _ => {}
            }
            return next.run(req).await;
        }
        let protected = section == "admin" && path != "/admin/login";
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
            && (path == "/" || path == "/login" || path == "/register")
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
                } else if path == "/" {
                    authenticated_root_target(query_str)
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

    if let Err(message) = edunexa::runtime_config::try_current() {
        eprintln!("EduNexa configuration error: {message}");
        std::process::exit(1);
    }
    log!(
        "runtime environment: {}",
        edunexa::runtime_config::current().environment.as_str()
    );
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
        .route("/profile/avatar", axum::routing::post(profile_avatar_handler))
        .route(
            "/profile/avatar/upload",
            axum::routing::post(profile_avatar_upload_handler)
                .layer(axum::extract::DefaultBodyLimit::max(3_000_000)),
        )
        .route("/api/search", axum::routing::get(search_api_handler))
        .route(
            "/admin/competitions/create",
            axum::routing::post(admin_create_competition_handler)
                .layer(axum::extract::DefaultBodyLimit::max(3_000_000)),
        )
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
