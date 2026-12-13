use leptos::prelude::*;
use leptos_meta::{provide_meta_context, MetaTags, Stylesheet, Title};
use leptos_router::{
    components::{Route, Router, Routes},
    ParamSegment, StaticSegment, WildcardSegment,
};

pub fn shell(options: LeptosOptions) -> impl IntoView {
    view! {
        <!DOCTYPE html>
        <html lang="en">
            <head>
                <meta charset="utf-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <HydrationScripts options=options.clone() />
                <MetaTags />
                <link rel="preload" r#as="style" href="/assets/raycast/page-overview.css" />
                <link rel="preload" r#as="style" href="/assets/raycast/page-courses.css" />
                <link rel="preload" r#as="style" href="/assets/dashboard-courses.css" />
                <link rel="preload" r#as="style" href="/assets/raycast/page-competitions.css" />
                <link rel="preload" r#as="style" href="/assets/raycast/page-profile.css" />
                <link rel="preload" r#as="style" href="/assets/raycast/page-settings.css" />
                <link rel="preload" r#as="style" href="/assets/raycast/page-admin.css" />
                <script src="/assets/python-practice-ajax.js" defer=true></script>
                <script src="/assets/course-lesson-nav.js?v=4" defer=true></script>
            </head>
            <body class="dash home">
                <App />
            </body>
        </html>
    }
}

#[component]
pub fn App() -> impl IntoView {
    provide_meta_context();
    view! {
        <Router>
            <Routes fallback=|| "Page not found.".into_view()>
                <Route path=StaticSegment("") view=LandingPage />
                <Route path=StaticSegment("competitions") view=CompetitionsPage />
                <Route
                    path=(StaticSegment("competitions"), ParamSegment("id"), StaticSegment("exam"))
                    view=ExamPage
                />
                <Route
                    path=(StaticSegment("competitions"), ParamSegment("id"), StaticSegment("result"))
                    view=ResultPage
                />
                <Route path=StaticSegment("profile") view=ProfilePage />
                <Route path=StaticSegment("settings") view=SettingsPage />
                <Route path=StaticSegment("login") view=LoginPage />
                <Route path=StaticSegment("signin") view=LoginPage />
                <Route path=StaticSegment("register") view=RegisterPage />
                <Route path=StaticSegment("signup") view=RegisterPage />
                <Route path=StaticSegment("sign-up") view=RegisterPage />
                <Route path=StaticSegment("create-account") view=RegisterPage />
                <Route path=StaticSegment("admin") view=AdminCoursesPage />
                <Route path=StaticSegment("search") view=SearchPage />
                <Route
                    path=(StaticSegment("admin"), StaticSegment("courses"))
                    view=AdminCoursesPage
                />
                <Route path=StaticSegment("dashboard") view=DashboardPage />
                <Route path=StaticSegment("courses") view=CoursesPage />
                <Route
                    path=(StaticSegment("courses"), WildcardSegment("rest"))
                    view=CoursesPage
                />
            </Routes>
        </Router>
            <ClientEffects />
    }
}

// ---- SSR session + catalogue data (Rust) ----
const SUPABASE_URL: &str = "https://yloagrmcpgpaxeohinzh.supabase.co";
const SUPABASE_PUBLISHABLE_KEY: &str = "sb_publishable_si6qPzCE5_q8wZ-W1EaxsA_S9lhBCJX";

#[derive(Clone, Debug, Default)]
pub struct SessionUser {
    token: String,
    sub: String,
    email: String,
    name: String,
}

#[cfg(feature = "ssr")]
fn percent_decode_str(input: &str) -> String {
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

#[cfg(feature = "ssr")]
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
        return Some((name, percent_decode_str(&raw)));
    }
    if chunks.is_empty() {
        return None;
    }
    chunks.sort_by_key(|(idx, _)| *idx);
    if chunks[0].0 != 0 {
        return None;
    }
    let joined = chunks.iter().map(|(_, v)| v.as_str()).collect::<String>();
    Some((base_name, percent_decode_str(&joined)))
}

#[cfg(feature = "ssr")]
fn ssr_session_user() -> Option<SessionUser> {
    use base64::Engine;
    let parts = use_context::<axum::http::request::Parts>()?;
    let cookie = parts.headers.get(axum::http::header::COOKIE)?.to_str().ok()?;
    let (_name, raw) = session_json_from_cookie(cookie)?;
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
    Some(SessionUser {
        token,
        sub: claims.get("sub")?.as_str()?.to_string(),
        email: claims.get("email").and_then(|v| v.as_str()).unwrap_or("").to_string(),
        name: claims
            .get("user_metadata")
            .and_then(|m| m.get("full_name"))
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string(),
    })
}

#[cfg(not(feature = "ssr"))]
fn ssr_session_user() -> Option<SessionUser> {
    None
}

fn initials_of(name: &str) -> String {
    let initials: String = name
        .split_whitespace()
        .take(2)
        .filter_map(|word| word.chars().next())
        .collect::<String>()
        .to_uppercase();
    if initials.is_empty() {
        "S".to_string()
    } else {
        initials.chars().take(2).collect()
    }
}

fn display_name_of(user: &SessionUser) -> String {
    if !user.name.trim().is_empty() {
        return user.name.clone();
    }
    let prefix = user.email.split('@').next().unwrap_or("");
    if prefix.is_empty() {
        "Student".to_string()
    } else {
        prefix.to_string()
    }
}

#[derive(Clone, Debug, Default)]
#[derive(serde::Deserialize, serde::Serialize)]
pub struct Course {
    pub id: String,
    pub title: Option<String>,
    pub slug: Option<String>,
    pub description: Option<String>,
    pub programming_language: Option<String>,
    pub level: Option<String>,
    pub price_inr: Option<f64>,
}

#[derive(Clone, Debug, Default)]
#[derive(serde::Deserialize, serde::Serialize)]
pub struct Enrollment {
    pub course_id: String,
}

#[derive(Clone, Debug, Default)]
#[derive(serde::Deserialize, serde::Serialize)]
struct LessonRef {
    id: String,
}

#[derive(Clone, Debug, Default)]
#[derive(serde::Deserialize, serde::Serialize)]
struct ProgressRow {
    lesson_id: String,
}

#[derive(Clone, Debug, Default, serde::Deserialize, serde::Serialize)]
pub struct CatalogueData {
    pub courses: Vec<Course>,
    pub enrollments: Vec<Enrollment>,
    pub progress: std::collections::HashMap<String, (usize, usize)>,
}

#[cfg(feature = "ssr")]
fn http_client() -> reqwest::Client {
    static CLIENT: std::sync::OnceLock<reqwest::Client> = std::sync::OnceLock::new();
    CLIENT.get_or_init(reqwest::Client::new).clone()
}

#[cfg(feature = "ssr")]
async fn sb_get<T>(token: &str, path: &str) -> Option<T>
where
    T: serde::de::DeserializeOwned,
{
    http_client()
        .get(format!("{SUPABASE_URL}{path}"))
        .header("apikey", SUPABASE_PUBLISHABLE_KEY)
        .bearer_auth(token)
        .send()
        .await
        .ok()?
        .error_for_status()
        .ok()?
        .json::<T>()
        .await
        .ok()
}

#[cfg(feature = "ssr")]
fn user_cache_store(
) -> &'static std::sync::Mutex<
    std::collections::HashMap<String, (std::time::Instant, Box<dyn std::any::Any + Send + Sync>)>,
> {
    static CACHE: std::sync::OnceLock<
        std::sync::Mutex<
            std::collections::HashMap<
                String,
                (std::time::Instant, Box<dyn std::any::Any + Send + Sync>),
            >,
        >,
    > = std::sync::OnceLock::new();
    CACHE.get_or_init(|| std::sync::Mutex::new(std::collections::HashMap::new()))
}

#[cfg(feature = "ssr")]
fn user_cache_get<T>(kind: &str, sub: &str) -> Option<T>
where
    T: Clone + Send + Sync + 'static,
{
    user_cache_get_ttl(kind, sub, 20)
}

#[cfg(feature = "ssr")]
fn user_cache_get_ttl<T>(kind: &str, sub: &str, ttl_secs: u64) -> Option<T>
where
    T: Clone + Send + Sync + 'static,
{
    let key = format!("{kind}:{sub}");
    let guard = user_cache_store().lock().ok()?;
    let (at, value) = guard.get(&key)?;
    if at.elapsed() < std::time::Duration::from_secs(ttl_secs) {
        value.downcast_ref::<T>().cloned()
    } else {
        None
    }
}

#[cfg(feature = "ssr")]
fn user_cache_put<T>(kind: &str, sub: &str, value: T)
where
    T: Clone + Send + Sync + 'static,
{
    let key = format!("{kind}:{sub}");
    if let Ok(mut guard) = user_cache_store().lock() {
        guard.insert(
            key,
            (std::time::Instant::now(), Box::new(value) as Box<dyn std::any::Any + Send + Sync>),
        );
    }
}

pub fn invalidate_user_caches() {
    #[cfg(feature = "ssr")]
    {
        if let Ok(mut guard) = user_cache_store().lock() {
            guard.clear();
        }
    }
}

#[cfg(feature = "ssr")]
async fn load_courses_cached(token: &str) -> Vec<Course> {
    static CACHE: std::sync::OnceLock<
        std::sync::Mutex<Option<(std::time::Instant, Vec<Course>)>>,
    > = std::sync::OnceLock::new();
    let cache = CACHE.get_or_init(|| std::sync::Mutex::new(None));
    if let Ok(guard) = cache.lock() {
        if let Some((at, courses)) = guard.as_ref() {
            if at.elapsed() < std::time::Duration::from_secs(300) {
                return courses.clone();
            }
        }
    }
    let courses: Vec<Course> = sb_get(
        token,
        "/rest/v1/courses?select=id,title,slug,description,programming_language,level,price_inr&is_published=eq.true&order=title.asc",
    )
    .await
    .unwrap_or_default();
    if let Ok(mut guard) = cache.lock() {
        *guard = Some((std::time::Instant::now(), courses.clone()));
    }
    courses
}

#[cfg(feature = "ssr")]
async fn load_chip(user: &SessionUser) -> Option<(String, String)> {
    if let Some(cached) = user_cache_get("chip", &user.sub) {
        return Some(cached);
    }
    #[derive(serde::Deserialize)]
    struct ProfileRow {
        full_name: Option<String>,
        degree: Option<String>,
    }
    let rows: Vec<ProfileRow> = sb_get(
        &user.token,
        &format!("/rest/v1/student_profiles?select=full_name,degree&id=eq.{}", user.sub),
    )
    .await?;
    let row = rows.into_iter().next()?;
    let out = (
        row.full_name.unwrap_or_default(),
        row.degree.unwrap_or_default(),
    );
    user_cache_put("chip", &user.sub, out.clone());
    Some(out)
}
#[cfg(not(feature = "ssr"))]
async fn load_chip(_user: &SessionUser) -> Option<(String, String)> {
    None
}

#[cfg(feature = "ssr")]
async fn load_catalogue_data(user: &SessionUser) -> CatalogueData {
    if let Some(cached) = user_cache_get("catalogue", &user.sub) {
        return cached;
    }
    #[derive(serde::Deserialize)]
    struct LessonByCourse {
        id: String,
        course_modules: Option<serde_json::Value>,
    }
    let enrollments_path = format!(
        "/rest/v1/enrollments?select=id,course_id,status,enrolled_at&student_id=eq.{}&status=in.(active,completed)&order=enrolled_at.desc",
        user.sub
    );
    let progress_path = format!(
        "/rest/v1/lesson_progress?select=lesson_id&student_id=eq.{}",
        user.sub
    );
    let (courses, enrollments, my_progress) = tokio::join!(
        load_courses_cached(&user.token),
        sb_get::<Vec<Enrollment>>(&user.token, &enrollments_path),
        sb_get::<Vec<ProgressRow>>(&user.token, &progress_path)
    );
    let enrollments = enrollments.unwrap_or_default();
    let done: std::collections::HashSet<String> = my_progress
        .unwrap_or_default()
        .iter()
        .map(|r| r.lesson_id.clone())
        .collect();
    let mut progress: std::collections::HashMap<String, (usize, usize)> =
        std::collections::HashMap::new();
    if !enrollments.is_empty() {
        let ids = enrollments
            .iter()
            .map(|e| e.course_id.clone())
            .collect::<Vec<_>>()
            .join(",");
        let lessons: Vec<LessonByCourse> = sb_get(
            &user.token,
            &format!(
                "/rest/v1/lessons?select=id,course_modules!inner(course_id)&is_published=eq.true&course_modules.course_id=in.({})",
                ids
            ),
        )
        .await
        .unwrap_or_default();
        let mut by_course: std::collections::HashMap<String, Vec<String>> =
            std::collections::HashMap::new();
        for lesson in lessons {
            let cid = match &lesson.course_modules {
                Some(v) => v
                    .get("course_id")
                    .and_then(|c| c.as_str())
                    .map(|s| s.to_string())
                    .or_else(|| {
                        v.as_array()
                            .and_then(|a| a.first())
                            .and_then(|o| o.get("course_id"))
                            .and_then(|c| c.as_str())
                            .map(|s| s.to_string())
                    }),
                None => None,
            };
            if let Some(cid) = cid {
                by_course.entry(cid).or_default().push(lesson.id);
            }
        }
        for enrollment in &enrollments {
            let ids = by_course
                .get(&enrollment.course_id)
                .cloned()
                .unwrap_or_default();
            let completed = ids.iter().filter(|id| done.contains(*id)).count();
            progress.insert(enrollment.course_id.clone(), (completed, ids.len()));
        }
    }
    let data = CatalogueData {
        courses,
        enrollments,
        progress,
    };
    user_cache_put("catalogue", &user.sub, data.clone());
    data
}
#[cfg(not(feature = "ssr"))]
async fn load_catalogue_data(_user: &SessionUser) -> CatalogueData {
    CatalogueData::default()
}

fn slugify_rust(value: &str) -> String {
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

fn level_order(level: &str) -> usize {
    match level {
        "Basic" => 0,
        "Intermediate" => 1,
        "Advanced" => 2,
        _ => 99,
    }
}

pub fn indian_grouped(value: i64) -> String {
    let sign = if value < 0 { "-" } else { "" };
    let digits = value.unsigned_abs().to_string();
    if digits.len() <= 3 {
        return format!("{sign}{digits}");
    }
    let (head, tail) = digits.split_at(digits.len() - 3);
    let mut parts: Vec<String> = Vec::new();
    let mut rest = head;
    while rest.len() > 2 {
        let (next, chunk) = rest.split_at(rest.len() - 2);
        parts.push(chunk.to_string());
        rest = next;
    }
    parts.push(rest.to_string());
    parts.reverse();
    format!("{sign}{},{tail}", parts.join(","))
}

pub fn format_price_inr(value: f64) -> String {
    if value == 0.0 {
        return "Free".to_string();
    }
    format!("₹{}", indian_grouped(value.round() as i64))
}

fn pct_encode(value: &str) -> String {
    let mut out = String::new();
    for &byte in value.as_bytes() {
        let ch = byte as char;
        if ch.is_ascii_alphanumeric() || matches!(ch, '-' | '.' | '_' | '~') {
            out.push(ch);
        } else {
            out.push_str(&format!("%{byte:02X}"));
        }
    }
    out
}

fn courses_href(q: &str, level: &str, language: &str, sort: &str) -> String {
    let mut params: Vec<String> = Vec::new();
    if !q.is_empty() {
        params.push(format!("q={}", pct_encode(q)));
    }
    if level != "all" && !level.is_empty() {
        params.push(format!("level={}", pct_encode(level)));
    }
    if language != "all" && !language.is_empty() {
        params.push(format!("language={}", pct_encode(language)));
    }
    if sort != "title" && !sort.is_empty() {
        params.push(format!("sort={}", pct_encode(sort)));
    }
    if params.is_empty() {
        "/courses".to_string()
    } else {
        format!("/courses?{}", params.join("&"))
    }
}

#[component]
fn Sidebar(active: &'static str) -> impl IntoView {
    let is_admin = Resource::new(
        || (),
        move |()| async move {
            match ssr_session_user() {
                Some(user) => sb_is_admin(&user).await,
                None => false,
            }
        },
    );
    let dashboard_class = if active == "dashboard" { "side-link active" } else { "side-link" };
    let dashboard_current = if active == "dashboard" { Some("page") } else { None };
    let courses_class = if active == "courses" { "side-link active" } else { "side-link" };
    let courses_current = if active == "courses" { Some("page") } else { None };
    let competitions_class = if active == "competitions" { "side-link active" } else { "side-link" };
    let competitions_current = if active == "competitions" { Some("page") } else { None };
    let profile_class = if active == "profile" { "side-link active" } else { "side-link" };
    let profile_current = if active == "profile" { Some("page") } else { None };
    let settings_class = if active == "settings" { "side-link active" } else { "side-link" };
    let settings_current = if active == "settings" { Some("page") } else { None };
    view! {
        <aside class="sidebar" data-glass="rail" id="sidebar" aria-label="Sidebar">
            <div class="side-brand">
                <a href="/dashboard" aria-label="EduNexa dashboard">
                    <img class="side-mark" src="/assets/logos/logo-obj-white.svg" alt="" width="31" height="22" />
                    <img class="side-logo" src="/assets/logos/whitetext-transparentbg.svg" alt="EduNexa" width="93" height="18" />
                </a>
                <span class="badge student-badge">"Student"</span>
            </div>
            <nav class="side-nav" aria-label="Dashboard sections">
                <a class=dashboard_class href="/dashboard" aria-current=dashboard_current>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <rect x="3" y="3" width="7" height="7" rx="1.5" />
                        <rect x="14" y="3" width="7" height="7" rx="1.5" />
                        <rect x="3" y="14" width="7" height="7" rx="1.5" />
                        <rect x="14" y="14" width="7" height="7" rx="1.5" />
                    </svg>
                    " Dashboard"
                </a>
                <a class=courses_class href="/courses" aria-current=courses_current>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
                    </svg>
                    " Courses"
                </a>
                <a class=competitions_class href="/competitions" aria-current=competitions_current>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M8 21h8" />
                        <path d="M12 17v4" />
                        <path d="M7 4h10v6a5 5 0 0 1-10 0V4Z" />
                        <path d="M7 5H4v2a3 3 0 0 0 3 3" />
                        <path d="M17 5h3v2a3 3 0 0 1-3 3" />
                    </svg>
                    " Competitions"
                </a>
                <a class=profile_class href="/profile" aria-current=profile_current>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <circle cx="12" cy="8" r="4" />
                        <path d="M4 21a8 8 0 0 1 16 0" />
                    </svg>
                    " Profile"
                </a>
                <a class=settings_class href="/settings" aria-current=settings_current>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="3" />
                        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
                    </svg>
                    " Settings"
                </a>
                <Suspense fallback=|| view! { <span></span> }>
                        {move || {
                            if is_admin.get().unwrap_or(false) {
                                view! { <a class="side-link" href="/admin/courses">"Course administration"</a> }.into_any()
                            } else {
                                view! { <span></span> }.into_any()
                            }
                        }}
                    </Suspense>
            </nav>
            <div class="side-foot">
                <form method="post" action="/logout" style="display:contents">
                    <button class="side-link" id="logoutBtn" type="submit">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                            <path d="m16 17 5-5-5-5" />
                            <path d="M21 12H9" />
                        </svg>
                        " Logout"
                    </button>
                </form>
                <div class="pro-card" id="proCard">
                    <img class="pro-logo" src="/assets/logos/logo-obj-white.svg" alt="" width="20" />
                    <div class="pro-copy">
                        <b>"Student workspace"</b>
                        <small>"Learning dashboard"</small>
                    </div>
                </div>
            </div>
        </aside>
    }
}

#[component]
fn Topbar(title: &'static str, subtitle: &'static str, search_action: &'static str, search_value: String) -> impl IntoView {
    let jwt_user = ssr_session_user();
    let jwt_name = jwt_user
        .as_ref()
        .map(display_name_of)
        .unwrap_or_else(|| "Student".to_string());
    let jwt_email = jwt_user
        .as_ref()
        .map(|u| u.email.clone())
        .unwrap_or_default();
    let chip = Resource::new(
        || (),
        move |()| async move {
            match ssr_session_user() {
                Some(user) => load_chip(&user).await,
                None => None,
            }
        },
    );
    let is_admin = Resource::new(
        || (),
        move |()| async move {
            match ssr_session_user() {
                Some(user) => sb_is_admin(&user).await,
                None => false,
            }
        },
    );
    let jwt_name_for_chip = jwt_name.clone();
    let jwt_email_for_chip = jwt_email.clone();
    let fb_name = jwt_name_for_chip.clone();
    let fb_email = jwt_email_for_chip.clone();
    view! {
        <style inner_html="summary::-webkit-details-marker{display:none}"></style>
        <header class="topbar" data-glass>
            <div class="page-head">
                <h1 class="heading-md" id="pageTitle">{title}</h1>
                <p class="body-sm page-sub" id="pageSub">
                    {subtitle}<span class="dotsep">"·"</span> <Suspense fallback=|| view! { <span id="userDegree"></span> }>
                        {move || {
                            view! {
                                <span id="userDegree">
                                    {chip.get().flatten().map(|c| c.1).unwrap_or_default()}
                                </span>
                            }
                        }}
                    </Suspense>
                </p>
            </div>
            <div class="topbar-tools">
                <form class="control global-search" method="get" action=search_action>
                    <input id="globalSearch" name="q" type="search" placeholder="Search courses, competitions, certificates..." aria-label="Global search" value=search_value />
                </form>
                <details class="notif-menu" style="position:relative">
                    <summary class="icon-btn" id="notificationBtn" aria-label="Notifications">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                            <path d="M13.7 21a2 2 0 0 1-3.4 0" />
                        </svg>
                    </summary>
                    <div class="user-pop" data-glass="panel">
                        <p class="notif-text">"Notifications are not available yet."</p>
                    </div>
                </details>
                <details class="user-menu">
                    <summary class="user-btn" id="userMenuBtn" aria-label="Account menu" aria-haspopup="true" aria-controls="userMenu">
                        <Suspense fallback=move || view! {
                            <span class="avatar" id="userAvatar" aria-hidden="true">{initials_of(&fb_name)}</span>
                            <span class="user-meta">
                                <b id="userName">{fb_name.clone()}</b>
                                <small id="userEmail">{fb_email.clone()}</small>
                            </span>
                        }>
                            {move || {
                                let profile_name = chip
                                    .get()
                                    .flatten()
                                    .map(|c| c.0)
                                    .filter(|n| !n.is_empty())
                                    .unwrap_or_else(|| jwt_name_for_chip.clone());
                                view! {
                                    <span class="avatar" id="userAvatar" aria-hidden="true">{initials_of(&profile_name)}</span>
                                    <span class="user-meta">
                                        <b id="userName">{profile_name}</b>
                                        <small id="userEmail">{jwt_email_for_chip.clone()}</small>
                                    </span>
                                }
                            }}
                        </Suspense>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="m6 9 6 6 6-6" />
                        </svg>
                    </summary>
                    <div class="user-pop" id="userMenu" data-glass="panel">
                        <a class="user-pop-link" href="/profile">"Profile"</a>
                        <a class="user-pop-link" href="/settings">"Settings"</a>
                        <Suspense fallback=|| view! { <span></span> }>
                            {move || {
                                if is_admin.get().unwrap_or(false) {
                                    view! { <a class="user-pop-link" href="/admin/courses">"Course administration"</a> }.into_any()
                                } else {
                                    view! { <span></span> }.into_any()
                                }
                            }}
                        </Suspense>
                        <form method="post" action="/logout" style="display:contents">
                            <button class="user-pop-link" type="submit" data-logout=true>"Log out"</button>
                        </form>
                    </div>
                </details>
            </div>
        </header>
        
    }
}

#[component]
fn DashboardPage() -> impl IntoView {
    let data = Resource::new(
        || (),
        move |()| async move {
            match ssr_session_user() {
                Some(user) => Some(load_snapshot(&user).await),
                None => None,
            }
        },
    );
    view! {
        <Title text="Dashboard - EduNexa" />
        <Stylesheet href="/assets/raycast/tokens.css" />
        <Stylesheet href="/assets/raycast/base.css" />
        <Stylesheet href="/assets/raycast/app-shell.css" />
        <Stylesheet href="/assets/raycast/app-ui.css" />
        <Stylesheet href="/assets/raycast/glass.css" />
        <Stylesheet href="/assets/edunexa-glass-island.css" />
        <Stylesheet href="/assets/raycast/page-overview.css" />
        <div class="dash-layout">
            <Sidebar active="dashboard" />
            <div class="main">
                <Topbar title="Dashboard" subtitle="Welcome back " search_action="/search" search_value=String::new() />
                <main class="content">
                    <Suspense fallback=|| view! {
                        <p class="overview-greeting" id="greeting"></p>
                        <section class="stat-grid" aria-label="Your stats">
                            <article class="stat-card"><span class="stat-label">"Courses in progress"</span><strong class="stat-value" id="coursesInProgress">"—"</strong></article>
                            <article class="stat-card"><span class="stat-label">"Completed courses"</span><strong class="stat-value" id="coursesCompleted">"—"</strong></article>
                            <article class="stat-card"><span class="stat-label">"Competitions participated"</span><strong class="stat-value" id="competitionsParticipated">"—"</strong></article>
                            <article class="stat-card"><span class="stat-label">"Competition points"</span><strong class="stat-value" id="competitionPoints">"—"</strong></article>
                        </section>
                        <section class="panel">
                            <div class="panel-head"><h2>"Continue learning"</h2><a class="panel-link" href="/courses">"View all courses →"</a></div>
                            <div id="courseProgressList"><p class="caption" role="status">"Loading your courses..."</p></div>
                        </section>
                        <section class="panel">
                            <div class="panel-head"><h2>"Upcoming competitions"</h2><a class="panel-link" href="/competitions">"Explore →"</a></div>
                            <div id="upcomingCompetitionList"><p class="caption" role="status">"Loading competitions..."</p></div>
                        </section>
                        <section class="panel">
                            <div class="panel-head"><h2>"Leaderboard"</h2><a class="panel-link" href="/competitions">"View all →"</a></div>
                            <div id="overviewLeaderboard"><p class="caption" role="status">"Loading leaderboard..."</p></div>
                        </section>
                        <section class="panel">
                            <div class="panel-head"><h2>"Recent competition results"</h2><a class="panel-link" href="/competitions">"View competitions →"</a></div>
                            <div id="recentCompetitionResults"><p class="caption" role="status">"Loading recent results..."</p></div>
                        </section>
                    }>
                        {move || {
                            data.get().map(|snap_opt| {
                                match snap_opt {
                                    None => view! {
                                        <p class="overview-greeting" id="greeting"></p>
                                        <section class="stat-grid" aria-label="Your stats">
                                            <article class="stat-card"><span class="stat-label">"Courses in progress"</span><strong class="stat-value" id="coursesInProgress">"—"</strong></article>
                                            <article class="stat-card"><span class="stat-label">"Completed courses"</span><strong class="stat-value" id="coursesCompleted">"—"</strong></article>
                                            <article class="stat-card"><span class="stat-label">"Competitions participated"</span><strong class="stat-value" id="competitionsParticipated">"—"</strong></article>
                                            <article class="stat-card"><span class="stat-label">"Competition points"</span><strong class="stat-value" id="competitionPoints">"—"</strong></article>
                                        </section>
                                        <section class="panel">
                                            <div class="panel-head"><h2>"Continue learning"</h2><a class="panel-link" href="/courses">"View all courses →"</a></div>
                                            <div id="courseProgressList"><p class="caption">"This information is temporarily unavailable."</p></div>
                                        </section>
                                        <section class="panel">
                                            <div class="panel-head"><h2>"Upcoming competitions"</h2><a class="panel-link" href="/competitions">"Explore →"</a></div>
                                            <div id="upcomingCompetitionList"><p class="caption">"This information is temporarily unavailable."</p></div>
                                        </section>
                                        <section class="panel">
                                            <div class="panel-head"><h2>"Leaderboard"</h2><a class="panel-link" href="/competitions">"View all →"</a></div>
                                            <div id="overviewLeaderboard"><p class="caption">"This information is temporarily unavailable."</p></div>
                                        </section>
                                        <section class="panel">
                                            <div class="panel-head"><h2>"Recent competition results"</h2><a class="panel-link" href="/competitions">"View competitions →"</a></div>
                                            <div id="recentCompetitionResults"><p class="caption">"This information is temporarily unavailable."</p></div>
                                        </section>
                                    }.into_any(),
                                    Some(snap) => {
                                        let jwt_name = ssr_session_user().map(|u| display_name_of(&u)).unwrap_or_else(|| "Student".to_string());
                                        let name = snap
                                            .profile
                                            .as_ref()
                                            .and_then(|p| p.full_name.clone())
                                            .filter(|n| !n.is_empty())
                                            .unwrap_or(jwt_name);
                                        let greeting_text = format!("Good {}, {}", greeting_part(), name);
                                        let active_courses = snap
                                            .catalogue
                                            .enrollments
                                            .iter()
                                            .filter(|e| {
                                                let p = snap.catalogue.progress.get(&e.course_id);
                                                p.map(|(_, total)| *total == 0 || progress_percent(*p.unwrap()) < 100)
                                                    .unwrap_or(true)
                                            })
                                            .count();
                                        let complete_courses = snap
                                            .catalogue
                                            .enrollments
                                            .iter()
                                            .filter(|e| {
                                                snap.catalogue
                                                    .progress
                                                    .get(&e.course_id)
                                                    .map(|p| p.1 > 0 && progress_percent(*p) == 100)
                                                    .unwrap_or(false)
                                            })
                                            .count();
                                        let participated = snap.competitions.iter().filter(|c| c.is_registered).count();
                                        let earned_points: i64 = snap
                                            .attempts
                                            .iter()
                                            .map(|a| a.points_awarded.round() as i64)
                                            .sum();
                                        let mut progress_rows: Vec<(&Course, (usize, usize))> = snap
                                            .catalogue
                                            .enrollments
                                            .iter()
                                            .filter_map(|e| {
                                                let course = snap.catalogue.courses.iter().find(|c| c.id == e.course_id)?;
                                                let progress = snap.catalogue.progress.get(&e.course_id).copied()?;
                                                Some((course, progress))
                                            })
                                            .collect();
                                        progress_rows.sort_by_key(|(_, p)| progress_percent(*p));
                                        progress_rows.truncate(3);
                                        let mut upcoming: Vec<&CompetitionRow> = snap
                                            .competitions
                                            .iter()
                                            .filter(|c| c.status == "upcoming")
                                            .collect();
                                        upcoming.sort_by_key(|c| epoch_of(&c.start_at));
                                        upcoming.truncate(3);
                                        let mut board: Vec<&LeaderboardRow> = snap
                                            .leaderboard
                                            .iter()
                                            .filter(|r| r.rank <= 5 || r.is_you)
                                            .collect();
                                        board.sort_by_key(|r| r.rank);
                                        view! {
                                            <p class="overview-greeting" id="greeting">{greeting_text}</p>
                                            <section class="stat-grid" aria-label="Your stats">
                                                <article class="stat-card"><span class="stat-label">"Courses in progress"</span><strong class="stat-value" id="coursesInProgress">{indian_grouped(active_courses as i64)}</strong></article>
                                                <article class="stat-card"><span class="stat-label">"Completed courses"</span><strong class="stat-value" id="coursesCompleted">{indian_grouped(complete_courses as i64)}</strong></article>
                                                <article class="stat-card"><span class="stat-label">"Competitions participated"</span><strong class="stat-value" id="competitionsParticipated">{indian_grouped(participated as i64)}</strong></article>
                                                <article class="stat-card"><span class="stat-label">"Competition points"</span><strong class="stat-value" id="competitionPoints">{indian_grouped(earned_points)}</strong></article>
                                            </section>
                                            <section class="panel">
                                                <div class="panel-head"><h2>"Continue learning"</h2><a class="panel-link" href="/courses">"View all courses →"</a></div>
                                                <div id="courseProgressList">
                                                    {if progress_rows.is_empty() {
                                                        view! { <p class="caption">"You have no enrolled courses yet. Explore courses to get started."</p> }.into_any()
                                                    } else {
                                                        view! {
                                                            {progress_rows.iter().map(|(course, progress)| {
                                                                let percent = progress_percent(*progress);
                                                                let title = course.title.clone().unwrap_or_default();
                                                                view! {
                                                                    <div class="resume-row">
                                                                        <div class="resume-media media-python-sm" aria-hidden="true"></div>
                                                                        <div class="resume-copy">
                                                                            <h3>{title.clone()}</h3>
                                                                            <p class="caption">{format!("{} of {} lessons · {}% complete", progress.0, progress.1, percent)}</p>
                                                                            <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow=format!("{percent}") aria-label=format!("{title} progress")>
                                                                                <span class="progress-bar" style=format!("width: {percent}%;")></span>
                                                                            </div>
                                                                        </div>
                                                                        <a class="btn btn-primary btn-sm" href=format!("/courses/{}?resume=1", course_slug_of(course)) aria-label=format!("Continue learning {title}")>"Continue"</a>
                                                                    </div>
                                                                }.into_any()
                                                            }).collect::<Vec<_>>()}
                                                        }.into_any()
                                                    }}
                                                </div>
                                            </section>
                                            <section class="panel">
                                                <div class="panel-head"><h2>"Upcoming competitions"</h2><a class="panel-link" href="/competitions">"Explore →"</a></div>
                                                <div id="upcomingCompetitionList">
                                                    {if upcoming.is_empty() {
                                                        view! { <p class="caption">"There are no upcoming competitions right now."</p> }.into_any()
                                                    } else {
                                                        view! {
                                                            {upcoming.iter().map(|comp| {
                                                                view! {
                                                                    <div class="event-row">
                                                                        <div>
                                                                            <h3>{comp.title.clone()}</h3>
                                                                            <p class="caption">{format!("Starts {} · Registration closes {}", fmt_date_med(&comp.start_at), fmt_date_med(comp.registration_deadline.as_deref().unwrap_or("")))}</p>
                                                                        </div>
                                                                        <span class="status status-done">{if comp.is_registered { "Registered" } else { "Upcoming" }}</span>
                                                                    </div>
                                                                }.into_any()
                                                            }).collect::<Vec<_>>()}
                                                        }.into_any()
                                                    }}
                                                </div>
                                            </section>
                                            <section class="panel">
                                                <div class="panel-head"><h2>"Leaderboard"</h2><a class="panel-link" href="/competitions">"View all →"</a></div>
                                                <div id="overviewLeaderboard">
                                                    {if board.is_empty() {
                                                        view! { <p class="caption">"The leaderboard will appear after students complete a competition."</p> }.into_any()
                                                    } else {
                                                        view! {
                                                            {board.iter().map(|row| {
                                                                view! {
                                                                    <div class=if row.is_you { "lb-row me" } else { "lb-row" }>
                                                                        <span class="lb-rank">{row.rank.to_string()}</span>
                                                                        <span class="avatar avatar-sm" aria-hidden="true">{initials_of(row.full_name.as_deref().unwrap_or("Student"))}</span>
                                                                        <span class="lb-name">{row.full_name.clone().unwrap_or_else(|| "Student".to_string())}</span>
                                                                        <span class="lb-pts">{format!("{} pts", indian_grouped(row.total_points.round() as i64))}</span>
                                                                    </div>
                                                                }.into_any()
                                                            }).collect::<Vec<_>>()}
                                                        }.into_any()
                                                    }}
                                                </div>
                                            </section>
                                            <section class="panel">
                                                <div class="panel-head"><h2>"Recent competition results"</h2><a class="panel-link" href="/competitions">"View competitions →"</a></div>
                                                <div id="recentCompetitionResults">
                                                    {if snap.attempts.is_empty() {
                                                        view! { <p class="caption">"Your submitted competition results will appear here."</p> }.into_any()
                                                    } else {
                                                        view! {
                                                            {snap.attempts.iter().take(5).map(|attempt| {
                                                                let comp_title = snap
                                                                    .competitions
                                                                    .iter()
                                                                    .find(|c| c.id == attempt.competition_id)
                                                                    .map(|c| c.title.clone())
                                                                    .unwrap_or_else(|| "Competition".to_string());
                                                                view! {
                                                                    <div class="event-row">
                                                                        <div>
                                                                            <h3>{comp_title}</h3>
                                                                            <p class="caption">{format!("Submitted {} · {} of {} correct", fmt_date_med(&attempt.submitted_at), attempt.correct_answers, attempt.total_questions)}</p>
                                                                        </div>
                                                                        <span class="status status-done-soft">{format!("{} pts", indian_grouped(attempt.points_awarded.round() as i64))}</span>
                                                                    </div>
                                                                }.into_any()
                                                            }).collect::<Vec<_>>()}
                                                        }.into_any()
                                                    }}
                                                </div>
                                            </section>
                                        }.into_any()
                                    }
                                }
                            })
                        }}
                    </Suspense>
                </main>
            </div>
        </div>
        <p class="toast" data-glass="panel" id="toast" role="status" aria-live="polite"></p>
        
        
    }
}

// ---- Lesson viewer data + markdown renderer (Rust) ----
#[derive(Clone, Debug, Default)]
#[derive(serde::Deserialize, serde::Serialize)]
pub struct LessonData {
    pub id: String,
    pub title: String,
    pub content: String,
    pub sort_order: i64,
    pub is_published: bool,
}

#[derive(Clone, Debug, Default)]
#[derive(serde::Deserialize, serde::Serialize)]
pub struct ModuleData {
    pub id: String,
    pub title: String,
    pub description: Option<String>,
    pub sort_order: i64,
    pub lessons: Vec<LessonData>,
}

#[derive(Clone, Debug, Default, serde::Deserialize, serde::Serialize)]
pub struct CourseDetail {
    pub modules: Vec<ModuleData>,
    pub completed_ids: std::collections::HashSet<String>,
}

#[cfg(feature = "ssr")]
pub async fn load_course_detail(token: &str, sub: &str, course_id: &str) -> CourseDetail {
    // Module/content payload is the heavy query and only changes via admin
    // POSTs, which clear all user caches in the middleware. Completed
    // progress below stays uncached so the bar updates immediately.
    let modules_kind = format!("course_modules:{course_id}");
    let modules: Vec<ModuleData> = match user_cache_get_ttl(&modules_kind, sub, 300) {
        Some(modules) => modules,
        None => {
            let mut modules: Vec<ModuleData> = sb_get(
                token,
                &format!(
                    "/rest/v1/course_modules?select=id,title,description,sort_order,lessons(id,title,content,sort_order,is_published)&course_id=eq.{course_id}&order=sort_order.asc"
                ),
            )
            .await
            .unwrap_or_default();
            for module in &mut modules {
                module.lessons.retain(|l| l.is_published);
                module.lessons.sort_by_key(|l| l.sort_order);
            }
            if !modules.is_empty() {
                user_cache_put(&modules_kind, sub, modules.clone());
            }
            modules
        }
    };
    let lesson_ids: Vec<String> = modules
        .iter()
        .flat_map(|m| m.lessons.iter().map(|l| l.id.clone()))
        .collect();
    let mut completed_ids = std::collections::HashSet::new();
    if !lesson_ids.is_empty() {
        let rows: Vec<ProgressRow> = sb_get(
            token,
            &format!(
                "/rest/v1/lesson_progress?select=lesson_id&student_id=eq.{sub}&lesson_id=in.({})",
                lesson_ids.join(",")
            ),
        )
        .await
        .unwrap_or_default();
        for row in rows {
            completed_ids.insert(row.lesson_id);
        }
    }
    CourseDetail { modules, completed_ids }
}

#[cfg(not(feature = "ssr"))]
pub async fn load_course_detail(_token: &str, _sub: &str, _course_id: &str) -> CourseDetail {
    CourseDetail::default()
}

pub const PYTHON_COURSE_SLUG: &str = "python-programming-basic";
pub const PROJECT_LESSON_SORT_ORDER: i64 = 10;

pub fn is_python_project_lesson(
    course_slug: Option<&str>,
    module_sort_order: i64,
    lesson_sort_order: i64,
    lesson_content: &str,
) -> bool {
    course_slug == Some(PYTHON_COURSE_SLUG)
        && module_sort_order == 1
        && lesson_sort_order == PROJECT_LESSON_SORT_ORDER
        && lesson_content.contains("# Final Project -- Personal Introduction Generator")
}

pub fn strip_embedded_python_project(content: &str) -> String {
    let heading = "# Final Project -- Personal Introduction Generator";
    let Some(start) = content.find(heading) else {
        return content.to_string();
    };
    let after_heading = &content[start + heading.len()..];
    let revision_marker = "# Module 1 -- Final Revision";
    let revision = match after_heading.find(revision_marker) {
        Some(pos) => &after_heading[pos..],
        None => "",
    };
    let before = content[..start].trim_end();
    [before, revision].iter().filter(|s| !s.is_empty()).map(|s| *s).collect::<Vec<_>>().join("\n\n")
}

fn md_heading(line: &str) -> Option<(usize, String)> {
    let level = line.chars().take_while(|c| *c == '#').count();
    if level == 0 || level > 6 {
        return None;
    }
    let rest = &line[level..];
    if !rest.starts_with(|c: char| c.is_whitespace()) {
        return None;
    }
    let mut text = rest.trim();
    while let Some(stripped) = text.strip_suffix('#') {
        text = stripped.trim_end();
    }
    if text.is_empty() {
        None
    } else {
        Some((level, text.to_string()))
    }
}

fn is_full_rule(line: &str) -> bool {
    let t = line.trim();
    t.len() >= 3 && t.chars().all(|c| c == '-')
}

fn pipe_cells(line: &str) -> Vec<String> {
    let mut cells: Vec<String> = Vec::new();
    let mut current = String::new();
    let mut escaped = false;
    for ch in line.trim().chars() {
        if ch == '|' && !escaped {
            cells.push(current.trim().to_string());
            current = String::new();
        } else if ch == '\\' && !escaped {
            escaped = true;
            current.push(ch);
        } else {
            current.push(ch);
            escaped = false;
        }
    }
    cells.push(current.trim().to_string());
    if cells.first().map(|c| c.is_empty()).unwrap_or(false) {
        cells.remove(0);
    }
    if cells.last().map(|c| c.is_empty()).unwrap_or(false) {
        cells.pop();
    }
    cells.iter().map(|c| c.replace("\\|", "|")).collect()
}

fn is_pipe_separator(line: &str) -> bool {
    let cells = pipe_cells(line);
    !cells.is_empty()
        && cells.iter().all(|cell| {
            let t = cell.trim().trim_matches(':');
            t.len() >= 3 && t.chars().all(|c| c == '-')
        })
}

fn column_spans(line: &str) -> Option<Vec<(usize, usize)>> {
    let bytes = line.as_bytes();
    let mut spans = Vec::new();
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'-' {
            let start = i;
            while i < bytes.len() && bytes[i] == b'-' {
                i += 1;
            }
            if i - start >= 3 {
                spans.push((start, i));
            }
        } else {
            i += 1;
        }
    }
    if spans.len() >= 2 {
        Some(spans)
    } else {
        None
    }
}

fn table_cells(line: &str, columns: &[(usize, usize)]) -> Vec<String> {
    columns
        .iter()
        .map(|(start, end)| line.get(*start..*end).unwrap_or("").trim().to_string())
        .collect()
}

fn safe_href(href: &str) -> Option<String> {
    let h = href.trim();
    if h.starts_with('#') {
        return Some(h.to_string());
    }
    if let Some(rest) = h.strip_prefix("https://") {
        if !rest.is_empty() && rest.chars().next().map(|c| c.is_ascii_alphanumeric()).unwrap_or(false) {
            return Some(h.to_string());
        }
        return None;
    }
    if h.contains("://") {
        return None;
    }
    if let Some(pos) = h.find(':') {
        let scheme = &h[..pos];
        let valid_scheme = !scheme.is_empty()
            && scheme.chars().next().map(|c| c.is_ascii_alphabetic()).unwrap_or(false)
            && scheme.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '+' | '-' | '.'));
        if valid_scheme {
            return None;
        }
    }
    Some(h.to_string())
}

fn render_inline(text: &str) -> Vec<AnyView> {
    let chars: Vec<char> = text.chars().collect();
    let mut out: Vec<AnyView> = Vec::new();
    let mut buf = String::new();
    let mut i = 0usize;
    let find_from = |from: usize, pat: &str| -> Option<usize> {
        let pat_chars: Vec<char> = pat.chars().collect();
        if pat_chars.is_empty() || from > chars.len().saturating_sub(pat_chars.len()) {
            return None;
        }
        (from..=chars.len() - pat_chars.len()).find(|&s| chars[s..s + pat_chars.len()] == pat_chars[..])
    };
    while i < chars.len() {
        let rest: String = chars[i..].iter().collect();
        if chars[i] == '`' {
            if let Some(end) = find_from(i + 1, "`") {
                if !buf.is_empty() { out.push(std::mem::take(&mut buf).into_any()); }
                let inner: String = chars[i + 1..end].iter().collect();
                out.push(view! { <code>{inner}</code> }.into_any());
                i = end + 1;
                continue;
            }
        } else if rest.starts_with("**") {
            if let Some(end) = find_from(i + 2, "**") {
                if !buf.is_empty() { out.push(std::mem::take(&mut buf).into_any()); }
                let inner: String = chars[i + 2..end].iter().collect();
                out.push(view! { <strong>{inner}</strong> }.into_any());
                i = end + 2;
                continue;
            }
        } else if chars[i] == '*' {
            if let Some(end) = find_from(i + 1, "*") {
                if !buf.is_empty() { out.push(std::mem::take(&mut buf).into_any()); }
                let inner: String = chars[i + 1..end].iter().collect();
                out.push(view! { <em>{inner}</em> }.into_any());
                i = end + 1;
                continue;
            }
        } else if chars[i] == '[' {
            if let Some(mid) = find_from(i + 1, "](") {
                if let Some(close) = find_from(mid + 2, ")") {
                    let label: String = chars[i + 1..mid].iter().collect();
                    let href_raw: String = chars[mid + 2..close].iter().collect();
                    if !buf.is_empty() { out.push(std::mem::take(&mut buf).into_any()); }
                    match safe_href(&href_raw) {
                        Some(href) => {
                            let target = if href.starts_with("https://") { "_blank" } else { "_self" };
                            out.push(view! { <a href=href target=target rel="noopener noreferrer">{label}</a> }.into_any())
                        }
                        None => {
                            let token: String = chars[i..close + 1].iter().collect();
                            out.push(token.into_any());
                        }
                    }
                    i = close + 1;
                    continue;
                }
            }
        } else if rest.starts_with("http://") || rest.starts_with("https://") {
            let mut end = i;
            while end < chars.len() && !chars[end].is_whitespace() && chars[end] != ')' {
                end += 1;
            }
            let token: String = chars[i..end].iter().collect();
            let href_trimmed = token.trim_end_matches(|c| matches!(c, '.' | ',' | ';' | ':' | '!' | '?')).to_string();
            if !buf.is_empty() { out.push(std::mem::take(&mut buf).into_any()); }
            match safe_href(&href_trimmed) {
                Some(href) => out.push(view! { <a href=href target="_blank" rel="noopener noreferrer">{token.clone()}</a> }.into_any()),
                None => out.push(token.into_any()),
            }
            i = end;
            continue;
        }
        buf.push(chars[i]);
        i += 1;
    }
    if !buf.is_empty() {
        out.push(buf.into_any());
    }
    out
}

const PY_KEYWORDS: &[&str] = &["and", "as", "assert", "async", "await", "break", "class", "continue", "def", "del", "elif", "else", "except", "False", "finally", "for", "from", "global", "if", "import", "in", "is", "lambda", "nonlocal", "not", "or", "pass", "raise", "return", "True", "try", "while", "with", "yield", "None"];
const PY_BUILTINS: &[&str] = &["abs", "bool", "dict", "float", "input", "int", "len", "list", "max", "min", "open", "print", "range", "set", "str", "sum", "tuple", "type"];

fn python_tokens(source: &str) -> Vec<(String, Option<&'static str>)> {
    let chars: Vec<char> = source.chars().collect();
    let mut out: Vec<(String, Option<&'static str>)> = Vec::new();
    let mut buf = String::new();
    let mut i = 0usize;
    while i < chars.len() {
        let c = chars[i];
        if c == '#' {
            if !buf.is_empty() { out.push((std::mem::take(&mut buf), None)); }
            let start = i;
            while i < chars.len() && chars[i] != '\n' {
                i += 1;
            }
            out.push((chars[start..i].iter().collect(), Some("lesson-token-comment")));
        } else if c == '"' || c == '\'' {
            if !buf.is_empty() { out.push((std::mem::take(&mut buf), None)); }
            let start = i;
            if i + 2 < chars.len() && chars[i + 1] == c && chars[i + 2] == c {
                i += 3;
                while i + 2 < chars.len() && !(chars[i] == c && chars[i + 1] == c && chars[i + 2] == c) {
                    i += 1;
                }
                i = (i + 3).min(chars.len());
            } else {
                i += 1;
                while i < chars.len() && chars[i] != c && chars[i] != '\n' {
                    if chars[i] == '\\' {
                        i += 1;
                    }
                    if i < chars.len() {
                        i += 1;
                    }
                }
                if i < chars.len() && chars[i] == c {
                    i += 1;
                }
            }
            out.push((chars[start..i.min(chars.len())].iter().collect(), Some("lesson-token-string")));
        } else if c.is_ascii_digit() {
            if !buf.is_empty() { out.push((std::mem::take(&mut buf), None)); }
            let start = i;
            while i < chars.len() && chars[i].is_ascii_digit() {
                i += 1;
            }
            if i < chars.len() && chars[i] == '.' && i + 1 < chars.len() && chars[i + 1].is_ascii_digit() {
                i += 1;
                while i < chars.len() && chars[i].is_ascii_digit() {
                    i += 1;
                }
            }
            out.push((chars[start..i].iter().collect(), Some("lesson-token-number")));
        } else if c.is_alphabetic() || c == '_' {
            let start = i;
            while i < chars.len() && (chars[i].is_alphanumeric() || chars[i] == '_') {
                i += 1;
            }
            let word: String = chars[start..i].iter().collect();
            if PY_KEYWORDS.contains(&word.as_str()) {
                if !buf.is_empty() { out.push((std::mem::take(&mut buf), None)); }
                out.push((word, Some("lesson-token-keyword")));
            } else if PY_BUILTINS.contains(&word.as_str()) {
                if !buf.is_empty() { out.push((std::mem::take(&mut buf), None)); }
                out.push((word, Some("lesson-token-builtin")));
            } else {
                buf.push_str(&word);
            }
        } else {
            let two: String = chars[i..(i + 2).min(chars.len())].iter().collect();
            const OPS2: [&str; 12] = ["==", "!=", "<=", ">=", "->", ":=", "+=", "-=", "*=", "/=", "**", "//"];
            if OPS2.contains(&two.as_str()) {
                if !buf.is_empty() { out.push((std::mem::take(&mut buf), None)); }
                out.push((two, Some("lesson-token-operator")));
                i += 2;
            } else if "+-*\\/%=<>".contains(c) {
                if !buf.is_empty() { out.push((std::mem::take(&mut buf), None)); }
                out.push((c.to_string(), Some("lesson-token-operator")));
                i += 1;
            } else {
                buf.push(c);
                i += 1;
            }
        }
    }
    if !buf.is_empty() {
        out.push((buf, None));
    }
    out
}

fn highlight_python(source: &str) -> Vec<AnyView> {
    python_tokens(source)
        .iter()
        .map(|(text, class)| match class {
            Some(cls) => view! { <span class=*cls>{text.clone()}</span> }.into_any(),
            None => text.clone().into_any(),
        })
        .collect()
}

fn html_escape(text: &str) -> String {
    text.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;")
}

fn highlight_python_html(source: &str) -> String {
    python_tokens(source)
        .iter()
        .map(|(text, class)| match class {
            Some(cls) => format!("<span class=\"{}\">{}</span>", cls, html_escape(text)),
            None => html_escape(text),
        })
        .collect::<Vec<_>>()
        .join("")
}

fn md_code_block(source: &str, language: &str, copy_counter: &mut usize) -> AnyView {
    let lang_lower = language.to_lowercase();
    if matches!(lang_lower.as_str(), "text" | "output" | "console") {
        return view! {
            <div class="lesson-output">
                <span class="lesson-output-label">"Expected output"</span>
                <pre><code>{source.to_string()}</code></pre>
            </div>
        }.into_any();
    }
    *copy_counter += 1;
    let label = format!("Copy code, example {copy_counter}");
    let code_class = format!("language-{}", lang_lower);
    if lang_lower == "python" || lang_lower == "py" {
        view! {
            <div class="lesson-code-block">
                <div class="lesson-code-toolbar">
                    <span class="lesson-code-language">{if language.is_empty() { "Code".to_string() } else { language.to_string() }}</span>
                    <button class="lesson-copy-button" type="button" aria-label=label>"Copy code"</button>
                    <span class="lesson-copy-status" role="status" aria-live="polite"></span>
                </div>
                <pre><code class=code_class>{highlight_python(source)}</code></pre>
            </div>
        }.into_any()
    } else {
        view! {
            <div class="lesson-code-block">
                <div class="lesson-code-toolbar">
                    <span class="lesson-code-language">{if language.is_empty() { "Code".to_string() } else { language.to_string() }}</span>
                    <button class="lesson-copy-button" type="button" aria-label=label>"Copy code"</button>
                    <span class="lesson-copy-status" role="status" aria-live="polite"></span>
                </div>
                <pre><code class=code_class>{source.to_string()}</code></pre>
            </div>
        }.into_any()
    }
}

fn md_table(headers: &[String], rows: &[Vec<String>]) -> AnyView {
    view! {
        <table>
            <thead>
                <tr>
                    {headers.iter().map(|h| view! { <th scope="col">{render_inline(h)}</th> }.into_any()).collect::<Vec<_>>()}
                </tr>
            </thead>
            <tbody>
                {rows.iter().map(|row| {
                    view! {
                        <tr>
                            {row.iter().map(|cell| view! { <td>{render_inline(cell)}</td> }.into_any()).collect::<Vec<_>>()}
                        </tr>
                    }.into_any()
                }).collect::<Vec<_>>()}
            </tbody>
        </table>
    }.into_any()
}

fn flush_md_paragraph(para: &mut Vec<String>, out: &mut Vec<AnyView>) {
    if para.is_empty() {
        return;
    }
    let text = para.join(" ").trim().to_string();
    para.clear();
    let lower = text.to_lowercase();
    let hint_rest = lower.strip_prefix("**hint:**").map(|_| 10).or_else(|| lower.strip_prefix("**hints:**").map(|_| 11));
    if let Some(prefix_len) = hint_rest {
        let summary_text = if lower.starts_with("**hints:") { "Hints" } else { "Hint" };
        let body_text = text[prefix_len..].trim_start().to_string();
        out.push(view! {
            <details class="lesson-disclosure">
                <summary>{summary_text}</summary>
                <div class="lesson-disclosure-content">
                    <p>{render_inline(&body_text)}</p>
                </div>
            </details>
        }.into_any());
        return;
    }
    out.push(view! { <p>{render_inline(&text)}</p> }.into_any());
}

fn parse_list_item(line: &str) -> Option<(bool, Option<i64>, String)> {
    let t = line.trim_start();
    if let Some(rest) = t.strip_prefix("- ").or_else(|| t.strip_prefix("* ")).or_else(|| t.strip_prefix("+ ")) {
        return Some((false, None, rest.to_string()));
    }
    let digits: String = t.chars().take_while(|c| c.is_ascii_digit()).collect();
    if !digits.is_empty() {
        if let Some(rest) = t[digits.len()..].strip_prefix('.') {
            if rest.starts_with(|c: char| c.is_whitespace()) {
                return Some((true, digits.parse::<i64>().ok(), rest.trim_start().to_string()));
            }
        }
    }
    None
}

fn render_md_blocks(lines: &[String], mut index: usize, stop_level: usize, copy_counter: &mut usize) -> (Vec<AnyView>, usize) {
    let mut out: Vec<AnyView> = Vec::new();
    let mut para: Vec<String> = Vec::new();
    while index < lines.len() {
        let line = &lines[index];
        let heading = md_heading(line);
        if stop_level > 0 {
            if let Some((lvl, _)) = &heading {
                if *lvl <= stop_level {
                    break;
                }
            }
        }
        if line.trim().is_empty() {
            flush_md_paragraph(&mut para, &mut out);
            index += 1;
            continue;
        }
        if is_full_rule(line) && index + 2 < lines.len() && column_spans(&lines[index + 2]).is_some() {
            flush_md_paragraph(&mut para, &mut out);
            index += 1;
            continue;
        }
        if line.contains('|') && index + 1 < lines.len() && is_pipe_separator(&lines[index + 1]) {
            flush_md_paragraph(&mut para, &mut out);
            let headers = pipe_cells(line);
            let mut rows: Vec<Vec<String>> = Vec::new();
            index += 2;
            while index < lines.len() && !lines[index].trim().is_empty() && lines[index].contains('|') {
                rows.push(pipe_cells(&lines[index]));
                index += 1;
            }
            out.push(md_table(&headers, &rows));
            continue;
        }
        if !is_full_rule(line) && index + 1 < lines.len() {
            if let Some(columns) = column_spans(&lines[index + 1]) {
                flush_md_paragraph(&mut para, &mut out);
                let headers = table_cells(line, &columns);
                let mut rows: Vec<Vec<String>> = Vec::new();
                index += 2;
                while index < lines.len()
                    && !lines[index].trim().is_empty()
                    && !is_full_rule(&lines[index])
                    && md_heading(&lines[index]).is_none()
                {
                    let mut cells = table_cells(&lines[index], &columns);
                    if cells.first().map(|c| c.is_empty()).unwrap_or(false) && !rows.is_empty() {
                        let last = rows.len() - 1;
                        for (ci, cell) in cells.iter().enumerate() {
                            if !cell.is_empty() && ci < rows[last].len() {
                                rows[last][ci] = format!("{} {}", rows[last][ci], cell).trim().to_string();
                            }
                        }
                    } else {
                        rows.push(std::mem::take(&mut cells));
                    }
                    index += 1;
                }
                if index < lines.len() && is_full_rule(&lines[index]) {
                    index += 1;
                }
                out.push(md_table(&headers, &rows));
                continue;
            }
        }
        let trimmed = line.trim();
        if trimmed.starts_with("```") {
            let lang_part = trimmed[3..].trim();
            if lang_part.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '_' | '-' | '+')) {
                flush_md_paragraph(&mut para, &mut out);
                let language = lang_part.to_string();
                let mut code_lines: Vec<String> = Vec::new();
                index += 1;
                while index < lines.len() && lines[index].trim() != "```" {
                    code_lines.push(lines[index].clone());
                    index += 1;
                }
                if index < lines.len() {
                    index += 1;
                }
                out.push(md_code_block(&code_lines.join("\n"), &language, copy_counter));
                continue;
            }
        }
        if let Some((lvl, text)) = heading {
            flush_md_paragraph(&mut para, &mut out);
            let lower = text.to_lowercase();
            if lower == "hint" || lower == "hints" || lower == "solutions" {
                let (inner, next) = render_md_blocks(lines, index + 1, lvl, copy_counter);
                out.push(view! {
                    <details class="lesson-disclosure">
                        <summary>{text.clone()}</summary>
                        <div class="lesson-disclosure-content">{inner}</div>
                    </details>
                }.into_any());
                index = next;
                continue;
            }
            let view_el: AnyView = match (lvl + 1).min(6) {
                1 => view! { <h1>{render_inline(&text)}</h1> }.into_any(),
                2 => view! { <h2>{render_inline(&text)}</h2> }.into_any(),
                3 => view! { <h3>{render_inline(&text)}</h3> }.into_any(),
                4 => view! { <h4>{render_inline(&text)}</h4> }.into_any(),
                5 => view! { <h5>{render_inline(&text)}</h5> }.into_any(),
                _ => view! { <h6>{render_inline(&text)}</h6> }.into_any(),
            };
            out.push(view_el);
            index += 1;
            continue;
        }
        if let Some((ordered, first_num, _)) = parse_list_item(line) {
            flush_md_paragraph(&mut para, &mut out);
            let mut items: Vec<String> = Vec::new();
            while index < lines.len() {
                match parse_list_item(&lines[index]) {
                    Some((ord, _, item_text)) if ord == ordered => {
                        items.push(item_text);
                        index += 1;
                    }
                    _ => break,
                }
            }
            if ordered {
                let start_num = first_num.unwrap_or(1);
                out.push(view! {
                    <ol start=start_num>
                        {items.iter().map(|item| view! { <li>{render_inline(item)}</li> }.into_any()).collect::<Vec<_>>()}
                    </ol>
                }.into_any());
            } else {
                out.push(view! {
                    <ul>
                        {items.iter().map(|item| view! { <li>{render_inline(item)}</li> }.into_any()).collect::<Vec<_>>()}
                    </ul>
                }.into_any());
            }
            continue;
        }
        if line.trim_start().starts_with('>') {
            flush_md_paragraph(&mut para, &mut out);
            let mut quote_lines: Vec<String> = Vec::new();
            while index < lines.len() && lines[index].trim_start().starts_with('>') {
                let q = lines[index].trim_start().strip_prefix('>').unwrap_or("");
                let q = q.strip_prefix(' ').unwrap_or(q);
                quote_lines.push(q.trim().to_string());
                index += 1;
            }
            let quote_text = quote_lines.join(" ");
            let callout_prefixes = ["Important", "Remember", "Tip", "Warning", "Try it yourself"];
            let mut matched: Option<(String, String)> = None;
            for prefix in callout_prefixes {
                if quote_text.len() >= prefix.len()
                    && quote_text[..prefix.len()].eq_ignore_ascii_case(prefix)
                {
                    if let Some(after) = quote_text[prefix.len()..].strip_prefix(':') {
                        matched = Some((quote_text[..prefix.len()].to_string(), after.trim_start().to_string()));
                        break;
                    }
                }
            }
            match matched {
                Some((label, rest)) => {
                    out.push(view! {
                        <aside class="lesson-callout" role="note">
                            <p><span class="lesson-callout-label">{label}</span>{format!(": {rest}")}</p>
                        </aside>
                    }.into_any());
                }
                None => {
                    out.push(view! {
                        <blockquote><p>{render_inline(&quote_text)}</p></blockquote>
                    }.into_any());
                }
            }
            continue;
        }
        let t = line.trim();
        if t.len() >= 3
            && (t.chars().all(|c| c == '-') || t.chars().all(|c| c == '_') || t.chars().all(|c| c == '*'))
        {
            flush_md_paragraph(&mut para, &mut out);
            out.push(view! { <hr /> }.into_any());
            index += 1;
            continue;
        }
        para.push(line.trim().to_string());
        index += 1;
    }
    flush_md_paragraph(&mut para, &mut out);
    (out, index)
}

fn render_lesson_markdown(content: &str) -> Vec<AnyView> {
    let normalized = content.replace("\r\n", "\n").replace('\r', "\n");
    let lines: Vec<String> = normalized.split('\n').map(|s| s.to_string()).collect();
    let mut counter = 0usize;
    render_md_blocks(&lines, 0, 0, &mut counter).0
}

// ---- Python practices + project (Rust ports of python-learning.mjs) ----
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum PracticeKind {
    Choice,
    Text,
    Code,
}

#[derive(Clone, Copy, Debug)]
pub struct PracticeOption {
    pub value: &'static str,
    pub label: &'static str,
    pub feedback: &'static str,
}

#[derive(Clone, Copy, Debug)]
pub struct Practice {
    pub id: &'static str,
    pub lesson_order: u32,
    pub title: &'static str,
    pub kind: PracticeKind,
    pub prompt: &'static str,
    pub options: &'static [PracticeOption],
    pub answer: &'static str,
    pub accepted: &'static [&'static str],
    pub hint: &'static str,
    pub explanation: &'static str,
    pub starter_code: &'static str,
    pub failure: &'static str,
    pub expected_output: &'static str,
    pub min_print_calls: usize,
    pub min_comments: usize,
    pub min_output_lines: usize,
    pub source_requires: &'static [&'static str],
}

pub fn python_practice_by_id(id: &str) -> Option<Practice> {
    (1..=10).filter_map(python_practice).find(|p| p.id == id)
}

pub fn python_practice(lesson_order: u32) -> Option<Practice> {
    let practice = match lesson_order {
1 => Practice { id: "l1-review", lesson_order: 1, title: "Lesson review", kind: PracticeKind::Choice, prompt: "Which statement best explains the relationship between an algorithm and a program?", options: &[PracticeOption { value: "same", label: "They are the same thing with different names.", feedback: "They are related, but not identical. An algorithm is the plan; a program is an implementation in a language." }, PracticeOption { value: "plan", label: "An algorithm is the plan; a program expresses that plan in a form a computer can execute.", feedback: "Exactly. The plan is language-independent; the program uses a language." }, PracticeOption { value: "program-first", label: "A program always comes first, and an algorithm is created only after it runs.", feedback: "That reverses the useful order. Planning first usually produces clearer code." }, PracticeOption { value: "after-debug", label: "An algorithm is written only after the program has been debugged and finished.", feedback: "The plan comes before coding. Debugging later checks the program against that plan." }], answer: "plan", accepted: &[], hint: "Think about the order: first the plan, then the instructions written in a programming language to carry it out.", explanation: "Algorithms describe the logic. Programs turn that logic into executable instructions and add the details the machine needs.", starter_code: "", failure: "", expected_output: "", min_print_calls: 0, min_comments: 0, min_output_lines: 0, source_requires: &[] },
        2 => Practice { id: "l2-independent", lesson_order: 2, title: "Independent practice: one call, two values", kind: PracticeKind::Code, prompt: "Write one print() statement that displays exactly: Course: Python Basics\nUse two values in the call: the label \"Course:\" and the text \"Python Basics\".", options: &[], answer: "", accepted: &[], hint: "Write one print() statement.", explanation: "One print() call displays both values. Between two values print() uses a single space by default, giving Course: Python Basics.", starter_code: "# Display the course label and value\n", failure: "The console should contain exactly one line: Course: Python Basics. Use two values in one print() call.", expected_output: "Course: Python Basics", min_print_calls: 1, min_comments: 0, min_output_lines: 0, source_requires: &[] },
        3 => Practice { id: "l3-review", lesson_order: 3, title: "Lesson review", kind: PracticeKind::Choice, prompt: "Which pairing is most accurate?", options: &[PracticeOption { value: "web-backend", label: "Python for a web backend; JavaScript for browser interaction", feedback: "Correct. This separates server-side work from client-side work." }, PracticeOption { value: "python-browser", label: "Python for every browser animation; no other language needed", feedback: "Browser animation is normally client-side work handled by browser technologies." }, PracticeOption { value: "ai-only", label: "Python only for AI; data analysis uses a different language", feedback: "Python is widely used for data analysis as well as AI." }, PracticeOption { value: "games", label: "Python for every browser animation; no server work is needed", feedback: "Animations run in the browser, but accounts and stored data still need server-side work. Python commonly handles that layer." }], answer: "web-backend", accepted: &[], hint: "Separate the work that runs on the server from the work that runs in the browser.", explanation: "Different layers use different tools. Python is often the backend and data language; the browser still needs client-side technology.", starter_code: "", failure: "", expected_output: "", min_print_calls: 0, min_comments: 0, min_output_lines: 0, source_requires: &[] },
        4 => Practice { id: "l4-review", lesson_order: 4, title: "Lesson review", kind: PracticeKind::Choice, prompt: "Which statement is the most accurate comparison?", options: &[PracticeOption { value: "tradeoffs", label: "Languages make different trade-offs; the best choice depends on the task, constraints, and ecosystem.", feedback: "Correct. Requirements come before preference." }, PracticeOption { value: "python-always", label: "Python is always the fastest and best choice.", feedback: "Python is readable and productive, but it is not always the fastest or best fit." }, PracticeOption { value: "same", label: "All languages have identical syntax, so only the name changes.", feedback: "Syntax, types, runtimes, and ecosystems differ substantially." }, PracticeOption { value: "newest", label: "The newest language is always the best choice for every new project.", feedback: "Recency is not a requirement. Ecosystems, platform fit, team skills, and constraints decide the choice." }], answer: "tradeoffs", accepted: &[], hint: "Look for the option that avoids saying one language is best at everything.", explanation: "A fair comparison names strengths and costs and connects them to the problem being solved.", starter_code: "", failure: "", expected_output: "", min_print_calls: 0, min_comments: 0, min_output_lines: 0, source_requires: &[] },
        5 => Practice { id: "l5-guided-version", lesson_order: 5, title: "Guided activity: verify Python", kind: PracticeKind::Text, prompt: "Type one command that checks the installed Python version on your system. Use the Windows, macOS, or Linux form shown in the lesson.", options: &[], answer: "", accepted: &["python --version", "py --version", "python3 --version"], hint: "Start with python or py.", explanation: "Both commands ask a Python launcher to report its version. On macOS and Linux, python3 --version is the usual form.", starter_code: "", failure: "Use a version flag with the Python command, for example python --version. The exact command matters, not the version number.", expected_output: "", min_print_calls: 0, min_comments: 0, min_output_lines: 0, source_requires: &[] },
        6 => Practice { id: "l6-guided-extension", lesson_order: 6, title: "Guided activity: name the extension", kind: PracticeKind::Text, prompt: "Which VS Code extension provides Python language support, running, debugging, and interpreter selection?", options: &[], answer: "", accepted: &["python", "python extension", "microsoft python", "python by microsoft"], hint: "It has the same name as the language.", explanation: "The official Python extension adds language support and connects VS Code to an interpreter. Install it from the Extensions view.", starter_code: "", failure: "Name the extension that is simply called Python. It is published by Microsoft and is separate from the Python interpreter.", expected_output: "", min_print_calls: 0, min_comments: 0, min_output_lines: 0, source_requires: &[] },
        7 => Practice { id: "l7-independent", lesson_order: 7, title: "Independent practice: a three-line introduction", kind: PracticeKind::Code, prompt: "Write a program that prints three lines: your name, your course, and one thing you want to build with Python. Use a separate print() statement for each line.", options: &[], answer: "", accepted: &[], hint: "Write three print() statements.", explanation: "Separate print() calls keep each detail on its own line. Labels make the output easier to read.", starter_code: "# Print your introduction\n", failure: "The program should print three non-empty lines: a name, a course, and something you want to build.", expected_output: "", min_print_calls: 3, min_comments: 0, min_output_lines: 3, source_requires: &[] },
        8 => Practice { id: "l8-independent", lesson_order: 8, title: "Independent practice: a mini profile", kind: PracticeKind::Code, prompt: "Write a program that produces exactly these two lines:\nName: Asha\nLanguages: Python, Java, C\nPrint the name line first. Then print the label \"Languages:\" with end=\" \" (a space, no newline), and print the three language values with sep=\", \" so the label and the language list share one line.", options: &[], answer: "", accepted: &[], hint: "Print the name line first, then the label with end=\" \", then the languages with sep=\", \".", explanation: "The label call ends with a space instead of a newline, so the language call continues on the same line and uses a comma-space separator.", starter_code: "# Build the profile output\n# Line 1: the name\n# Line 2: the label with end, then the languages with sep\n", failure: "The console should contain exactly two lines: Name: Asha and Languages: Python, Java, C.", expected_output: "Name: Asha\nLanguages: Python, Java, C", min_print_calls: 0, min_comments: 0, min_output_lines: 0, source_requires: &["end=\" \"", "sep=\", \""] },
        9 => Practice { id: "l9-independent", lesson_order: 9, title: "Independent practice: document a profile", kind: PracticeKind::Code, prompt: "Write a program with at least two useful comments and three printed lines: a heading, a name line, and a goal line. The output must be exactly:\nMY PROFILE\nName: Ravi\nGoal: Learn Python", options: &[], answer: "", accepted: &[], hint: "Comment the profile section and the goal section separately.", explanation: "Comments explain the source without changing the output. Separate print() calls produce the three visible lines.", starter_code: "", failure: "The console should contain MY PROFILE, Name: Ravi, and Goal: Learn Python. The source needs at least two meaningful comments written by you.", expected_output: "MY PROFILE\nName: Ravi\nGoal: Learn Python", min_print_calls: 3, min_comments: 2, min_output_lines: 0, source_requires: &[] },
        10 => Practice { id: "l10-guided", lesson_order: 10, title: "Guided coding: use an indented block", kind: PracticeKind::Code, prompt: "Write a program that assigns 80 to a variable named score, then uses an if statement to print exactly Pass when score is at least 50.", options: &[], answer: "", accepted: &[], hint: "The first line creates the variable: score = 80.", explanation: "The assignment stores 80 in score. The if condition is true, so Python executes the indented print() statement and displays Pass.", starter_code: "# Assign a score, then print Pass when it is at least 50\n", failure: "The program should print exactly Pass. Check the variable name, the comparison, the colon, and the indentation.", expected_output: "Pass", min_print_calls: 0, min_comments: 0, min_output_lines: 0, source_requires: &["score=80", "if score >= 50:"] },
        _ => return None,
    };
    Some(practice)
}

fn count_print_calls(source: &str) -> usize {
    let chars: Vec<char> = source.chars().collect();
    let mut count = 0;
    let mut i = 0;
    while i + 5 <= chars.len() {
        if chars[i..i + 5] == ['p', 'r', 'i', 'n', 't']
            && (i == 0 || !(chars[i - 1].is_alphanumeric() || chars[i - 1] == '_'))
        {
            let mut j = i + 5;
            while j < chars.len() && chars[j].is_whitespace() {
                j += 1;
            }
            if j < chars.len() && chars[j] == '(' {
                count += 1;
                i = j + 1;
                continue;
            }
            i = j.max(i + 1);
        } else {
            i += 1;
        }
    }
    count
}

fn normalize_source_code(source: &str) -> String {
    source
        .chars()
        .filter(|c| !c.is_whitespace())
        .map(|c| if c == '\'' { '"' } else { c })
        .collect()
}

pub fn validate_practice(
    practice: &Practice,
    answer: &str,
    source: &str,
    output: &str,
    error: &str,
) -> (bool, String) {
    match practice.kind {
        PracticeKind::Choice => {
            if answer == practice.answer {
                (true, practice.explanation.to_string())
            } else {
                let feedback = practice
                    .options
                    .iter()
                    .find(|o| o.value == answer)
                    .map(|o| o.feedback)
                    .filter(|f| !f.is_empty());
                (
                    false,
                    feedback
                        .map(|f| f.to_string())
                        .unwrap_or_else(|| "Not quite. Review the hint and try again.".to_string()),
                )
            }
        }
        PracticeKind::Text => {
            let normalized = answer.trim().to_lowercase();
            if practice.accepted.iter().any(|a| *a == normalized) {
                (true, practice.explanation.to_string())
            } else if !practice.failure.is_empty() {
                (false, practice.failure.to_string())
            } else {
                (
                    false,
                    "That command does not match the lesson. Check the spelling and try again.".to_string(),
                )
            }
        }
        PracticeKind::Code => {
            if !error.is_empty() {
                return (false, format!("Python reported an error: {error}"));
            }
            let non_empty_lines: Vec<&str> =
                output.lines().filter(|l| !l.trim().is_empty()).collect();
            let mut passed = (practice.expected_output.is_empty()
                || output.trim() == practice.expected_output.trim())
                && count_print_calls(source) >= practice.min_print_calls
                && non_empty_comments(source).len() >= practice.min_comments
                && non_empty_lines.len() >= practice.min_output_lines;
            if passed && !practice.source_requires.is_empty() {
                let normalized = normalize_source_code(source);
                passed = practice
                    .source_requires
                    .iter()
                    .all(|n| normalized.contains(&normalize_source_code(n)));
            }
            if passed {
                (true, practice.explanation.to_string())
            } else {
                (false, practice.failure.to_string())
            }
        }
    }
}
fn output_lines(output: &str) -> Vec<String> {
    output.replace("\r\n", "\n").replace('\r', "\n").split('\n').map(|s| s.to_string()).collect()
}

fn has_field(lines: &[String], label: &str) -> bool {
    let prefix = format!("{label}:");
    lines.iter().any(|line| {
        line.trim()
            .strip_prefix(&prefix)
            .map(|rest| !rest.trim_start().is_empty())
            .unwrap_or(false)
    })
}

fn non_empty_comments(source: &str) -> Vec<&str> {
    source
        .lines()
        .filter(|line| {
            line.trim_start()
                .strip_prefix('#')
                .map(|rest| !rest.trim_start().is_empty())
                .unwrap_or(false)
        })
        .collect()
}

fn uses_comma_separator(source: &str, language_line: &str) -> bool {
    let languages: Vec<&str> = language_line
        .split(',')
        .map(|s| s.trim())
        .filter(|s| !s.is_empty())
        .collect();
    let chars: Vec<char> = source.chars().collect();
    let mut i = 0;
    while i + 5 <= chars.len() {
        if chars[i..i + 5] == ['p', 'r', 'i', 'n', 't']
            && (i == 0 || !(chars[i - 1].is_alphanumeric() || chars[i - 1] == '_'))
        {
            let mut j = i + 5;
            while j < chars.len() && chars[j].is_whitespace() {
                j += 1;
            }
            if j < chars.len() && chars[j] == '(' {
                let args_start = j + 1;
                let mut k = args_start;
                while k < chars.len() && chars[k] != ')' {
                    k += 1;
                }
                let args: String = chars[args_start..k].iter().collect();
                if has_sep_comma(&args)
                    && languages
                        .iter()
                        .all(|lang| args.contains(&format!("\"{lang}\"")) || args.contains(&format!("'{lang}'")))
                {
                    return true;
                }
                i = k.max(i + 1);
                continue;
            }
        }
        i += 1;
    }
    false
}

fn has_sep_comma(args: &str) -> bool {
    let chars: Vec<char> = args.chars().collect();
    let mut i = 0;
    while i + 3 <= chars.len() {
        if chars[i..i + 3] == ['s', 'e', 'p']
            && (i == 0 || !(chars[i - 1].is_alphanumeric() || chars[i - 1] == '_'))
        {
            let mut j = i + 3;
            while j < chars.len() && chars[j].is_whitespace() {
                j += 1;
            }
            if j < chars.len() && chars[j] == '=' {
                j += 1;
                while j < chars.len() && chars[j].is_whitespace() {
                    j += 1;
                }
                if j < chars.len() && (chars[j] == '"' || chars[j] == '\'') {
                    let quote = chars[j];
                    j += 1;
                    while j < chars.len() && chars[j].is_whitespace() {
                        j += 1;
                    }
                    if j < chars.len() && chars[j] == ',' {
                        j += 1;
                        while j < chars.len() && chars[j].is_whitespace() {
                            j += 1;
                        }
                        if j < chars.len() && chars[j] == quote {
                            return true;
                        }
                    }
                }
            }
            i = j.max(i + 1);
        } else {
            i += 1;
        }
    }
    false
}

#[derive(Clone, Copy, Debug)]
pub struct ProjectStep {
    pub title: &'static str,
    pub objective: &'static str,
    pub instructions: &'static [&'static str],
    pub expected: &'static str,
    pub hint: &'static str,
    pub success: &'static str,
}

pub const PROJECT_STEPS: [ProjectStep; 7] = [
    ProjectStep { title: "Give your program a title", objective: "Use print() to turn a text value into visible output.", instructions: &["Start with a clear heading for your introduction.", "Write a print() statement that displays the words MY INTRODUCTION.", "Run your code and check the console before checking your solution."], expected: "The console contains a line with MY INTRODUCTION.", hint: "The print() function displays its argument. Put your heading inside matching quotation marks.", success: "Your heading now appears in the console." },
    ProjectStep { title: "Introduce yourself", objective: "Use several print() statements to display related text.", instructions: &["Keep the heading from the previous step.", "Add separate Name:, Course:, and College: lines.", "Choose sample details if you prefer; do not enter private information."], expected: "The output has non-empty Name:, Course:, and College: lines.", hint: "A label followed by a colon makes each profile detail easy to scan.", success: "Your profile now identifies the learner, course, and college." },
    ProjectStep { title: "Set a programming goal", objective: "Choose text that describes a goal and display it clearly.", instructions: &["Add a line labelled My Goal:.", "Write a programming goal after the label.", "Use your own words rather than copying the example from the lesson."], expected: "The output contains a non-empty My Goal: line.", hint: "Treat the label and the goal as one string argument to print().", success: "Your program now shares a programming goal." },
    ProjectStep { title: "Comment on your code", objective: "Use comments to explain why parts of a program are there.", instructions: &["Add at least two useful comments on separate lines.", "Explain the purpose of the heading or the profile details.", "Comments begin with # and do not appear in the console output."], expected: "The source contains two non-empty comment lines.", hint: "A comment should help a reader understand a section, not repeat the code word for word.", success: "Your comments explain two parts of the program." },
    ProjectStep { title: "Add your personal touch", objective: "Extend an output using print() separators.", instructions: &["Add a Favourite subject: line with a value you choose.", "Print Languages I want to learn: on its own line.", "On the next line, use print()'s sep argument to display at least three languages separated by commas."], expected: "Both custom details appear, followed by at least three comma-separated languages.", hint: "The sep argument controls what print() places between multiple values.", success: "Your profile includes custom details and a comma-separated language list." },
    ProjectStep { title: "Write a motivating close", objective: "Choose a final message and keep the output in a readable order.", instructions: &["End with a short, encouraging message for another beginner.", "Keep your earlier heading, details, goal, comments, and custom details.", "Run the program to make sure the close appears after the profile."], expected: "The output ends with an encouraging line.", hint: "Try starting the sentence with “Keep”, “You can”, or “Every”.", success: "Your introduction ends with an encouraging message." },
    ProjectStep { title: "Polish and test the project", objective: "Review syntax, order, and formatting in a complete program.", instructions: &["Add two clear separator lines around your heading.", "Run the complete introduction and fix any Python errors.", "Check every earlier requirement; this final check runs them all again."], expected: "The final output contains all required details and two readable separators.", hint: "A separator can be made with repeated characters inside a printed string. Check quotes and parentheses on each line.", success: "All project requirements pass. You built and tested the introduction yourself." },
];

pub const PROJECT_INITIAL_CODE: &str = "# Personal Introduction Generator\n";
pub const MAX_STUDENT_CODE_LENGTH: usize = 20000;

fn project_requirement_passed(index: usize, source: &str, lines: &[String]) -> bool {
    match index {
        0 => lines.iter().any(|l| l.to_lowercase().contains("my introduction")),
        1 => ["Name", "Course", "College"].iter().all(|label| has_field(lines, label)),
        2 => has_field(lines, "My Goal"),
        3 => non_empty_comments(source).len() >= 2,
        4 => {
            let language_label = lines.iter().any(|l| l.trim() == "Languages I want to learn:");
            let language_list = lines.iter().find(|line| {
                line.trim() != "Languages I want to learn:"
                    && line.split(',').filter(|s| !s.trim().is_empty()).count() >= 3
            });
            match language_list {
                Some(list) => {
                    uses_comma_separator(source, list)
                        && has_field(lines, "Favourite subject")
                        && language_label
                }
                None => false,
            }
        }
        5 => {
            let last = lines.iter().map(|l| l.trim()).filter(|l| !l.is_empty()).last().unwrap_or("");
            let lower = last.to_lowercase();
            ["i am", "you can", "keep", "every"].iter().any(|prefix| {
                if !lower.starts_with(prefix) {
                    return false;
                }
                let rest = &last[prefix.len()..];
                let boundary = rest.chars().next().map(|c| !(c.is_alphanumeric() || c == '_')).unwrap_or(true);
                boundary && rest.len() >= 2 && rest.ends_with('!')
            })
        }
        6 => {
            let Some(heading_index) = lines.iter().position(|l| l.contains("MY INTRODUCTION")) else {
                return false;
            };
            let is_separator = |line: &String| {
                let t = line.trim();
                t.len() >= 8 && t.chars().all(|c| c == '=' || c == '-')
            };
            lines[..heading_index].iter().any(is_separator)
                && lines[heading_index + 1..].iter().any(is_separator)
        }
        _ => false,
    }
}

fn project_requirement_feedback(index: usize) -> &'static str {
    match index {
        0 => "Your output needs a heading containing “MY INTRODUCTION”. Add a print() statement for it.",
        1 => "Add non-empty Name:, Course:, and College: lines to your output.",
        2 => "Add a non-empty My Goal: line that describes a programming goal.",
        3 => "Add at least two non-empty comments on separate lines, starting with #.",
        4 => "Add a Favourite subject: line and print at least three languages using sep=\", \".",
        5 => "Finish with an encouraging message, such as a sentence beginning “Keep”, “You can”, or “Every”.",
        _ => "Put a separator line of eight or more = or - characters before and after your MY INTRODUCTION heading.",
    }
}

pub fn validate_project_step(
    step_index: usize,
    source: &str,
    output: &str,
    error: &str,
) -> (bool, String) {
    if step_index >= PROJECT_STEPS.len() {
        return (false, "Project step is out of range.".to_string());
    }
    if !error.is_empty() {
        return (false, format!("Python could not complete this check: {error}"));
    }
    let lines = output_lines(output);
    for index in 0..=step_index {
        if !project_requirement_passed(index, source, &lines) {
            return (false, project_requirement_feedback(index).to_string());
        }
    }
    (
        true,
        format!("Step {} passed. {}", step_index + 1, PROJECT_STEPS[step_index].success),
    )
}

#[derive(Clone, Debug)]
pub struct ProjectState {
    pub active_step: usize,
    pub draft: String,
    pub completed_code: Vec<String>,
    pub feedback: String,
    pub feedback_kind: String,
    pub output: String,
    pub error_text: String,
}

impl Default for ProjectState {
    fn default() -> Self {
        ProjectState {
            active_step: 0,
            draft: PROJECT_INITIAL_CODE.to_string(),
            completed_code: Vec::new(),
            feedback: String::new(),
            feedback_kind: String::new(),
            output: String::new(),
            error_text: String::new(),
        }
    }
}

fn project_states() -> &'static std::sync::Mutex<std::collections::HashMap<String, ProjectState>> {
    static STATES: std::sync::OnceLock<
        std::sync::Mutex<std::collections::HashMap<String, ProjectState>>,
    > = std::sync::OnceLock::new();
    STATES.get_or_init(|| std::sync::Mutex::new(std::collections::HashMap::new()))
}

pub fn project_state_get(key: &str) -> ProjectState {
    project_states()
        .lock()
        .ok()
        .and_then(|map| map.get(key).cloned())
        .unwrap_or_default()
}

pub fn project_state_put(key: &str, state: &ProjectState) {
    if let Ok(mut map) = project_states().lock() {
        map.insert(key.to_string(), state.clone());
    }
}


#[derive(Clone, Debug, Default)]
#[cfg_attr(feature = "ssr", derive(serde::Deserialize))]
pub struct RunResult {
    pub ok: bool,
    pub stdout: String,
    pub stderr: String,
    pub error: String,
}

#[cfg(feature = "ssr")]
use rustpython_parser::ast;

#[cfg(feature = "ssr")]
#[derive(Clone, Debug, PartialEq)]
enum PyVal {
    None,
    Bool(bool),
    Int(i64),
    Float(f64),
    Str(String),
}

#[cfg(feature = "ssr")]
const SAFE_BUILTINS: &[&str] = &["print", "str", "int", "float", "bool", "len", "abs", "round"];

#[cfg(feature = "ssr")]
const PERMISSION_NODE_MSG: &str =
    "PermissionError: This workspace supports simple values, assignments, and conditionals, but not imports, loops, arithmetic, or attribute access.";

#[cfg(feature = "ssr")]
fn py_type_name(value: &PyVal) -> &'static str {
    match value {
        PyVal::None => "NoneType",
        PyVal::Bool(_) => "bool",
        PyVal::Int(_) => "int",
        PyVal::Float(_) => "float",
        PyVal::Str(_) => "str",
    }
}

#[cfg(feature = "ssr")]
fn py_truthy(value: &PyVal) -> bool {
    match value {
        PyVal::None => false,
        PyVal::Bool(b) => *b,
        PyVal::Int(i) => *i != 0,
        PyVal::Float(f) => *f != 0.0,
        PyVal::Str(s) => !s.is_empty(),
    }
}

#[cfg(feature = "ssr")]
fn py_float_str(f: f64) -> String {
    if f.is_nan() {
        return "nan".to_string();
    }
    if f.is_infinite() {
        return if f > 0.0 { "inf".to_string() } else { "-inf".to_string() };
    }
    let rendered = format!("{f}");
    if rendered.contains('.') || rendered.contains('e') || rendered.contains("inf") || rendered.contains("NaN") {
        rendered
    } else {
        format!("{rendered}.0")
    }
}

#[cfg(feature = "ssr")]
fn py_to_str(value: &PyVal) -> String {
    match value {
        PyVal::None => "None".to_string(),
        PyVal::Bool(b) => if *b { "True".to_string() } else { "False".to_string() },
        PyVal::Int(i) => i.to_string(),
        PyVal::Float(f) => py_float_str(*f),
        PyVal::Str(s) => s.clone(),
    }
}

#[cfg(feature = "ssr")]
fn py_to_number(value: &PyVal) -> Option<f64> {
    match value {
        PyVal::Bool(b) => Some(if *b { 1.0 } else { 0.0 }),
        PyVal::Int(i) => Some(*i as f64),
        PyVal::Float(f) => Some(*f),
        _ => None,
    }
}

#[cfg(feature = "ssr")]
struct Interp {
    env: std::collections::HashMap<String, PyVal>,
    out: String,
    out_chars: usize,
    truncated: bool,
}

#[cfg(feature = "ssr")]
impl Interp {
    fn write_out(&mut self, text: &str) {
        let remaining = MAX_STUDENT_CODE_LENGTH.saturating_sub(self.out_chars);
        if remaining > 0 {
            let chunk: String = text.chars().take(remaining).collect();
            self.out_chars += chunk.chars().count();
            self.out.push_str(&chunk);
        }
        if text.chars().count() > remaining {
            self.truncated = true;
        }
    }

    fn out_text(&self) -> String {
        if self.truncated {
            format!("{}\n[Output truncated]", self.out)
        } else {
            self.out.clone()
        }
    }

    fn name_error(&self, name: &str) -> String {
        let mut best: Option<(usize, String)> = None;
        let mut consider = |candidate: &str, best: &mut Option<(usize, String)>| {
            let dist = levenshtein(name, candidate);
            let better = match best {
                None => true,
                Some((d, _)) => dist < *d,
            };
            if better {
                *best = Some((dist, candidate.to_string()));
            }
        };
        for key in self.env.keys() {
            consider(key, &mut best);
        }
        for builtin in SAFE_BUILTINS {
            consider(builtin, &mut best);
        }
        match best {
            Some((dist, suggestion)) if dist <= 2 || name.eq_ignore_ascii_case(&suggestion) => {
                format!("NameError: name '{name}' is not defined. Did you mean: '{suggestion}'?")
            }
            _ => format!("NameError: name '{name}' is not defined"),
        }
    }

    fn exec_suite(&mut self, stmts: &[ast::Stmt]) -> Result<(), String> {
        for stmt in stmts {
            self.exec_stmt(stmt)?;
        }
        Ok(())
    }

    fn exec_stmt(&mut self, stmt: &ast::Stmt) -> Result<(), String> {
        match stmt {
            ast::Stmt::Expr(e) => {
                self.eval(&e.value)?;
                Ok(())
            }
            ast::Stmt::Assign(a) => {
                let value = self.eval(&a.value)?;
                for target in &a.targets {
                    match target {
                        ast::Expr::Name(n) => {
                            self.env.insert(n.id.to_string(), value.clone());
                        }
                        _ => return Err(PERMISSION_NODE_MSG.to_string()),
                    }
                }
                Ok(())
            }
            ast::Stmt::AnnAssign(a) => {
                self.eval(&a.annotation)?;
                if let Some(value_expr) = &a.value {
                    let value = self.eval(value_expr)?;
                    match &*a.target {
                        ast::Expr::Name(n) => {
                            self.env.insert(n.id.to_string(), value);
                        }
                        _ => return Err(PERMISSION_NODE_MSG.to_string()),
                    }
                }
                Ok(())
            }
            ast::Stmt::If(i) => {
                if py_truthy(&self.eval(&i.test)?) {
                    self.exec_suite(&i.body)
                } else {
                    self.exec_suite(&i.orelse)
                }
            }
            _ => Err(PERMISSION_NODE_MSG.to_string()),
        }
    }

    fn eval(&mut self, expr: &ast::Expr) -> Result<PyVal, String> {
        match expr {
            ast::Expr::Constant(c) => self.eval_constant(&c.value),
            ast::Expr::Name(n) => {
                let id = n.id.to_string();
                if let Some(v) = self.env.get(&id) {
                    return Ok(v.clone());
                }
                if SAFE_BUILTINS.contains(&id.as_str()) {
                    return Ok(PyVal::Str(format!("<built-in function {id}>")));
                }
                Err(self.name_error(&id))
            }
            ast::Expr::Call(call) => self.eval_call(call),
            ast::Expr::UnaryOp(u) => {
                let operand = self.eval(&u.operand)?;
                match u.op {
                    ast::UnaryOp::Not => Ok(PyVal::Bool(!py_truthy(&operand))),
                    ast::UnaryOp::UAdd | ast::UnaryOp::USub => {
                        let neg = u.op == ast::UnaryOp::USub;
                        match operand {
                            PyVal::Bool(b) => Ok(PyVal::Int(if neg { if b { -1 } else { 0 } } else if b { 1 } else { 0 })),
                            PyVal::Int(v) => Ok(PyVal::Int(if neg { v.wrapping_neg() } else { v })),
                            PyVal::Float(f) => Ok(PyVal::Float(if neg { -f } else { f })),
                            other => Err(format!(
                                "TypeError: bad operand type for unary {}: '{}'",
                                if neg { "-" } else { "+" },
                                py_type_name(&other)
                            )),
                        }
                    }
                    _ => Err(PERMISSION_NODE_MSG.to_string()),
                }
            }
            ast::Expr::BoolOp(b) => {
                let mut last = PyVal::Bool(b.op == ast::BoolOp::And);
                for value_expr in &b.values {
                    let v = self.eval(value_expr)?;
                    last = v.clone();
                    let truthy = py_truthy(&v);
                    if (b.op == ast::BoolOp::And && !truthy) || (b.op == ast::BoolOp::Or && truthy) {
                        return Ok(v);
                    }
                }
                Ok(last)
            }
            ast::Expr::Compare(c) => {
                let mut left = self.eval(&c.left)?;
                for (op, comparator) in c.ops.iter().zip(c.comparators.iter()) {
                    let right = self.eval(comparator)?;
                    if !compare_values(op, &left, &right)? {
                        return Ok(PyVal::Bool(false));
                    }
                    left = right;
                }
                Ok(PyVal::Bool(true))
            }
            ast::Expr::IfExp(i) => {
                if py_truthy(&self.eval(&i.test)?) {
                    self.eval(&i.body)
                } else {
                    self.eval(&i.orelse)
                }
            }
            _ => Err(PERMISSION_NODE_MSG.to_string()),
        }
    }

    fn eval_constant(&mut self, value: &ast::Constant) -> Result<PyVal, String> {
        match value {
            ast::Constant::None => Ok(PyVal::None),
            ast::Constant::Bool(b) => Ok(PyVal::Bool(*b)),
            ast::Constant::Str(s) => Ok(PyVal::Str(s.clone())),
            ast::Constant::Bytes(b) => Ok(PyVal::Str(String::from_utf8_lossy(b).into_owned())),
            ast::Constant::Int(big) => {
                let text = big.to_string();
                match text.parse::<i64>() {
                    Ok(v) => Ok(PyVal::Int(v)),
                    Err(_) => text
                        .parse::<f64>()
                        .map(PyVal::Float)
                        .map_err(|_| PERMISSION_NODE_MSG.to_string()),
                }
            }
            ast::Constant::Float(f) => Ok(PyVal::Float(*f)),
            _ => Err(PERMISSION_NODE_MSG.to_string()),
        }
    }

    fn eval_call(&mut self, call: &ast::ExprCall) -> Result<PyVal, String> {
        let ast::Expr::Name(func) = &*call.func else {
            return Err("PermissionError: Use only the provided beginner-safe Python functions.".to_string());
        };
        let fn_name = func.id.to_string();
        let mut args: Vec<PyVal> = Vec::new();
        for arg in &call.args {
            args.push(self.eval(arg)?);
        }
        let mut kwargs: Vec<(String, PyVal)> = Vec::new();
        for kw in &call.keywords {
            let key = kw.arg.as_ref().map(|a| a.to_string()).unwrap_or_default();
            let value = self.eval(&kw.value)?;
            kwargs.push((key, value));
        }
        if let Some(existing) = self.env.get(&fn_name).cloned() {
            if let PyVal::Str(s) = &existing {
                if let Some(inner) = s.strip_prefix("<built-in function ").and_then(|r| r.strip_suffix('>')) {
                    let inner = inner.to_string();
                    return self.call_builtin(&inner, args, kwargs);
                }
            }
            return Err(format!("TypeError: '{}' object is not callable", py_type_name(&existing)));
        }
        if SAFE_BUILTINS.contains(&fn_name.as_str()) {
            return self.call_builtin(&fn_name, args, kwargs);
        }
        Err(self.name_error(&fn_name))
    }

    fn call_builtin(
        &mut self,
        name: &str,
        args: Vec<PyVal>,
        kwargs: Vec<(String, PyVal)>,
    ) -> Result<PyVal, String> {
        if name != "print" {
            if let Some((kw, _)) = kwargs.first() {
                return Err(format!("TypeError: {name}() got an unexpected keyword argument '{kw}'"));
            }
        }
        match name {
            "print" => {
                let mut sep = " ".to_string();
                let mut end = "\n".to_string();
                for (key, value) in &kwargs {
                    match (key.as_str(), value) {
                        ("sep", PyVal::Str(s)) => sep = s.clone(),
                        ("sep", other) => {
                            return Err(format!(
                                "TypeError: sep must be str, not {}",
                                py_type_name(other)
                            ))
                        }
                        ("end", PyVal::Str(s)) => end = s.clone(),
                        ("end", other) => {
                            return Err(format!(
                                "TypeError: end must be str, not {}",
                                py_type_name(other)
                            ))
                        }
                        _ => {}
                    }
                }
                let parts: Vec<String> = args.iter().map(py_to_str).collect();
                let line = format!("{}{}", parts.join(&sep), end);
                self.write_out(&line);
                Ok(PyVal::None)
            }
            "str" => {
                if args.len() > 1 {
                    return Err(format!("TypeError: str() takes at most 1 argument ({} given)", args.len()));
                }
                Ok(PyVal::Str(args.first().map(py_to_str).unwrap_or_default()))
            }
            "int" => {
                if args.is_empty() {
                    return Ok(PyVal::Int(0));
                }
                if args.len() > 2 {
                    return Err(format!("TypeError: int() takes at most 2 arguments ({} given)", args.len()));
                }
                let base = if args.len() == 2 {
                    match &args[1] {
                        PyVal::Int(v) => *v as u32,
                        PyVal::Bool(b) => *b as u32,
                        _ => return Err("TypeError: int() base must be an integer".to_string()),
                    }
                } else {
                    10
                };
                match &args[0] {
                    PyVal::Bool(b) => Ok(PyVal::Int(if *b { 1 } else { 0 })),
                    PyVal::Int(v) => Ok(PyVal::Int(*v)),
                    PyVal::Float(f) => {
                        if f.is_nan() {
                            Err("ValueError: cannot convert float NaN to integer".to_string())
                        } else if f.is_infinite() {
                            Err("OverflowError: cannot convert float infinity to integer".to_string())
                        } else {
                            Ok(PyVal::Int(f.trunc() as i64))
                        }
                    }
                    PyVal::Str(s) => {
                        let cleaned: String = s.trim().chars().filter(|c| *c != '_').collect();
                        let parsed = if base == 10 {
                            cleaned.parse::<i64>()
                        } else {
                            let (sign, digits) = match cleaned.strip_prefix('-') {
                                Some(rest) => (-1i64, rest),
                                None => (1i64, cleaned.strip_prefix('+').unwrap_or(&cleaned)),
                            };
                            i64::from_str_radix(digits, base).map(|v| v * sign)
                        };
                        parsed
                            .map(PyVal::Int)
                            .map_err(|_| format!("ValueError: invalid literal for int() with base 10: {s:?}"))
                    }
                    other => Err(format!(
                        "TypeError: int() argument must be a string, a bytes-like object or a real number, not '{}'",
                        py_type_name(other)
                    )),
                }
            }
            "float" => {
                if args.is_empty() {
                    return Ok(PyVal::Float(0.0));
                }
                if args.len() > 1 {
                    return Err(format!("TypeError: float() takes at most 1 argument ({} given)", args.len()));
                }
                match &args[0] {
                    PyVal::Bool(b) => Ok(PyVal::Float(if *b { 1.0 } else { 0.0 })),
                    PyVal::Int(v) => Ok(PyVal::Float(*v as f64)),
                    PyVal::Float(f) => Ok(PyVal::Float(*f)),
                    PyVal::Str(s) => {
                        let cleaned: String = s.trim().chars().filter(|c| *c != '_').collect();
                        cleaned
                            .parse::<f64>()
                            .map(PyVal::Float)
                            .map_err(|_| format!("ValueError: could not convert string to float: {s:?}"))
                    }
                    other => Err(format!(
                        "TypeError: float() argument must be a string or a real number, not '{}'",
                        py_type_name(other)
                    )),
                }
            }
            "bool" => {
                if args.len() > 1 {
                    return Err(format!("TypeError: bool() takes at most 1 argument ({} given)", args.len()));
                }
                Ok(PyVal::Bool(args.first().map(py_truthy).unwrap_or(false)))
            }
            "len" => {
                if args.len() != 1 {
                    return Err(format!(
                        "TypeError: len() takes exactly one argument ({} given)",
                        args.len()
                    ));
                }
                match &args[0] {
                    PyVal::Str(s) => Ok(PyVal::Int(s.chars().count() as i64)),
                    other => Err(format!("TypeError: object of type '{}' has no len()", py_type_name(other))),
                }
            }
            "abs" => {
                if args.len() != 1 {
                    return Err(format!(
                        "TypeError: abs() takes exactly one argument ({} given)",
                        args.len()
                    ));
                }
                match &args[0] {
                    PyVal::Bool(b) => Ok(PyVal::Int(if *b { 1 } else { 0 })),
                    PyVal::Int(v) => Ok(PyVal::Int(v.saturating_abs())),
                    PyVal::Float(f) => Ok(PyVal::Float(f.abs())),
                    other => Err(format!(
                        "TypeError: bad operand type for abs(): '{}'",
                        py_type_name(other)
                    )),
                }
            }
            "round" => {
                if args.is_empty() || args.len() > 2 {
                    return Err(format!(
                        "TypeError: round() takes at most 2 arguments ({} given)",
                        args.len()
                    ));
                }
                let ndigits: i64 = if args.len() == 2 {
                    match &args[1] {
                        PyVal::Int(v) => *v,
                        PyVal::Bool(b) => *b as i64,
                        other => {
                            return Err(format!(
                                "TypeError: '{}' object cannot be interpreted as an integer",
                                py_type_name(other)
                            ))
                        }
                    }
                } else {
                    0
                };
                match &args[0] {
                    PyVal::Int(v) if args.len() == 1 => Ok(PyVal::Int(*v)),
                    PyVal::Bool(b) if args.len() == 1 => Ok(PyVal::Int(if *b { 1 } else { 0 })),
                    value => {
                        let Some(mut num) = py_to_number(value) else {
                            return Err(format!(
                                "TypeError: type '{}' doesn't define __round__ method",
                                py_type_name(value)
                            ));
                        };
                        if args.len() == 1 {
                            return Ok(PyVal::Int(round_half_even(num) as i64));
                        }
                        let factor = 10f64.powi(ndigits as i32);
                        num = round_half_even(num * factor) / factor;
                        if ndigits < 0 {
                            Ok(PyVal::Int(num.round_ties_even() as i64))
                        } else {
                            Ok(PyVal::Float(num))
                        }
                    }
                }
            }
            _ => Err(self.name_error(name)),
        }
    }
}

#[cfg(feature = "ssr")]
fn round_half_even(x: f64) -> f64 {
    let floor = x.floor();
    let diff = x - floor;
    if diff < 0.5 {
        floor
    } else if diff > 0.5 {
        floor + 1.0
    } else if (floor as i64) % 2 == 0 {
        floor
    } else {
        floor + 1.0
    }
}

#[cfg(feature = "ssr")]
fn levenshtein(a: &str, b: &str) -> usize {
    let a_chars: Vec<char> = a.chars().collect();
    let b_chars: Vec<char> = b.chars().collect();
    let mut prev: Vec<usize> = (0..=b_chars.len()).collect();
    let mut cur: Vec<usize> = vec![0; b_chars.len() + 1];
    for i in 1..=a_chars.len() {
        cur[0] = i;
        for j in 1..=b_chars.len() {
            let cost = if a_chars[i - 1] == b_chars[j - 1] { 0 } else { 1 };
            cur[j] = (prev[j] + 1).min(cur[j - 1] + 1).min(prev[j - 1] + cost);
        }
        std::mem::swap(&mut prev, &mut cur);
    }
    prev[b_chars.len()]
}

#[cfg(feature = "ssr")]
fn compare_values(op: &ast::CmpOp, left: &PyVal, right: &PyVal) -> Result<bool, String> {
    use ast::CmpOp;
    let symbol = match op {
        CmpOp::Eq => "==",
        CmpOp::NotEq => "!=",
        CmpOp::Lt => "<",
        CmpOp::LtE => "<=",
        CmpOp::Gt => ">",
        CmpOp::GtE => ">=",
        CmpOp::Is => "is",
        CmpOp::IsNot => "is not",
        CmpOp::In => "in",
        CmpOp::NotIn => "not in",
    };
    if matches!(op, CmpOp::In | CmpOp::NotIn) {
        let contained = match (left, right) {
            (PyVal::Str(needle), PyVal::Str(haystack)) => Ok(haystack.contains(needle.as_str())),
            (PyVal::Str(_), other) => Err(format!(
                "TypeError: argument of type '{}' is not iterable",
                py_type_name(other)
            )),
            (_, PyVal::Str(_)) => Err(
                "TypeError: 'in <string>' requires string as left operand, not int".to_string(),
            ),
            (_, other) => Err(format!(
                "TypeError: argument of type '{}' is not iterable",
                py_type_name(other)
            )),
        }?;
        return Ok(if matches!(op, CmpOp::In) { contained } else { !contained });
    }
    if matches!(op, CmpOp::Is | CmpOp::IsNot) {
        let equal = values_equal(left, right);
        return Ok(if matches!(op, CmpOp::Is) { equal } else { !equal });
    }
    let ordering = ordering_values(left, right).ok_or_else(|| {
        format!(
            "TypeError: '{}' not supported between instances of '{}' and '{}'",
            symbol,
            py_type_name(left),
            py_type_name(right)
        )
    })?;
    Ok(match op {
        CmpOp::Eq => ordering == std::cmp::Ordering::Equal,
        CmpOp::NotEq => ordering != std::cmp::Ordering::Equal,
        CmpOp::Lt => ordering == std::cmp::Ordering::Less,
        CmpOp::LtE => ordering != std::cmp::Ordering::Greater,
        CmpOp::Gt => ordering == std::cmp::Ordering::Greater,
        CmpOp::GtE => ordering != std::cmp::Ordering::Less,
        _ => false,
    })
}

#[cfg(feature = "ssr")]
fn values_equal(left: &PyVal, right: &PyVal) -> bool {
    match (py_to_number(left), py_to_number(right)) {
        (Some(a), Some(b)) => a == b,
        _ => match (left, right) {
            (PyVal::None, PyVal::None) => true,
            (PyVal::Str(a), PyVal::Str(b)) => a == b,
            _ => false,
        },
    }
}

#[cfg(feature = "ssr")]
fn ordering_values(left: &PyVal, right: &PyVal) -> Option<std::cmp::Ordering> {
    use std::cmp::Ordering;
    if let (Some(a), Some(b)) = (py_to_number(left), py_to_number(right)) {
        return a.partial_cmp(&b);
    }
    if let (PyVal::Str(a), PyVal::Str(b)) = (left, right) {
        return Some(a.cmp(b));
    }
    match (left, right) {
        (PyVal::None, PyVal::None) => Some(Ordering::Equal),
        _ => None,
    }
}

#[cfg(feature = "ssr")]
fn validate_suite(stmts: &[ast::Stmt], count: &mut usize) -> Result<(), String> {
    for stmt in stmts {
        validate_stmt(stmt, count)?;
    }
    Ok(())
}

#[cfg(feature = "ssr")]
fn validate_stmt(stmt: &ast::Stmt, count: &mut usize) -> Result<(), String> {
    *count += 1;
    if *count > 1000 {
        return Err(
            "PermissionError: This program has too many syntax elements for the beginner workspace."
                .to_string(),
        );
    }
    match stmt {
        ast::Stmt::Expr(e) => validate_expr(&e.value, count),
        ast::Stmt::Assign(a) => {
            for target in &a.targets {
                validate_expr(target, count)?;
            }
            validate_expr(&a.value, count)
        }
        ast::Stmt::AnnAssign(a) => {
            validate_expr(&a.annotation, count)?;
            validate_expr(&a.target, count)?;
            match &a.value {
                Some(v) => validate_expr(v, count),
                None => Ok(()),
            }
        }
        ast::Stmt::If(i) => {
            validate_expr(&i.test, count)?;
            validate_suite(&i.body, count)?;
            validate_suite(&i.orelse, count)
        }
        _ => Err(PERMISSION_NODE_MSG.to_string()),
    }
}

#[cfg(feature = "ssr")]
fn validate_expr(expr: &ast::Expr, count: &mut usize) -> Result<(), String> {
    *count += 1;
    if *count > 1000 {
        return Err(
            "PermissionError: This program has too many syntax elements for the beginner workspace."
                .to_string(),
        );
    }
    match expr {
        ast::Expr::Constant(_) => Ok(()),
        ast::Expr::Name(n) => {
            if n.id.to_string().starts_with("__") {
                return Err(
                    "PermissionError: Names beginning with double underscores are reserved in this workspace."
                        .to_string(),
                );
            }
            Ok(())
        }
        ast::Expr::Call(call) => {
            if !matches!(&*call.func, ast::Expr::Name(_)) {
                return Err(
                    "PermissionError: Use only the provided beginner-safe Python functions."
                        .to_string(),
                );
            }
            validate_expr(&call.func, count)?;
            for arg in &call.args {
                validate_expr(arg, count)?;
            }
            for kw in &call.keywords {
                let allowed = matches!(kw.arg.as_ref().map(|a| a.to_string()).as_deref(), Some("sep") | Some("end"));
                if !allowed {
                    return Err(
                        "PermissionError: Only the sep and end print() options are available."
                            .to_string(),
                    );
                }
                validate_expr(&kw.value, count)?;
            }
            Ok(())
        }
        ast::Expr::UnaryOp(u) => validate_expr(&u.operand, count),
        ast::Expr::BoolOp(b) => {
            for v in &b.values {
                validate_expr(v, count)?;
            }
            Ok(())
        }
        ast::Expr::Compare(c) => {
            validate_expr(&c.left, count)?;
            for comparator in &c.comparators {
                validate_expr(comparator, count)?;
            }
            Ok(())
        }
        ast::Expr::IfExp(i) => {
            validate_expr(&i.test, count)?;
            validate_expr(&i.body, count)?;
            validate_expr(&i.orelse, count)
        }
        _ => Err(PERMISSION_NODE_MSG.to_string()),
    }
}

#[cfg(feature = "ssr")]
pub async fn run_python_sandbox(source: &str) -> RunResult {
    if source.chars().count() > MAX_STUDENT_CODE_LENGTH {
        return RunResult {
            ok: false,
            stdout: String::new(),
            stderr: String::new(),
            error: format!("Keep your Python program under {MAX_STUDENT_CODE_LENGTH} characters."),
        };
    }
    let suite = match rustpython_parser::parse_program(source, "<student-code>") {
        Ok(suite) => suite,
        Err(e) => {
            let detail = e.to_string();
            let first = detail.lines().next().unwrap_or("invalid syntax").to_string();
            let msg = if first.to_lowercase().contains("syntaxerror") {
                first
            } else {
                format!("SyntaxError: {first}")
            };
            return RunResult {
                ok: false,
                stdout: String::new(),
                stderr: String::new(),
                error: msg.chars().take(4000).collect(),
            };
        }
    };
    let mut count = 0usize;
    if let Err(msg) = validate_suite(&suite, &mut count) {
        return RunResult { ok: false, stdout: String::new(), stderr: String::new(), error: msg };
    }
    let mut interp = Interp {
        env: std::collections::HashMap::new(),
        out: String::new(),
        out_chars: 0,
        truncated: false,
    };
    match interp.exec_suite(&suite) {
        Ok(()) => RunResult {
            ok: true,
            stdout: interp.out_text(),
            stderr: String::new(),
            error: String::new(),
        },
        Err(msg) => RunResult {
            ok: false,
            stdout: interp.out_text(),
            stderr: String::new(),
            error: msg.chars().take(4000).collect(),
        },
    }
}

#[cfg(not(feature = "ssr"))]
pub async fn run_python_sandbox(_source: &str) -> RunResult {
    RunResult {
        ok: false,
        stdout: String::new(),
        stderr: String::new(),
        error: "Python execution is only available on the server.".to_string(),
    }
}

fn progress_widget(completed: usize, total: usize, label: &str, class_name: &str) -> AnyView {
    let percent = progress_percent((completed, total));
    let value_text = if total > 0 {
        format!("{completed} of {total} · {percent}%")
    } else {
        "No published lessons".to_string()
    };
    view! {
        <div class=class_name.to_string()>
            <div class="course-learning-progress-copy">
                <span>{label.to_string()}</span>
                <span class="course-learning-progress-value">{value_text}</span>
            </div>
            <div
                class="course-learning-progress-track"
                role="progressbar"
                aria-label=format!("{label} completion")
                aria-valuemin="0"
                aria-valuemax="100"
                aria-valuenow=format!("{percent}")
            >
                <span class="course-learning-progress-bar" style=format!("width: {percent}%;")></span>
            </div>
        </div>
    }.into_any()
}

// ---- Lesson dialog (SSR port of dashboard-courses.js lesson viewer) ----
#[derive(Clone, Debug, Default, serde::Serialize, serde::Deserialize)]
pub struct LessonSource {
    pub catalogue: CatalogueData,
    pub course: Option<Course>,
    pub detail: Option<CourseDetail>,
}

#[derive(Clone, Debug, Default)]
pub struct PracticeUiState {
    pub source: String,
    pub answer: String,
    pub output: String,
    pub error: String,
    pub feedback: String,
    pub passed: bool,
    pub checked: bool,
}

#[cfg(feature = "ssr")]
fn decode_pstate(raw: &str) -> Option<PracticeUiState> {
    use base64::Engine;
    if raw.is_empty() {
        return None;
    }
    let bytes = base64::engine::general_purpose::URL_SAFE_NO_PAD.decode(raw).ok()?;
    let value: serde_json::Value = serde_json::from_slice(&bytes).ok()?;
    Some(PracticeUiState {
        source: value.get("s").and_then(|v| v.as_str()).unwrap_or("").to_string(),
        answer: value.get("a").and_then(|v| v.as_str()).unwrap_or("").to_string(),
        output: value.get("o").and_then(|v| v.as_str()).unwrap_or("").to_string(),
        error: value.get("e").and_then(|v| v.as_str()).unwrap_or("").to_string(),
        feedback: value.get("f").and_then(|v| v.as_str()).unwrap_or("").to_string(),
        passed: value.get("p").and_then(|v| v.as_bool()).unwrap_or(false),
        checked: value.get("c").and_then(|v| v.as_bool()).unwrap_or(false),
    })
}

#[cfg(not(feature = "ssr"))]
fn decode_pstate(_raw: &str) -> Option<PracticeUiState> {
    None
}

fn course_slug_of(course: &Course) -> String {
    let source = course
        .slug
        .clone()
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| course.title.clone().unwrap_or_default());
    slugify_rust(&source)
}

fn lesson_url(course_slug: &str, lesson: &LessonData) -> String {
    format!("/courses/{}/{}", course_slug, slugify_rust(&lesson.title))
}

fn practice_widget(
    practice: &Practice,
    course_slug: &str,
    lesson_slug: &str,
    pstate: &Option<PracticeUiState>,
) -> AnyView {
    let action_url = format!("/courses/{course_slug}/{lesson_slug}/practice");
    let editor_value = pstate
        .as_ref()
        .map(|s| s.source.clone())
        .unwrap_or_else(|| practice.starter_code.to_string());
    let answer_value = pstate.as_ref().map(|s| s.answer.clone()).unwrap_or_default();
    let output_text = pstate.as_ref().map(|s| {
        let parts: Vec<&str> = if s.checked {
            vec![s.output.as_str()]
        } else {
            vec![s.output.as_str(), s.error.as_str()]
        };
        let joined = parts.iter().filter(|p| !p.is_empty()).map(|p| *p).collect::<Vec<_>>().join("\n");
        if joined.is_empty() && !s.checked && s.error.is_empty() {
            "(No output)".to_string()
        } else {
            joined
        }
    });
    view! {
        <section class="python-practice" data-practice-id=practice.id data-lesson-order=format!("{}", practice.lesson_order)>
            <p class="course-learning-eyebrow">"QUICK PRACTICE"</p>
            <h2 class="python-practice-title">{practice.title}</h2>
            <p class="python-practice-prompt">{practice.prompt}</p>
            <form class="python-practice-form" method="post" action=action_url>
                <input type="hidden" name="practice_id" value=practice.id />
                {match practice.kind {
                    PracticeKind::Choice => view! {
                        <fieldset class="python-practice-options">
                            <legend>"Choose one answer"</legend>
                            {practice.options.iter().map(|option| {
                                let checked = pstate.as_ref().map(|s| s.answer == option.value).unwrap_or(false);
                                view! {
                                    <label class="python-practice-option">
                                        <input type="radio" name="answer" value=option.value checked=checked />
                                        <span>{option.label}</span>
                                    </label>
                                }.into_any()
                            }).collect::<Vec<_>>()}
                        </fieldset>
                    }.into_any(),
                    PracticeKind::Text => view! {
                        <input class="python-practice-answer" name="answer" type="text" autocomplete="off" aria-label="Your answer" placeholder="Type your answer" value=answer_value.clone() />
                    }.into_any(),
                    PracticeKind::Code => view! {
                        <label class="python-practice-editor-label">"Your Python code"</label>
                        <textarea class="python-practice-editor" name="source" aria-label="Python practice code" spellcheck="false">{editor_value.clone()}</textarea>
                    }.into_any(),
                }}
                <div class="python-practice-actions">
                    {match practice.kind {
                        PracticeKind::Code => view! {
                            <>
                                <button class="btn btn-outline btn-sm" type="submit" name="action" value="run">"Run Code"</button>
                                <button class="btn btn-primary btn-sm" type="submit" name="action" value="check">"Check Answer"</button>
                                <button class="btn btn-outline btn-sm" type="submit" name="action" value="reset">"Reset Code"</button>
                            </>
                        }.into_any(),
                        _ => view! {
                            <button class="btn btn-primary btn-sm" type="submit" name="action" value="check">"Check Answer"</button>
                        }.into_any(),
                    }}
                </div>
                {if practice.hint.is_empty() {
                    view! { <span hidden=true></span> }.into_any()
                } else {
                    view! {
                        <details class="python-practice-hint">
                            <summary>"Show hint"</summary>
                            <p>{practice.hint}</p>
                        </details>
                    }.into_any()
                }}
                {match &output_text {
                    Some(text) => view! { <pre class="python-practice-output" aria-label="Python practice output">{text.clone()}</pre> }.into_any(),
                    None => view! { <pre class="python-practice-output" aria-label="Python practice output" hidden=true></pre> }.into_any(),
                }}
                {match pstate {
                    Some(s) => view! {
                        <p class=format!("python-practice-feedback {}", if s.passed { "success" } else { "error" }) role="status" aria-live="polite">{s.feedback.clone()}</p>
                    }.into_any(),
                    None => view! { <p class="python-practice-feedback" role="status" aria-live="polite"></p> }.into_any(),
                }}
            </form>
        </section>
    }.into_any()
}

fn project_workspace(course: &Course, back_href: &str, project_action_url: &str, state: &ProjectState) -> AnyView {
    let step = &PROJECT_STEPS[state.active_step];
    let completed_count = state.completed_code.len();
    let effective_feedback = if state.feedback.is_empty() && completed_count == PROJECT_STEPS.len() {
        "All seven steps are complete. This project's completion and checkpoints are saved on the server.".to_string()
    } else {
        state.feedback.clone()
    };
    let effective_kind = if state.feedback.is_empty() && completed_count == PROJECT_STEPS.len() {
        "success".to_string()
    } else {
        state.feedback_kind.clone()
    };
    let next_disabled = state.active_step + 1 >= completed_count + 1 || state.active_step >= PROJECT_STEPS.len() - 1 || completed_count <= state.active_step;
    let console_text = if state.output.is_empty() && state.error_text.is_empty() {
        "Run your code to see output.".to_string()
    } else {
        state.output.clone()
    };
    view! {
        <div class="python-project-workspace" aria-label="Personal Introduction Generator coding workspace">
            <section class="python-project-instructions">
                <header class="python-project-instruction-header">
                    <a class="btn btn-outline btn-sm" href=back_href.to_string()>"Back to lesson"</a>
                    <p class="course-learning-eyebrow">"GUIDED PROJECT"</p>
                    <p class="python-project-course-title">{course.title.clone().unwrap_or_else(|| "Python Beginner".to_string())}</p>
                </header>
                <h1 class="python-project-heading" tabindex="-1">"Personal Introduction Generator"</h1>
                <p class="python-project-step-count">{format!("{completed_count} of 7 steps complete · saved on the server")}</p>
                <div class="python-project-progress-track" role="progressbar" aria-label="Project steps completed" aria-valuemin="0" aria-valuemax="7" aria-valuenow=format!("{completed_count}")>
                    <span class="python-project-progress-bar" style=format!("width: {}%;", completed_count * 100 / 7)></span>
                </div>
                <nav class="python-project-step-list" aria-label="Project steps">
                    {PROJECT_STEPS.iter().enumerate().map(|(idx, step_info)| {
                        let completed = idx < completed_count;
                        let locked = idx > completed_count;
                        let current = idx == state.active_step;
                        let step_label = format!("{}  {}", if completed { "✓".to_string() } else { format!("{}", idx + 1) }, step_info.title);
                        view! {
                            <button
                                class=if completed { "python-project-step-button completed" } else if current { "python-project-step-button current" } else { "python-project-step-button" }
                                type="submit"
                                form="projectForm"
                                name="action"
                                value=format!("select-step:{idx}")
                                disabled=locked
                                aria-current=if current { Some("step") } else { None }
                                aria-label=format!("Step {}: {}{}", idx + 1, step_info.title, if completed { ", completed" } else if locked { ", locked" } else { "" })
                            >
                                {step_label}
                            </button>
                        }.into_any()
                    }).collect::<Vec<_>>()}
                </nav>
                <h2 class="python-project-step-title">{format!("Step {}: {}", state.active_step + 1, step.title)}</h2>
                <p class="python-project-objective">{step.objective}</p>
                <h3 class="python-project-section-title">"Your task"</h3>
                <ol class="python-project-instructions-list">
                    {step.instructions.iter().map(|ins| view! { <li>{*ins}</li> }.into_any()).collect::<Vec<_>>()}
                </ol>
                <p class="python-project-expected">{format!("Expected behaviour: {}", step.expected)}</p>
                <details>
                    <summary class="python-project-hint-button">"Show hint"</summary>
                    <p class="python-project-hint">{step.hint}</p>
                </details>
                <p class=format!("python-project-feedback{}", if effective_kind.is_empty() { "".to_string() } else { format!(" {effective_kind}") }) role="status" aria-live="polite">{effective_feedback}</p>
                <p class="python-project-storage-notice" role="status" hidden=true>{""}</p>
                <div class="python-project-step-navigation">
                    <button class="btn btn-outline btn-sm" type="submit" form="projectForm" name="action" value="previous" disabled=state.active_step == 0>"Previous step"</button>
                    <button class="btn btn-primary btn-sm" type="submit" form="projectForm" name="action" value="next" disabled=next_disabled>"Continue"</button>
                </div>
                <form id="projectForm" method="post" action=project_action_url.to_string() style="display:contents">
                    <input type="hidden" name="step" value=format!("{}", state.active_step) />
                </form>
            </section>
            <section class="python-project-editor-pane">
                <header class="python-project-editor-header">
                    <p class="python-project-section-title">"Your code"</p>
                    <span class="python-project-filename">"personal_introduction.py"</span>
                </header>
                <div class="python-project-editor-actions">
                    <button class="btn btn-outline btn-sm" type="submit" form="projectForm" name="action" value="run">"Run Code"</button>
                    <button class="btn btn-primary btn-sm" type="submit" form="projectForm" name="action" value="check">"Check Solution"</button>
                    <button class="btn btn-outline btn-sm" type="submit" form="projectForm" name="action" value="reset-code">"Reset Code"</button>
                    <button class="btn btn-outline btn-sm" type="submit" form="projectForm" name="action" value="reset-storage">"Reset saved project data"</button>
                </div>
                <div class="python-editor-shell">
                    <pre class="python-editor-highlight" aria-hidden="true"><code class="language-python">{highlight_python(&state.draft)}</code></pre>
                    <textarea class="python-editor-input" name="code" form="projectForm" aria-label="Python code editor" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off">{state.draft.clone()}</textarea>
                </div>
                
                <section class="python-project-console">
                    <header class="python-project-console-header">
                        <p class="python-project-section-title">"Console"</p>
                        <span class="python-project-runtime-label">"Python · browser runtime"</span>
                    </header>
                    <pre class="python-project-console-output" role="log" aria-live="polite">{console_text}</pre>
                    <pre class="python-project-console-error" role="alert">{state.error_text.clone()}</pre>
                </section>
            </section>
        </div>
    }.into_any()
}

fn build_lesson_dialog(
    course: &Course,
    detail: &CourseDetail,
    enrolled: bool,
    selected_lesson_id: Option<String>,
    project_lesson: Option<(&ModuleData, &LessonData)>,
    project_active: bool,
    project_state: Option<ProjectState>,
    pstate: Option<PracticeUiState>,
    complete_error: bool,
) -> AnyView {
    let course_slug = course_slug_of(course);
    let course_title = course.title.clone().unwrap_or_else(|| "Course learning".to_string());
    let all_lessons: Vec<(&ModuleData, &LessonData)> = detail
        .modules
        .iter()
        .flat_map(|m| m.lessons.iter().map(move |l| (m, l)))
        .collect();
    let completed_count = all_lessons
        .iter()
        .filter(|(_, l)| detail.completed_ids.contains(&l.id))
        .count();
    let total_lessons = all_lessons.len();
    let overall = progress_widget(completed_count, total_lessons, "Course progress", "course-learning-overall-progress");
    let selected = selected_lesson_id
        .as_ref()
        .and_then(|id| all_lessons.iter().find(|(_, l)| &l.id == id).copied());
    let first_with_lessons = detail.modules.iter().find(|m| !m.lessons.is_empty());
    let sidebar_view = {
        let mut module_views: Vec<AnyView> = Vec::new();
        if detail.modules.is_empty() {
            module_views.push(view! { <p class="course-learning-empty">"No modules are available for this course yet."</p> }.into_any());
        }
        for module in &detail.modules {
            let open = match &selected {
                Some((m, _)) => m.id == module.id,
                None => first_with_lessons.map(|f| f.id == module.id).unwrap_or(false),
            };
            let count_text = if enrolled {
                format!("{} {}", module.lessons.len(), if module.lessons.len() == 1 { "lesson" } else { "lessons" })
            } else {
                "Locked".to_string()
            };
            let mut children: Vec<AnyView> = Vec::new();
            children.push(view! {
                <summary>
                    <span class="course-learning-module-title">{module.title.clone()}</span>
                    <span class="course-learning-module-count">{count_text}</span>
                </summary>
            }.into_any());
            if let Some(desc) = &module.description {
                if !desc.is_empty() {
                    children.push(view! { <p class="course-learning-module-description">{desc.clone()}</p> }.into_any());
                }
            }
            if !enrolled {
                children.push(view! { <p class="course-learning-empty">"Enroll to access lesson content."</p> }.into_any());
            } else if module.lessons.is_empty() {
                children.push(view! { <p class="course-learning-empty">"No published lessons in this module yet."</p> }.into_any());
            } else {
                let mod_completed = module.lessons.iter().filter(|l| detail.completed_ids.contains(&l.id)).count();
                children.push(progress_widget(mod_completed, module.lessons.len(), "Module progress", "course-learning-module-progress"));
                let mut lesson_views: Vec<AnyView> = Vec::new();
                for lesson in &module.lessons {
                    let is_completed = detail.completed_ids.contains(&lesson.id);
                    let is_active = selected.map(|(_, l)| l.id == lesson.id).unwrap_or(false);
                    let indicator_class = if is_completed {
                        "course-learning-lesson-indicator completed".to_string()
                    } else {
                        "course-learning-lesson-indicator".to_string()
                    };
                    let indicator_text = if is_completed { "Done".to_string() } else { lesson.sort_order.to_string() };
                    let aria = format!(
                        "{}{}{}",
                        lesson.title,
                        if is_completed { ", completed" } else { "" },
                        if is_active { ", current lesson" } else { "" }
                    );
                    lesson_views.push(view! {
                        <a
                            class=if is_active { "course-learning-lesson active" } else { "course-learning-lesson" }
                            href=lesson_url(&course_slug, lesson)
                            aria-current=if is_active { Some("page") } else { None }
                            aria-label=aria
                        >
                            <span class=indicator_class>{indicator_text}</span>
                            <span class="course-learning-lesson-title">{lesson.title.clone()}</span>
                            <span class="course-learning-lesson-state">{if is_completed { "Completed" } else { "" }}</span>
                        </a>
                    }.into_any());
                }
                children.push(view! { <div class="course-learning-lessons">{lesson_views}</div> }.into_any());
                if let Some((pl_module, pl)) = project_lesson {
                    if pl_module.id == module.id {
                        let completed_project = project_state
                            .as_ref()
                            .map(|s| s.completed_code.len() == PROJECT_STEPS.len())
                            .unwrap_or(false);
                        children.push(view! {
                            <section class="course-learning-project-section">
                                <p class="course-learning-project-label">"FINAL PROJECT"</p>
                                <a
                                    class=if project_active { "course-learning-project active" } else { "course-learning-project" }
                                    href=format!("{}?project=1", lesson_url(&course_slug, pl))
                                    aria-current=if project_active { Some("page") } else { None }
                                    aria-label=format!("Final Project: Personal Introduction Generator{}", if completed_project { ", completed" } else { "" })
                                >
                                    <span class=if completed_project { "course-learning-project-icon completed" } else { "course-learning-project-icon" }>{if completed_project { "✓" } else { "✦" }}</span>
                                    <span class="course-learning-project-title">"Personal Introduction Generator"</span>
                                    <span class="course-learning-project-state">{if completed_project { "Completed" } else { "Start Final Project · 7 coding steps" }}</span>
                                </a>
                            </section>
                        }.into_any());
                    }
                }
            }
            module_views.push(view! {
                <details class="course-learning-module" data-module-id=module.id.clone() open=open>
                    {children}
                </details>
            }.into_any());
        }
        view! {
            <aside class="course-learning-sidebar" id="courseLearningSidebar">
                <p class="course-learning-sidebar-label">"COURSE OUTLINE"</p>
                {progress_widget(completed_count, total_lessons, "Course progress", "course-learning-sidebar-progress")}
                <nav class="course-learning-modules branched-menu" aria-label="Course modules and lessons">
                    {module_views}
                </nav>
            </aside>
        }
    };
    let main_view: AnyView = if project_active {
        match (&project_state, project_lesson) {
            (Some(state), Some((_m, pl))) => {
                let back = lesson_url(&course_slug, pl);
                let action_url = format!("{back}/project");
                view! { <main class="course-learning-main">{project_workspace(course, &back, &action_url, state)}</main> }.into_any()
            }
            _ => view! { <main class="course-learning-main"><div class="course-learning-reading"><p class="course-learning-empty">"The guided project is not available for this course."</p></div></main> }.into_any(),
        }
    } else {
        match selected {
            Some((module, lesson)) => {
                let lesson_index = all_lessons.iter().position(|(_, l)| l.id == lesson.id).unwrap_or(0);
                let is_completed = detail.completed_ids.contains(&lesson.id);
                let practice = if course.slug.as_deref() == Some(PYTHON_COURSE_SLUG) && module.sort_order == 1 {
                    python_practice(lesson.sort_order as u32)
                } else {
                    None
                };
                let content = if is_python_project_lesson(
                    course.slug.as_deref(),
                    module.sort_order,
                    lesson.sort_order,
                    &lesson.content,
                ) {
                    strip_embedded_python_project(&lesson.content)
                } else if lesson.content.is_empty() {
                    "No lesson content is available yet.".to_string()
                } else {
                    lesson.content.clone()
                };
                view! {
                    <main class="course-learning-main">
                        <div class="course-learning-reading">
                            <p class="course-learning-breadcrumb">{format!("{} · Lesson {}", module.title, lesson.sort_order)}</p>
                            <h1 class="course-learning-lesson-heading" tabindex="-1" autofocus=true>{lesson.title.clone()}</h1>
                            <div class="lesson-markdown">{render_lesson_markdown(&content)}</div>
                            {practice.map(|p| practice_widget(&p, &course_slug, &slugify_rust(&lesson.title), &pstate)).into_any()}
                            <nav class="course-learning-controls" aria-label="Lesson navigation">
                                {if lesson_index > 0 {
                                    view! { <a class="btn btn-outline btn-sm" href=lesson_url(&course_slug, all_lessons[lesson_index - 1].1)>"Previous lesson"</a> }.into_any()
                                } else {
                                    view! { <button class="btn btn-outline btn-sm" type="button" disabled=true>"Previous lesson"</button> }.into_any()
                                }}
                                {if lesson_index + 1 < all_lessons.len() {
                                    view! { <a class="btn btn-primary btn-sm" href=lesson_url(&course_slug, all_lessons[lesson_index + 1].1)>"Next lesson"</a> }.into_any()
                                } else {
                                    view! { <button class="btn btn-primary btn-sm" type="button" disabled=true>"End of course"</button> }.into_any()
                                }}
                            </nav>
                            {if complete_error {
                                view! { <p class="course-learning-complete">"Lesson completion could not be saved (the database may be missing the lesson_progress permission). Please try again later."</p> }.into_any()
                            } else if is_completed {
                                view! { <p class="course-learning-complete">"Lesson completed and saved."</p> }.into_any()
                            } else {
                                view! {
                                    <form class="course-learning-complete-action" method="post" action=format!("{}/complete", lesson_url(&course_slug, lesson))>
                                        <button class="btn btn-primary btn-sm" type="submit">"Mark lesson as complete"</button>
                                    </form>
                                }.into_any()
                            }}
                        </div>
                    </main>
                }.into_any()
            }
            None => {
                view! {
                    <main class="course-learning-main">
                        <div class="course-learning-reading">
                            <p class="course-learning-eyebrow">"YOUR COURSE"</p>
                            <h1 class="course-learning-welcome" tabindex="-1" autofocus=true>{course_title.clone()}</h1>
                            <p class="course-learning-description">{course.description.clone().unwrap_or_else(|| "Choose a lesson from the course outline to begin.".to_string())}</p>
                            {if enrolled && !all_lessons.is_empty() {
                                let resume = all_lessons
                                    .iter()
                                    .find(|(_, l)| !detail.completed_ids.contains(&l.id));
                                let (target, label) = match resume {
                                    Some((_, l)) => (*l, "Continue course"),
                                    None => (all_lessons[0].1, "Review course"),
                                };
                                view! { <a class="btn btn-primary" href=lesson_url(&course_slug, target)>{label}</a> }.into_any()
                            } else if !enrolled {
                                view! { <p class="course-learning-empty">"Enroll in this course to access lesson content."</p> }.into_any()
                            } else {
                                view! { <p class="course-learning-empty">"No published lessons are available in this course yet."</p> }.into_any()
                            }}
                        </div>
                    </main>
                }.into_any()
            }
        }
    };
    view! {
        <dialog id="courseDialog" class="course-dialog course-learning-dialog" aria-labelledby="courseDialogTitle" open=true>
            <div class="course-dialog-inner course-learning-inner">
                <input type="checkbox" id="courseSidebarToggle" class="course-learning-menu-toggle" />
                <header class="course-learning-topbar">
                    <a class="course-learning-brand" href="/dashboard" aria-label="EduNexa dashboard">
                        <img class="brand-mark" src="/assets/logos/logo-obj-white.svg" alt="" width="31" height="22" />
                        <img class="brand-word" src="/assets/logos/whitetext-transparentbg.svg" alt="EduNexa" width="93" height="18" />
                    </a>
                    <div class="course-learning-identity">
                        <h2 id="courseDialogTitle">{course_title.clone()}</h2>
                    </div>
                    <div id="courseLearningProgress" class="course-learning-progress" aria-live="polite">{overall}</div>
                    <label class="course-learning-menu" for="courseSidebarToggle" aria-controls="courseLearningSidebar">"Course outline"</label>
                    <a class="btn btn-outline btn-sm course-learning-return" href="/courses">"Return to dashboard"</a>
                </header>
                <div class=if project_active { "course-learning-layout python-project-open" } else { "course-learning-layout" }>
                    {sidebar_view}
                    <label class="course-learning-backdrop" for="courseSidebarToggle" aria-label="Close course outline"></label>
                    {main_view}
                </div>
            </div>
        </dialog>
        
    }.into_any()
}

fn build_dialog_for(
    src: &LessonSource,
    lesson_slug_param: Option<String>,
    resume_flag: bool,
    project_flag: bool,
    pstate_raw: &str,
    complete_error: bool,
) -> Option<AnyView> {
    let course = src.course.as_ref()?;
    let detail = src.detail.as_ref()?;
    let enrolled = src
        .catalogue
        .enrollments
        .iter()
        .any(|e| e.course_id == course.id);
    let all_lessons: Vec<(&ModuleData, &LessonData)> = detail
        .modules
        .iter()
        .flat_map(|m| m.lessons.iter().map(move |l| (m, l)))
        .collect();
    let selected_lesson_id = if let Some(slug) = &lesson_slug_param {
        all_lessons
            .iter()
            .find(|(_, l)| slugify_rust(&l.title) == *slug)
            .map(|(_, l)| l.id.clone())
    } else if resume_flag {
        all_lessons
            .iter()
            .find(|(_, l)| !detail.completed_ids.contains(&l.id))
            .map(|(_, l)| l.id.clone())
            .or_else(|| all_lessons.first().map(|(_, l)| l.id.clone()))
    } else {
        None
    };
    let project_lesson = detail.modules.iter().find_map(|m| {
        m.lessons
            .iter()
            .find(|l| {
                is_python_project_lesson(
                    course.slug.as_deref(),
                    m.sort_order,
                    l.sort_order,
                    &l.content,
                )
            })
            .map(|l| (m, l))
    });
    let project_active = project_flag && project_lesson.is_some();
    let project_state = match (&project_lesson, ssr_session_user()) {
        (Some((_m, pl)), Some(user)) => Some(project_state_get(&format!(
            "{}:{}",
            user.sub, pl.id
        ))),
        _ => None,
    };
    let pstate = decode_pstate(pstate_raw);
    Some(build_lesson_dialog(
        course,
        detail,
        enrolled,
        selected_lesson_id,
        project_lesson,
        project_active,
        project_state,
        pstate,
        complete_error,
    ))
}

fn language_class(language: &str) -> &'static str {
    let value = language.to_lowercase();
    if value.contains("python") {
        "media-python"
    } else if value.contains("java") {
        "media-java"
    } else if value.contains("c++") || value == "c" {
        "media-c"
    } else {
        "media-dsa"
    }
}

fn progress_percent(progress: (usize, usize)) -> usize {
    let (completed, total) = progress;
    if total == 0 {
        0
    } else {
        ((completed as f64 / total as f64) * 100.0).round() as usize
    }
}

fn course_card(course: &Course, enrolled: bool, progress: Option<(usize, usize)>) -> impl IntoView {
    let title = course.title.clone().unwrap_or_default();
    let language = course.programming_language.clone().unwrap_or_default();
    let level = course.level.clone().unwrap_or_default();
    let price = course.price_inr.unwrap_or(0.0);
    let slug_source = course.slug.clone().unwrap_or_else(|| slugify_rust(&title));
    let slug = slugify_rust(&slug_source);
    let (completed, total) = progress.unwrap_or((0, 0));
    let percent = progress_percent((completed, total));
    view! {
        <article class="course-card" data-course-id=course.id.clone() data-title=title.clone() data-level=level.clone() data-language=language.clone() data-price=format!("{price}")>
            <div class=format!("course-media {}", language_class(&language)) aria-hidden="true">
                <span class="media-glyph">{language.chars().take(3).collect::<String>()}</span>
                <span class="media-code">{"</>"}</span>
            </div>
            <div class="course-body">
                <div class="course-row">
                    <span class=format!("badge level-badge level-{}", level.to_lowercase())>{level.clone()}</span>
                    <span class="course-hours">{language.clone()}</span>
                </div>
                <h3 class="course-title">{title.clone()}</h3>
                <p class="course-desc">{course.description.clone().unwrap_or_else(|| "Explore the course curriculum and lessons.".to_string())}</p>
                {if enrolled {
                    view! { <p class="course-meta">{format!("{completed} of {total} lessons completed")}</p> }.into_any()
                } else {
                    view! { <p class="course-meta">"Structured modules and lessons"</p> }.into_any()
                }}
                <div class="course-foot">
                    <span class="price">{format_price_inr(price)}</span>
                    {if enrolled {
                        view! {
                            <a class="btn btn-primary btn-sm" href=format!("/courses/{slug}?resume=1")>
                                {if total > 0 && percent >= 100 { "Review course" } else { "Continue" }}
                            </a>
                        }.into_any()
                    } else if price == 0.0 {
                        view! {
                            <form method="post" action="/courses/enroll" style="display:contents">
                                <input type="hidden" name="course_id" value=course.id.clone() />
                                <button class="btn btn-primary btn-sm" type="submit">"Enroll"</button>
                            </form>
                        }.into_any()
                    } else {
                        view! {
                            <button class="btn btn-outline btn-sm" type="button" disabled=true>"Paid enrollment unavailable"</button>
                        }.into_any()
                    }}
                    <a class="btn btn-outline btn-sm" href=format!("/courses/{slug}")>"View curriculum"</a>
                </div>
            </div>
        </article>
    }
}

fn my_course_card(course: &Course, progress: (usize, usize)) -> impl IntoView {
    let title = course.title.clone().unwrap_or_default();
    let language = course.programming_language.clone().unwrap_or_default();
    let slug_source = course.slug.clone().unwrap_or_else(|| slugify_rust(&title));
    let slug = slugify_rust(&slug_source);
    let (completed, total) = progress;
    let percent = progress_percent(progress);
    let complete = total > 0 && percent == 100;
    view! {
        <article class="my-card" data-course-id=course.id.clone()>
            <div class="my-head">
                <div class=format!("my-media {}-sm", language_class(&language)) aria-hidden="true"></div>
                <div class="my-copy">
                    <h3 class="my-title">{title.clone()}</h3>
                    <div class="my-status">
                        <span class="status status-done-soft">{if complete { "Completed" } else { "In Progress" }}</span>
                        <span class="body-sm">{format!("• {percent}% completed")}</span>
                    </div>
                </div>
            </div>
            <div class="progress" role="progressbar" aria-label=format!("{title} progress") aria-valuemin="0" aria-valuemax="100" aria-valuenow=format!("{percent}")>
                <span class="progress-bar" style=format!("width: {percent}%;")></span>
            </div>
            <p class="my-meta body-sm">
                {if total > 0 {
                    format!("{completed} of {total} lessons complete")
                } else {
                    "No published lessons yet".to_string()
                }}
            </p>
            <div class="my-foot">
                {if total == 0 {
                    view! { <button class="btn btn-primary btn-sm" type="button" disabled=true>"Continue learning"</button> }.into_any()
                } else {
                    view! {
                        <a class="btn btn-primary btn-sm" href=format!("/courses/{slug}?resume=1")>
                            {if complete { "Review course" } else { "Continue learning" }}
                        </a>
                    }.into_any()
                }}
            </div>
        </article>
    }
}

#[cfg(feature = "ssr")]
fn oauth_google_href() -> String {
    let host = use_context::<axum::http::request::Parts>()
        .and_then(|parts| {
            parts
                .headers
                .get(axum::http::header::HOST)
                .and_then(|v| v.to_str().ok())
                .map(|s| s.to_string())
        })
        .unwrap_or_else(|| "127.0.0.1:3000".to_string());
    format!("{SUPABASE_URL}/auth/v1/authorize?provider=google&redirect_to=http://{host}/login")
}

#[cfg(not(feature = "ssr"))]
fn oauth_google_href() -> String {
    format!("{SUPABASE_URL}/auth/v1/authorize?provider=google&redirect_to=http://127.0.0.1:3000/login")
}

#[cfg(feature = "ssr")]
async fn sb_is_admin(user: &SessionUser) -> bool {
    let resp = http_client()
        .post(format!("{SUPABASE_URL}/rest/v1/rpc/is_course_admin"))
        .header("apikey", SUPABASE_PUBLISHABLE_KEY)
        .bearer_auth(&user.token)
        .json(&serde_json::json!({}))
        .send()
        .await;
    match resp {
        Ok(r) => r.json::<bool>().await.unwrap_or(false),
        Err(_) => false,
    }
}

#[cfg(not(feature = "ssr"))]
async fn sb_is_admin(_user: &SessionUser) -> bool {
    false
}

#[derive(Clone, Debug, Default, serde::Serialize, serde::Deserialize)]
pub struct CompetitionLite {
    pub id: String,
    pub title: String,
    pub description: Option<String>,
    pub status: Option<String>,
}

#[derive(Clone, Debug, Default, serde::Serialize, serde::Deserialize)]
pub struct SearchData {
    pub courses: Vec<Course>,
    pub competitions: Vec<CompetitionLite>,
}

#[cfg(feature = "ssr")]
async fn load_search_data(user: &SessionUser) -> SearchData {
    let courses = load_courses_cached(&user.token).await;
    let competitions: Vec<CompetitionLite> = sb_get(
        &user.token,
        "/rest/v1/competitions?select=id,title,description,status&status=neq.cancelled&order=start_at.asc",
    )
    .await
    .unwrap_or_default();
    SearchData { courses, competitions }
}

#[cfg(not(feature = "ssr"))]
async fn load_search_data(_user: &SessionUser) -> SearchData {
    SearchData::default()
}

#[component]
fn SearchPage() -> impl IntoView {
    let query = leptos_router::hooks::use_query_map();
    let q = query.with(|p| p.get("q").unwrap_or_default());
    let data = Resource::new(
        || (),
        move |()| async move {
            match ssr_session_user() {
                Some(user) => load_search_data(&user).await,
                None => SearchData::default(),
            }
        },
    );
    let q_for_view = q.clone();
    view! {
        <Title text="Search - EduNexa" />
        <Stylesheet href="/assets/raycast/tokens.css" />
        <Stylesheet href="/assets/raycast/base.css" />
        <Stylesheet href="/assets/raycast/app-shell.css" />
        <Stylesheet href="/assets/raycast/app-ui.css" />
        <Stylesheet href="/assets/raycast/glass.css" />
        <Stylesheet href="/assets/edunexa-glass-island.css" />
        <div class="dash-layout">
            <Sidebar active="" />
            <div class="main">
                <Topbar title="Search" subtitle="" search_action="/search" search_value=q.clone() />
                <main class="content">
                    <Suspense fallback=|| view! {
                        <section class="panel">
                            <div class="panel-head"><h2>"Results"</h2></div>
                            <p class="caption" role="status">"Searching..."</p>
                        </section>
                    }>
                        {move || {
                            data.get().map(|d| {
                                let q = q_for_view.clone();
                                let tokens: Vec<String> = q
                                    .to_lowercase()
                                    .split_whitespace()
                                    .map(|t| t.to_string())
                                    .collect();
                                let matches_tokens = |fields: &[String]| -> bool {
                                    if tokens.is_empty() {
                                        return true;
                                    }
                                    let haystack = fields.join(" ").to_lowercase();
                                    tokens.iter().all(|t| haystack.contains(t))
                                };
                                let rank_of = |title: &str| -> usize {
                                    let t = title.to_lowercase();
                                    let needle = q.trim().to_lowercase();
                                    if !needle.is_empty() && t.starts_with(&needle) {
                                        3
                                    } else if !needle.is_empty() && t.contains(&needle) {
                                        2
                                    } else {
                                        1
                                    }
                                };
                                const PAGES: [(&str, &str, &str, &str); 5] = [
                                    ("Dashboard", "Overview, stats and recent activity", "/dashboard", "dashboard overview home stats activity progress"),
                                    ("Courses", "Course catalog and your learning", "/courses", "courses course catalog lessons learning enroll modules"),
                                    ("Competitions", "Contests, exams and leaderboard", "/competitions", "competitions competition contests exams leaderboard ranking points"),
                                    ("Profile", "Personal details, certificates and badges", "/profile", "profile account certificates certificate badges achievements details"),
                                    ("Settings", "Account, password and preferences", "/settings", "settings account password preferences email security"),
                                ];
                                let mut page_hits: Vec<(&str, &str, &str)> = PAGES
                                    .iter()
                                    .filter(|(title, hint, _href, terms)| {
                                        matches_tokens(&[title.to_string(), hint.to_string(), terms.to_string()])
                                    })
                                    .map(|(title, hint, href, _terms)| (*title, *hint, *href))
                                    .collect();
                                page_hits.sort_by_key(|(title, _, _)| std::cmp::Reverse(rank_of(title)));
                                let mut course_hits: Vec<&Course> = d
                                    .courses
                                    .iter()
                                    .filter(|c| {
                                        matches_tokens(&[
                                            c.title.clone().unwrap_or_default(),
                                            c.description.clone().unwrap_or_default(),
                                            c.level.clone().unwrap_or_default(),
                                            c.programming_language.clone().unwrap_or_default(),
                                        ])
                                    })
                                    .collect();
                                course_hits.sort_by_key(|c| {
                                    std::cmp::Reverse(rank_of(c.title.as_deref().unwrap_or("")))
                                });
                                course_hits.truncate(4);
                                let mut comp_hits: Vec<&CompetitionLite> = d
                                    .competitions
                                    .iter()
                                    .filter(|c| {
                                        matches_tokens(&[
                                            c.title.clone(),
                                            c.description.clone().unwrap_or_default(),
                                            c.status.clone().unwrap_or_default(),
                                        ])
                                    })
                                    .collect();
                                comp_hits.sort_by_key(|c| std::cmp::Reverse(rank_of(&c.title)));
                                comp_hits.truncate(3);
                                let any_hits = !page_hits.is_empty()
                                    || !course_hits.is_empty()
                                    || !comp_hits.is_empty();
                                view! {
                                    {if q.trim().is_empty() {
                                        view! { <p class="caption" role="status">"Type to search courses, competitions and pages."</p> }.into_any()
                                    } else if !any_hits {
                                        view! { <p class="caption" role="status">{format!("No results for “{q}”.")}</p> }.into_any()
                                    } else {
                                        view! { <span></span> }.into_any()
                                    }}
                                    {if !page_hits.is_empty() {
                                        view! {
                                            <section class="panel">
                                                <div class="panel-head"><h2>"Pages"</h2></div>
                                                <ul class="search-results">
                                                    {page_hits.iter().map(|(title, hint, href)| {
                                                        view! {
                                                            <li>
                                                                <a class="panel-link" href=*href>{*title}</a>
                                                                <span class="caption">{*hint}</span>
                                                            </li>
                                                        }.into_any()
                                                    }).collect::<Vec<_>>()}
                                                </ul>
                                            </section>
                                        }.into_any()
                                    } else {
                                        view! { <span></span> }.into_any()
                                    }}
                                    {if !course_hits.is_empty() {
                                        view! {
                                            <section class="panel">
                                                <div class="panel-head"><h2>"Courses"</h2></div>
                                                <ul class="search-results">
                                                    {course_hits.iter().map(|course| {
                                                        let meta = [course.level.clone().unwrap_or_default(), course.programming_language.clone().unwrap_or_default()]
                                                            .iter().filter(|s| !s.is_empty()).map(|s| s.as_str()).collect::<Vec<_>>().join(" · ");
                                                        let href = format!("/courses/{}", slugify_rust(&course.slug.clone().filter(|s| !s.is_empty()).unwrap_or_else(|| course.title.clone().unwrap_or_default())));
                                                        view! {
                                                            <li>
                                                                <a class="panel-link" href=href>{course.title.clone().unwrap_or_default()}</a>
                                                                <span class="caption">{if meta.is_empty() { "Course".to_string() } else { meta }}</span>
                                                            </li>
                                                        }.into_any()
                                                    }).collect::<Vec<_>>()}
                                                </ul>
                                            </section>
                                        }.into_any()
                                    } else {
                                        view! { <span></span> }.into_any()
                                    }}
                                    {if !comp_hits.is_empty() {
                                        view! {
                                            <section class="panel">
                                                <div class="panel-head"><h2>"Competitions"</h2></div>
                                                <ul class="search-results">
                                                    {comp_hits.iter().map(|comp| {
                                                        let hint = match &comp.status {
                                                            Some(status) if !status.is_empty() => format!("Competition · {status}"),
                                                            _ => "Competition".to_string(),
                                                        };
                                                        view! {
                                                            <li>
                                                                <a class="panel-link" href=format!("/competitions?q={}", pct_encode(&comp.title))>{comp.title.clone()}</a>
                                                                <span class="caption">{hint}</span>
                                                            </li>
                                                        }.into_any()
                                                    }).collect::<Vec<_>>()}
                                                </ul>
                                            </section>
                                        }.into_any()
                                    } else {
                                        view! { <span></span> }.into_any()
                                    }}
                                }
                            })
                        }}
                    </Suspense>
                </main>
            </div>
        </div>
        <p class="toast" data-glass="panel" id="toast" role="status" aria-live="polite"></p>
        
        
    }
}

// ---- Page data loaders (overview/competitions/profile/admin/exam) ----
#[cfg(feature = "ssr")]
async fn sb_post<T>(token: &str, path: &str, body: serde_json::Value) -> Option<T>
where
    T: serde::de::DeserializeOwned,
{
    http_client()
        .post(format!("{SUPABASE_URL}{path}"))
        .header("apikey", SUPABASE_PUBLISHABLE_KEY)
        .bearer_auth(token)
        .json(&body)
        .send()
        .await
        .ok()?
        .error_for_status()
        .ok()?
        .json::<T>()
        .await
        .ok()
}

#[cfg(feature = "ssr")]
fn parse_dt(value: &str) -> Option<chrono::DateTime<chrono::Local>> {
    chrono::DateTime::parse_from_rfc3339(value)
        .ok()
        .map(|d| d.with_timezone(&chrono::Local))
}

fn epoch_of(value: &str) -> i64 {
    #[cfg(feature = "ssr")]
    {
        return chrono::DateTime::parse_from_rfc3339(value)
            .map(|d| d.timestamp())
            .unwrap_or(i64::MIN);
    }
    #[allow(unreachable_code)]
    i64::MIN
}

fn fmt_date_med(value: &str) -> String {
    #[cfg(feature = "ssr")]
    {
        if let Some(dt) = parse_dt(value) {
            return dt.format("%-d %b %Y").to_string();
        }
    }
    "Date unavailable".to_string()
}

fn fmt_datetime_med(value: &str) -> String {
    #[cfg(feature = "ssr")]
    {
        if let Some(dt) = parse_dt(value) {
            let lower = dt.format("%-d %b %Y, %-I:%M %p").to_string();
            return lower.replace("AM", "am").replace("PM", "pm");
        }
    }
    "Date not available".to_string()
}

fn fmt_month_year(value: &str) -> Option<String> {
    #[cfg(feature = "ssr")]
    {
        if let Some(dt) = parse_dt(value) {
            return Some(dt.format("%b %Y").to_string());
        }
    }
    None
}

fn greeting_part() -> &'static str {
    #[cfg(feature = "ssr")]
    {
        use chrono::Timelike;
        return match chrono::Local::now().hour() {
            0..12 => "morning",
            12..17 => "afternoon",
            _ => "evening",
        };
    }
    #[allow(unreachable_code)]
    "evening"
}

#[cfg(feature = "ssr")]
fn ssr_cookie_value(name: &str) -> Option<String> {
    let parts = use_context::<axum::http::request::Parts>()?;
    let cookie = parts.headers.get(axum::http::header::COOKIE)?.to_str().ok()?;
    for part in cookie.split(';') {
        let part = part.trim();
        let Some(eq) = part.find('=') else { continue; };
        if part[..eq].trim() == name {
            return Some(percent_decode_str(&part[eq + 1..]));
        }
    }
    None
}

#[cfg(not(feature = "ssr"))]
fn ssr_cookie_value(_name: &str) -> Option<String> {
    None
}

#[derive(Clone, Debug, Default, serde::Serialize, serde::Deserialize)]
pub struct CompetitionRow {
    pub id: String,
    pub title: String,
    pub description: Option<String>,
    pub status: String,
    pub start_at: String,
    pub end_at: Option<String>,
    pub registration_deadline: Option<String>,
    pub points_available: i64,
    pub registered_count: i64,
    pub is_registered: bool,
}

#[derive(Clone, Debug, Default, serde::Serialize, serde::Deserialize)]
pub struct AttemptRow {
    pub id: String,
    pub competition_id: String,
    pub score: Option<f64>,
    pub correct_answers: i64,
    pub total_questions: i64,
    pub points_awarded: f64,
    pub submitted_at: String,
}

#[derive(Clone, Debug, Default, serde::Serialize, serde::Deserialize)]
pub struct LeaderboardRow {
    pub rank: i64,
    pub is_you: bool,
    pub full_name: Option<String>,
    pub total_points: f64,
}

#[derive(Clone, Debug, Default, serde::Serialize, serde::Deserialize)]
pub struct ProfileFull {
    pub full_name: Option<String>,
    pub mobile: Option<String>,
    pub college: Option<String>,
    pub degree: Option<String>,
    pub created_at: Option<String>,
    pub courses_completed: Option<f64>,
    pub completed_courses: Option<f64>,
    pub points: Option<f64>,
    pub total_points: Option<f64>,
    pub rank: Option<f64>,
    pub streak: Option<f64>,
    pub streak_days: Option<f64>,
    pub weekly_champion: Option<bool>,
    pub problem_solver: Option<bool>,
}

#[derive(Clone, Debug, Default, serde::Serialize, serde::Deserialize)]
pub struct SnapshotData {
    pub catalogue: CatalogueData,
    pub profile: Option<ProfileFull>,
    pub competitions: Vec<CompetitionRow>,
    pub attempts: Vec<AttemptRow>,
    pub leaderboard: Vec<LeaderboardRow>,
}

#[derive(Clone, Debug, Default, serde::Serialize, serde::Deserialize)]
pub struct CompetitionsData {
    pub competitions: Vec<CompetitionRow>,
    pub attempts: Vec<AttemptRow>,
    pub leaderboard: Vec<LeaderboardRow>,
}

#[cfg(feature = "ssr")]
async fn load_profile_full(user: &SessionUser) -> Option<ProfileFull> {
    if let Some(cached) = user_cache_get("profile", &user.sub) {
        return Some(cached);
    }
    let rows: Vec<ProfileFull> = sb_get(
        &user.token,
        &format!("/rest/v1/student_profiles?select=*&id=eq.{}", user.sub),
    )
    .await?;
    let out = rows.into_iter().next();
    if let Some(p) = &out {
        user_cache_put("profile", &user.sub, p.clone());
    }
    out
}
#[cfg(not(feature = "ssr"))]
async fn load_profile_full(_user: &SessionUser) -> Option<ProfileFull> {
    None
}

#[cfg(feature = "ssr")]
async fn load_competitions_data(user: &SessionUser) -> CompetitionsData {
    if let Some(cached) = user_cache_get("competitions", &user.sub) {
        return cached;
    }
    let attempts_path = format!(
        "/rest/v1/competition_attempts?select=id,competition_id,score,correct_answers,total_questions,points_awarded,submitted_at&student_id=eq.{}&order=submitted_at.desc",
        user.sub
    );
    let (competitions, attempts, leaderboard): (
        Option<Vec<CompetitionRow>>,
        Option<Vec<AttemptRow>>,
        Option<Vec<LeaderboardRow>>,
    ) = tokio::join!(
        sb_post(&user.token, "/rest/v1/rpc/list_competitions", serde_json::json!({})),
        sb_get(&user.token, &attempts_path),
        sb_post(
            &user.token,
            "/rest/v1/rpc/get_leaderboard",
            serde_json::json!({ "p_limit": 10 })
        )
    );
    let data = CompetitionsData {
        competitions: competitions.unwrap_or_default(),
        attempts: attempts.unwrap_or_default(),
        leaderboard: leaderboard.unwrap_or_default(),
    };
    user_cache_put("competitions", &user.sub, data.clone());
    data
}
#[cfg(not(feature = "ssr"))]
async fn load_competitions_data(_user: &SessionUser) -> CompetitionsData {
    CompetitionsData::default()
}

#[cfg(feature = "ssr")]
async fn load_snapshot(user: &SessionUser) -> SnapshotData {
    let (catalogue, profile, comps) = tokio::join!(
        load_catalogue_data(user),
        load_profile_full(user),
        load_competitions_data(user)
    );
    SnapshotData {
        catalogue,
        profile,
        competitions: comps.competitions,
        attempts: comps.attempts,
        leaderboard: comps.leaderboard,
    }
}

#[cfg(not(feature = "ssr"))]
async fn load_snapshot(_user: &SessionUser) -> SnapshotData {
    SnapshotData::default()
}

#[derive(Clone, Debug, Default, serde::Serialize, serde::Deserialize)]
pub struct AdminCourse {
    pub id: String,
    pub title: String,
    pub programming_language: Option<String>,
    pub level: Option<String>,
    pub price_inr: Option<f64>,
    pub is_published: bool,
    pub price_approved: bool,
    pub price_approved_by: Option<String>,
    pub price_approved_by_name: Option<String>,
    pub price_approved_at: Option<String>,
    pub module_count: i64,
    pub lesson_count: i64,
}

#[cfg(feature = "ssr")]
async fn load_admin_courses(user: &SessionUser) -> Vec<AdminCourse> {
    if let Some(cached) = user_cache_get("admincourses", &user.sub) {
        return cached;
    }
    let out: Vec<AdminCourse> = sb_post(
        &user.token,
        "/rest/v1/rpc/admin_list_courses",
        serde_json::json!({}),
    )
    .await
    .unwrap_or_default();
    user_cache_put("admincourses", &user.sub, out.clone());
    out
}
#[cfg(not(feature = "ssr"))]
async fn load_admin_courses(_user: &SessionUser) -> Vec<AdminCourse> {
    Vec::new()
}

#[derive(Clone, Debug, Default, serde::Deserialize)]
struct AdminContentRow {
    module_id: String,
    module_title: String,
    module_description: Option<String>,
    module_sort_order: i64,
    lesson_id: Option<String>,
    lesson_title: Option<String>,
    lesson_content: Option<String>,
    lesson_sort_order: Option<i64>,
    lesson_is_published: Option<bool>,
}

#[cfg(feature = "ssr")]
async fn load_admin_content(user: &SessionUser, course_id: &str) -> Vec<ModuleData> {
    let rows: Vec<AdminContentRow> = sb_post(
        &user.token,
        "/rest/v1/rpc/admin_get_course_content",
        serde_json::json!({ "p_course_id": course_id }),
    )
    .await
    .unwrap_or_default();
    let mut modules: Vec<ModuleData> = Vec::new();
    for row in rows {
        let idx = match modules.iter().position(|m| m.id == row.module_id) {
            Some(i) => i,
            None => {
                modules.push(ModuleData {
                    id: row.module_id.clone(),
                    title: row.module_title.clone(),
                    description: row.module_description.clone(),
                    sort_order: row.module_sort_order,
                    lessons: Vec::new(),
                });
                modules.len() - 1
            }
        };
        if let (Some(lid), Some(ltitle)) = (&row.lesson_id, &row.lesson_title) {
            modules[idx].lessons.push(LessonData {
                id: lid.clone(),
                title: ltitle.clone(),
                content: row.lesson_content.clone().unwrap_or_default(),
                sort_order: row.lesson_sort_order.unwrap_or(0),
                is_published: row.lesson_is_published.unwrap_or(false),
            });
        }
    }
    modules
}

#[cfg(not(feature = "ssr"))]
async fn load_admin_content(_user: &SessionUser, _course_id: &str) -> Vec<ModuleData> {
    Vec::new()
}

#[derive(Clone, Debug, Default, serde::Serialize, serde::Deserialize)]
pub struct CompetitionQuestion {
    pub id: String,
    pub question_text: String,
    pub options: Vec<serde_json::Value>,
}

#[cfg(feature = "ssr")]
async fn load_exam_questions(user: &SessionUser, competition_id: &str) -> Vec<CompetitionQuestion> {
    sb_post(
        &user.token,
        "/rest/v1/rpc/get_competition_questions",
        serde_json::json!({ "p_competition_id": competition_id }),
    )
    .await
    .unwrap_or_default()
}

#[cfg(not(feature = "ssr"))]
async fn load_exam_questions(_user: &SessionUser, _competition_id: &str) -> Vec<CompetitionQuestion> {
    Vec::new()
}

fn option_value(option: &serde_json::Value) -> String {
    match option {
        serde_json::Value::String(s) => s.clone(),
        serde_json::Value::Number(n) => n.to_string(),
        serde_json::Value::Object(map) => map
            .get("value")
            .or_else(|| map.get("id"))
            .map(|v| match v {
                serde_json::Value::String(s) => s.clone(),
                serde_json::Value::Number(n) => n.to_string(),
                _ => String::new(),
            })
            .unwrap_or_default(),
        _ => String::new(),
    }
}

fn option_label(option: &serde_json::Value) -> String {
    match option {
        serde_json::Value::String(s) => s.clone(),
        serde_json::Value::Number(n) => n.to_string(),
        serde_json::Value::Object(map) => map
            .get("label")
            .or_else(|| map.get("text"))
            .or_else(|| map.get("value"))
            .or_else(|| map.get("id"))
            .map(|v| match v {
                serde_json::Value::String(s) => s.clone(),
                serde_json::Value::Number(n) => n.to_string(),
                _ => String::new(),
            })
            .unwrap_or_default(),
        _ => String::new(),
    }
}

#[component]
fn ClientEffects() -> impl IntoView {
    #[cfg(feature = "hydrate")]
    Effect::new(move |_| {
        install_client_effects();
        || {}
    });
    view! { <span></span> }
}

#[cfg(not(feature = "hydrate"))]
fn install_client_effects() {}

#[cfg(feature = "hydrate")]
fn install_client_effects() {
    use std::cell::RefCell;
    use std::rc::Rc;
    use wasm_bindgen::{closure::Closure, JsCast};

    let Some(window) = web_sys::window() else { return };
    let Some(document) = window.document() else { return };
    let html_doc: web_sys::HtmlDocument = document.clone().unchecked_into();
    if let Ok(cookie) = html_doc.cookie() {
        if cookie.split(';').any(|c| c.trim() == "pref_reduceMotion=1") {
            if let Some(root) = document.document_element() {
                let _ = root.class_list().add_1("reduce-motion");
            }
        }
    }

    let reduced_motion = window
        .match_media("(prefers-reduced-motion: reduce)")
        .ok()
        .flatten()
        .map(|m| m.matches())
        .unwrap_or(false);
    let fine_pointer = window
        .match_media("(pointer: fine)")
        .ok()
        .flatten()
        .map(|m| m.matches())
        .unwrap_or(false);

    // --- Motion reveals (port of raycast/motion.js) ---
    let revealables: Vec<web_sys::Element> = document
        .query_selector_all("[data-reveal]")
        .map(|list| {
            (0..list.length())
                .filter_map(|i| list.item(i).and_then(|v| v.dyn_into::<web_sys::Element>().ok()))
                .collect()
        })
        .unwrap_or_default();
    if reduced_motion {
        for el in &revealables {
            let _ = el.class_list().add_1("is-visible");
        }
    } else {
        if let Some(root) = document.document_element() {
            let _ = root.class_list().add_1("motion-ready");
        }
        let cb = Closure::wrap(Box::new(move |entries: js_sys::Array, _observer: js_sys::Object| {
            for i in 0..entries.length() {
                let entry = entries.get(i);
                let intersecting = js_sys::Reflect::get(&entry, &"isIntersecting".into())
                    .ok()
                    .and_then(|v| v.as_bool())
                    .unwrap_or(false);
                if !intersecting {
                    continue;
                }
                if let Ok(target) = js_sys::Reflect::get(&entry, &"target".into()) {
                    if let Ok(el) = target.dyn_into::<web_sys::Element>() {
                        let _ = el.class_list().add_1("is-visible");
                    }
                }
            }
        }) as Box<dyn FnMut(js_sys::Array, js_sys::Object)>);
        let init = js_sys::Object::new();
        let _ = js_sys::Reflect::set(&init, &"threshold".into(), &0.15f64.into());
        let _ = js_sys::Reflect::set(&init, &"rootMargin".into(), &"0px 0px -40px".into());
        if let Ok(observer) =
            web_sys::IntersectionObserver::new_with_options({
                let callback_func: &js_sys::Function = cb.as_ref().unchecked_ref();
                callback_func
            }, init.unchecked_ref())
        {
            for el in &revealables {
                let _ = observer.observe(el);
            }
            std::mem::forget(observer);
        }
        cb.forget();
    }
    // Nav scroll state ([data-site-head])
    if let Ok(Some(head)) = document.query_selector("[data-site-head]") {
        let update = {
            let head = head.clone();
            move || {
                let y = web_sys::window()
                    .and_then(|w| w.scroll_y().ok())
                    .unwrap_or(0.0);
                if y > 8.0 {
                    let _ = head.set_attribute("data-scrolled", "");
                } else {
                    let _ = head.remove_attribute("data-scrolled");
                }
            }
        };
        update();
        let update2 = Rc::new(update);
        let cb = Closure::wrap(Box::new(move |_e: web_sys::Event| {
            update2();
        }) as Box<dyn FnMut(web_sys::Event)>);
        let _ = window.add_event_listener_with_callback("scroll", cb.as_ref().unchecked_ref());
        cb.forget();
    }

    // --- Glass pointer tracking (port of raycast/glass.js) ---
    if fine_pointer && !reduced_motion {
        let current: Rc<RefCell<Option<web_sys::Element>>> = Rc::new(RefCell::new(None));
        let cur = current.clone();
        let cb = Closure::wrap(Box::new(move |event: web_sys::Event| {
            let pe: web_sys::PointerEvent = event.unchecked_into();
            let Some(target) = pe.target() else { return };
            let Ok(el) = target.dyn_into::<web_sys::Element>() else { return };
            let surface = el.closest("[data-glass]").ok().flatten();
            let mut guard = cur.borrow_mut();
            match &surface {
                Some(s) => {
                    if let Some(prev) = guard.as_ref() {
                        if wasm_bindgen::JsValue::from(s.clone()) != wasm_bindgen::JsValue::from(prev.clone()) {
                            if let Ok(prev_el) = prev.clone().dyn_into::<web_sys::HtmlElement>() {
                                let _ = prev_el.style().set_property("--glass-light", "0");
                            }
                        }
                    }
                    let rect = s.get_bounding_client_rect();
                    let x = (pe.client_x() as f64 - rect.x()).round() as i64;
                    let y = (pe.client_y() as f64 - rect.y()).round() as i64;
                    let html_el: web_sys::HtmlElement = s.clone().unchecked_into();
                    let style = html_el.style();
                    let _ = style.set_property("--glass-x", &format!("{x}px"));
                    let _ = style.set_property("--glass-y", &format!("{y}px"));
                    let _ = style.set_property("--glass-light", "1");
                    *guard = Some(s.clone());
                }
                None => {
                    if let Some(prev) = guard.take() {
                        if let Ok(prev_el) = prev.dyn_into::<web_sys::HtmlElement>() {
                            let _ = prev_el.style().set_property("--glass-light", "0");
                        }
                    }
                }
            }
        }) as Box<dyn FnMut(web_sys::Event)>);
        let _ = document.add_event_listener_with_callback("pointermove", cb.as_ref().unchecked_ref());
        cb.forget();
    }

    // --- Editor highlight + tab + scroll sync (delegated) ---
    {
        let cb = Closure::wrap(Box::new(move |event: web_sys::Event| {
            let Some(target) = event.target() else { return };
            let Ok(el) = target.dyn_into::<web_sys::Element>() else { return };
            if !el.matches(".python-editor-input").unwrap_or(false) {
                return;
            }
            let Ok(ta) = el.clone().dyn_into::<web_sys::HtmlTextAreaElement>() else { return };
            if let Ok(Some(shell)) = el.closest(".python-editor-shell") {
                if let Ok(Some(code)) = shell.query_selector("code") {
                    code.set_inner_html(&highlight_python_html(&ta.value()));
                }
            }
        }) as Box<dyn FnMut(web_sys::Event)>);
        let _ = document.add_event_listener_with_callback("input", cb.as_ref().unchecked_ref());
        cb.forget();

        let cb_scroll = Closure::wrap(Box::new(move |event: web_sys::Event| {
            let Some(target) = event.target() else { return };
            let Ok(el) = target.dyn_into::<web_sys::Element>() else { return };
            if !el.matches(".python-editor-input").unwrap_or(false) {
                return;
            }
            if let Ok(Some(shell)) = el.closest(".python-editor-shell") {
                if let Ok(Some(pre)) = shell.query_selector("pre") {
                    for prop in ["scrollTop", "scrollLeft"] {
                        if let Ok(v) = js_sys::Reflect::get(el.as_ref(), &prop.into()) {
                            let _ = js_sys::Reflect::set(pre.as_ref(), &prop.into(), &v);
                        }
                    }
                }
            }
        }) as Box<dyn FnMut(web_sys::Event)>);
        let opts = js_sys::Object::new();
        let _ = js_sys::Reflect::set(&opts, &"capture".into(), &true.into());
        let _ = document.add_event_listener_with_callback_and_add_event_listener_options(
            "scroll",
            cb_scroll.as_ref().unchecked_ref(),
            opts.unchecked_ref(),
        );
        cb_scroll.forget();

        let cb_key = Closure::wrap(Box::new(move |event: web_sys::Event| {
            let ke: web_sys::KeyboardEvent = event.clone().unchecked_into();
            if ke.key() != "Tab" {
                return;
            }
            let Some(target) = event.target() else { return };
            let Ok(el) = target.dyn_into::<web_sys::Element>() else { return };
            if !el.matches(".python-editor-input").unwrap_or(false) {
                return;
            }
            ke.prevent_default();
            let Ok(ta) = el.dyn_into::<web_sys::HtmlTextAreaElement>() else { return };
            let start = ta.selection_start().ok().flatten().unwrap_or(0);
            let end = ta.selection_end().ok().flatten().unwrap_or(start);
            if let Ok(f) = js_sys::Reflect::get(ta.as_ref(), &"setRangeText".into()) {
                if let Ok(func) = f.dyn_into::<js_sys::Function>() {
                    let args = js_sys::Array::new();
                    args.push(&"    ".into());
                    args.push(&start.into());
                    args.push(&end.into());
                    args.push(&"end".into());
                    let _ = func.apply(&ta, &args);
                }
            }
            let init = web_sys::EventInit::new();
            init.set_bubbles(true);
            if let Ok(ev) = web_sys::Event::new_with_event_init_dict("input", &init) {
                let _ = ta.dispatch_event(&ev);
            }
        }) as Box<dyn FnMut(web_sys::Event)>);
        let _ = document.add_event_listener_with_callback("keydown", cb_key.as_ref().unchecked_ref());
        cb_key.forget();
    }

    // --- Cmd/Ctrl+K focuses global search ---
    {
        let cb = Closure::wrap(Box::new(move |event: web_sys::Event| {
            let ke: web_sys::KeyboardEvent = event.clone().unchecked_into();
            if (ke.meta_key() || ke.ctrl_key()) && ke.key().to_lowercase() == "k" {
                ke.prevent_default();
                if let Some(input) = web_sys::window()
                    .and_then(|w| w.document())
                    .and_then(|d| d.get_element_by_id("globalSearch"))
                {
                    if let Ok(el) = input.dyn_into::<web_sys::HtmlElement>() {
                        let _ = el.focus();
                    }
                }
            }
        }) as Box<dyn FnMut(web_sys::Event)>);
        let _ = document.add_event_listener_with_callback("keydown", cb.as_ref().unchecked_ref());
        cb.forget();
    }

    // --- Select auto-submit (course/competition filters) ---
    {
        let cb = Closure::wrap(Box::new(move |event: web_sys::Event| {
            let Some(target) = event.target() else { return };
            let Ok(el) = target.dyn_into::<web_sys::Element>() else { return };
            if !el
                .matches("#filterDifficulty,#filterLanguage,#sortBy,#compSort")
                .unwrap_or(false)
            {
                return;
            }
            if let Ok(form_val) = js_sys::Reflect::get(el.as_ref(), &"form".into()) {
                if let Ok(form) = form_val.dyn_into::<web_sys::HtmlFormElement>() {
                    form.submit();
                }
            }
        }) as Box<dyn FnMut(web_sys::Event)>);
        let _ = document.add_event_listener_with_callback("change", cb.as_ref().unchecked_ref());
        cb.forget();
    }

    // --- Password eye toggles (delegated) ---
    {
        let cb = Closure::wrap(Box::new(move |event: web_sys::Event| {
            let Some(target) = event.target() else { return };
            let Ok(el) = target.dyn_into::<web_sys::Element>() else { return };
            let Ok(Some(btn)) = el.closest(".eye") else { return };
            let input_id = btn
                .get_attribute("data-for")
                .unwrap_or_else(|| "password".to_string());
            let Some(doc) = web_sys::window().and_then(|w| w.document()) else { return };
            let Some(input_el) = doc.get_element_by_id(&input_id) else { return };
            let current = input_el.get_attribute("type").unwrap_or_default();
            let show = current == "password";
            let _ = input_el.set_attribute("type", if show { "text" } else { "password" });
            let _ = btn.set_attribute("aria-pressed", if show { "true" } else { "false" });
            let _ = btn.set_attribute("aria-label", if show { "Hide password" } else { "Show password" });
            let set_display = |icon: web_sys::Element, value: &str| {
                if let Ok(style) = js_sys::Reflect::get(icon.as_ref(), &"style".into()) {
                    let _ = js_sys::Reflect::set(&style, &"display".into(), &value.into());
                }
            };
            if let Ok(Some(open_icon)) = btn.query_selector(".eye-open") {
                set_display(open_icon, if show { "none" } else { "block" });
            } else if let Some(open_icon) = doc.get_element_by_id("eyeOpen") {
                set_display(open_icon, if show { "none" } else { "block" });
            }
            if let Ok(Some(closed_icon)) = btn.query_selector(".eye-closed") {
                set_display(closed_icon, if show { "block" } else { "none" });
            } else if let Some(closed_icon) = doc.get_element_by_id("eyeClosed") {
                set_display(closed_icon, if show { "block" } else { "none" });
            }
            if let Ok(input) = input_el.dyn_into::<web_sys::HtmlElement>() {
                let _ = input.focus();
            }
        }) as Box<dyn FnMut(web_sys::Event)>);
        let _ = document.add_event_listener_with_callback("click", cb.as_ref().unchecked_ref());
        cb.forget();
    }

    // Internal links do full SSR loads: data loaders are SSR-only (client stubs return defaults),
    // so router client-side navigation would render empty pages.
    // shortcut: full reload per internal click; upgrade by converting loaders to #[server] fns for SPA nav.
    {
        let cb = Closure::wrap(Box::new(move |event: web_sys::Event| {
            let me: web_sys::MouseEvent = event.clone().unchecked_into();
            if me.default_prevented() || me.meta_key() || me.ctrl_key() || me.shift_key() || me.alt_key() {
                return;
            }
            let Some(target) = event.target() else { return };
            let Ok(el) = target.dyn_into::<web_sys::Element>() else { return };
            let Ok(Some(a)) = el.closest("a[href]") else { return };
            let href = a.get_attribute("href").unwrap_or_default();
            if !href.starts_with('/') || href.starts_with("//") {
                return;
            }
            if a.get_attribute("target").is_some() || a.get_attribute("download").is_some() {
                return;
            }
            // Lesson links inside the course dialog are swapped in place by
            // course-lesson-nav.js; never force a reload for those, whichever
            // capture listener happened to register first. Other dialog links
            // (Return to dashboard, brand) keep the full-reload behaviour.
            let in_dialog = a
                .closest("dialog.course-learning-dialog")
                .ok()
                .flatten()
                .is_some();
            let path_part = href.split('?').next().unwrap_or("");
            let seg_count = path_part.split('/').filter(|s| !s.is_empty()).count();
            let is_lesson_link = path_part.starts_with("/courses/")
                && (seg_count == 3
                    || (seg_count == 2
                        && (href.contains("project=") || href.contains("resume="))));
            if in_dialog && is_lesson_link {
                return;
            }
            let _ = a.set_attribute("reload", "");
            event.prevent_default();
            event.stop_propagation();
            if let Some(window) = web_sys::window() {
                let _ = window.location().set_href(&href);
            }
        }) as Box<dyn FnMut(web_sys::Event)>);
        let opts = js_sys::Object::new();
        let _ = js_sys::Reflect::set(&opts, &"capture".into(), &true.into());
        let _ = document.add_event_listener_with_callback_and_add_event_listener_options(
            "click",
            cb.as_ref().unchecked_ref(),
            opts.unchecked_ref(),
        );
        cb.forget();
    }

    // --- Misc delegated clicks: copy, dialog close, reset confirm, dead links ---
    {
        let cb = Closure::wrap(Box::new(move |event: web_sys::Event| {
            let Some(target) = event.target() else { return };
            let Ok(el) = target.dyn_into::<web_sys::Element>() else { return };

            if let Ok(Some(btn)) = el.closest(".lesson-copy-button") {
                if let Ok(Some(block)) = btn.closest(".lesson-code-block") {
                    if let Ok(Some(code)) = block.query_selector("code") {
                        if let Ok(text_val) = js_sys::Reflect::get(code.as_ref(), &"innerText".into()) {
                            if let Some(text) = text_val.as_string() {
                                if let Some(window) = web_sys::window() {
                                    if let Ok(navigator) = js_sys::Reflect::get(window.as_ref(), &"navigator".into()) {
                                    if let Ok(clipboard) = js_sys::Reflect::get(&navigator, &"clipboard".into()) {
                                        if let Ok(write) = js_sys::Reflect::get(&clipboard, &"writeText".into()) {
                                            if let Ok(func) = write.dyn_into::<js_sys::Function>() {
                                                let args = js_sys::Array::new();
                                                args.push(&text.into());
                                                if let Ok(promise) = func.apply(&clipboard, &args) {
                                                    if let Ok(catch_fn) = js_sys::Reflect::get(&promise, &"catch".into()).and_then(|f| f.dyn_into::<js_sys::Function>()) {
                                                        let noop = Closure::wrap(Box::new(|_| wasm_bindgen::JsValue::NULL) as Box<dyn FnMut(wasm_bindgen::JsValue) -> wasm_bindgen::JsValue>);
                                                        let catch_args = js_sys::Array::new();
                                                        catch_args.push(noop.as_ref().unchecked_ref());
                                                        let _ = catch_fn.apply(&promise, &catch_args);
                                                        noop.forget();
                                                    }
                                                }
                                            }
                                        }
                                    }
                                    }
                                }
                            }
                        }
                    }
                    btn.set_text_content(Some("Copied"));
                    if let Ok(Some(status)) = block.query_selector(".lesson-copy-status") {
                        status.set_text_content(Some("Code copied to clipboard."));
                    }
                }
                return;
            }

            if let Ok(Some(btn)) = el.closest("[data-close-dialog]") {
                if let Ok(Some(dialog)) = btn.closest("dialog") {
                    if let Ok(dialog_el) = dialog.dyn_into::<web_sys::HtmlDialogElement>() {
                        dialog_el.close();
                    }
                }
                return;
            }

            if let Ok(Some(_btn)) = el.closest("button[value=\"reset-storage\"]") {
                if let Some(window) = web_sys::window() {
                    let allowed = js_sys::Reflect::get(window.as_ref(), &"confirm".into())
                        .ok()
                        .and_then(|f| f.dyn_into::<js_sys::Function>().ok())
                        .map(|func| {
                            let args = js_sys::Array::new();
                            args.push(&"Clear this student's saved project draft and step checkpoints?".into());
                            func.apply(window.as_ref(), &args)
                                .ok()
                                .and_then(|v| v.as_bool())
                                .unwrap_or(true)
                        })
                        .unwrap_or(true);
                    if !allowed {
                        event.prevent_default();
                    }
                }
                return;
            }

            if let Ok(Some(_link)) = el.closest("a[href=\"#\"]") {
                event.prevent_default();
            }
        }) as Box<dyn FnMut(web_sys::Event)>);
        let _ = document.add_event_listener_with_callback("click", cb.as_ref().unchecked_ref());
        cb.forget();
    }

    // --- Dialog upgrade: SSR-open dialogs become modal ---
    if let Ok(list) = document.query_selector_all("dialog[open]") {
        for i in 0..list.length() {
            if let Some(item) = list.item(i) {
                if let Ok(dialog) = item.dyn_into::<web_sys::HtmlDialogElement>() {
                    dialog.close();
                    let _ = dialog.show_modal();
                }
            }
        }
    }
}

#[component]
fn CoursesPage() -> impl IntoView {
    let query = leptos_router::hooks::use_query_map();
    let q = query.with(|p| p.get("q").unwrap_or_default());
    let level = query.with(|p| p.get("level").unwrap_or_else(|| "all".to_string()));
    let language = query.with(|p| p.get("language").unwrap_or_else(|| "all".to_string()));
    let sort = query.with(|p| p.get("sort").unwrap_or_else(|| "title".to_string()));
    let route_params = leptos_router::hooks::use_params_map();
    let rest_param = route_params.with(|p| p.get("rest").unwrap_or_default());
    let (course_slug_param, lesson_slug_param): (Option<String>, Option<String>) =
        match rest_param.split_once('/') {
            Some((c, l)) => (Some(c.to_string()), Some(l.to_string())),
            None => {
                if rest_param.is_empty() {
                    (None, None)
                } else {
                    (Some(rest_param.clone()), None)
                }
            }
        };
    let project_active_flag = query.with(|p| p.get("project").as_deref() == Some("1"));
    let resume_flag = query.with(|p| p.get("resume").as_deref() == Some("1"));
    let pstate_raw = query.with(|p| p.get("pstate").unwrap_or_default());
    let complete_error_flag = query.with(|p| p.get("complete_error").as_deref() == Some("1"));
    let course_slug_for_fetch = course_slug_param.clone();
    let data = Resource::new(
        || (),
        move |()| {
            let course_slug_for_fetch = course_slug_for_fetch.clone();
            async move {
                let Some(user) = ssr_session_user() else {
                    return LessonSource::default();
                };
                let catalogue = load_catalogue_data(&user).await;
                let course = course_slug_for_fetch.as_ref().and_then(|slug| {
                    catalogue
                        .courses
                        .iter()
                        .find(|c| {
                            let source = c
                                .slug
                                .clone()
                                .filter(|s| !s.is_empty())
                                .unwrap_or_else(|| c.title.clone().unwrap_or_default());
                            slugify_rust(&source) == *slug
                        })
                        .cloned()
                });
                let detail = match &course {
                    Some(c) => Some(load_course_detail(&user.token, &user.sub, &c.id).await),
                    None => None,
                };
                LessonSource { catalogue, course, detail }
            }
        },
    );
    let lesson_slug_for_dialog_outer = lesson_slug_param.clone();
    let pstate_for_dialog_outer = pstate_raw.clone();
    let q_cmp = q.clone();
    let level_cmp = level.clone();
    let language_cmp = language.clone();
    let sort_cmp = sort.clone();
    let is_lesson_route = lesson_slug_param.is_some();
    view! {
        <Title text="Courses - EduNexa" />
        <Stylesheet href="/assets/raycast/tokens.css" />
        <Stylesheet href="/assets/raycast/base.css" />
        <Stylesheet href="/assets/raycast/app-shell.css" />
        <Stylesheet href="/assets/raycast/app-ui.css" />
        <Stylesheet href="/assets/raycast/glass.css" />
        <Stylesheet href="/assets/edunexa-glass-island.css" />
        <Stylesheet href="/assets/raycast/page-courses.css" />
        <Stylesheet href="/assets/dashboard-courses.css" />
        <Stylesheet href="/assets/motion/branched-menu.css" />
        <script src="/assets/motion/branched-menu.js" defer=true></script>
        <div class="dash-layout">
            <Sidebar active="courses" />
            <div class="main">
                <Topbar title="Courses" subtitle="Explore & manage your learning journey " search_action="/courses" search_value=q.clone() />
                <main class="content">
                    <Suspense fallback=move || {
                        if is_lesson_route {
                            view! { <section class="explore"><p class="course-learning-loading" role="status">"Loading lesson..."</p></section> }.into_any()
                        } else {
                            view! {
                                <section class="explore" id="courses">
                                    <h2 class="heading-sm">"Explore Courses"</h2>
                                    <p class="body-sm">"Build skills that prepare you for tomorrow."</p>
                                    <p class="empty-state" id="courseLoading" role="status">"Loading published courses..."</p>
                                </section>
                                <section class="my-courses" id="myCourses">
                                    <h2 class="heading-sm">"My Courses"</h2>
                                    <p class="body-sm">"Continue where you left off."</p>
                                    <p class="empty-state" id="myCourseLoading" role="status">"Loading your enrollments..."</p>
                                </section>
                            }.into_any()
                        }
                    }>
                        {move || {
                            data.get().map(|src| {
                                let d = &src.catalogue;
                                let dialog_view = build_dialog_for(
                                    &src,
                                    lesson_slug_for_dialog_outer.clone(),
                                    resume_flag,
                                    project_active_flag,
                                    &pstate_for_dialog_outer,
                                    complete_error_flag,
                                );
                                let q = q_cmp.clone();
                                let level = level_cmp.clone();
                                let language = language_cmp.clone();
                                let sort = sort_cmp.clone();
                                let enrolled_ids: std::collections::HashSet<String> =
                                    d.enrollments.iter().map(|e| e.course_id.clone()).collect();
                                let mut languages: Vec<String> = Vec::new();
                                for course in &d.courses {
                                    if let Some(lang) = &course.programming_language {
                                        if !lang.is_empty() && !languages.contains(lang) {
                                            languages.push(lang.clone());
                                        }
                                    }
                                }
                                languages.sort();
                                let effective_language = if language != "all"
                                    && !languages.contains(&language)
                                {
                                    "all".to_string()
                                } else {
                                    language.clone()
                                };
                                let mut filtered: Vec<Course> = d
                                    .courses
                                    .iter()
                                    .filter(|course| {
                                        let text = format!(
                                            "{} {} {}",
                                            course.title.clone().unwrap_or_default(),
                                            course.description.clone().unwrap_or_default(),
                                            course.programming_language.clone().unwrap_or_default()
                                        )
                                        .to_lowercase();
                                        (q.is_empty() || text.contains(&q.to_lowercase()))
                                            && (effective_language == "all"
                                                || course.programming_language.as_deref()
                                                    == Some(effective_language.as_str()))
                                            && (level == "all"
                                                || course.level.as_deref() == Some(level.as_str()))
                                    })
                                    .cloned()
                                    .collect();
                                match sort.as_str() {
                                    "price" => filtered.sort_by(|a, b| {
                                        a.price_inr
                                            .unwrap_or(0.0)
                                            .partial_cmp(&b.price_inr.unwrap_or(0.0))
                                            .unwrap_or(std::cmp::Ordering::Equal)
                                    }),
                                    "level" => filtered.sort_by_key(|c| {
                                        level_order(c.level.as_deref().unwrap_or(""))
                                    }),
                                    _ => filtered.sort_by(|a, b| {
                                        a.title
                                            .clone()
                                            .unwrap_or_default()
                                            .to_lowercase()
                                            .cmp(&b.title.clone().unwrap_or_default().to_lowercase())
                                    }),
                                }
                                let my_courses: Vec<(&Course, (usize, usize))> = d
                                    .enrollments
                                    .iter()
                                    .filter_map(|e| {
                                        d.courses
                                            .iter()
                                            .find(|c| c.id == e.course_id)
                                            .map(|c| {
                                                (
                                                    c,
                                                    d.progress
                                                        .get(&e.course_id)
                                                        .copied()
                                                        .unwrap_or((0, 0)),
                                                )
                                            })
                                    })
                                    .collect();
                                view! {
                                    <section class="explore" id="courses">
                                        <h2 class="heading-sm">"Explore Courses"</h2>
                                        <p class="body-sm">"Build skills that prepare you for tomorrow."</p>
                                        <form class="course-toolbar" method="get" action="/courses">
                                            <div class="control course-search">
                                                <input id="courseSearch" name="q" type="search" placeholder="Search courses by keyword, topic, or language..." aria-label="Search courses" value=q.clone() />
                                            </div>
                                            <select class="select" id="filterDifficulty" name="level" aria-label="Filter by difficulty">
                                                <option value="all" selected=level == "all">"Difficulty: All"</option>
                                                <option value="Basic" selected=level == "Basic">"Basic"</option>
                                                <option value="Intermediate" selected=level == "Intermediate">"Intermediate"</option>
                                                <option value="Advanced" selected=level == "Advanced">"Advanced"</option>
                                            </select>
                                            <select class="select" id="filterLanguage" name="language" aria-label="Filter by programming language">
                                                <option value="all" selected=effective_language == "all">"Language: All"</option>
                                                {languages.iter().map(|lang| {
                                                    view! {
                                                        <option value=lang.clone() selected=*lang == effective_language>{lang.clone()}</option>
                                                    }
                                                }).collect::<Vec<_>>()}
                                            </select>
                                            <select class="select" id="sortBy" name="sort" aria-label="Sort courses">
                                                <option value="title" selected=sort == "title">"Sort by: Title"</option>
                                                <option value="price" selected=sort == "price">"Price: Low to high"</option>
                                                <option value="level" selected=sort == "level">"Difficulty"</option>
                                            </select>
                                        </form>
                                        
                                        <div class="chips" id="topicChips" role="group" aria-label="Topics">
                                            <a class=if effective_language == "all" { "chip active" } else { "chip" } href=courses_href(&q, &level, "all", &sort) aria-pressed=if effective_language == "all" { "true" } else { "false" }>"All Courses"</a>
                                            {languages.iter().map(|lang| {
                                                let active = *lang == effective_language;
                                                view! {
                                                    <a class=if active { "chip active" } else { "chip" } href=courses_href(&q, &level, lang, &sort) aria-pressed=if active { "true" } else { "false" }>{lang.clone()}</a>
                                                }
                                            }).collect::<Vec<_>>()}
                                        </div>
                                        <div class="course-grid" id="courseGrid">
                                            {filtered.iter().map(|course| {
                                                let enrolled = enrolled_ids.contains(&course.id);
                                                let progress = d.progress.get(&course.id).copied();
                                                course_card(course, enrolled, progress).into_any()
                                            }).collect::<Vec<_>>()}
                                        </div>
                                        {if filtered.is_empty() {
                                            view! { <p class="empty-state" id="courseEmpty">"No courses match your filters."</p> }.into_any()
                                        } else {
                                            view! { <p class="empty-state" id="courseEmpty" hidden=true>"No courses match your filters."</p> }.into_any()
                                        }}
                                    </section>
                                    <section class="my-courses" id="myCourses">
                                        <h2 class="heading-sm">"My Courses"</h2>
                                        <p class="body-sm">"Continue where you left off."</p>
                                        {if my_courses.is_empty() {
                                            view! {
                                                <p class="empty-state" id="myCourseLoading" hidden=true>"Loading your enrollments..."</p>
                                                <div class="my-grid" id="myCourseGrid"></div>
                                                <p class="empty-state" id="myCourseEmpty">"You have not enrolled in any courses yet."</p>
                                            }.into_any()
                                        } else {
                                            view! {
                                                <p class="empty-state" id="myCourseLoading" hidden=true>"Loading your enrollments..."</p>
                                                <div class="my-grid" id="myCourseGrid">
                                                    {my_courses.iter().map(|(course, progress)| {
                                                        my_course_card(course, *progress).into_any()
                                                    }).collect::<Vec<_>>()}
                                                </div>
                                                <p class="empty-state" id="myCourseEmpty" hidden=true>"You have not enrolled in any courses yet."</p>
                                            }.into_any()
                                        }}
                                    </section>
                                    {dialog_view}
                                }
                            })
                        }}
                    </Suspense>
                </main>
            </div>
        </div>
        <p class="toast" data-glass="panel" id="toast" role="status" aria-live="polite"></p>
                
        
    }
}


// ---- Ported pages (remaining static pages, markup converted to Leptos) ----
#[component]
fn LandingPage() -> impl IntoView {
    view! {
        <Title text="EduNexa - Upgrade your skills. Unlock your future." />
        <Stylesheet href="/assets/fonts/inter-var.woff2" />
        <Stylesheet href="/assets/fonts/geist-mono-var.woff2" />
        <Stylesheet href="/assets/raycast/tokens.css" />
        <Stylesheet href="/assets/raycast/base.css" />
        <Stylesheet href="/assets/raycast/nav.css" />
        <Stylesheet href="/assets/raycast/hero.css" />
        <Stylesheet href="/assets/raycast/palette.css" />
        <Stylesheet href="/assets/raycast/tracks.css" />
        <Stylesheet href="/assets/raycast/arena.css" />
        <Stylesheet href="/assets/raycast/closing.css" />
        <Stylesheet href="/assets/raycast/motion.css" />
        <Stylesheet href="/assets/raycast/responsive.css" />
        <Stylesheet href="/assets/raycast/glass.css" />
        <Stylesheet href="/assets/edunexa-glass-island.css" />
        <a class="skip-link" href="#main-content">
            {"Skip to content"}
        </a>
        <header class="site-head" data-site-head=true>
            <div class="nav-shell" data-glass=true>
                <a class="brand" href="/" aria-label="EduNexa home">
                    <img class="brand-mark" src="/assets/logos/logo-obj-white.svg" alt="" width="31" height="22" />
                    <img class="brand-word" src="/assets/logos/whitetext-transparentbg.svg" alt="EduNexa" width="93" height="18" />
                </a>
                <nav class="nav-links" aria-label="Main">
                    <a class="nav-link is-active" href="#top" aria-current="page">
                        {"Home"}
                    </a>
                    <a class="nav-link" href="#tracks">
                        {"Courses"}
                    </a>
                    <a class="nav-link" href="#arena">
                        {"Competitions"}
                    </a>
                    <a class="nav-link" href="#about">
                        {"About"}
                    </a>
                </nav>
                <div class="nav-actions">
                    <a class="login-link" href="/login">
                        {"Log in"}
                    </a>
                    <a class="btn btn-solid btn-sm" href="/register">
                        {"Get started"}
                    </a>
                </div>
            </div>
        </header>
        <main id="main-content" tabindex="-1">
            <script src="/assets/glass-island.js?v=2" defer=true></script>
            <section class="hero" aria-labelledby="hero-title">
                <div class="hero-atmosphere" aria-hidden="true">
                    <span class="hero-glow hero-glow-blue">
                    </span>
                    <span class="hero-glow hero-glow-coral">
                    </span>
                </div>
                <div class="container hero-inner">
                    <h1 class="hero-title" id="hero-title">
                        {"Upgrade your skills."}
                        <br />
                        {"Unlock your future."}
                    </h1>
                    <p class="hero-sub">
                        {"One platform to master programming, compete with talented students and build skills that matter. Designed for Indian college students chasing tech excellence."}
                    </p>
                    <div class="hero-actions">
                        <a class="btn btn-solid btn-lg" href="#tracks">
                            {"Browse tracks "}
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M5 12h14" />
                                <path d="m13 6 6 6-6 6" />
                            </svg>
                        </a>
                        <a class="btn btn-outline btn-lg" href="#arena">
                            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M8 21h8" />
                                <path d="M12 17v4" />
                                <path d="M7 4h10v5a5 5 0 0 1-10 0z" />
                                <path d="M7 5H4v2a3 3 0 0 0 3 3" />
                                <path d="M17 5h3v2a3 3 0 0 1-3 3" />
                            </svg>
                            {" Explore competitions "}
                        </a>
                    </div>
                    <p class="hero-meta">
                        <span>
                            {"Courses"}
                        </span>
                        <span class="meta-dot" aria-hidden="true">
                        </span>
                        <span>
                            {"Competitions"}
                        </span>
                        <span class="meta-dot" aria-hidden="true">
                        </span>
                        <span>
                            {"Mentorship"}
                        </span>
                    </p>
                    <div class="palette-wrap" aria-hidden="true">
                        <div class="palette-glow">
                        </div>
                        <div class="palette" data-glass=true>
                            <div class="palette-search">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <circle cx="11" cy="11" r="6.5" />
                                    <path d="m16 16 4 4" />
                                </svg>
                                <span class="palette-placeholder">
                                    {"Search courses, contests, mentors…"}
                                </span>
                                <span class="keycap">
                                    {"⌘"}
                                </span>
                                <span class="keycap">
                                    {"K"}
                                </span>
                            </div>
                            <div class="palette-body">
                                <p class="palette-label">
                                    {"Quick actions"}
                                </p>
                                <div class="palette-row is-active">
                                    <span class="palette-icon">
                                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                            <path d="m8 8-4 4 4 4" />
                                            <path d="m16 8 4 4-4 4" />
                                            <path d="m13.5 5-3 14" />
                                        </svg>
                                    </span>
                                    <span class="palette-copy">
                                        <strong>
                                            {"Master C Programming"}
                                        </strong>
                                        <small>
                                            {"Course · Beginner"}
                                        </small>
                                    </span>
                                    <span class="palette-trail">
                                        <span class="keycap">
                                            {"⏎"}
                                        </span>
                                    </span>
                                </div>
                                <div class="palette-row">
                                    <span class="palette-icon">
                                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                            <path d="m12 3 9 5-9 5-9-5 9-5Z" />
                                            <path d="m3 12 9 5 9-5" />
                                            <path d="m3 16 9 5 9-5" />
                                        </svg>
                                    </span>
                                    <span class="palette-copy">
                                        <strong>
                                            {"Java & Data Structures"}
                                        </strong>
                                        <small>
                                            {"Course · Intermediate"}
                                        </small>
                                    </span>
                                    <span class="palette-trail">
                                        <span class="keycap">
                                            {"⏎"}
                                        </span>
                                    </span>
                                </div>
                                <div class="palette-row">
                                    <span class="palette-icon">
                                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                            <rect x="3" y="4" width="18" height="16" rx="2" />
                                            <path d="m7 9 3 3-3 3" />
                                            <path d="M13 15h4" />
                                        </svg>
                                    </span>
                                    <span class="palette-copy">
                                        <strong>
                                            {"Python & Advanced Algorithms"}
                                        </strong>
                                        <small>
                                            {"Course · Advanced"}
                                        </small>
                                    </span>
                                    <span class="palette-trail">
                                        <span class="keycap">
                                            {"⏎"}
                                        </span>
                                    </span>
                                </div>
                                <p class="palette-label">
                                    {"Arena"}
                                </p>
                                <div class="palette-row">
                                    <span class="palette-icon">
                                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                            <path d="M8 21h8" />
                                            <path d="M12 17v4" />
                                            <path d="M7 4h10v5a5 5 0 0 1-10 0z" />
                                            <path d="M7 5H4v2a3 3 0 0 0 3 3" />
                                            <path d="M17 5h3v2a3 3 0 0 1-3 3" />
                                        </svg>
                                    </span>
                                    <span class="palette-copy">
                                        <strong>
                                            {"All-India Summer Coding Clash"}
                                        </strong>
                                        <small>
                                            {"Competition · Arena"}
                                        </small>
                                    </span>
                                    <span class="mono-tag">
                                        {"Preview"}
                                    </span>
                                </div>
                            </div>
                            <div class="palette-foot">
                                <span>
                                    <span class="keycap">
                                        {"↑"}
                                    </span>
                                    <span class="keycap">
                                        {"↓"}
                                    </span>
                                    {" Navigate"}
                                </span>
                                <span>
                                    <span class="keycap">
                                        {"⏎"}
                                    </span>
                                    {" Open"}
                                </span>
                                <span>
                                    <span class="keycap">
                                        {"esc"}
                                    </span>
                                    {" Close"}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
            <section class="section track-section" id="tracks" aria-labelledby="tracks-title">
                <div class="container">
                    <div class="section-head">
                        <div class="section-head-copy">
                            <h2 id="tracks-title">
                                {"Master high-demand tech tracks"}
                            </h2>
                            <p>
                                {"Explore your route through India's most in-demand technology stacks, guided by industry mentors and structured for placement-ready skills."}
                            </p>
                        </div>
                        <a class="head-link" href="/courses">
                            {"Browse all courses "}
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M5 12h14" />
                                <path d="m13 6 6 6-6 6" />
                            </svg>
                        </a>
                    </div>
                    <div class="track-grid">
                        <article class="track-card" data-reveal=true data-reveal-delay="0">
                            <div class="track-top">
                                <span class="track-icon">
                                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                        <path d="m8 8-4 4 4 4" />
                                        <path d="m16 8 4 4-4 4" />
                                        <path d="m13.5 5-3 14" />
                                    </svg>
                                </span>
                                <span class="badge">
                                    {"Beginner"}
                                </span>
                            </div>
                            <h3>
                                {"Master C Programming from Scratch"}
                            </h3>
                            <p>
                                {"Build strong fundamentals with pointers, memory management, recursion and hands-on problem solving."}
                            </p>
                            <ul class="track-topics">
                                <li>
                                    {"Pointers"}
                                </li>
                                <li>
                                    {"Memory"}
                                </li>
                                <li>
                                    {"Recursion"}
                                </li>
                            </ul>
                            <a class="card-link" href="/courses">
                                {"Explore track "}
                                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <path d="M5 12h14" />
                                    <path d="m13 6 6 6-6 6" />
                                </svg>
                            </a>
                        </article>
                        <article class="track-card" data-reveal=true data-reveal-delay="1">
                            <div class="track-top">
                                <span class="track-icon">
                                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                        <path d="m12 3 9 5-9 5-9-5 9-5Z" />
                                        <path d="m3 12 9 5 9-5" />
                                        <path d="m3 16 9 5 9-5" />
                                    </svg>
                                </span>
                                <span class="badge">
                                    {"Intermediate"}
                                </span>
                            </div>
                            <h3>
                                {"Java & Data Structures Mastery"}
                            </h3>
                            <p>
                                {"Go from object-oriented basics to arrays, trees, graphs and the interview patterns that use them."}
                            </p>
                            <ul class="track-topics">
                                <li>
                                    {"OOP"}
                                </li>
                                <li>
                                    {"Trees"}
                                </li>
                                <li>
                                    {"Graphs"}
                                </li>
                            </ul>
                            <a class="card-link" href="/courses">
                                {"Explore track "}
                                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <path d="M5 12h14" />
                                    <path d="m13 6 6 6-6 6" />
                                </svg>
                            </a>
                        </article>
                        <article class="track-card" data-reveal=true data-reveal-delay="2">
                            <div class="track-top">
                                <span class="track-icon">
                                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                        <rect x="3" y="4" width="18" height="16" rx="2" />
                                        <path d="m7 9 3 3-3 3" />
                                        <path d="M13 15h4" />
                                    </svg>
                                </span>
                                <span class="badge">
                                    {"Advanced"}
                                </span>
                            </div>
                            <h3>
                                {"Python & Advanced Algorithms"}
                            </h3>
                            <p>
                                {"Work through dynamic programming, graph algorithms and complexity analysis with Python."}
                            </p>
                            <ul class="track-topics">
                                <li>
                                    {"DP"}
                                </li>
                                <li>
                                    {"Graphs"}
                                </li>
                                <li>
                                    {"Complexity"}
                                </li>
                            </ul>
                            <a class="card-link" href="/courses">
                                {"Explore track "}
                                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <path d="M5 12h14" />
                                    <path d="m13 6 6 6-6 6" />
                                </svg>
                            </a>
                        </article>
                    </div>
                </div>
            </section>
            <section class="section arena-section" id="arena" aria-labelledby="arena-title">
                <div class="container">
                    <div class="arena-shell" data-reveal=true>
                        <div class="arena-copy">
                            <h2 id="arena-title">
                                {"Think. Code. Triumph."}
                            </h2>
                            <p>
                                {"Enter the All-India live coding arena. Solve real problems, climb the leaderboard and turn practice into placement-ready proof."}
                            </p>
                            <a class="btn btn-solid" href="/competitions">
                                {"Open the arena "}
                                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <path d="M5 12h14" />
                                    <path d="m13 6 6 6-6 6" />
                                </svg>
                            </a>
                        </div>
                        <div class="arena-list">
                            <div class="arena-item">
                                <span class="arena-item-icon">
                                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                        <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
                                    </svg>
                                </span>
                                <div class="arena-item-copy">
                                    <strong>
                                        {"Live contests"}
                                    </strong>
                                    <p>
                                        {"Compete in real time against students across India."}
                                    </p>
                                </div>
                                <span class="mono-tag">
                                    {"Arena"}
                                </span>
                            </div>
                            <div class="arena-item">
                                <span class="arena-item-icon">
                                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                        <path d="M4 20V10" />
                                        <path d="M10 20V4" />
                                        <path d="M16 20v-7" />
                                        <path d="M22 20H2" />
                                    </svg>
                                </span>
                                <div class="arena-item-copy">
                                    <strong>
                                        {"Leaderboards"}
                                    </strong>
                                    <p>
                                        {"See where you stand and what to solve next."}
                                    </p>
                                </div>
                                <span class="mono-tag">
                                    {"Ranked"}
                                </span>
                            </div>
                            <div class="arena-item">
                                <span class="arena-item-icon">
                                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                        <circle cx="12" cy="12" r="8" />
                                        <circle cx="12" cy="12" r="4" />
                                        <circle cx="12" cy="12" r="1" />
                                    </svg>
                                </span>
                                <div class="arena-item-copy">
                                    <strong>
                                        {"Placement challenges"}
                                    </strong>
                                    <p>
                                        {"Practice the patterns that interviews actually test."}
                                    </p>
                                </div>
                                <span class="mono-tag">
                                    {"Open"}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
            <section class="section cta-section" aria-labelledby="cta-title">
                <div class="container">
                    <div class="cta-panel" data-reveal=true>
                        <div class="cta-copy">
                            <h2 id="cta-title">
                                {"Your next achievement starts here."}
                            </h2>
                            <p>
                                {"Join the EduNexa student ecosystem and learn beyond limits."}
                            </p>
                        </div>
                        <a class="btn btn-solid btn-lg" href="/register">
                            {"Create your account "}
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M5 12h14" />
                                <path d="m13 6 6 6-6 6" />
                            </svg>
                        </a>
                    </div>
                </div>
            </section>
        </main>
        <footer class="site-foot">
            <div class="container foot-inner">
                <section class="foot-about" id="about" aria-labelledby="about-title">
                    <h2 class="foot-about-title" id="about-title">
                        {"About EduNexa"}
                    </h2>
                    <p>
                        {"EduNexa is a student ecosystem for Indian college students: structured programming tracks, an all-India coding arena and mentorship in one place."}
                    </p>
                </section>
                <div class="foot-top">
                    <a class="brand brand-foot" href="/" aria-label="EduNexa home">
                        <img class="brand-mark" src="/assets/logos/logo-obj-white.svg" alt="" width="31" height="22" />
                        <img class="brand-word" src="/assets/logos/whitetext-transparentbg.svg" alt="EduNexa" width="93" height="18" />
                    </a>
                    <nav class="foot-links" aria-label="Footer">
                        <a href="#tracks">
                            {"Courses"}
                        </a>
                        <a href="#arena">
                            {"Competitions"}
                        </a>
                        <a href="/login">
                            {"Log in"}
                        </a>
                        <a href="/register">
                            {"Get started"}
                        </a>
                    </nav>
                </div>
                <div class="foot-meta">
                    <span>
                        {"© 2026 EduNexa"}
                    </span>
                    <span class="pipe" aria-hidden="true">
                        {"|"}
                    </span>
                    <span>
                        {"Learn Beyond Limits."}
                    </span>
                    <span class="pipe" aria-hidden="true">
                        {"|"}
                    </span>
                    <span>
                        {"Made for Indian college students."}
                    </span>
                </div>
            </div>
        </footer>
        
        
        
    }
}

#[component]
fn CompetitionsPage() -> impl IntoView {
    let query = leptos_router::hooks::use_query_map();
    let tab = query.with(|p| p.get("tab").unwrap_or_else(|| "all".to_string()));
    let q = query.with(|p| p.get("q").unwrap_or_default());
    let sort = query.with(|p| p.get("sort").unwrap_or_else(|| "default".to_string()));
    let notice = query.with(|p| p.get("notice").unwrap_or_default());
    let data = Resource::new(
        || (),
        move |()| async move {
            match ssr_session_user() {
                Some(user) => Some(load_competitions_data(&user).await),
                None => None,
            }
        },
    );
    let tab_for_view = tab.clone();
    let q_for_view = q.clone();
    let sort_for_view = sort.clone();
    let notice_for_view = notice.clone();
    view! {
        <Title text="Competitions - EduNexa" />
        <Stylesheet href="/assets/raycast/tokens.css" />
        <Stylesheet href="/assets/raycast/base.css" />
        <Stylesheet href="/assets/raycast/app-shell.css" />
        <Stylesheet href="/assets/raycast/app-ui.css" />
        <Stylesheet href="/assets/raycast/glass.css" />
        <Stylesheet href="/assets/edunexa-glass-island.css" />
        <Stylesheet href="/assets/raycast/page-competitions.css" />
        <div class="dash-layout">
            <Sidebar active="competitions" />
            <div class="main">
                <Topbar title="Competitions" subtitle="Compete, climb the ranks and win rewards " search_action="/competitions" search_value=q.clone() />
                <main class="content">
                    <div class="seg-tabs" id="compTabs" role="group" aria-label="Filter competitions">
                        {["all", "live", "upcoming", "past"].iter().map(|f| {
                            let label = match *f {
                                "all" => "All",
                                "live" => "Live",
                                "upcoming" => "Upcoming",
                                _ => "Past",
                            };
                            let href = format!(
                                "/competitions?tab={}&q={}&sort={}",
                                f,
                                pct_encode(&q_for_view),
                                pct_encode(&sort_for_view)
                            );
                            view! {
                                <a
                                    class=if tab == *f { "seg-tab active" } else { "seg-tab" }
                                    href=href
                                    aria-pressed=if tab == *f { "true" } else { "false" }
                                >
                                    {label}
                                </a>
                            }.into_any()
                        }).collect::<Vec<_>>()}
                    </div>
                    <form class="field" method="get" action="/competitions">
                        <input type="hidden" name="tab" value=tab.clone() />
                        <div class="topbar-tools">
                            <div class="control comp-search">
                                <input id="compSearch" name="q" type="search" placeholder="Search competitions..." aria-label="Search competitions" value=q.clone() />
                            </div>
                            <select id="compSort" class="select" name="sort" aria-label="Sort competitions">
                                <option value="default" selected=sort == "default">"Sort: Recent"</option>
                                <option value="points" selected=sort == "points">"Points available"</option>
                                <option value="participants" selected=sort == "participants">"Participants"</option>
                            </select>
                        </div>
                    </form>
                    
                    <Suspense fallback=|| view! {
                        <p class="empty-state" id="compLoading" role="status">"Loading competitions..."</p>
                        <h2 class="sr-only">"Competitions"</h2>
                        <div class="comp-grid" id="compGrid"></div>
                        <p class="empty-state" id="compEmpty" hidden=true>"No competitions match your filters."</p>
                        <section class="panel board-panel">
                            <div class="panel-head">
                                <h2>"Leaderboard"</h2>
                                <span class="caption" id="leaderboardStatus">"Loading leaderboard..."</span>
                            </div>
                            <table class="board-table">
                                <thead><tr><th scope="col">"#"</th><th scope="col">"Student"</th><th scope="col">"Points"</th></tr></thead>
                                <tbody id="leaderboardBody"></tbody>
                            </table>
                            <p class="caption board-note" id="leaderboardNote"></p>
                        </section>
                    }>
                        {move || {
                            data.get().map(|data_opt| {
                                let tab = tab_for_view.clone();
                                let q = q_for_view.clone();
                                let sort = sort_for_view.clone();
                                match data_opt {
                                    None => view! {
                                        <p class="empty-state" id="compLoading" role="status">"Competitions could not be loaded."</p>
                                        <h2 class="sr-only">"Competitions"</h2>
                                        <div class="comp-grid" id="compGrid"></div>
                                        <p class="empty-state" id="compEmpty" hidden=true>"No competitions match your filters."</p>
                                        <section class="panel board-panel">
                                            <div class="panel-head">
                                                <h2>"Leaderboard"</h2>
                                                <span class="caption" id="leaderboardStatus">"Leaderboard unavailable"</span>
                                            </div>
                                            <table class="board-table">
                                                <thead><tr><th scope="col">"#"</th><th scope="col">"Student"</th><th scope="col">"Points"</th></tr></thead>
                                                <tbody id="leaderboardBody"></tbody>
                                            </table>
                                            <p class="caption board-note" id="leaderboardNote">"Could not load leaderboard data."</p>
                                        </section>
                                    }.into_any(),
                                    Some(d) => {
                                        #[cfg(feature = "ssr")]
                                        let now = epoch_of(&chrono::Local::now().to_rfc3339());
                                        #[cfg(not(feature = "ssr"))]
                                        let now = 0;
                                        let query_lower = q.trim().to_lowercase();
                                        let mut visible: Vec<&CompetitionRow> = d
                                            .competitions
                                            .iter()
                                            .filter(|c| {
                                                let status_match = tab == "all"
                                                    || (tab == "past" && c.status == "completed")
                                                    || c.status == tab;
                                                let text = format!("{} {}", c.title, c.description.clone().unwrap_or_default()).to_lowercase();
                                                status_match && (query_lower.is_empty() || text.contains(&query_lower))
                                            })
                                            .collect();
                                        match sort.as_str() {
                                            "points" => visible.sort_by(|a, b| b.points_available.cmp(&a.points_available)),
                                            "participants" => visible.sort_by(|a, b| b.registered_count.cmp(&a.registered_count)),
                                            _ => visible.sort_by_key(|c| epoch_of(&c.start_at)),
                                        }
                                        let board: Vec<&LeaderboardRow> = d
                                            .leaderboard
                                            .iter()
                                            .filter(|r| r.rank <= 10 || r.is_you)
                                            .collect();
                                        let own = d.leaderboard.iter().find(|r| r.is_you);
                                        view! {
                                            <h2 class="sr-only">"Competitions"</h2>
                                            <div class="comp-grid" id="compGrid">
                                                {visible.iter().map(|comp| {
                                                    let attempt = d.attempts.iter().find(|a| a.competition_id == comp.id);
                                                    competition_card(comp, attempt, now).into_any()
                                                }).collect::<Vec<_>>()}
                                            </div>
                                            {if visible.is_empty() {
                                                view! {
                                                    <p class="empty-state" id="compEmpty">
                                                        {if d.competitions.is_empty() {
                                                            "No competitions are scheduled yet. Check back soon."
                                                        } else {
                                                            "No competitions match your filters."
                                                        }}
                                                    </p>
                                                }.into_any()
                                            } else {
                                                view! { <p class="empty-state" id="compEmpty" hidden=true>"No competitions match your filters."</p> }.into_any()
                                            }}
                                            <section class="panel board-panel">
                                                <div class="panel-head">
                                                    <h2>"Leaderboard"</h2>
                                                    <span class="caption" id="leaderboardStatus">"Current competition standings"</span>
                                                </div>
                                                <table class="board-table">
                                                    <thead><tr><th scope="col">"#"</th><th scope="col">"Student"</th><th scope="col">"Points"</th></tr></thead>
                                                    <tbody id="leaderboardBody">
                                                        {board.iter().map(|row| {
                                                            view! {
                                                                <tr class=if row.is_you { Some("me") } else { None }>
                                                                    <td>{row.rank.to_string()}</td>
                                                                    <td>{row.full_name.clone().unwrap_or_else(|| "Student".to_string())}</td>
                                                                    <td>{indian_grouped(row.total_points.round() as i64)}</td>
                                                                </tr>
                                                            }.into_any()
                                                        }).collect::<Vec<_>>()}
                                                    </tbody>
                                                </table>
                                                <p class="caption board-note" id="leaderboardNote">
                                                    {match own {
                                                        Some(row) => format!("Your rank: #{} · {} points", row.rank, indian_grouped(row.total_points.round() as i64)),
                                                        None => "Take part in a competition to appear on the leaderboard.".to_string(),
                                                    }}
                                                </p>
                                            </section>
                                        }.into_any()
                                    }
                                }
                            })
                        }}
                    </Suspense>
                </main>
            </div>
        </div>
        <p class=format!("toast{}", if notice_for_view.is_empty() { "" } else { " show" }) data-glass="panel" id="toast" role="status" aria-live="polite">{notice_for_view.clone()}</p>
        
        
    }
}

fn competition_card(comp: &CompetitionRow, attempt: Option<&AttemptRow>, now: i64) -> AnyView {
    let (status_class, status_label) = match comp.status.as_str() {
        "live" => ("status status-live", "Live now"),
        "completed" => ("badge comp-done", "Completed"),
        _ => ("status status-done", "Upcoming"),
    };
    let time_text = match comp.status.as_str() {
        "upcoming" => format!("Starts {}", fmt_datetime_med(&comp.start_at)),
        "live" => format!("Ends {}", fmt_datetime_med(comp.end_at.as_deref().unwrap_or(""))),
        _ => format!("Ended {}", fmt_datetime_med(comp.end_at.as_deref().unwrap_or(""))),
    };
    let is_live = comp.status == "live"
        && epoch_of(&comp.start_at) <= now
        && comp.end_at.as_deref().map(|e| epoch_of(e) > now).unwrap_or(false);
    let registration_open = comp.status == "upcoming"
        && comp
            .registration_deadline
            .as_deref()
            .map(|d| epoch_of(d) >= now)
            .unwrap_or(false)
        && epoch_of(&comp.start_at) > now;
    view! {
        <article class="comp-card" data-competition-id=comp.id.clone() data-status=comp.status.clone() data-points=format!("{}", comp.points_available) data-participants=format!("{}", comp.registered_count) data-title=comp.title.clone()>
            <div class="comp-top">
                <span class=status_class>{status_label}</span>
                <span class="comp-prize">{format!("{} points", indian_grouped(comp.points_available))}</span>
            </div>
            <h3 class="comp-title">{comp.title.clone()}</h3>
            <p class="comp-meta">{comp.description.clone().unwrap_or_else(|| "Competition details will be announced soon.".to_string())}</p>
            <p class="comp-time">{time_text}</p>
            {if comp.status == "upcoming" {
                view! { <p class="comp-time">{format!("Registration closes {}", fmt_datetime_med(comp.registration_deadline.as_deref().unwrap_or("")))}</p> }.into_any()
            } else {
                view! { <span></span> }.into_any()
            }}
            <div class="comp-foot">
                <span class="caption">{format!("{} registered", indian_grouped(comp.registered_count))}</span>
                {if attempt.is_some() {
                    view! { <a class="btn btn-outline btn-sm" href=format!("/competitions/{}/result", comp.id)>"View result"</a> }.into_any()
                } else if is_live && comp.is_registered {
                    view! { <a class="btn btn-primary btn-sm" href=format!("/competitions/{}/exam", comp.id)>"Start exam"</a> }.into_any()
                } else if comp.status == "upcoming" && comp.is_registered {
                    view! { <button class="btn btn-outline btn-sm" type="button" disabled=true>"Registered"</button> }.into_any()
                } else if registration_open {
                    view! {
                        <form method="post" action="/competitions/register" style="display:contents">
                            <input type="hidden" name="competition_id" value=comp.id.clone() />
                            <button class="btn btn-primary btn-sm" type="submit">"Register"</button>
                        </form>
                    }.into_any()
                } else {
                    view! { <button class="btn btn-outline btn-sm" type="button" disabled=true>"Unavailable"</button> }.into_any()
                }}
            </div>
        </article>
    }.into_any()
}

#[component]
fn ExamPage() -> impl IntoView {
    let params = leptos_router::hooks::use_params_map();
    let competition_id = params.with(|p| p.get("id").unwrap_or_default());
    let query = leptos_router::hooks::use_query_map();
    let err_flag = query.with(|p| p.get("err").as_deref() == Some("1"));
    let competition_id_for_res = competition_id.clone();
    let data = Resource::new(
        move || competition_id_for_res.clone(),
        move |cid| async move {
            let Some(user) = ssr_session_user() else {
                return (None::<String>, Vec::new());
            };
            let comps = load_competitions_data(&user).await;
            let title = comps
                .competitions
                .iter()
                .find(|c| c.id == cid)
                .map(|c| c.title.clone());
            let questions = load_exam_questions(&user, &cid).await;
            (title, questions)
        },
    );
    view! {
        <Title text="Competition - EduNexa" />
        <Stylesheet href="/assets/raycast/tokens.css" />
        <Stylesheet href="/assets/raycast/base.css" />
        <Stylesheet href="/assets/raycast/app-shell.css" />
        <Stylesheet href="/assets/raycast/app-ui.css" />
        <Stylesheet href="/assets/raycast/glass.css" />
        <Stylesheet href="/assets/edunexa-glass-island.css" />
        <Stylesheet href="/assets/raycast/page-competitions.css" />
        <div class="dash-layout">
            <Sidebar active="competitions" />
            <div class="main">
                <Topbar title="Competitions" subtitle="Compete, climb the ranks and win rewards " search_action="/search" search_value=String::new() />
                <main class="content">
                    <a class="btn btn-outline btn-sm" href="/competitions">"Back to competitions"</a>
                    <Suspense fallback=|| view! { <p class="body-sm">"Loading exam questions…"</p> }>
                        {move || {
                            data.get().map(|(title, questions)| {
                                let heading = title.clone().unwrap_or_else(|| "Competition".to_string());
                                view! {
                                    <h2 class="heading-sm" style="margin-top: var(--space-16);">{heading}</h2>
                                    {if err_flag {
                                        view! { <p class="empty-state" role="alert">"The exam could not be submitted."</p> }.into_any()
                                    } else {
                                        view! { <span></span> }.into_any()
                                    }}
                                    {if questions.is_empty() {
                                        view! { <p class="empty-state">"No questions are available for this competition yet."</p> }.into_any()
                                    } else {
                                        view! {
                                            <form method="post" action=format!("/competitions/{}/submit", competition_id)>
                                                {questions.iter().enumerate().map(|(qi, q)| {
                                                    view! {
                                                        <div class="exam-question">
                                                            <p class="caption">{format!("Question {} of {}", qi + 1, questions.len())}</p>
                                                            <h3 class="heading-sm">{q.question_text.clone()}</h3>
                                                            <div class="exam-options">
                                                                {q.options.iter().map(|option| {
                                                                    let value = option_value(option);
                                                                    if value.is_empty() {
                                                                        view! { <span></span> }.into_any()
                                                                    } else {
                                                                        view! {
                                                                            <label class="exam-option">
                                                                                <input type="radio" name=format!("q_{}", q.id) value=value.clone() />
                                                                                <span>{option_label(option)}</span>
                                                                            </label>
                                                                        }.into_any()
                                                                    }
                                                                }).collect::<Vec<_>>()}
                                                            </div>
                                                        </div>
                                                    }.into_any()
                                                }).collect::<Vec<_>>()}
                                                <button class="btn btn-primary btn-sm" type="submit">"Submit exam"</button>
                                            </form>
                                        }.into_any()
                                    }}
                                }
                            })
                        }}
                    </Suspense>
                </main>
            </div>
        </div>
        <p class="toast" data-glass="panel" id="toast" role="status" aria-live="polite"></p>
        
        
    }
}

#[component]
fn ResultPage() -> impl IntoView {
    let params = leptos_router::hooks::use_params_map();
    let competition_id = params.with(|p| p.get("id").unwrap_or_default());
    let competition_id_for_res = competition_id.clone();
    let data = Resource::new(
        move || competition_id_for_res.clone(),
        move |cid| async move {
            let Some(user) = ssr_session_user() else {
                return None;
            };
            let comps = load_competitions_data(&user).await;
            let title = comps
                .competitions
                .iter()
                .find(|c| c.id == cid)
                .map(|c| c.title.clone());
            let attempt = comps.attempts.into_iter().find(|a| a.competition_id == cid);
            match (title, attempt) {
                (t, Some(a)) => Some((t, a)),
                _ => None,
            }
        },
    );
    view! {
        <Title text="Competition result - EduNexa" />
        <Stylesheet href="/assets/raycast/tokens.css" />
        <Stylesheet href="/assets/raycast/base.css" />
        <Stylesheet href="/assets/raycast/app-shell.css" />
        <Stylesheet href="/assets/raycast/app-ui.css" />
        <Stylesheet href="/assets/raycast/glass.css" />
        <Stylesheet href="/assets/edunexa-glass-island.css" />
        <Stylesheet href="/assets/raycast/page-competitions.css" />
        <div class="dash-layout">
            <Sidebar active="competitions" />
            <div class="main">
                <Topbar title="Competitions" subtitle="Compete, climb the ranks and win rewards " search_action="/search" search_value=String::new() />
                <main class="content">
                    <a class="btn btn-outline btn-sm" href="/competitions">"Back to competitions"</a>
                    <Suspense fallback=|| view! { <p class="body-sm">"Loading result…"</p> }>
                        {move || {
                            data.get().map(|found| {
                                match found {
                                    Some((title, attempt)) => view! {
                                        <section class="exam-result" style="margin-top: var(--space-16);">
                                            <h3 class="heading-sm">"Competition result"</h3>
                                            {title.map(|t| view! { <p class="body-sm">{t}</p> }.into_any()).unwrap_or_else(|| view! { <span></span> }.into_any())}
                                            <p class="body-sm">{format!("Score: {}", indian_grouped(attempt.score.unwrap_or(0.0).round() as i64))}</p>
                                            <p class="body-sm">{format!("Correct answers: {} of {}", attempt.correct_answers, attempt.total_questions)}</p>
                                            <p class="body-sm">{format!("Points earned: {}", indian_grouped(attempt.points_awarded.round() as i64))}</p>
                                            <p class="caption">{format!("Submitted {}", fmt_datetime_med(&attempt.submitted_at))}</p>
                                        </section>
                                    }.into_any(),
                                    None => view! { <p class="empty-state" style="margin-top: var(--space-16);">"No result yet for this competition."</p> }.into_any(),
                                }
                            })
                        }}
                    </Suspense>
                </main>
            </div>
        </div>
        <p class="toast" data-glass="panel" id="toast" role="status" aria-live="polite"></p>
        
        
    }
}

#[component]
fn ProfilePage() -> impl IntoView {
    let query = leptos_router::hooks::use_query_map();
    let err_name = query.with(|p| p.get("err_name").as_deref() == Some("1"));
    let err_mobile = query.with(|p| p.get("err_mobile").as_deref() == Some("1"));
    let err_college = query.with(|p| p.get("err_college").as_deref() == Some("1"));
    let err_degree = query.with(|p| p.get("err_degree").as_deref() == Some("1"));
    let err_auth = query.with(|p| p.get("err_auth").filter(|s| !s.is_empty()));
    let saved_flag = query.with(|p| p.get("saved").as_deref() == Some("1"));
    let v_name = query.with(|p| p.get("name").unwrap_or_default());
    let v_mobile = query.with(|p| p.get("mobile").unwrap_or_default());
    let v_college = query.with(|p| p.get("college").unwrap_or_default());
    let v_degree = query.with(|p| p.get("degree").unwrap_or_default());
    let toast_text = err_auth
        .clone()
        .unwrap_or_else(|| if saved_flag { "Profile updated.".to_string() } else { String::new() });
    let toast_show = err_auth.is_some() || saved_flag;
    let profile_res = Resource::new(
        || (),
        move |()| async move {
            match ssr_session_user() {
                Some(user) => load_profile_full(&user).await,
                None => None,
            }
        },
    );
    view! {
        <Title text="Profile - EduNexa" />
        <Stylesheet href="/assets/raycast/tokens.css" />
        <Stylesheet href="/assets/raycast/base.css" />
        <Stylesheet href="/assets/raycast/app-shell.css" />
        <Stylesheet href="/assets/raycast/app-ui.css" />
        <Stylesheet href="/assets/raycast/glass.css" />
        <Stylesheet href="/assets/edunexa-glass-island.css" />
        <Stylesheet href="/assets/raycast/page-profile.css" />
        <div class="dash-layout">
            <Sidebar active="profile" />
            <div class="main">
                <Topbar title="Profile" subtitle="Manage your student profile " search_action="/search" search_value=String::new() />
                <main class="content">
                    <Suspense fallback=|| view! { <section class="profile-head card-lite">
                        <span class="avatar avatar-xl" id="profileAvatar" aria-hidden="true">
                            {"S"}
                        </span>
                        <div class="profile-id">
                            <h2 class="heading-sm" id="profileName">
                                {"Student"}
                            </h2>
                            <p class="caption" id="profileEmail">
                            </p>
                            <p class="caption profile-meta" id="profileMeta">
                            </p>
                        </div>
                        <div class="badge-list" id="badgeList" aria-label="Achievements">
                        </div>
                    </section>
                    <section class="profile-stats" aria-label="Profile stats" id="profileStats">
                        <div class="stat-mini" data-stat="member" hidden=true>
                            <span class="stat-label">
                                {"Member since"}
                            </span>
                            <strong class="stat-value" data-stat-value=true>
                                {"–"}
                            </strong>
                        </div>
                        <div class="stat-mini" data-stat="courses" hidden=true>
                            <span class="stat-label">
                                {"Courses completed"}
                            </span>
                            <strong class="stat-value" data-stat-value=true>
                                {"–"}
                            </strong>
                        </div>
                        <div class="stat-mini" data-stat="points" hidden=true>
                            <span class="stat-label">
                                {"Points"}
                            </span>
                            <strong class="stat-value" data-stat-value=true>
                                {"–"}
                            </strong>
                        </div>
                        <div class="stat-mini" data-stat="rank" hidden=true>
                            <span class="stat-label">
                                {"Rank"}
                            </span>
                            <strong class="stat-value" data-stat-value=true>
                                {"–"}
                            </strong>
                        </div>
                        <div class="stat-mini" data-stat="streak" hidden=true>
                            <span class="stat-label">
                                {"Streak"}
                            </span>
                            <strong class="stat-value" data-stat-value=true>
                                {"–"}
                            </strong>
                        </div>
                    </section>
                    <div class="profile-grid">
                        <section class="settings-card">
                            <h2 class="heading-sm">
                                {"Personal details"}
                            </h2>
                            <form id="profileForm" novalidate=true>
                                <div class="field">
                                    <label for="pfName">
                                        {"Full name"}
                                    </label>
                                    <div class="control">
                                        <input id="pfName" name="name" type="text" value="" autocomplete="name" aria-describedby="pfNameErr" />
                                    </div>
                                    <div class="err" id="pfNameErr" role="alert">
                                        {"Enter your full name."}
                                    </div>
                                </div>
                                <div class="field">
                                    <label for="pfEmail">
                                        {"Email"}
                                    </label>
                                    <div class="control">
                                        <input id="pfEmail" name="email" type="email" value="" readonly=true autocomplete="email" />
                                    </div>
                                </div>
                                <div class="field">
                                    <label for="pfMobile">
                                        {"Mobile number"}
                                    </label>
                                    <div class="control">
                                        <input id="pfMobile" name="mobile" type="tel" value="" autocomplete="tel" aria-describedby="pfMobileErr" />
                                    </div>
                                    <div class="err" id="pfMobileErr" role="alert">
                                        {"Enter a valid mobile number."}
                                    </div>
                                </div>
                                <div class="field">
                                    <label for="pfCollege">
                                        {"College / university"}
                                    </label>
                                    <div class="control">
                                        <input id="pfCollege" name="college" type="text" value="" autocomplete="organization" aria-describedby="pfCollegeErr" />
                                    </div>
                                    <div class="err" id="pfCollegeErr" role="alert">
                                        {"Enter your college or university."}
                                    </div>
                                </div>
                                <div class="field">
                                    <label for="pfDegree">
                                        {"Degree / branch"}
                                    </label>
                                    <div class="control">
                                        <input id="pfDegree" name="degree" type="text" value="" aria-describedby="pfDegreeErr" />
                                    </div>
                                    <div class="err" id="pfDegreeErr" role="alert">
                                        {"Enter your degree or branch."}
                                    </div>
                                </div>
                                <div class="form-actions">
                                    <button class="btn btn-primary" type="submit">
                                        {"Save changes"}
                                    </button>
                                    <button class="btn btn-outline" type="reset">
                                        {"Cancel"}
                                    </button>
                                </div>
                            </form>
                        </section>
                        <section class="settings-card">
                            <h2 class="heading-sm">
                                {"Certificates"}
                            </h2>
                            <p class="caption">
                                {"Certificates will appear here when they are available for your account."}
                            </p>
                        </section>
                    </div>
                 }>
                    {move || {
                        profile_res.get().map(|prof_opt| {
                            let profile = prof_opt.unwrap_or_default();
                            let user = ssr_session_user();
                            let display = user
                                .as_ref()
                                .map(display_name_of)
                                .unwrap_or_else(|| "Student".to_string());
                            let name = profile
                                .full_name
                                .clone()
                                .filter(|n| !n.is_empty())
                                .unwrap_or(display);
                            let email = user
                                .as_ref()
                                .map(|u| u.email.clone())
                                .unwrap_or_default();
                            let meta = [profile.college.clone().unwrap_or_default(), profile.degree.clone().unwrap_or_default()]
                                .iter()
                                .filter(|s| !s.is_empty())
                                .map(|s| s.as_str())
                                .collect::<Vec<_>>()
                                .join(" · ");
                            let mut badges: Vec<&str> = Vec::new();
                            if profile.rank == Some(1.0) { badges.push("Rank #1"); }
                            if profile.weekly_champion == Some(true) { badges.push("Weekly Champion"); }
                            if profile.problem_solver == Some(true) { badges.push("Problem Solver"); }
                            if user.is_some() { badges.push("Verified"); }
                            let badges_html = badges.iter().map(|b| format!("<span class=\"badge\">{}</span>", html_escape(b))).collect::<String>();
                            let member_since = profile.created_at.as_deref().and_then(fmt_month_year);
                            let courses_val = profile.courses_completed.or(profile.completed_courses);
                            let points_val = profile.points.or(profile.total_points);
                            let rank_val = profile.rank;
                            let streak_val = profile.streak.or(profile.streak_days);
                            let form_name = if err_name { v_name.clone() } else { profile.full_name.clone().unwrap_or_default() };
                            let form_mobile = if err_mobile { v_mobile.clone() } else { profile.mobile.clone().unwrap_or_default() };
                            let form_college = if err_college { v_college.clone() } else { profile.college.clone().unwrap_or_default() };
                            let form_degree = if err_degree { v_degree.clone() } else { profile.degree.clone().unwrap_or_default() };
                            view! {
                                <section class="profile-head card-lite">
                                    <span class="avatar avatar-xl" id="profileAvatar" aria-hidden="true">{initials_of(&name)}</span>
                                    <div class="profile-id">
                                        <h2 class="heading-sm" id="profileName">{name.clone()}</h2>
                                        <p class="caption" id="profileEmail">{email.clone()}</p>
                                        <p class="caption profile-meta" id="profileMeta">{meta}</p>
                                    </div>
                                    <div class="badge-list" id="badgeList" aria-label="Achievements" hidden=badges.is_empty() inner_html=badges_html></div>
                                </section>
                                <section class="profile-stats" aria-label="Profile stats" id="profileStats">
                                    <div class="stat-mini" data-stat="member" hidden=member_since.is_none()><span class="stat-label">"Member since"</span><strong class="stat-value" data-stat-value>{member_since.clone().unwrap_or_else(|| "–".to_string())}</strong></div>
                                    <div class="stat-mini" data-stat="courses" hidden=courses_val.is_none()><span class="stat-label">"Courses completed"</span><strong class="stat-value" data-stat-value>{courses_val.map(|n| indian_grouped(n.round() as i64)).unwrap_or_else(|| "–".to_string())}</strong></div>
                                    <div class="stat-mini" data-stat="points" hidden=points_val.is_none()><span class="stat-label">"Points"</span><strong class="stat-value" data-stat-value>{points_val.map(|n| indian_grouped(n.round() as i64)).unwrap_or_else(|| "–".to_string())}</strong></div>
                                    <div class="stat-mini" data-stat="rank" hidden=rank_val.is_none()><span class="stat-label">"Rank"</span><strong class="stat-value" data-stat-value>{rank_val.map(|n| format!("#{}", n as i64)).unwrap_or_else(|| "–".to_string())}</strong></div>
                                    <div class="stat-mini" data-stat="streak" hidden=streak_val.is_none()><span class="stat-label">"Streak"</span><strong class="stat-value" data-stat-value>{streak_val.map(|n| format!("{} days", n as i64)).unwrap_or_else(|| "–".to_string())}</strong></div>
                                </section>
                                <div class="profile-grid">
                                    <section class="settings-card">
                                        <h2 class="heading-sm">"Personal details"</h2>
                                        <form id="profileForm" novalidate=true method="post" action="/profile">
                                            <div class="field">
                                                <label for="pfName">"Full name"</label>
                                                <div class="control"><input id="pfName" name="name" type="text" value=form_name.clone() autocomplete="name" aria-describedby="pfNameErr" class=if err_name { "invalid" } else { "" } aria-invalid=if err_name { "true" } else { "false" } /></div>
                                                <div class=if err_name { "err show" } else { "err" } id="pfNameErr" role="alert">"Enter your full name."</div>
                                            </div>
                                            <div class="field">
                                                <label for="pfEmail">"Email"</label>
                                                <div class="control"><input id="pfEmail" name="email" type="email" value=email.clone() readonly=true autocomplete="email" /></div>
                                            </div>
                                            <div class="field">
                                                <label for="pfMobile">"Mobile number"</label>
                                                <div class="control"><input id="pfMobile" name="mobile" type="tel" value=form_mobile.clone() autocomplete="tel" aria-describedby="pfMobileErr" class=if err_mobile { "invalid" } else { "" } aria-invalid=if err_mobile { "true" } else { "false" } /></div>
                                                <div class=if err_mobile { "err show" } else { "err" } id="pfMobileErr" role="alert">"Enter a valid mobile number."</div>
                                            </div>
                                            <div class="field">
                                                <label for="pfCollege">"College / university"</label>
                                                <div class="control"><input id="pfCollege" name="college" type="text" value=form_college.clone() autocomplete="organization" aria-describedby="pfCollegeErr" class=if err_college { "invalid" } else { "" } aria-invalid=if err_college { "true" } else { "false" } /></div>
                                                <div class=if err_college { "err show" } else { "err" } id="pfCollegeErr" role="alert">"Enter your college or university."</div>
                                            </div>
                                            <div class="field">
                                                <label for="pfDegree">"Degree / branch"</label>
                                                <div class="control"><input id="pfDegree" name="degree" type="text" value=form_degree.clone() aria-describedby="pfDegreeErr" class=if err_degree { "invalid" } else { "" } aria-invalid=if err_degree { "true" } else { "false" } /></div>
                                                <div class=if err_degree { "err show" } else { "err" } id="pfDegreeErr" role="alert">"Enter your degree or branch."</div>
                                            </div>
                                            <div class="form-actions">
                                                <button class="btn btn-primary" type="submit">"Save changes"</button>
                                                <button class="btn btn-outline" type="reset">"Cancel"</button>
                                            </div>
                                        </form>
                                    </section>
                                    <section class="settings-card">
                                        <h2 class="heading-sm">"Certificates"</h2>
                                        <p class="caption">"Certificates will appear here when they are available for your account."</p>
                                    </section>
                                </div>
                            }
                        })
                    }}
                </Suspense>
                </main>
            </div>
        </div>
        <p class=format!("toast{}", if toast_show { " show" } else { "" }) data-glass="panel" id="toast" role="status" aria-live="polite">{toast_text.clone()}
        </p>
                                
        
    }
}

#[component]
fn SettingsPage() -> impl IntoView {
    let query = leptos_router::hooks::use_query_map();
    let notice = query.with(|p| p.get("notice").unwrap_or_default());
    let pref = |key: &str, default: bool| -> bool {
        ssr_cookie_value(&format!("pref_{key}"))
            .map(|v| v == "1")
            .unwrap_or(default)
    };
    let pref_course_updates = pref("courseUpdates", true);
    let pref_competition_alerts = pref("competitionAlerts", true);
    let pref_weekly_digest = pref("weeklyDigest", false);
    let pref_community_replies = pref("communityReplies", true);
    let pref_product_news = pref("productNews", false);
    let pref_show_email = pref("showEmail", false);
    let pref_reduce_motion = pref("reduceMotion", false);
    let visibility_value = ssr_cookie_value("pref_visibility").unwrap_or_else(|| "public".to_string());
    let account_email = ssr_session_user().map(|u| u.email.clone()).unwrap_or_default();
    let toast_text = match notice.as_str() {
        "prefs_saved" => "Preferences saved.".to_string(),
        "reset_sent" => format!("Reset link sent to {}.", account_email),
        "delete_disabled" => "Account deletion is disabled in this build.".to_string(),
        "reset_failed" => "Could not send the reset link.".to_string(),
        other if !other.is_empty() => other.to_string(),
        _ => String::new(),
    };
    let toast_show = !toast_text.is_empty();
    view! {
        <Title text="Settings - EduNexa" />
        <Stylesheet href="/assets/raycast/tokens.css" />
        <Stylesheet href="/assets/raycast/base.css" />
        <Stylesheet href="/assets/raycast/app-shell.css" />
        <Stylesheet href="/assets/raycast/app-ui.css" />
        <Stylesheet href="/assets/raycast/glass.css" />
        <Stylesheet href="/assets/edunexa-glass-island.css" />
        <Stylesheet href="/assets/raycast/page-settings.css" />
        <div class="dash-layout">
            <Sidebar active="settings" />
            <div class="main">
                <Topbar title="Settings" subtitle="Manage your account and preferences " search_action="/search" search_value=String::new() />
                <main class="content">
                    <div class="settings-layout">
                        <nav class="settings-nav" aria-label="Settings sections">
                            <a class="settings-nav-link active" href="#settings-account">
                                {"Account"}
                            </a>
                            <a class="settings-nav-link" href="#settings-notifications">
                                {"Notifications"}
                            </a>
                            <a class="settings-nav-link" href="#settings-privacy">
                                {"Privacy"}
                            </a>
                            <a class="settings-nav-link" href="#settings-appearance">
                                {"Appearance"}
                            </a>
                            <a class="settings-nav-link" href="#settings-danger">
                                {"Danger zone"}
                            </a>
                        </nav>
                        <div class="settings-panels">
                            <section class="settings-card" id="settings-account">
                                <h2 class="heading-sm">
                                    {"Account"}
                                </h2>
                                <div class="settings-row">
                                    <div>
                                        <b>
                                            {"Email address"}
                                        </b>
                                        <small>
                                            {"Used to sign in and receive updates."}
                                        </small>
                                    </div>
                                    <div class="control">
                                        <input id="setEmail" type="email" value=account_email.clone() readonly=true aria-label="Email address" />
                                    </div>
                                </div>
                                <div class="settings-row">
                                    <div>
                                        <b>
                                            {"Password"}
                                        </b>
                                        <small>
                                            {"We'll email you a secure reset link."}
                                        </small>
                                    </div>
                                    <form method="post" action="/settings/password" style="display:contents"><button class="btn btn-outline btn-sm" type="submit" data-reset-password=true>
                                        {"Change password"}
                                    </button></form>
                                </div>
                                <div class="settings-row">
                                    <div>
                                        <b>
                                            {"Paid course access"}
                                        </b>
                                        <small>
                                            {"Unavailable until payment verification is implemented."}
                                        </small>
                                    </div>
                                    <span class="status">
                                        {"Unavailable"}
                                    </span>
                                </div>
                                <div class="settings-row">
                                    <div>
                                        <b>
                                            {"Session"}
                                        </b>
                                        <small>
                                            {"Sign out on this device."}
                                        </small>
                                    </div>
                                    <form method="post" action="/logout" style="display:contents"><button class="btn btn-outline btn-sm" type="submit" data-signout=true>
                                        {"Sign out"}
                                    </button></form>
                                </div>
                            </section>
                            <form method="post" action="/settings/prefs"><section class="settings-card" id="settings-notifications">
                                <h2 class="heading-sm">
                                    {"Notifications"}
                                </h2>
                                <label class="toggle-row">
                                    <span class="toggle-copy">
                                        <b>
                                            {"Course updates"}
                                        </b>
                                        <small>
                                            {"New modules and reminders."}
                                        </small>
                                    </span>
                                    <input class="switch" type="checkbox" name="courseUpdates" data-pref="courseUpdates" checked=pref_course_updates />
                                </label>
                                <label class="toggle-row">
                                    <span class="toggle-copy">
                                        <b>
                                            {"Competition alerts"}
                                        </b>
                                        <small>
                                            {"Live events and results."}
                                        </small>
                                    </span>
                                    <input class="switch" type="checkbox" name="competitionAlerts" data-pref="competitionAlerts" checked=pref_competition_alerts />
                                </label>
                                <label class="toggle-row">
                                    <span class="toggle-copy">
                                        <b>
                                            {"Weekly digest"}
                                        </b>
                                        <small>
                                            {"A summary every Monday."}
                                        </small>
                                    </span>
                                    <input class="switch" type="checkbox" name="weeklyDigest" data-pref="weeklyDigest" checked=pref_weekly_digest />
                                </label>
                                <label class="toggle-row">
                                    <span class="toggle-copy">
                                        <b>
                                            {"Community replies"}
                                        </b>
                                        <small>
                                            {"Answers to your posts."}
                                        </small>
                                    </span>
                                    <input class="switch" type="checkbox" name="communityReplies" data-pref="communityReplies" checked=pref_community_replies />
                                </label>
                                <label class="toggle-row">
                                    <span class="toggle-copy">
                                        <b>
                                            {"Product news"}
                                        </b>
                                        <small>
                                            {"New features and offers."}
                                        </small>
                                    </span>
                                    <input class="switch" type="checkbox" name="productNews" data-pref="productNews" checked=pref_product_news />
                                </label>
                            </section>
                            <section class="settings-card" id="settings-privacy">
                                <h2 class="heading-sm">
                                    {"Privacy"}
                                </h2>
                                <div class="settings-row">
                                    <div>
                                        <b>
                                            {"Profile visibility"}
                                        </b>
                                        <small>
                                            {"Who can see your profile."}
                                        </small>
                                    </div>
                                    <select class="select" id="privacyVisibility" name="visibility" aria-label="Profile visibility">
                                        <option value="public" selected=visibility_value == "public">
                                            {"Public"}
                                        </option>
                                        <option value="college" selected=visibility_value == "college">
                                            {"College only"}
                                        </option>
                                        <option value="private" selected=visibility_value == "private">
                                            {"Private"}
                                        </option>
                                    </select>
                                </div>
                                <label class="toggle-row">
                                    <span class="toggle-copy">
                                        <b>
                                            {"Show email on leaderboard"}
                                        </b>
                                        <small>
                                            {"Hide it if you prefer."}
                                        </small>
                                    </span>
                                    <input class="switch" type="checkbox" id="showEmail" name="showEmail" data-pref="showEmail" checked=pref_show_email />
                                </label>
                            </section>
                            <section class="settings-card" id="settings-appearance">
                                <h2 class="heading-sm">
                                    {"Appearance"}
                                </h2>
                                <label class="toggle-row">
                                    <span class="toggle-copy">
                                        <b>
                                            {"Reduce motion"}
                                        </b>
                                        <small>
                                            {"Turns off animations and transitions."}
                                        </small>
                                    </span>
                                    <input class="switch" type="checkbox" id="reduceMotion" name="reduceMotion" data-pref="reduceMotion" checked=pref_reduce_motion />
                                </label>
                                <p class="caption settings-hint">
                                    {"EduNexa is dark-only. Reduce motion follows your system setting."}
                                </p>
                            </section>
                <button class="btn btn-primary btn-sm" type="submit" style="margin-top: var(--space-12);">"Save preferences"</button>
                </form>
                            <section class="settings-card danger-zone" id="settings-danger">
                                <h2 class="heading-sm">
                                    {"Danger zone"}
                                </h2>
                                <div class="settings-row">
                                    <div>
                                        <b>
                                            {"Sign out of all devices"}
                                        </b>
                                        <small>
                                            {"Ends every active session."}
                                        </small>
                                    </div>
                                    <form method="post" action="/logout" style="display:contents"><input type="hidden" name="scope" value="global" /><button class="btn btn-outline btn-sm" type="submit" data-signout-all=true>
                                        {"Sign out everywhere"}
                                    </button></form>
                                </div>
                                <div class="settings-row">
                                    <div>
                                        <b>
                                            {"Delete account"}
                                        </b>
                                        <small>
                                            {"Permanently removes your data."}
                                        </small>
                                    </div>
                                    <form method="post" action="/settings/delete" style="display:contents"><button class="btn btn-danger btn-sm" type="submit" data-delete-account=true>
                                        {"Delete account"}
                                    </button></form>
                                </div>
                            </section>
                        </div>
                    </div>
                </main>
            </div>
        </div>
        <p class=format!("toast{}", if toast_show { " show" } else { "" }) data-glass="panel" id="toast" role="status" aria-live="polite">{toast_text.clone()}
        </p>
        
        
    }
}

#[component]
fn LoginPage() -> impl IntoView {
    let query = leptos_router::hooks::use_query_map();
    let recovery_flag = query.with(|p| p.get("mode").as_deref() == Some("recovery"));
    let redirect_param = query.with(|p| p.get("redirect").unwrap_or_default());
    let err_email = query.with(|p| p.get("err_email").as_deref() == Some("1"));
    let err_pw = query.with(|p| p.get("err_pw").as_deref() == Some("1"));
    let err_auth = query.with(|p| p.get("err_auth").filter(|s| !s.is_empty()));
    let email_value = query.with(|p| p.get("email").unwrap_or_default());
    let reset_visible = query.with(|p| p.get("reset").as_deref() == Some("1") || p.get("reset_sent").as_deref() == Some("1") || p.get("reset_err").as_deref() == Some("1"));
    let reset_sent = query.with(|p| p.get("reset_sent").as_deref() == Some("1"));
    let reset_err = query.with(|p| p.get("reset_err").as_deref() == Some("1"));
    let reset_email_value = query.with(|p| p.get("reset_email").unwrap_or_default());
    let google_href = oauth_google_href();
    let forgot_href = format!("/login?reset=1&redirect={}", pct_encode(&redirect_param));
    let toast_text = err_auth.clone().unwrap_or_else(|| if reset_sent { format!("Password reset link sent to {}.", reset_email_value) } else { String::new() });
    let toast_show = err_auth.is_some() || reset_sent;
    view! {
        <Title text="Sign in - EduNexa" />
        <Stylesheet href="/assets/fonts/inter-var.woff2" />
        <Stylesheet href="/assets/fonts/geist-mono-var.woff2" />
        <Stylesheet href="/assets/raycast/tokens.css" />
        <Stylesheet href="/assets/raycast/base.css" />
        <Stylesheet href="/assets/raycast/auth.css" />
        <Stylesheet href="/assets/raycast/glass.css" />
        <Stylesheet href="/assets/edunexa-glass-island.css" />
        <div class="page">
            <main class="card auth-card" data-glass="panel" aria-label="Sign in">
                <div class="brand">
                    <img class="brand-mark" src="/assets/logos/logo-obj-white.svg" alt="" width="31" height="22" />
                    <img class="brand-word" src="/assets/logos/whitetext-transparentbg.svg" alt="EduNexa" width="93" height="18" />
                </div>
                <h1 class="auth-title">
                    {if recovery_flag { "Set a new password" } else { "Welcome Back" }}
                </h1>
                <p class="auth-sub">
                    {if recovery_flag { "Choose a new password for your EduNexa account." } else { "Sign in to continue your learning journey." }}
                </p>
                <form id="authForm" novalidate=true method="post" action="/login">
                    <input type="hidden" name="redirect" value=redirect_param.clone() />
                    <input type="hidden" name="mode" value=if recovery_flag { "recovery" } else { "" } />
                    <div class="field" hidden=recovery_flag>
                        <label for="email">
                            {"Email address"}
                        </label>
                        <div class="control has-lead">
                            <span class="lead" aria-hidden="true">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                    <rect x="3" y="5" width="18" height="14" rx="3" />
                                    <path d="m4 7 8 6 8-6" />
                                </svg>
                            </span>
                            <input id="email" name="email" type="email" autocomplete="off" aria-describedby="emailErr" aria-required="true" maxlength="254" placeholder="Enter your email" value=email_value.clone() class=if err_email { "invalid" } else { "" } aria-invalid=if err_email { "true" } else { "false" } />
                        </div>
                        <div class=if err_email { "err show" } else { "err" } id="emailErr" role="alert">
                            {"Enter a valid email address."}
                        </div>
                    </div>
                    <div class="field">
                        <label for="password">
                            {if recovery_flag { "New password" } else { "Password" }}
                        </label>
                        <div class="control has-lead has-eye">
                            <span class="lead" aria-hidden="true">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
                                    <rect x="4" y="10" width="16" height="10" rx="2" />
                                    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                                </svg>
                            </span>
                            <input id="password" name="password" type="password" autocomplete=if recovery_flag { "new-password" } else { "current-password" } aria-describedby="pwErr" aria-required="true" maxlength="128" placeholder="Enter your password" class=if err_pw { "invalid" } else { "" } aria-invalid=if err_pw { "true" } else { "false" } />
                            <button class="eye" id="togglePw" type="button" aria-label="Show password" aria-pressed="false">
                                <svg id="eyeOpen" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                                    <circle cx="12" cy="12" r="3" />
                                </svg>
                                <svg id="eyeClosed" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="display:none">
                                    <path d="M3 3l18 18" />
                                    <path d="M10.6 5.2A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3 3.8M6.6 6.6C3.9 8.5 2 12 2 12s3.5 7 10 7a11 11 0 0 0 5.4-1.4" />
                                    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
                                </svg>
                            </button>
                        </div>
                        <div class=if err_pw { "err show" } else { "err" } id="pwErr" role="alert">
                            {"Password must be at least 6 characters."}
                        </div>
                    </div>
                    <div class="row" style="justify-content: flex-end">
                        <a id="forgot" class="forgot" hidden=recovery_flag href=forgot_href.clone()>
                            {"Forgot password?"}
                        </a>
                    </div>
                    <button class="btn btn-primary btn-block" id="submitBtn" type="submit">
                        <span class="spinner" aria-hidden="true">
                        </span>
                        <span class="label" id="submitLabel">
                            {if recovery_flag { "Update Password" } else { "Sign In" }}
                        </span>
                        <svg class="arrow" aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M5 12h14M13 6l6 6-6 6" />
                        </svg>
                    </button>
                </form>
                <div class="divider" hidden=recovery_flag>
                    {"OR CONTINUE WITH"}
                </div>
                <a class="btn btn-outline btn-google btn-block" id="googleBtn" href=google_href.clone() hidden=recovery_flag>
                    <svg width="17" height="17" viewBox="0 0 48 48" aria-hidden="true">
                        <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
                        <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                        <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.5l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
                    </svg>
                    {" Continue with Google "}
                </a>
                <p class="switch" hidden=recovery_flag>
                    {"New to EduNexa? "}
                    <a href="/register">
                        {"Register."}
                    </a>
                </p>
            </main>
        </div>
        <div class=format!("toast{}", if toast_show { " show" } else { "" }) data-glass="panel" id="toast" role="status" aria-live="polite">{toast_text}
        </div>
        <dialog id="resetDlg" data-glass="panel" aria-labelledby="resetTitle" open=reset_visible>
            <form method="post" action="/login/reset"><div class="dlg"><input type="hidden" name="redirect" value=redirect_param.clone() />
                <h3 id="resetTitle">
                    {"Reset your password"}
                </h3>
                <p>
                    {"Enter the email you signed up with and we'll send you a reset link."}
                </p>
                <div class="control has-lead">
                    <span class="lead" aria-hidden="true">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="3" y="5" width="18" height="14" rx="3" />
                            <path d="m4 7 8 6 8-6" />
                        </svg>
                    </span>
                    <input id="resetEmail" name="email" type="email" autocomplete="off" aria-label="Email" aria-describedby="resetErr" maxlength="254" placeholder="Enter your email" value=reset_email_value.clone() aria-invalid=if reset_err { "true" } else { "false" } />
                </div>
                <div class=if reset_err { "err show" } else { "err" } id="resetErr" role="alert">
                    {"Enter a valid email first."}
                </div>
                <div class="actions">
                    <button class="btn btn-ghost" id="resetCancel" type="button" data-close-dialog="true">
                        {"Cancel"}
                    </button>
                    <button class="btn btn-primary" id="resetSend" type="submit">
                        {"Send link"}
                    </button>
                </div>
            </div></form>
        </dialog>
        
        
        
        
    }
}

#[component]
fn RegisterPage() -> impl IntoView {
    let query = leptos_router::hooks::use_query_map();
    let err_name = query.with(|p| p.get("err_name").as_deref() == Some("1"));
    let err_email = query.with(|p| p.get("err_email").as_deref() == Some("1"));
    let err_mobile = query.with(|p| p.get("err_mobile").as_deref() == Some("1"));
    let err_college = query.with(|p| p.get("err_college").as_deref() == Some("1"));
    let err_degree = query.with(|p| p.get("err_degree").as_deref() == Some("1"));
    let err_pw = query.with(|p| p.get("err_pw").as_deref() == Some("1"));
    let err_confirm = query.with(|p| p.get("err_confirm").as_deref() == Some("1"));
    let err_terms = query.with(|p| p.get("err_terms").as_deref() == Some("1"));
    let err_auth = query.with(|p| p.get("err_auth").filter(|s| !s.is_empty()));
    let check_email = query.with(|p| p.get("check_email").as_deref() == Some("1"));
    let v_name = query.with(|p| p.get("name").unwrap_or_default());
    let v_email = query.with(|p| p.get("email").unwrap_or_default());
    let v_mobile = query.with(|p| p.get("mobile").unwrap_or_default());
    let v_college = query.with(|p| p.get("college").unwrap_or_default());
    let v_degree = query.with(|p| p.get("degree").unwrap_or_default());
    let google_href = oauth_google_href();
    let toast_text = err_auth.clone().unwrap_or_else(|| if check_email { "Registration successful! Please verify your email.".to_string() } else { String::new() });
    let toast_show = err_auth.is_some() || check_email;
    view! {
        <Title text="Register - EduNexa" />
        <Stylesheet href="/assets/fonts/inter-var.woff2" />
        <Stylesheet href="/assets/fonts/geist-mono-var.woff2" />
        <Stylesheet href="/assets/raycast/tokens.css" />
        <Stylesheet href="/assets/raycast/base.css" />
        <Stylesheet href="/assets/raycast/auth.css" />
        <Stylesheet href="/assets/raycast/glass.css" />
        <Stylesheet href="/assets/edunexa-glass-island.css" />
        <main class="auth-page">
            <section class="auth-card card" data-glass="panel" aria-label="Register">
                <div class="brand">
                    <img class="brand-mark" src="/assets/logos/logo-obj-white.svg" alt="" width="31" height="22" />
                    <img class="brand-word" src="/assets/logos/whitetext-transparentbg.svg" alt="EduNexa" width="93" height="18" />
                </div>
                <h1 class="welcome">
                    {"Register"}
                </h1>
                <p class="form-sub">
                    {"Get started with your free EduNexa account."}
                </p>
                <form id="regForm" novalidate=true method="post" action="/register">
                    <div class="field">
                        <label for="name">
                            {"Full Name"}
                        </label>
                        <div class="control">
                            <span class="lead" aria-hidden="true">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
                                    <circle cx="12" cy="8" r="4" />
                                    <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
                                </svg>
                            </span>
                            <input id="name" name="name" type="text" autocomplete="name" maxlength="80" placeholder="e.g., Rohan Sharma" aria-required="true" aria-describedby="nameErr" value=v_name.clone() class=if err_name { "invalid" } else { "" } aria-invalid=if err_name { "true" } else { "false" } />
                        </div>
                        <div class=if err_name { "err show" } else { "err" } id="nameErr" role="alert">
                            {"Please enter your full name."}
                        </div>
                    </div>
                    <div class="field-row">
                        <div class="field">
                            <label for="email">
                                {"College Email Address"}
                            </label>
                            <div class="control">
                                <span class="lead" aria-hidden="true">
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                        <rect x="3" y="5" width="18" height="14" rx="3" />
                                        <path d="m4 7 8 6 8-6" />
                                    </svg>
                                </span>
                                <input id="email" name="email" type="email" autocomplete="email" maxlength="254" placeholder="you@college.edu" aria-required="true" aria-describedby="emailErr" value=v_email.clone() class=if err_email { "invalid" } else { "" } aria-invalid=if err_email { "true" } else { "false" } />
                            </div>
                            <div class=if err_email { "err show" } else { "err" } id="emailErr" role="alert">
                                {"Enter a valid email address."}
                            </div>
                        </div>
                        <div class="field">
                            <label for="mobile">
                                {"Mobile Number"}
                            </label>
                            <div class="control">
                                <span class="lead" aria-hidden="true">
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                        <path d="M6 3h4l2 5-3 2a13 13 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A18 18 0 0 1 4 5a2 2 0 0 1 2-2z" />
                                    </svg>
                                </span>
                                <input id="mobile" name="mobile" type="tel" autocomplete="tel" maxlength="16" placeholder="+91 98765 43210" aria-required="true" aria-describedby="mobileErr" value=v_mobile.clone() class=if err_mobile { "invalid" } else { "" } aria-invalid=if err_mobile { "true" } else { "false" } />
                            </div>
                            <div class=if err_mobile { "err show" } else { "err" } id="mobileErr" role="alert">
                                {"Enter a valid 10-digit mobile number."}
                            </div>
                        </div>
                    </div>
                    <div class="field-row">
                        <div class="field">
                            <label for="college">
                                {"College / University Name"}
                            </label>
                            <div class="control">
                                <span class="lead" aria-hidden="true">
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                        <path d="M3 21h18M5 21V8l7-4 7 4v13M9 21v-5h6v5" />
                                        <path d="M9 11h.01M15 11h.01" />
                                    </svg>
                                </span>
                                <input id="college" name="college" type="text" autocomplete="organization" maxlength="120" placeholder="e.g., IIT Delhi" aria-required="true" aria-describedby="collegeErr" value=v_college.clone() class=if err_college { "invalid" } else { "" } aria-invalid=if err_college { "true" } else { "false" } />
                            </div>
                            <div class=if err_college { "err show" } else { "err" } id="collegeErr" role="alert">
                                {"Please enter your college name."}
                            </div>
                        </div>
                        <div class="field">
                            <label for="degree">
                                {"Degree / Branch"}
                            </label>
                            <div class="control">
                                <span class="lead" aria-hidden="true">
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                        <path d="M22 10 12 5 2 10l10 5 10-5z" />
                                        <path d="M6 12v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5" />
                                    </svg>
                                </span>
                                <input id="degree" name="degree" type="text" maxlength="120" placeholder="e.g., B.Tech CSE, BCA" aria-required="true" aria-describedby="degreeErr" value=v_degree.clone() class=if err_degree { "invalid" } else { "" } aria-invalid=if err_degree { "true" } else { "false" } />
                            </div>
                            <div class=if err_degree { "err show" } else { "err" } id="degreeErr" role="alert">
                                {"Please enter your degree or branch."}
                            </div>
                        </div>
                    </div>
                    <div class="field-row">
                        <div class="field">
                            <label for="password">
                                {"Password"}
                            </label>
                            <div class="control has-eye">
                                <span class="lead" aria-hidden="true">
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
                                        <rect x="4" y="10" width="16" height="10" rx="2" />
                                        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                                    </svg>
                                </span>
                                <input id="password" name="password" type="password" autocomplete="new-password" maxlength="128" placeholder="••••••••••" aria-required="true" aria-describedby="pwErr" class=if err_pw { "invalid" } else { "" } aria-invalid=if err_pw { "true" } else { "false" } />
                                <button class="eye" type="button" data-for="password" aria-label="Show password" aria-pressed="false">
                                    <svg class="eye-open" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                                        <circle cx="12" cy="12" r="3" />
                                    </svg>
                                    <svg class="eye-closed" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="display:none">
                                        <path d="M3 3l18 18" />
                                        <path d="M10.6 5.2A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3 3.8M6.6 6.6C3.9 8.5 2 12 2 12s3.5 7 10 7a11 11 0 0 0 5.4-1.4" />
                                        <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
                                    </svg>
                                </button>
                            </div>
                            <div class=if err_pw { "err show" } else { "err" } id="pwErr" role="alert">
                                {"Password must be at least 6 characters."}
                            </div>
                        </div>
                        <div class="field">
                            <label for="confirm">
                                {"Confirm Password"}
                            </label>
                            <div class="control has-eye">
                                <span class="lead" aria-hidden="true">
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
                                        <rect x="4" y="10" width="16" height="10" rx="2" />
                                        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                                    </svg>
                                </span>
                                <input id="confirm" name="confirm" type="password" autocomplete="new-password" maxlength="128" placeholder="••••••••••" aria-required="true" aria-describedby="confirmErr" class=if err_confirm { "invalid" } else { "" } aria-invalid=if err_confirm { "true" } else { "false" } />
                                <button class="eye" type="button" data-for="confirm" aria-label="Show password" aria-pressed="false">
                                    <svg class="eye-open" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                                        <circle cx="12" cy="12" r="3" />
                                    </svg>
                                    <svg class="eye-closed" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="display:none">
                                        <path d="M3 3l18 18" />
                                        <path d="M10.6 5.2A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3 3.8M6.6 6.6C3.9 8.5 2 12 2 12s3.5 7 10 7a11 11 0 0 0 5.4-1.4" />
                                        <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
                                    </svg>
                                </button>
                            </div>
                            <div class=if err_confirm { "err show" } else { "err" } id="confirmErr" role="alert">
                                {"Passwords do not match."}
                            </div>
                        </div>
                    </div>
                    <label class="terms">
                        <input type="checkbox" id="terms" name="terms" aria-describedby="termsErr" />
                        <span>
                            {"I agree to the "}
                            <a href="#">
                                {"Terms and Conditions"}
                            </a>
                            {" and "}
                            <a href="#">
                                {"Privacy Policy"}
                            </a>
                            {"."}
                        </span>
                    </label>
                    <div class=if err_terms { "err show" } else { "err" } id="termsErr" role="alert" style="margin:-12px 0 14px">
                        {"Please accept the terms to continue."}
                    </div>
                    <button class="btn btn-primary" id="submitBtn" type="submit">
                        <span class="spinner" aria-hidden="true">
                        </span>
                        <span class="label" id="submitLabel">
                            {"Register"}
                        </span>
                        <svg class="arrow" aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M5 12h14M13 6l6 6-6 6" />
                        </svg>
                    </button>
                </form>
                <div class="divider">
                    {"OR SIGN UP WITH"}
                </div>
                <a class="btn btn-outline btn-google" id="googleBtn" href=google_href.clone()>
                    <svg width="17" height="17" viewBox="0 0 48 48" aria-hidden="true">
                        <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
                        <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                        <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.5l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
                    </svg>
                    {" Sign up with Google "}
                </a>
                <p class="switch">
                    {"Already have an account? "}
                    <a href="/login">
                        {"Sign In."}
                    </a>
                </p>
            </section>
        </main>
        <div class=format!("toast{}", if toast_show { " show" } else { "" }) data-glass="panel" id="toast" role="status" aria-live="polite">{toast_text}
        </div>
        
        
        
    }
}

#[derive(Clone, Debug, serde::Serialize, serde::Deserialize)]
enum AdminLoad {
    NoSession,
    Denied(String),
    Ready(Vec<AdminCourse>),
}

#[component]
fn AdminCoursesPage() -> impl IntoView {
    let query = leptos_router::hooks::use_query_map();
    let q = query.with(|p| p.get("q").unwrap_or_default());
    let course_param = query.with(|p| p.get("course").unwrap_or_default());
    let notice = query.with(|p| p.get("notice").unwrap_or_default());
    let data = Resource::new(
        || (),
        move |()| async move {
            let Some(user) = ssr_session_user() else {
                return AdminLoad::NoSession;
            };
            if !sb_is_admin(&user).await {
                return AdminLoad::Denied(user.sub.clone());
            }
            AdminLoad::Ready(load_admin_courses(&user).await)
        },
    );
    let course_param_for_res = course_param.clone();
    let content_data = Resource::new(
        move || course_param_for_res.clone(),
        move |cid| async move {
            if cid.is_empty() {
                return Vec::new();
            }
            match ssr_session_user() {
                Some(user) => load_admin_content(&user, &cid).await,
                None => Vec::new(),
            }
        },
    );
    let q_for_view = q.clone();
    let course_for_dialog = course_param.clone();
    let notice_for_view = notice.clone();
    view! {
        <Title text="Course administration - EduNexa" />
        <Stylesheet href="/assets/raycast/tokens.css" />
        <Stylesheet href="/assets/raycast/base.css" />
        <Stylesheet href="/assets/raycast/app-shell.css" />
        <Stylesheet href="/assets/raycast/app-ui.css" />
        <Stylesheet href="/assets/raycast/glass.css" />
        <Stylesheet href="/assets/edunexa-glass-island.css" />
        <Stylesheet href="/assets/raycast/page-admin.css" />
        <div class="dash-layout">
            <aside class="sidebar" data-glass="rail" aria-label="Sidebar">
                <div class="side-brand">
                    <a href="/dashboard" aria-label="EduNexa dashboard">
                        <img class="side-mark" src="/assets/logos/logo-obj-white.svg" alt="" width="31" height="22" />
                        <img class="side-logo" src="/assets/logos/whitetext-transparentbg.svg" alt="EduNexa" width="93" height="18" />
                    </a>
                    <span class="badge student-badge">"Admin"</span>
                </div>
                <nav class="side-nav" aria-label="Dashboard sections">
                    <a class="side-link" href="/dashboard">"Dashboard"</a>
                    <a class="side-link" href="/courses">"Courses"</a>
                    <a class="side-link" href="/competitions">"Competitions"</a>
                    <a class="side-link active" href="/admin/courses" aria-current="page">"Course administration"</a>
                </nav>
                <div class="side-foot">
                    <form method="post" action="/logout" style="display:contents">
                        <button class="side-link" id="logoutBtn" type="submit" style="background:none;border:0;font:inherit;text-align:left;width:100%">"Log out"</button>
                    </form>
                </div>
            </aside>
            <div class="main">
                <header class="topbar" data-glass>
                    <div class="page-head">
                        <h1 class="heading-md">"Course administration"</h1>
                        <p class="body-sm page-sub">"Manage course pricing, content, and publication."</p>
                    </div>
                    <div class="topbar-tools">
                        <details class="user-menu">
                            <summary class="user-btn" aria-label="Account menu" aria-haspopup="true" aria-controls="userMenu">
                                <span class="avatar" id="userAvatar" aria-hidden="true">"A"</span>
                                <span class="user-meta"><b id="userName">"Administrator"</b><small id="userEmail"></small></span>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
                            </summary>
                            <div class="user-pop" id="userMenu" data-glass="panel">
                                <a class="user-pop-link" href="/dashboard">"Dashboard"</a>
                                <form method="post" action="/logout" style="display:contents">
                                    <button class="user-pop-link" type="submit">"Log out"</button>
                                </form>
                            </div>
                        </details>
                    </div>
                </header>
                <main class="content">
                    <section class="panel admin-panel" aria-labelledby="adminCoursesTitle">
                        <div class="panel-head admin-panel-head">
                            <div>
                                <h2 class="heading-sm" id="adminCoursesTitle">"Course catalog"</h2>
                                <p class="body-sm">"Review prices and approval before publishing."</p>
                            </div>
                            <form method="get" action="/admin/courses" style="display:contents">
                                <label class="control admin-search-label">
                                    <span class="sr-only">"Search courses"</span>
                                    <input id="adminCourseSearch" name="q" type="search" placeholder="Search courses..." autocomplete="off" value=q.clone() />
                                </label>
                            </form>
                        </div>
                        <Suspense fallback=|| view! {
                            <p class="empty-state" id="adminState" role="status">"Verifying administrator access..."</p>
                            <div class="admin-error" id="adminDenied" role="alert" hidden=true>
                                <p id="adminDeniedMessage"></p>
                                <a class="btn btn-outline btn-sm" href="/dashboard">"Return to dashboard"</a>
                            </div>
                            <div id="adminApp" hidden=true>
                                <p class="empty-state" id="adminLoading" role="status" hidden=true>"Loading courses..."</p>
                                <div class="admin-course-grid" id="adminCourseGrid"></div>
                                <p class="empty-state" id="adminEmpty" hidden=true>"No courses are available to manage."</p>
                                <div class="admin-error" id="adminError" role="alert" hidden=true>
                                    <p id="adminErrorMessage"></p>
                                    <button class="btn btn-outline btn-sm" type="button" id="adminRetry">"Try again"</button>
                                </div>
                            </div>
                        }>
                            {move || {
                                data.get().map(|load| {
                                    match load {
                                        AdminLoad::NoSession => view! {
                                            <p class="empty-state" id="adminState" role="status">"Verifying administrator access..."</p>
                                            <div class="admin-error" id="adminDenied" role="alert" hidden=true>
                                                <p id="adminDeniedMessage"></p>
                                                <a class="btn btn-outline btn-sm" href="/dashboard">"Return to dashboard"</a>
                                            </div>
                                            <div id="adminApp" hidden=true>
                                                <p class="empty-state" id="adminLoading" role="status" hidden=true>"Loading courses..."</p>
                                                <div class="admin-course-grid" id="adminCourseGrid"></div>
                                                <p class="empty-state" id="adminEmpty" hidden=true>"No courses are available to manage."</p>
                                                <div class="admin-error" id="adminError" role="alert" hidden=true>
                                                    <p id="adminErrorMessage"></p>
                                                    <button class="btn btn-outline btn-sm" type="button" id="adminRetry">"Try again"</button>
                                                </div>
                                            </div>
                                        }.into_any(),
                                        AdminLoad::Denied(sub) => view! {
                                            <p class="empty-state" id="adminState" role="status" hidden=true>"Verifying administrator access..."</p>
                                            <div class="admin-error" id="adminDenied" role="alert">
                                                <p id="adminDeniedMessage">{format!("This signed-in account does not have course administrator access. Account ID: {sub}")}</p>
                                                <a class="btn btn-outline btn-sm" href="/dashboard">"Return to dashboard"</a>
                                            </div>
                                            <div id="adminApp" hidden=true>
                                                <p class="empty-state" id="adminLoading" role="status" hidden=true>"Loading courses..."</p>
                                                <div class="admin-course-grid" id="adminCourseGrid"></div>
                                                <p class="empty-state" id="adminEmpty" hidden=true>"No courses are available to manage."</p>
                                                <div class="admin-error" id="adminError" role="alert" hidden=true>
                                                    <p id="adminErrorMessage"></p>
                                                    <button class="btn btn-outline btn-sm" type="button" id="adminRetry">"Try again"</button>
                                                </div>
                                            </div>
                                        }.into_any(),
                                        AdminLoad::Ready(courses) => {
                                            let query_lower = q_for_view.trim().to_lowercase();
                                            let filtered: Vec<&AdminCourse> = courses
                                                .iter()
                                                .filter(|c| {
                                                    query_lower.is_empty()
                                                        || format!(
                                                            "{} {} {}",
                                                            c.title,
                                                            c.programming_language.clone().unwrap_or_default(),
                                                            c.level.clone().unwrap_or_default()
                                                        )
                                                        .to_lowercase()
                                                        .contains(&query_lower)
                                                })
                                                .collect();
                                            view! {
                                                <p class="empty-state" id="adminState" role="status" hidden=true>"Verifying administrator access..."</p>
                                                <div class="admin-error" id="adminDenied" role="alert" hidden=true>
                                                    <p id="adminDeniedMessage"></p>
                                                    <a class="btn btn-outline btn-sm" href="/dashboard">"Return to dashboard"</a>
                                                </div>
                                                <div id="adminApp">
                                                    <p class="empty-state" id="adminLoading" role="status" hidden=true>"Loading courses..."</p>
                                                    <div class="admin-course-grid" id="adminCourseGrid">
                                                        {filtered.iter().map(|course| admin_course_card(course).into_any()).collect::<Vec<_>>()}
                                                    </div>
                                                    {if filtered.is_empty() {
                                                        view! {
                                                            <p class="empty-state" id="adminEmpty">
                                                                {if courses.is_empty() {
                                                                    "No courses are available to manage."
                                                                } else {
                                                                    "No courses match your search."
                                                                }}
                                                            </p>
                                                        }.into_any()
                                                    } else {
                                                        view! { <p class="empty-state" id="adminEmpty" hidden=true>"No courses match your search."</p> }.into_any()
                                                    }}
                                                    <div class="admin-error" id="adminError" role="alert" hidden=true>
                                                        <p id="adminErrorMessage"></p>
                                                        <button class="btn btn-outline btn-sm" type="button" id="adminRetry">"Try again"</button>
                                                    </div>
                                                </div>
                                            }.into_any()
                                        }
                                    }
                                })
                            }}
                        </Suspense>
                    </section>
                </main>
            </div>
        </div>
        <p class=format!("toast{}", if notice_for_view.is_empty() { "" } else { " show" }) data-glass="panel" id="toast" role="status" aria-live="polite">{notice_for_view.clone()}</p>
        {let cid = course_for_dialog.clone(); move || {
            if cid.is_empty() {
                view! { <span></span> }.into_any()
            } else {
                let cid_inner = cid.clone();
                view! {
                    <dialog id="courseContentDialog" class="admin-dialog" data-glass="panel" aria-labelledby="courseContentTitle" open=true>
                        <div class="admin-dialog-inner">
                            <div class="course-dialog-head">
                                <h2 class="heading-sm" id="courseContentTitle">{data.get().and_then(|load| match load { AdminLoad::Ready(courses) => courses.iter().find(|c| c.id == cid).map(|c| c.title.clone()), _ => None }).unwrap_or_else(|| "Course content".to_string())}</h2>
                                <a class="btn btn-outline btn-sm" href="/admin/courses">"Close"</a>
                            </div>
                            <p class="empty-state" id="contentLoading" role="status" hidden=true>"Loading modules and lessons..."</p>
                            <div class="admin-error" id="contentError" role="alert" hidden=true></div>
                            <div id="moduleEditorList">
                                <Suspense fallback=|| view! { <p class="empty-state" role="status">"Loading modules and lessons..."</p> }>
                                    {move || {
                                        content_data.get().map(|modules| {
                                            if modules.is_empty() {
                                                view! { <p class="empty-state">"This course has no modules yet. Module creation is not available in this admin version."</p> }.into_any()
                                            } else {
                                                view! {
                                                    {modules.iter().map(|module| admin_module_editor(&cid_inner, module).into_any()).collect::<Vec<_>>()}
                                                }.into_any()
                                            }
                                        })
                                    }}
                                </Suspense>
                            </div>
                        </div>
                    </dialog>
                    
                }.into_any()
            }
        }}
        
        
    }
}

fn admin_course_card(course: &AdminCourse) -> AnyView {
    let price = course.price_inr.unwrap_or(0.0);
    let approve_text = if price == 0.0 {
        "Approve ₹0 as free".to_string()
    } else {
        format!("Approve {}", format_price_inr(price))
    };
    view! {
        <article class="admin-course-card" data-course-id=course.id.clone()>
            <div class="admin-course-head">
                <div>
                    <h3 class="admin-course-title">{course.title.clone()}</h3>
                    <p class="admin-course-subtitle">{format!("{} · {}", course.programming_language.clone().unwrap_or_default(), course.level.clone().unwrap_or_default())}</p>
                </div>
                <div class="admin-statuses">
                    <span class=if course.price_approved { "admin-status approved" } else { "admin-status" }>{if course.price_approved { "Price approved" } else { "Price not approved" }}</span>
                    <span class=if course.is_published { "admin-status published" } else { "admin-status" }>{if course.is_published { "Published" } else { "Unpublished" }}</span>
                </div>
            </div>
            <div class="admin-course-facts">
                <div class="admin-course-fact">"Current price"<strong>{format_price_inr(price)}</strong></div>
                <div class="admin-course-fact">"Modules"<strong>{course.module_count.to_string()}</strong></div>
                <div class="admin-course-fact">"Lessons"<strong>{course.lesson_count.to_string()}</strong></div>
            </div>
            <div class="admin-price-section">
                <div class="admin-price-row">
                    <form method="post" action="/admin/courses/price" style="display:contents">
                        <input type="hidden" name="course_id" value=course.id.clone() />
                        <label class="admin-field">
                            <span class="caption">"Price in INR"</span>
                            <span class="control"><input class="admin-price-input" name="price" type="number" min="0" max="2147483647" step="1" inputmode="numeric" data-field="price" value=format!("{}", price.round() as i64) /></span>
                        </label>
                        <div class="admin-price-actions">
                            <button class="btn btn-outline btn-sm" type="submit">"Save price"</button>
                        </div>
                    </form>
                    <form method="post" action="/admin/courses/approve" style="display:contents">
                        <input type="hidden" name="course_id" value=course.id.clone() />
                        <input type="hidden" name="price" value=format!("{}", price.round() as i64) />
                        <div class="admin-price-actions">
                            <button class="btn btn-primary btn-sm" type="submit" disabled=course.price_approved>{if course.price_approved { "Price approved".to_string() } else { approve_text.clone() }}</button>
                        </div>
                    </form>
                </div>
                <p class="admin-approval-note">
                    {if course.price_approved {
                        format!(
                            "Approved by {} ({}) on {}.",
                            course.price_approved_by_name.clone().unwrap_or_else(|| "Administrator".to_string()),
                            course.price_approved_by.clone().unwrap_or_default(),
                            course.price_approved_at.as_deref().map(fmt_datetime_med).unwrap_or_else(|| "date unavailable".to_string())
                        )
                    } else if price == 0.0 {
                        "₹0 is not treated as free pricing until an administrator explicitly approves it.".to_string()
                    } else {
                        "This price must be explicitly approved before the course can be published.".to_string()
                    }}
                </p>
            </div>
            <div class="admin-course-foot">
                <div class="admin-course-actions">
                    <a class="btn btn-outline btn-sm" href=format!("/admin/courses?course={}", course.id)>"Manage modules and lessons"</a>
                    {if course.is_published {
                        view! {
                            <form method="post" action="/admin/courses/publish" style="display:contents">
                                <input type="hidden" name="course_id" value=course.id.clone() />
                                <input type="hidden" name="published" value="0" />
                                <button class="btn btn-outline btn-sm" type="submit">"Unpublish course"</button>
                            </form>
                        }.into_any()
                    } else {
                        view! {
                            <form method="post" action="/admin/courses/publish" style="display:contents">
                                <input type="hidden" name="course_id" value=course.id.clone() />
                                <input type="hidden" name="published" value="1" />
                                <button class="btn btn-primary btn-sm" type="submit">"Publish course"</button>
                            </form>
                        }.into_any()
                    }}
                </div>
            </div>
        </article>
    }.into_any()
}

fn admin_module_editor(course_id: &str, module: &ModuleData) -> AnyView {
    view! {
        <section class="admin-module" data-module-id=module.id.clone()>
            <div class="admin-module-head">
                <h3 class="heading-sm">{module.title.clone()}</h3>
            </div>
            <form method="post" action="/admin/modules/update">
                <input type="hidden" name="course_id" value=course_id.to_string() />
                <input type="hidden" name="module_id" value=module.id.clone() />
                <div class="admin-module-fields">
                    <label class="admin-field">
                        <span class="caption">"Module title"</span>
                        <span class="control"><input type="text" name="title" data-field="title" value=module.title.clone() /></span>
                    </label>
                    <label class="admin-field">
                        <span class="caption">"Description"</span>
                        <span class="control"><input type="text" name="description" data-field="description" value=module.description.clone().unwrap_or_default() /></span>
                    </label>
                    <label class="admin-field">
                        <span class="caption">"Order"</span>
                        <span class="control"><input type="number" name="sort_order" data-field="sort-order" min="0" step="1" inputmode="numeric" value=format!("{}", module.sort_order) /></span>
                    </label>
                </div>
                <div class="admin-editor-actions">
                    <button class="btn btn-outline btn-sm" type="submit">"Save module"</button>
                </div>
            </form>
            {if module.lessons.is_empty() {
                view! { <p class="caption">"No lessons are in this module."</p> }.into_any()
            } else {
                view! {
                    {module.lessons.iter().map(|lesson| admin_lesson_editor(course_id, lesson).into_any()).collect::<Vec<_>>()}
                }.into_any()
            }}
        </section>
    }.into_any()
}

fn admin_lesson_editor(course_id: &str, lesson: &LessonData) -> AnyView {
    view! {
        <section class="admin-lesson" data-lesson-id=lesson.id.clone()>
            <div class="admin-lesson-head">
                <h4 class="heading-sm">{lesson.title.clone()}</h4>
            </div>
            <form method="post" action="/admin/lessons/update">
                <input type="hidden" name="course_id" value=course_id.to_string() />
                <input type="hidden" name="lesson_id" value=lesson.id.clone() />
                <div class="admin-lesson-fields">
                    <label class="admin-field">
                        <span class="caption">"Lesson title"</span>
                        <span class="control"><input type="text" name="title" data-field="title" value=lesson.title.clone() /></span>
                    </label>
                    <label class="admin-field">
                        <span class="caption">"Order"</span>
                        <span class="control"><input type="number" name="sort_order" data-field="sort-order" min="0" step="1" inputmode="numeric" value=format!("{}", lesson.sort_order) /></span>
                    </label>
                </div>
                <label class="admin-field admin-content-field">
                    <span class="caption">"Lesson content"</span>
                    <span class="control"><textarea name="content" data-field="content">{lesson.content.clone()}</textarea></span>
                </label>
                <label class="admin-published-toggle">
                    <input type="checkbox" name="published" data-field="published" checked=lesson.is_published />
                    <span>"Lesson is published"</span>
                </label>
                <div class="admin-editor-actions">
                    <button class="btn btn-primary btn-sm" type="submit">"Save lesson"</button>
                    <details>
                        <summary class="btn btn-outline btn-sm">"Preview content"</summary>
                        <pre class="admin-lesson-preview">{lesson.content.clone()}</pre>
                    </details>
                </div>
            </form>
        </section>
    }.into_any()
}

