use leptos::prelude::*;
use leptos_meta::{provide_meta_context, MetaTags, Stylesheet, Title};
use leptos_router::{
    components::{Route, Router, Routes},
    ParamSegment, StaticSegment, WildcardSegment,
};

mod guided_slides;
mod learn_v2;
#[allow(dead_code)]
mod reward_policy;

use guided_slides::GuidedLessonView;
pub use learn_v2::{authored_code_activity, AuthoredCodeSpec, AuthoredOutputRule};

pub fn shell(options: LeptosOptions) -> impl IntoView {
    view! {
        <!DOCTYPE html>
        <html lang="en">
            <head>
                <meta charset="utf-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <script inner_html=crate::runtime_config::hydrate_config_script()></script>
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
                <script src="/assets/search-pending.js"></script>
                <script src="/assets/glass-island.js?v=2" defer=true></script>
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
            <Routes fallback=|| view! { <NotFoundPage /> }>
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
                <Route path=StaticSegment("terms") view=TermsPage />
                <Route path=StaticSegment("privacy") view=PrivacyPage />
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
                <Route
                    path=(StaticSegment("admin"), StaticSegment("competitions"))
                    view=AdminCompetitionsPage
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
fn supabase_url() -> &'static str {
    crate::runtime_config::supabase_url()
}

fn supabase_publishable_key() -> &'static str {
    crate::runtime_config::supabase_publishable_key()
}

#[derive(Clone, Debug, Default)]
pub struct SessionUser {
    token: String,
    sub: String,
    email: String,
    name: String,
}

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

/// The authenticated student id on the hydrated client. SSR reads it from the
/// request context; in the browser we read the same Supabase session cookie and
/// take the JWT subject. Never fall back to an empty namespace: that is what
/// leaked one student's drafts into another student's session.
#[cfg(feature = "hydrate")]
fn hydrate_student_id() -> Option<String> {
    use wasm_bindgen::JsCast;
    let window = web_sys::window()?;
    let document = window.document()?;
    let html_doc: web_sys::HtmlDocument = document.unchecked_into();
    let cookie = html_doc.cookie().ok()?;
    let (_name, raw) = session_json_from_cookie(&cookie)?;
    let session: serde_json::Value = serde_json::from_str(&raw).ok()?;
    let token = session.get("access_token")?.as_str()?;
    let mut payload = token.split('.').nth(1)?.replace('-', "+").replace('_', "/");
    while payload.len() % 4 != 0 {
        payload.push('=');
    }
    let payload_text = window.atob(&payload).ok()?;
    let claims: serde_json::Value = serde_json::from_str(&payload_text).ok()?;
    let sub = claims.get("sub")?.as_str()?.trim();
    if sub.is_empty() {
        None
    } else {
        Some(sub.to_string())
    }
}

#[cfg(not(feature = "hydrate"))]
fn hydrate_student_id() -> Option<String> {
    None
}

fn current_student_id() -> Option<String> {
    ssr_session_user()
        .map(|user| user.sub)
        .or_else(hydrate_student_id)
        .filter(|id| !id.trim().is_empty())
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

/// The student's chosen profile picture: one Inkfolk Studio preset, a photo
/// uploaded to Supabase Storage, or neither (initials).
#[derive(Clone, Debug, Default, serde::Serialize, serde::Deserialize)]
pub struct AvatarChoice {
    pub avatar_id: Option<String>,
    pub avatar_image_path: Option<String>,
}

fn avatar_public_url(path: &str) -> String {
    format!(
        "{}/storage/v1/object/public/{}",
        supabase_url(),
        path.trim_start_matches('/')
    )
}

/// The picture circle: uploaded photo, then Studio preset, then initials.
fn avatar_view(
    choice: &AvatarChoice,
    name: &str,
    class: &'static str,
    id: Option<&'static str>,
) -> AnyView {
    let id_attr = id.map(|value| value.to_string());
    if let Some(path) = choice
        .avatar_image_path
        .as_deref()
        .map(str::trim)
        .filter(|path| !path.is_empty())
    {
        let url = avatar_public_url(path);
        return view! {
            <span class=class id=id_attr.clone() aria-hidden="true">
                <img src=url alt="" />
            </span>
        }
        .into_any();
    }
    if let Some(preset_id) = choice
        .avatar_id
        .as_deref()
        .map(str::trim)
        .filter(|id| !id.is_empty())
    {
        if let Some(svg) = crate::inkfolk_studio::studio_svg_for_preset(preset_id) {
            return view! {
                <span class=class id=id_attr.clone() aria-hidden="true" inner_html=svg />
            }
            .into_any();
        }
    }
    view! {
        <span class=class id=id_attr aria-hidden="true">{initials_of(name)}</span>
    }
    .into_any()
}

/// Open the profile picture picker (browser only).
#[cfg(feature = "hydrate")]
fn open_avatar_picker() {
    use wasm_bindgen::JsCast;
    let Some(document) = web_sys::window().and_then(|window| window.document()) else {
        return;
    };
    let Some(element) = document.get_element_by_id("avatarPickerDialog") else {
        return;
    };
    if let Ok(dialog) = element.dyn_into::<web_sys::HtmlDialogElement>() {
        if !dialog.open() {
            let _ = dialog.show_modal();
        }
    }
}

#[cfg(not(feature = "hydrate"))]
fn open_avatar_picker() {}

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
    #[serde(default)]
    pub created_at: Option<String>,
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
    #[serde(default)]
    pub learner_counts: std::collections::HashMap<String, i64>,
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
        .get(format!("{}{path}", supabase_url()))
        .header("apikey", supabase_publishable_key())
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
        "/rest/v1/courses?select=id,title,slug,description,programming_language,level,price_inr,created_at&is_published=eq.true&order=title.asc",
    )
    .await
    .unwrap_or_default();
    if let Ok(mut guard) = cache.lock() {
        *guard = Some((std::time::Instant::now(), courses.clone()));
    }
    courses
}

/// The topbar chip: name, degree and the chosen profile picture.
#[derive(Clone, Debug, Default, serde::Serialize, serde::Deserialize)]
pub struct ChipData {
    pub full_name: String,
    pub degree: String,
    pub avatar: AvatarChoice,
}

#[derive(Clone, Debug, Default, serde::Serialize, serde::Deserialize)]
pub struct AnnouncementItem {
    pub id: String,
    pub title: String,
    pub body: String,
    pub created_at: Option<String>,
}

#[cfg(feature = "ssr")]
async fn load_active_announcements(user: &SessionUser) -> Vec<AnnouncementItem> {
    let rows: Vec<AnnouncementItem> = sb_post(
        &user.token,
        "/rest/v1/rpc/list_active_announcements",
        serde_json::json!({}),
    )
    .await
    .unwrap_or_default();
    rows
}

#[cfg(not(feature = "ssr"))]
async fn load_active_announcements(_user: &SessionUser) -> Vec<AnnouncementItem> {
    Vec::new()
}

/// Formats an RFC 3339 timestamp as IST "DD Mon YYYY, HH:MM" with integer math only, so the
/// server and hydrate branches render identical text (no chrono/JS in the client bundle).
fn ist_date_text(value: &str) -> String {
    if value.len() < 16 || !value.is_ascii() {
        return "Date not available".to_string();
    }
    let number = |range: std::ops::Range<usize>| value[range].parse::<i64>().ok();
    let (Some(year), Some(month), Some(day), Some(hour), Some(minute)) = (
        number(0..4),
        number(5..7),
        number(8..10),
        number(11..13),
        number(14..16),
    ) else {
        return "Date not available".to_string();
    };
    if !(1..=12).contains(&month) || !(1..=31).contains(&day) {
        return "Date not available".to_string();
    }
    let mut minutes = hour * 60 + minute + 330;
    let (mut year, mut month, mut day) = (year, month, day);
    if minutes >= 24 * 60 {
        minutes -= 24 * 60;
        day += 1;
    }
    let leap = (year % 4 == 0 && year % 100 != 0) || year % 400 == 0;
    let days_in_month = match month {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        _ => if leap { 29 } else { 28 },
    };
    if day > days_in_month {
        day = 1;
        month += 1;
        if month > 12 {
            month = 1;
            year += 1;
        }
    }
    let names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    format!(
        "{day:02} {} {year}, {:02}:{:02} IST",
        names[(month - 1) as usize],
        minutes / 60,
        minutes % 60
    )
}

#[cfg(feature = "ssr")]
async fn load_chip(user: &SessionUser) -> Option<ChipData> {
    if let Some(cached) = user_cache_get("chip", &user.sub) {
        return Some(cached);
    }
    #[derive(serde::Deserialize)]
    struct ProfileRow {
        full_name: Option<String>,
        degree: Option<String>,
        avatar_id: Option<String>,
        avatar_image_path: Option<String>,
    }
    // select=* so a missing avatar column cannot break the name and degree.
    let rows: Vec<ProfileRow> = sb_get(
        &user.token,
        &format!("/rest/v1/student_profiles?select=*&id=eq.{}", user.sub),
    )
    .await?;
    let row = rows.into_iter().next()?;
    let out = ChipData {
        full_name: row.full_name.unwrap_or_default(),
        degree: row.degree.unwrap_or_default(),
        avatar: AvatarChoice {
            avatar_id: row.avatar_id,
            avatar_image_path: row.avatar_image_path,
        },
    };
    user_cache_put("chip", &user.sub, out.clone());
    Some(out)
}
#[cfg(not(feature = "ssr"))]
async fn load_chip(_user: &SessionUser) -> Option<ChipData> {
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
        sort_order: Option<i64>,
        course_modules: Option<serde_json::Value>,
    }
    #[derive(serde::Deserialize)]
    struct LearnerCountRow {
        course_id: String,
        learner_count: i64,
    }
    let enrollments_path = format!(
        "/rest/v1/enrollments?select=id,course_id,status,enrolled_at&student_id=eq.{}&status=in.(active,completed)&order=enrolled_at.desc",
        user.sub
    );
    let progress_path = format!(
        "/rest/v1/lesson_progress?select=lesson_id&student_id=eq.{}",
        user.sub
    );
    let (courses, enrollments, my_progress, learner_rows) = tokio::join!(
        load_courses_cached(&user.token),
        sb_get::<Vec<Enrollment>>(&user.token, &enrollments_path),
        sb_get::<Vec<ProgressRow>>(&user.token, &progress_path),
        sb_get::<Vec<LearnerCountRow>>(
            &user.token,
            "/rest/v1/rpc/course_learner_counts",
        )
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
                "/rest/v1/lessons?select=id,sort_order,course_modules!inner(course_id,sort_order)&is_published=eq.true&course_modules.course_id=in.({})",
                ids
            ),
        )
        .await
        .unwrap_or_default();
        let mut by_course: std::collections::HashMap<String, Vec<String>> =
            std::collections::HashMap::new();
        // Project host rows are projects, not lessons: the course page
        // excludes them from its count, so the dashboard must too, or the
        // same course shows two different totals. Sort orders identify the
        // host row through is_python_project_lesson (Module 1 sort order 10).
        let slug_by_course: std::collections::HashMap<String, Option<String>> = courses
            .iter()
            .map(|course| (course.id.clone(), course.slug.clone()))
            .collect();
        for lesson in lessons {
            let module_field = |key: &str| -> Option<serde_json::Value> {
                match &lesson.course_modules {
                    Some(v) => v.get(key).cloned().or_else(|| {
                        v.as_array()
                            .and_then(|a| a.first())
                            .and_then(|o| o.get(key))
                            .cloned()
                    }),
                    None => None,
                }
            };
            let cid = module_field("course_id")
                .and_then(|c| c.as_str().map(|s| s.to_string()));
            let module_sort = module_field("sort_order").and_then(|c| c.as_i64());
            if let Some(cid) = cid {
                let slug = slug_by_course.get(&cid).cloned().flatten();
                let is_project_host = is_python_project_lesson(
                    slug.as_deref(),
                    module_sort.unwrap_or(-1),
                    lesson.sort_order.unwrap_or(-1),
                );
                if !is_project_host {
                    by_course.entry(cid).or_default().push(lesson.id);
                }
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
    let learner_counts: std::collections::HashMap<String, i64> = learner_rows
        .unwrap_or_default()
        .into_iter()
        .map(|r| (r.course_id, r.learner_count))
        .collect();
    let data = CatalogueData {
        courses,
        enrollments,
        progress,
        learner_counts,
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
    let announcements = Resource::new(
        || (),
        move |()| async move {
            match ssr_session_user() {
                Some(user) => load_active_announcements(&user).await,
                None => Vec::new(),
            }
        },
    );
    let notif_label = move || {
        if announcements
            .get()
            .map(|items| !items.is_empty())
            .unwrap_or(false)
        {
            "Notifications, announcements"
        } else {
            "Notifications"
        }
    };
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
                                    {chip.get().flatten().map(|c| c.degree).unwrap_or_default()}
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
                <Suspense fallback=|| view! {
                    <details class="notif-menu" style="position:relative">
                        <summary class="icon-btn" id="notificationBtn" aria-label="Notifications">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                                <path d="M13.7 21a2 2 0 0 1-3.4 0" />
                            </svg>
                        </summary>
                        <div class="user-pop notif-pop" data-glass="panel">
                            <p class="notif-text">"Loading announcements…"</p>
                        </div>
                    </details>
                }>
                    <details class="notif-menu" style="position:relative">
                        <summary class="icon-btn" id="notificationBtn" aria-label=notif_label>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                                <path d="M13.7 21a2 2 0 0 1-3.4 0" />
                            </svg>
                            {move || {
                                announcements
                                    .get()
                                    .map(|items| !items.is_empty())
                                    .unwrap_or(false)
                                    .then(|| view! { <span class="notif-dot" aria-hidden="true"></span> })
                            }}
                        </summary>
                        <div class="user-pop notif-pop" data-glass="panel">
                            {move || {
                                let items = announcements.get().unwrap_or_default();
                                if items.is_empty() {
                                    view! { <p class="notif-text">"No announcements"</p> }.into_any()
                                } else {
                                    view! {
                                        <ul class="notif-list" aria-label="Announcements">
                                            {items.into_iter().map(|item| {
                                                let date = item
                                                    .created_at
                                                    .as_deref()
                                                    .filter(|value| !value.is_empty())
                                                    .map(ist_date_text);
                                                view! {
                                                    <li class="notif-item">
                                                        <strong class="notif-title">{item.title}</strong>
                                                        <p class="notif-body">{item.body}</p>
                                                        {date.map(|value| view! { <span class="notif-date">{value}</span> })}
                                                    </li>
                                                }
                                            }).collect::<Vec<_>>()}
                                        </ul>
                                    }.into_any()
                                }
                            }}
                        </div>
                    </details>
                </Suspense>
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
                                let data = chip.get().flatten();
                                let profile_name = data
                                    .as_ref()
                                    .map(|c| c.full_name.clone())
                                    .filter(|n| !n.is_empty())
                                    .unwrap_or_else(|| jwt_name_for_chip.clone());
                                let choice = data.as_ref().map(|c| c.avatar.clone()).unwrap_or_default();
                                view! {
                                    {avatar_view(&choice, &profile_name, "avatar", Some("userAvatar"))}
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

const IST_OFFSET_SECS: i64 = 19_800;

/// Leap year in the proleptic Gregorian calendar.
fn day_is_leap(year: i64) -> bool {
    (year % 4 == 0 && year % 100 != 0) || year % 400 == 0
}

fn days_in_month(year: i64, month: i64) -> i64 {
    match month {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        2 => {
            if day_is_leap(year) {
                29
            } else {
                28
            }
        }
        _ => 0,
    }
}

fn month_abbr(month: i64) -> &'static str {
    match month {
        1 => "Jan",
        2 => "Feb",
        3 => "Mar",
        4 => "Apr",
        5 => "May",
        6 => "Jun",
        7 => "Jul",
        8 => "Aug",
        9 => "Sep",
        10 => "Oct",
        11 => "Nov",
        12 => "Dec",
        _ => "",
    }
}

/// Days since 1970-01-01 (Howard Hinnant's civil-from-days algorithm).
fn civil_day_number(year: i64, month: i64, day: i64) -> i64 {
    let y = if month <= 2 { year - 1 } else { year };
    let era = if y >= 0 { y } else { y - 399 } / 400;
    let yoe = y - era * 400;
    let mp = (month + 9) % 12;
    let doy = (153 * mp + 2) / 5 + day - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    era * 146_097 + doe - 719_468
}

fn ymd_from_day_number(day: i64) -> (i64, i64, i64) {
    let z = day + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    (if m <= 2 { y + 1 } else { y }, m, d)
}

/// Strict YYYY-MM-DD calendar date; surrounding whitespace is trimmed.
fn parse_ymd(value: &str) -> Option<i64> {
    let value = value.trim();
    if !value.is_ascii() || value.len() != 10 {
        return None;
    }
    let bytes = value.as_bytes();
    if bytes[4] != b'-' || bytes[7] != b'-' {
        return None;
    }
    let digits = |range: std::ops::Range<usize>| -> Option<i64> {
        let part = &value[range];
        if part.bytes().all(|b| b.is_ascii_digit()) {
            part.parse().ok()
        } else {
            None
        }
    };
    let year = digits(0..4)?;
    let month = digits(5..7)?;
    let day = digits(8..10)?;
    if !(1..=12).contains(&month) || day < 1 || day > days_in_month(year, month) {
        return None;
    }
    Some(civil_day_number(year, month, day))
}

fn format_iso_day(day: i64) -> String {
    let (year, month, dom) = ymd_from_day_number(day);
    format!("{year:04}-{month:02}-{dom:02}")
}

fn weekday_name(day: i64) -> &'static str {
    const NAMES: [&str; 7] = [
        "Sunday",
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
    ];
    NAMES[(day + 4).rem_euclid(7) as usize]
}

fn month_name(month: i64) -> &'static str {
    match month {
        1 => "January",
        2 => "February",
        3 => "March",
        4 => "April",
        5 => "May",
        6 => "June",
        7 => "July",
        8 => "August",
        9 => "September",
        10 => "October",
        11 => "November",
        12 => "December",
        _ => "",
    }
}

fn format_day_month(day: i64) -> String {
    let (_, month, dom) = ymd_from_day_number(day);
    format!("{dom} {}", month_abbr(month))
}

fn format_day_month_year(day: i64) -> String {
    let (year, month, dom) = ymd_from_day_number(day);
    format!("{dom} {} {year}", month_abbr(month))
}

fn format_day_range(start: i64, end: i64) -> String {
    if start == end {
        return format_day_month_year(start);
    }
    let (y1, m1, d1) = ymd_from_day_number(start);
    let (y2, m2, d2) = ymd_from_day_number(end);
    if y1 == y2 && m1 == m2 {
        format!("{d1}\u{2013}{d2} {} {y1}", month_abbr(m1))
    } else if y1 == y2 {
        format!(
            "{d1} {} \u{2013} {d2} {} {y1}",
            month_abbr(m1),
            month_abbr(m2)
        )
    } else {
        format!(
            "{d1} {} {y1} \u{2013} {d2} {} {y2}",
            month_abbr(m1),
            month_abbr(m2)
        )
    }
}

/// RFC3339-ish timestamp to UTC epoch seconds; integer math only so SSR and
/// hydrate agree without chrono (missing zone suffix is UTC).
fn ist_epoch(value: &str) -> Option<i64> {
    if !value.is_ascii() || value.len() < 16 {
        return None;
    }
    let bytes = value.as_bytes();
    if bytes[4] != b'-'
        || bytes[7] != b'-'
        || bytes[13] != b':'
        || (bytes[10] != b'T' && bytes[10] != b' ')
    {
        return None;
    }
    let two_digits = |part: &str| -> Option<i64> {
        if part.len() == 2 && part.bytes().all(|b| b.is_ascii_digit()) {
            part.parse().ok()
        } else {
            None
        }
    };
    let year_part = &value[0..4];
    if !year_part.bytes().all(|b| b.is_ascii_digit()) {
        return None;
    }
    let year: i64 = year_part.parse().ok()?;
    let month = two_digits(&value[5..7])?;
    let day = two_digits(&value[8..10])?;
    let hour = two_digits(&value[11..13])?;
    let minute = two_digits(&value[14..16])?;
    if !(1..=12).contains(&month)
        || day < 1
        || day > days_in_month(year, month)
        || hour > 23
        || minute > 59
    {
        return None;
    }
    let mut rest = &value[16..];
    let mut second = 0;
    if let Some(after) = rest.strip_prefix(':') {
        second = two_digits(after.get(0..2)?)?;
        if second > 59 {
            return None;
        }
        rest = &after[2..];
    }
    if let Some(after) = rest.strip_prefix('.') {
        let digits = after.bytes().take_while(|b| b.is_ascii_digit()).count();
        if digits == 0 {
            return None;
        }
        rest = &after[digits..];
    }
    let offset_secs = if rest.is_empty() || rest == "Z" || rest == "z" {
        0
    } else {
        let sign = match rest.as_bytes()[0] {
            b'+' => 1,
            b'-' => -1,
            _ => return None,
        };
        let zone = &rest[1..];
        let (offset_hour, offset_minute) = if zone.len() == 5 && zone.as_bytes()[2] == b':' {
            (two_digits(&zone[0..2])?, two_digits(&zone[3..5])?)
        } else if zone.len() == 4 {
            (two_digits(&zone[0..2])?, two_digits(&zone[2..4])?)
        } else {
            return None;
        };
        if offset_hour > 23 || offset_minute > 59 {
            return None;
        }
        sign * (offset_hour * 3600 + offset_minute * 60)
    };
    Some(
        civil_day_number(year, month, day) * 86_400
            + hour * 3600
            + minute * 60
            + second
            - offset_secs,
    )
}

fn ist_day_from_epoch(epoch_secs: i64) -> i64 {
    (epoch_secs + IST_OFFSET_SECS).div_euclid(86_400)
}

fn ist_hour_from_epoch(epoch_secs: i64) -> i64 {
    (epoch_secs + IST_OFFSET_SECS).rem_euclid(86_400) / 3600
}

fn ist_day_of(value: &str) -> Option<i64> {
    ist_epoch(value).map(ist_day_from_epoch)
}

fn ist_datetime_text(value: &str) -> String {
    let Some(epoch_secs) = ist_epoch(value) else {
        return "Date not available".to_string();
    };
    let local = epoch_secs + IST_OFFSET_SECS;
    let (year, month, dom) = ymd_from_day_number(local.div_euclid(86_400));
    let secs = local.rem_euclid(86_400);
    let hour24 = secs / 3600;
    let minute = (secs % 3600) / 60;
    let (hour12, suffix) = match hour24 {
        0 => (12, "am"),
        1..=11 => (hour24, "am"),
        12 => (12, "pm"),
        _ => (hour24 - 12, "pm"),
    };
    format!(
        "{dom} {} {year}, {hour12}:{minute:02} {suffix} IST",
        month_abbr(month)
    )
}

fn greeting_for_hour(hour: i64) -> &'static str {
    match hour {
        0..=11 => "morning",
        12..=16 => "afternoon",
        _ => "evening",
    }
}

#[cfg(feature = "ssr")]
fn now_epoch_secs() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|duration| duration.as_secs() as i64)
        .unwrap_or(0)
}

#[cfg(not(feature = "ssr"))]
fn now_epoch_secs() -> i64 {
    (js_sys::Date::now() / 1000.0) as i64
}

fn current_ist_day() -> i64 {
    ist_day_from_epoch(now_epoch_secs())
}

/// Full language name for a dashboard label.
fn dash_lang_name(language: Option<&str>) -> String {
    language
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .unwrap_or("Other")
        .to_string()
}

/// Course media wash for a dashboard card: the same language identity as the
/// course cards, and no wash for languages without one.
fn dash_media_class(language: Option<&str>) -> &'static str {
    match language.unwrap_or("").trim().to_lowercase().as_str() {
        "python" => "resume-media media-python-sm dash-course-media",
        "java" => "resume-media media-java-sm dash-course-media",
        "c" | "c++" | "cpp" => "resume-media media-c-sm dash-course-media",
        _ => "resume-media dash-course-media",
    }
}

/// Competition points per submission, oldest first, as a line chart.
fn dash_activity_chart(points: &[f64]) -> AnyView {
    if points.is_empty() {
        return view! {
            <p class="caption">"Your competition activity will appear here after your first submission."</p>
        }
        .into_any();
    }
    let max = points.iter().copied().fold(0.0_f64, f64::max).max(1.0);
    let last = (points.len().max(2) - 1) as f64;
    let coords: Vec<(f64, f64)> = points
        .iter()
        .enumerate()
        .map(|(i, p)| (i as f64 * 100.0 / last, 38.0 - (p / max) * 34.0))
        .collect();
    let line = coords
        .iter()
        .map(|(x, y)| format!("{x:.1},{y:.1}"))
        .collect::<Vec<_>>()
        .join(" ");
    let area = format!("0,40 {line} 100,40");
    let summary = points
        .iter()
        .map(|p| format!("{p:.0}"))
        .collect::<Vec<_>>()
        .join(", ");
    view! {
        <svg class="dash-line" viewBox="0 0 100 40" role="img" aria-label=format!("Competition points per submission, oldest to newest: {summary}.")>
            <polygon class="dash-line-area" points=area />
            <polyline class="dash-line-stroke" points=line />
            {coords
                .iter()
                .map(|(x, y)| view! { <circle class="dash-line-dot" cx=format!("{x:.1}") cy=format!("{y:.1}") r="1.2" /> })
                .collect::<Vec<_>>()}
        </svg>
    }
    .into_any()
}

/// Dashboard body while data loads or when it cannot be shown: the real panel
/// frame with one quiet caption each.
fn dash_placeholder(caption: &'static str, status: bool) -> AnyView {
    let status_role = status.then_some("status");
    view! {
        <div class="dash-columns">
            <div class="dash-main">
                <section class="panel">
                    <div class="panel-head"><h2>"Continue Learning"</h2><a class="panel-link" href="/courses">"View all courses →"</a></div>
                    <div id="courseProgressList"><p class="caption" role=status_role>{caption}</p></div>
                </section>
                <section class="panel">
                    <div class="panel-head"><h2>"Recommended for You"</h2></div>
                    <p class="caption" role=status_role>{caption}</p>
                </section>
            </div>
            <div class="dash-rail">
                <section class="panel">
                    <div class="panel-head"><h2>"Personal Progress"</h2></div>
                    <p class="caption" role=status_role>{caption}</p>
                </section>
                <section class="panel">
                    <div class="panel-head"><h2>"Upcoming competitions"</h2><a class="panel-link" href="/competitions">"Explore →"</a></div>
                    <div id="upcomingCompetitionList"><p class="caption" role=status_role>{caption}</p></div>
                </section>
                <section class="panel">
                    <div class="panel-head"><h2>"Leaderboard"</h2><a class="panel-link" href="/competitions">"View all →"</a></div>
                    <div id="overviewLeaderboard"><p class="caption" role=status_role>{caption}</p></div>
                </section>
            </div>
        </div>
    }
    .into_any()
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
                        {dash_placeholder("Loading your dashboard...", true)}
                    }>
                        {move || {
                            data.get().map(|snap_opt| {
                                match snap_opt {
                                    None => view! {
                                        <p class="overview-greeting" id="greeting"></p>
                                        {dash_placeholder("This information is temporarily unavailable.", false)}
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
                                        let profile_avatar = AvatarChoice {
                                            avatar_id: snap.profile.as_ref().and_then(|p| p.avatar_id.clone()),
                                            avatar_image_path: snap.profile.as_ref().and_then(|p| p.avatar_image_path.clone()),
                                        };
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
                                        let enrolled_ids: std::collections::HashSet<&str> = snap
                                            .catalogue
                                            .enrollments
                                            .iter()
                                            .map(|e| e.course_id.as_str())
                                            .collect();
                                        let recommended: Vec<&Course> = snap
                                            .catalogue
                                            .courses
                                            .iter()
                                            .filter(|c| !enrolled_ids.contains(c.id.as_str()))
                                            .take(3)
                                            .collect();
                                        let mut skill_rows: Vec<(String, usize, usize)> = Vec::new();
                                        for enrollment in &snap.catalogue.enrollments {
                                            let Some(course) = snap.catalogue.courses.iter().find(|c| c.id == enrollment.course_id) else {
                                                continue;
                                            };
                                            let (done, total) = snap
                                                .catalogue
                                                .progress
                                                .get(&enrollment.course_id)
                                                .copied()
                                                .unwrap_or((0, 0));
                                            let label = dash_lang_name(course.programming_language.as_deref());
                                            match skill_rows.iter().position(|(name, _, _)| name.as_str() == label.as_str()) {
                                                Some(index) => {
                                                    skill_rows[index].1 += done;
                                                    skill_rows[index].2 += total;
                                                }
                                                None => skill_rows.push((label, done, total)),
                                            }
                                        }
                                        skill_rows.truncate(3);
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
                                        let streak_days = snap
                                            .profile
                                            .as_ref()
                                            .and_then(|p| p.streak_days.or(p.streak));
                                        let own_rank = snap
                                            .profile
                                            .as_ref()
                                            .and_then(|p| p.rank)
                                            .or_else(|| {
                                                snap.leaderboard
                                                    .iter()
                                                    .find(|r| r.is_you)
                                                    .map(|r| r.rank as f64)
                                            });
                                        let last_submission = snap
                                            .attempts
                                            .iter()
                                            .map(|a| a.submitted_at.as_str())
                                            .max()
                                            .map(fmt_date_med);
                                        let mut attempt_series: Vec<(String, f64)> = snap
                                            .attempts
                                            .iter()
                                            .map(|a| (a.submitted_at.clone(), a.points_awarded))
                                            .collect();
                                        attempt_series.sort_by(|a, b| a.0.cmp(&b.0));
                                        let attempt_points: Vec<f64> = attempt_series.into_iter().map(|(_, p)| p).collect();
                                        view! {
                                            <p class="overview-greeting" id="greeting">{greeting_text}</p>
                                            <div class="dash-columns">
                                                <div class="dash-main">
                                                    <section class="panel" aria-labelledby="dashContinueTitle">
                                                        <div class="panel-head">
                                                            <h2 id="dashContinueTitle">"Continue Learning"</h2>
                                                            <a class="panel-link" href="/courses">"View all courses →"</a>
                                                        </div>
                                                        <div id="courseProgressList">
                                                            {if progress_rows.is_empty() {
                                                                view! { <p class="caption">"You have no enrolled courses yet. Explore courses to get started."</p> }.into_any()
                                                            } else {
                                                                view! {
                                                                    <div class="dash-course-grid">
                                                                        {progress_rows.iter().map(|(course, progress)| {
                                                                            let percent = progress_percent(*progress);
                                                                            let title = course.title.clone().unwrap_or_default();
                                                                            let level = course.level.clone().unwrap_or_default();
                                                                            let media = dash_media_class(course.programming_language.as_deref());
                                                                            let href = format!("/courses/{}?resume=1", course_slug_of(course));
                                                                            view! {
                                                                                <article class="dash-course-card">
                                                                                    <div class=media aria-hidden="true"></div>
                                                                                    <div class="dash-course-body">
                                                                                        <span class="dash-course-badge">{format!("{} of {} lessons", progress.0, progress.1)}</span>
                                                                                        <h3 class="dash-course-title">{title.clone()}</h3>
                                                                                        {(!level.is_empty()).then(|| view! { <p class="caption">{level.clone()}</p> })}
                                                                                        <div class="dash-course-progress">
                                                                                            <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow=format!("{}", percent.min(100)) aria-label=format!("{title} progress")>
                                                                                                <span class="progress-bar" style=format!("width: {percent}%;")></span>
                                                                                            </div>
                                                                                            <span class="dash-course-pct">{format!("{percent}%")}</span>
                                                                                        </div>
                                                                                        <a class="dash-course-link" href=href aria-label=format!("Continue learning {title}")>"Continue →"</a>
                                                                                    </div>
                                                                                </article>
                                                                            }.into_any()
                                                                        }).collect::<Vec<_>>()}
                                                                    </div>
                                                                }.into_any()
                                                            }}
                                                        </div>
                                                    </section>
                                                    <section class="panel" aria-labelledby="dashRecommendedTitle">
                                                        <div class="panel-head"><h2 id="dashRecommendedTitle">"Recommended for You"</h2></div>
                                                        {if recommended.is_empty() {
                                                            view! { <p class="caption">"You are enrolled in every available course."</p> }.into_any()
                                                        } else {
                                                            view! {
                                                                <div class="dash-course-grid">
                                                                    {recommended.iter().map(|course| {
                                                                        let title = course.title.clone().unwrap_or_default();
                                                                        let description = course.description.clone().unwrap_or_default();
                                                                        let level = course.level.clone().unwrap_or_default();
                                                                        let media = dash_media_class(course.programming_language.as_deref());
                                                                        let href = format!("/courses/{}", course_slug_of(course));
                                                                        view! {
                                                                            <article class="dash-course-card">
                                                                                <div class=media aria-hidden="true"></div>
                                                                                <div class="dash-course-body">
                                                                                    {(!level.is_empty()).then(|| view! { <span class="badge">{level.clone()}</span> })}
                                                                                    <h3 class="dash-course-title">{title.clone()}</h3>
                                                                                    {(!description.is_empty()).then(|| view! { <p class="caption dash-course-desc">{description.clone()}</p> })}
                                                                                    <a class="dash-course-link" href=href aria-label=format!("View course {title}")>"View course →"</a>
                                                                                </div>
                                                                            </article>
                                                                        }.into_any()
                                                                    }).collect::<Vec<_>>()}
                                                                </div>
                                                            }.into_any()
                                                        }}
                                                    </section>
                                                </div>
                                                <div class="dash-rail">
                                                    <section class="panel dash-personal" aria-labelledby="dashPersonalTitle">
                                                        <div class="panel-head"><h2 id="dashPersonalTitle">"Personal Progress"</h2></div>
                                                        <div class="dash-user">
                                                            {avatar_view(&profile_avatar, &name, "avatar", None)}
                                                            <span class="dash-user-name">{name.clone()}</span>
                                                            {own_rank.filter(|rank| *rank > 0.0).map(|rank| view! { <span class="dash-pill">{format!("Rank {}", indian_grouped(rank.round() as i64))}</span> })}
                                                        </div>
                                                        <div class="dash-block">
                                                            <h3 class="dash-subhead">"Skill overview"</h3>
                                                            {if skill_rows.is_empty() {
                                                                view! { <p class="caption">"Enroll in a course to see your skill progress."</p> }.into_any()
                                                            } else {
                                                                view! {
                                                                    <div class="dash-skill-list">
                                                                        {skill_rows.iter().map(|(label, done, total)| {
                                                                            let percent = progress_percent((*done, *total));
                                                                            view! {
                                                                                <div class="dash-skill">
                                                                                    <div class="dash-skill-row">
                                                                                        <span>{label.clone()}</span>
                                                                                        <span class="dash-skill-pct">{format!("{percent}%")}</span>
                                                                                    </div>
                                                                                    <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow=format!("{}", percent.min(100)) aria-label=format!("{label} skill progress")>
                                                                                        <span class="progress-bar" style=format!("width: {percent}%;")></span>
                                                                                    </div>
                                                                                </div>
                                                                            }.into_any()
                                                                        }).collect::<Vec<_>>()}
                                                                    </div>
                                                                }.into_any()
                                                            }}
                                                        </div>
                                                        <div class="dash-block">
                                                            <h3 class="dash-subhead">"Practice trend"</h3>
                                                            {dash_activity_chart(&attempt_points)}
                                                            {(!attempt_points.is_empty()).then(|| view! { <p class="caption">"Points earned per competition submission."</p> })}
                                                        </div>
                                                        {streak_days.map(|days| view! {
                                                            <div class="dash-streak">
                                                                <span class="dash-streak-label">"Streak"</span>
                                                                <span class="dash-pill">{format!("{} days", days.round() as i64)}</span>
                                                            </div>
                                                        })}
                                                        {last_submission.map(|date| view! { <p class="caption">"Last submission " {date}</p> })}
                                                    </section>
                                                    <section class="panel" aria-labelledby="dashUpcomingTitle">
                                                        <div class="panel-head"><h2 id="dashUpcomingTitle">"Upcoming competitions"</h2><a class="panel-link" href="/competitions">"Explore →"</a></div>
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
                                                    <section class="panel" aria-labelledby="dashBoardTitle">
                                                        <div class="panel-head"><h2 id="dashBoardTitle">"Leaderboard"</h2><a class="panel-link" href="/competitions">"View all →"</a></div>
                                                        <div id="overviewLeaderboard">
                                                            {if board.is_empty() {
                                                                view! { <p class="caption">"The leaderboard will appear after students complete a competition."</p> }.into_any()
                                                            } else {
                                                                view! {
                                                                    {board.iter().map(|row| {
                                                                        view! {
                                                                            <div class=if row.is_you { "lb-row me" } else { "lb-row" }>
                                                                                <span class="lb-rank">{row.rank.to_string()}</span>
                                                                                {avatar_view(&row.avatar_choice(), row.full_name.as_deref().unwrap_or("Student"), "avatar avatar-sm", None)}
                                                                                <span class="lb-name">{row.full_name.clone().unwrap_or_else(|| "Student".to_string())}</span>
                                                                                <span class="lb-pts">{format!("{} pts", indian_grouped(row.total_points.round() as i64))}</span>
                                                                            </div>
                                                                        }.into_any()
                                                                    }).collect::<Vec<_>>()}
                                                                }.into_any()
                                                            }}
                                                        </div>
                                                    </section>
                                                </div>
                                            </div>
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

/// The only lessons a student may see in the course outline: published rows,
/// in sort order. Archived originals (unpublished rows kept for history, such
/// as sort orders 101-109 after a consolidation) can never leak through, even
/// if a future query forgets its filter or an admin preview shares the path.
pub fn student_visible_lessons(mut lessons: Vec<LessonData>) -> Vec<LessonData> {
    lessons.retain(|lesson| lesson.is_published);
    lessons.sort_by_key(|lesson| lesson.sort_order);
    lessons
}

#[cfg(feature = "ssr")]
pub async fn load_course_detail(token: &str, sub: &str, course_id: &str) -> CourseDetail {
    load_course_detail_with(token, sub, course_id, false).await
}

/// Loads course detail. `include_unpublished` exists only for the admin
/// `?preview=1` view so drafts can be reviewed in the real guided UI without
/// publishing them. It uses a separate cache key, so a preview can never
/// populate the student catalogue cache.
#[cfg(feature = "ssr")]
pub async fn load_course_detail_with(
    token: &str,
    sub: &str,
    course_id: &str,
    include_unpublished: bool,
) -> CourseDetail {
    // Module/content payload is the heavy query and only changes via admin
    // POSTs, which clear all user caches in the middleware. Completed
    // progress below stays uncached so the bar updates immediately.
    let modules: Vec<ModuleData> = if include_unpublished {
        // Admin draft preview. The lessons RLS policy hides unpublished rows
        // from the regular embed even for admins, so this uses the
        // admin-authorised RPC. It is not cached, so edits show immediately.
        let mut modules = load_admin_content(token, course_id).await;
        for module in &mut modules {
            module.lessons.sort_by_key(|l| l.sort_order);
        }
        modules
    } else {
        // Always read the module list from the database. A 5-minute cache here
        // kept serving the pre-migration outline after content changed outside
        // this process (for example an approved SQL migration or a content edit).
        let mut modules: Vec<ModuleData> = sb_get(
            token,
            &format!(
                "/rest/v1/course_modules?select=id,title,description,sort_order,lessons(id,title,content,sort_order,is_published)&course_id=eq.{course_id}&order=sort_order.asc"
            ),
        )
        .await
        .unwrap_or_default();
        for module in &mut modules {
            module.lessons = student_visible_lessons(std::mem::take(&mut module.lessons));
        }
        modules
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

#[cfg(not(feature = "ssr"))]
pub async fn load_course_detail_with(
    _token: &str,
    _sub: &str,
    _course_id: &str,
    _include_unpublished: bool,
) -> CourseDetail {
    CourseDetail::default()
}

pub const PYTHON_COURSE_SLUG: &str = "python-programming-basic";

/// A project-only host lesson is a project, not a lesson: it must never appear
/// in the course outline, the lesson counts or lesson completion. Module 1's
/// project host (sort order 10) has no guided lesson behind it. Module 2
/// lesson 5 and Module 3 lesson 8 also host projects, but they are assessment
/// lessons, so they stay in the outline and count exactly once. Project
/// completion is tracked separately from lesson progress for all three.
pub fn is_python_project_lesson(
    course_slug: Option<&str>,
    module_sort_order: i64,
    lesson_sort_order: i64,
) -> bool {
    if course_slug != Some(PYTHON_COURSE_SLUG) {
        return false;
    }
    let (Ok(module), Ok(lesson)) = (
        u32::try_from(module_sort_order),
        u32::try_from(lesson_sort_order),
    ) else {
        return false;
    };
    project_def_by_module_lesson(module, lesson).is_some()
        && !is_python_guided_lesson(course_slug, module_sort_order, lesson_sort_order)
}

pub fn strip_embedded_project(content: &str, marker: &str) -> String {
    let Some(start) = content.find(marker) else {
        return content.to_string();
    };
    let after_marker = &content[start + marker.len()..];
    let revision_heads = [
        "# Module 1 -- Final Revision",
        "# Module 2 -- Final Revision",
        "# Python Beginner -- Final Revision",
    ];
    let mut revision = "";
    for head in revision_heads {
        if let Some(pos) = after_marker.find(head) {
            revision = &after_marker[pos..];
            break;
        }
    }
    let before = content[..start].trim_end();
    [before, revision].iter().filter(|s| !s.is_empty()).map(|s| *s).collect::<Vec<_>>().join("\n\n")
}

pub fn strip_embedded_project_for(content: &str, project: &ProjectDef) -> String {
    strip_embedded_project(content, project.marker)
}

pub fn strip_embedded_python_project(content: &str) -> String {
    strip_embedded_project(content, "# Final Project -- Personal Introduction Generator")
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
    // Fence semantics are explicit in the curriculum source: only `output`
    // may be labelled "Expected output". Everything else keeps its own
    // honest label and never gets a copy button.
    let panel_label: Option<&str> = match lang_lower.as_str() {
        "output" => Some("Expected output"),
        "example-output" | "text" | "console" => Some("Example output"),
        "pseudocode" => Some("Pseudocode"),
        "diagram" => Some("Diagram"),
        "terminal" => Some("Terminal"),
        "error" => Some("Error message"),
        "example" => Some("Example"),
        _ => None,
    };
    if let Some(label) = panel_label {
        let class = if lang_lower == "error" {
            "lesson-output lesson-output-error"
        } else {
            "lesson-output"
        };
        return view! {
            <div class=class>
                <span class="lesson-output-label">{label}</span>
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
        let display_language = match lang_lower.as_str() {
            "shell" | "bash" | "sh" => "Shell".to_string(),
            "powershell" | "ps" => "PowerShell".to_string(),
            _ => {
                if language.is_empty() {
                    "Code".to_string()
                } else {
                    language.to_string()
                }
            }
        };
        view! {
            <div class="lesson-code-block">
                <div class="lesson-code-toolbar">
                    <span class="lesson-code-language">{display_language}</span>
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
    pub hints: &'static [&'static str],
    pub success: &'static str,
}

pub const PROJECT_STEPS: [ProjectStep; 7] = [
    ProjectStep {
        title: "Give your program a title",
        objective: "Use print() to display a heading.",
        instructions: &[
            "Keep the starter comment at the top.",
            "Add a print() statement that displays the words MY INTRODUCTION.",
            "Run the code and check the Console before you check the solution.",
        ],
        expected: "The Console shows a line containing MY INTRODUCTION.",
        hints: &[
            "You need one line of output: the project heading.",
            "Use the print() function. Text goes inside matching quotes.",
            "Start the call with print(, put the heading inside quotes, and close the parentheses.",
        ],
        success: "Your heading now appears in the Console.",
    },
    ProjectStep {
        title: "Introduce yourself",
        objective: "Display three profile details with separate print() calls.",
        instructions: &[
            "Keep the heading from Step 1.",
            "Add three print() lines. Each line must start with the exact label Name:, Course:, or College: - capital first letter, colon immediately after the word.",
            "Put a value after each colon, for example Name: Asha.",
            "Use sample details if you do not want to share private information.",
        ],
        expected: "The Console shows a non-empty Name:, Course:, and College: line.",
        hints: &[
            "You are adding three labelled lines under the heading.",
            "Each label and its value can be one string inside print().",
            "Use the exact labels Name:, Course:, and College:. Do not put a space before the colon.",
        ],
        success: "Your profile now shows the learner, course, and college.",
    },
    ProjectStep {
        title: "Set a programming goal",
        objective: "Display a programming goal with a clear label.",
        instructions: &[
            "Add a line that starts with the exact label My Goal:.",
            "Write a goal after the colon, for example My Goal: Build a study planner.",
            "Use your own words.",
        ],
        expected: "The Console shows a non-empty My Goal: line.",
        hints: &[
            "Add one more labelled line to the profile.",
            "Put the label and the goal in the same string inside print().",
            "The line must start with My Goal: (capital M and G), then a space and your goal.",
        ],
        success: "Your program now shares a programming goal.",
    },
    ProjectStep {
        title: "Comment on your code",
        objective: "Use comments to explain what your code does.",
        instructions: &[
            "Add at least two comments on separate lines.",
            "Each comment must start with # and contain text.",
            "Explain why a section exists, not just what the next line says.",
            "Comments do not appear in the Console output.",
        ],
        expected: "The source has at least two non-empty comment lines.",
        hints: &[
            "Comments are notes for the reader; Python ignores them.",
            "A comment line starts with #. You need two separate lines.",
            "Write one comment above the heading and one above the profile lines. Put words after each #.",
        ],
        success: "Your comments explain two parts of the program.",
    },
    ProjectStep {
        title: "Add your personal touch",
        objective: "Add a favourite subject and a language list that uses sep.",
        instructions: &[
            "Add a Favourite subject: line with a value.",
            "Print Languages I want to learn: on its own line.",
            "On the next line, print at least three languages as separate values with sep=\", \", for example print(\"Python\", \"Java\", \"C\", sep=\", \").",
        ],
        expected: "The Console shows the Favourite subject: line, the exact Languages I want to learn: label, and a following line with at least three comma-separated languages.",
        hints: &[
            "This step adds two things: a favourite subject and a language list.",
            "Use sep to put a comma and a space between several values in one print() call.",
            "Print the label by itself, then call print() with three quoted languages and sep=\", \".",
        ],
        success: "Your profile includes a favourite subject and a comma-separated language list.",
    },
    ProjectStep {
        title: "Write a motivating close",
        objective: "End the program with an encouraging message.",
        instructions: &[
            "Add one final print() line with a short encouraging message for another beginner.",
            "The message must be the last non-empty line of output.",
            "End the message with ! or . and write at least 8 characters in total.",
            "You can start with any words you like, for example Keep going! or You can learn this too!.",
        ],
        expected: "The last non-empty Console line is an encouraging sentence that ends with ! or . and has at least 8 characters.",
        hints: &[
            "Your program needs one last spoken line after the profile.",
            "Use print() and put the whole sentence in quotes.",
            "Make it the final print() call. End the quoted sentence with ! or .",
        ],
        success: "Your introduction ends with an encouraging message.",
    },
    ProjectStep {
        title: "Polish and test the project",
        objective: "Surround the heading with clear separators and recheck the whole program.",
        instructions: &[
            "Add one separator line directly above the MY INTRODUCTION line and one directly below it.",
            "A separator is at least 8 characters long and uses only = or -, for example ====================.",
            "Run the complete program and fix any Python errors.",
            "Check Solution rechecks Steps 1 to 7.",
        ],
        expected: "The Console has a separator of at least 8 = or - characters directly above the heading and another directly below it.",
        hints: &[
            "The heading needs a clear top and bottom border.",
            "A separator is a printed string made only of = or - characters.",
            "Use at least 8 characters. Put one separator print() immediately before the heading and one immediately after it.",
        ],
        success: "All project requirements pass. You built and tested the introduction yourself.",
    },
];

pub const PROJECT_STEPS_M2: [ProjectStep; 6] = [
    ProjectStep {
        title: "Give the tracker its heading",
        objective: "Print the heading and the two session facts with labelled lines.",
        instructions: &[
            "Print STUDY SESSION TRACKER as the first line.",
            "Print Sessions completed: 4 on its own labelled line.",
            "Print Best score: 82 on its own labelled line.",
        ],
        expected: "The Console shows the heading followed by the Sessions completed: 4 and Best score: 82 lines.",
        hints: &[
            "Three print() calls give you the three required lines.",
            "Each labelled line is one string: label, colon, space, value.",
            "Start with print(\"STUDY SESSION TRACKER\") and keep the labels exact."
        ],
        success: "Your tracker heading and session facts are showing.",
    },
    ProjectStep {
        title: "Add the best score decision",
        objective: "Use if, elif and else to turn the best score into a Result band.",
        instructions: &[
            "Store the best score in a variable named best_score with value 82.",
            "Test best_score >= 90 first, then >= 60 with elif, then else.",
            "Print Result: Excellent, Result: Pass or Result: Retry from the matching branch.",
        ],
        expected: "The Console shows Result: Pass for a best score of 82.",
        hints: &[
            "Test the highest band (90) before the pass band (60).",
            "Each branch prints one Result: line with its label after the colon.",
            "82 fails the 90 test and passes the 60 test, so Pass is expected."
        ],
        success: "Your tracker now judges the best score.",
    },
    ProjectStep {
        title: "Report each session with a for loop",
        objective: "Use a for loop over range() to print one line per completed session.",
        instructions: &[
            "Loop with for session in range(1, 5): so the loop runs four times.",
            "Inside the loop print the session number between the words Session and complete.",
            "Keep the heading, facts and Result lines above the loop unchanged."
        ],
        expected: "The Console shows Session 1 complete through Session 4 complete, one per line.",
        hints: &[
            "range(1, 5) yields 1, 2, 3 and 4 because the stop is excluded.",
            "print(\"Session\", session, \"complete\") separates values with spaces.",
            "One print() inside the loop replaces four handwritten lines."
        ],
        success: "Your session lines now come from a loop.",
    },
    ProjectStep {
        title: "Count down with a while loop",
        objective: "Use a while loop to print a 3-2-1 countdown that updates its variable each pass.",
        instructions: &[
            "Set remaining = 3 before the loop.",
            "While remaining > 0, print Countdown: followed by remaining.",
            "Decrease remaining by 1 inside the same indented block."
        ],
        expected: "The Console shows Countdown: 3, Countdown: 2 and Countdown: 1 in order.",
        hints: &[
            "The update line must be indented inside the while block.",
            "print(\"Countdown:\", remaining) prints the label and the value.",
            "After printing 1, remaining becomes 0 and the loop ends."
        ],
        success: "Your countdown loop finishes cleanly at zero.",
    },
    ProjectStep {
        title: "Total the even numbers with continue",
        objective: "Loop from 1 to 10, skip odd numbers with continue, and accumulate the evens.",
        instructions: &[
            "Start total = 0 before a for loop over range(1, 11).",
            "Continue past odd values by testing value % 2 == 1.",
            "Add each even value to total, then print Even total: and the total after the loop."
        ],
        expected: "The Console shows Even total: 30.",
        hints: &[
            "Odd values are the ones with value % 2 == 1; skip them with continue.",
            "Only even values reach the total += value line.",
            "Print the finished total once, after the loop."
        ],
        success: "Your even-number total is correct.",
    },
    ProjectStep {
        title: "Polish the heading and close the report",
        objective: "Surround the heading with separators and end with an encouraging line.",
        instructions: &[
            "Print a separator of at least 8 = or - characters directly above the heading and one directly below it.",
            "Add one final encouraging print() line ending with ! or .",
            "Run the complete program and fix any Python errors before checking."
        ],
        expected: "The heading sits between two separator lines, and the last Console line is your encouraging message.",
        hints: &[
            "A separator is a printed string made only of = or - characters.",
            "The closing line runs after every other print() in the program.",
            "Compare your whole output with the sample before checking."
        ],
        success: "All tracker requirements pass. You built a complete Module 2 program.",
    },
];

pub const PROJECT_STEPS_FINAL: [ProjectStep; 7] = [
    ProjectStep {
        title: "Give the tracker a greeting function",
        objective: "Define a function that returns a personal greeting and print the headed report opening.",
        instructions: &[
            "Define greet(name) so it returns \"Welcome, \" + name + \"!\".",
            "Print STUDY PROGRESS TRACKER as the heading line.",
            "Print the result of greet(\"Asha\") on the next line.",
        ],
        expected: "The Console shows the heading, then Welcome, Asha!",
        hints: &[
            "The function should return the greeting text, not print it.",
            "String concatenation with + joins the fixed text and the name.",
            "Print greet(\"Asha\") at the outer level to display the returned value."
        ],
        success: "Your greeting function works and the heading shows.",
    },
    ProjectStep {
        title: "Store the learner record in a dictionary",
        objective: "Keep the learner details in a dictionary and read the course back out of it.",
        instructions: &[
            "Create learner as a dictionary with \"name\", \"course\" and \"goal\" keys.",
            "Set course to Python Beginner and goal to Build a study tracker.",
            "Print Course: followed by learner[\"course\"]."
        ],
        expected: "The Console shows Course: Python Beginner.",
        hints: &[
            "Dictionary entries are written key: value inside braces.",
            "Read the value with learner[\"course\"], not a position number.",
            "Print the label and the looked-up value in one print() call."
        ],
        success: "Your learner record lives in a dictionary and reads back correctly.",
    },
    ProjectStep {
        title: "Keep the scores in a list",
        objective: "Store the four subject scores in a list and report the list and its length.",
        instructions: &[
            "Create scores = [70, 82, 65, 90] and store it in the record with learner[\"scores\"] = scores.",
            "Print Scores: followed by learner[\"scores\"].",
            "Print Attempts: followed by len(learner[\"scores\"])."
        ],
        expected: "The Console shows Scores: [70, 82, 65, 90] and Attempts: 4.",
        hints: &[
            "Printing a list shows all items in brackets, in order.",
            "len(scores) counts the items, which is the attempt count here.",
            "Keep the greeting and course lines above these new lines."
        ],
        success: "Your scores list and attempt count are reporting.",
    },
    ProjectStep {
        title: "Grade the latest score with a function",
        objective: "Define a grading function with return values and apply it to the last score.",
        instructions: &[
            "Define grade_for(score) returning Excellent at 90 or above, Pass at 60 or above, else Retry.",
            "Use if/elif/else inside the function, returning each label.",
            "Print Latest grade: followed by grade_for(scores[-1])."
        ],
        expected: "The Console shows Latest grade: Excellent for the final score of 90.",
        hints: &[
            "scores[-1] is the last score, 90, which earns Excellent.",
            "Each branch returns its label; the function prints nothing itself.",
            "Test 90 before 60 so Excellent stays reachable."
        ],
        success: "Your grading function judges the latest score correctly.",
    },
    ProjectStep {
        title: "Total and average the scores with a function",
        objective: "Define a totalling function over a list and report the total and rounded average.",
        instructions: &[
            "Define total_score(values) that loops over values accumulating a total and returns it.",
            "Print Total: followed by total_score(scores).",
            "Print Average: followed by round(total_score(scores) / len(scores), 2)."
        ],
        expected: "The Console shows Total: 307 and Average: 76.75.",
        hints: &[
            "The accumulator starts at 0 inside the function and returns after the loop.",
            "Division with / gives a float; round(..., 2) keeps two decimal places.",
            "Calling total_score twice is fine - it recomputes the same total."
        ],
        success: "Your total and average helpers are working.",
    },
    ProjectStep {
        title: "Count the passed subjects with a function",
        objective: "Define a counting function that returns how many scores reach the pass mark.",
        instructions: &[
            "Define passed_count(values) with a local counter starting at 0.",
            "Add 1 for each value of at least 60 inside a for loop.",
            "Return the counter after the loop and print Passed subjects: with the call result."
        ],
        expected: "The Console shows Passed subjects: 4.",
        hints: &[
            "Every score is at least 60 (70, 82, 65 and 90), so the count should finish at 4.",
            "The return belongs after the loop, at function-body level.",
            "The caller prints the returned count next to its label."
        ],
        success: "Your passed-subject counter is correct.",
    },
    ProjectStep {
        title: "Summarise, separate and polish the report",
        objective: "Add a summary function, heading separators and an encouraging closing line.",
        instructions: &[
            "Define summary_line(passed, attempts) returning \"Passed \" + str(passed) + \" of \" + str(attempts) + \" subjects\".",
            "Print summary_line(passed_count(scores), len(scores)) before the closing line.",
            "Put a separator of at least 8 = or - characters directly above and below the heading, and finish with an encouraging line ending in ! or .",
        ],
        expected: "The Console shows Passed 4 of 4 subjects, the separated heading, and your closing line last.",
        hints: &[
            "str() converts the numbers so they can join the sentence with +.",
            "Separators must touch the heading: one line above it, one below it.",
            "The encouraging line is the very last print() in the program."
        ],
        success: "All final project requirements pass. You completed Python Beginner.",
    },
];

#[derive(Clone, Copy, Debug)]
pub struct ProjectDef {
    pub id: &'static str,
    pub module_sort_order: u32,
    pub lesson_sort_order: u32,
    pub title: &'static str,
    pub sidebar_label: &'static str,
    pub filename: &'static str,
    pub initial_code: &'static str,
    pub marker: &'static str,
    pub brief: FinalProjectBrief,
    pub steps: &'static [ProjectStep],
}

pub const PROJECT_DEFS: &[ProjectDef] = &[
    ProjectDef {
        id: "personal-introduction",
        module_sort_order: 1,
        lesson_sort_order: 10,
        title: "Personal Introduction Generator",
        sidebar_label: "MODULE 1 PROJECT",
        filename: "personal_introduction.py",
        initial_code: "# Personal Introduction Generator\n",
        marker: "# Final Project -- Personal Introduction Generator",
        brief: GUIDED_FINAL_PROJECT_BRIEF,
        steps: &PROJECT_STEPS,
    },
    ProjectDef {
        id: "study-session-tracker",
        module_sort_order: 2,
        lesson_sort_order: 5,
        title: "Study Session Tracker",
        sidebar_label: "MODULE 2 PROJECT",
        filename: "study_session_tracker.py",
        initial_code: "# Study Session Tracker\n",
        marker: "# Module 2 Project -- Study Session Tracker",
        brief: GUIDED_MODULE_TWO_PROJECT_BRIEF,
        steps: &PROJECT_STEPS_M2,
    },
    ProjectDef {
        id: "study-progress-tracker",
        module_sort_order: 3,
        lesson_sort_order: 8,
        title: "Study Progress Tracker",
        sidebar_label: "FINAL PROJECT",
        filename: "study_progress_tracker.py",
        initial_code: "# Study Progress Tracker\n",
        marker: "# Final Project -- Study Progress Tracker",
        brief: GUIDED_BEGINNER_FINAL_PROJECT_BRIEF,
        steps: &PROJECT_STEPS_FINAL,
    },
];

pub fn project_def_by_id(id: &str) -> Option<&'static ProjectDef> {
    PROJECT_DEFS.iter().find(|def| def.id == id)
}

pub fn project_def_by_module_lesson(
    module_sort_order: u32,
    lesson_sort_order: u32,
) -> Option<&'static ProjectDef> {
    PROJECT_DEFS
        .iter()
        .find(|def| def.module_sort_order == module_sort_order && def.lesson_sort_order == lesson_sort_order)
}

pub fn project_def_for_lesson(
    course_slug: Option<&str>,
    module_sort_order: i64,
    lesson_sort_order: i64,
    lesson_content: &str,
) -> Option<&'static ProjectDef> {
    if course_slug != Some(PYTHON_COURSE_SLUG) {
        return None;
    }
    PROJECT_DEFS.iter().find(|def| {
        def.module_sort_order as i64 == module_sort_order
            && def.lesson_sort_order as i64 == lesson_sort_order
            && lesson_content.contains(def.marker)
    })
}
pub const PROJECT_INITIAL_CODE: &str = "# Personal Introduction Generator\n";
pub const MAX_STUDENT_CODE_LENGTH: usize = 20000;

fn project_separator(line: &str) -> bool {
    let trimmed = line.trim();
    trimmed.chars().count() >= 8 && trimmed.chars().all(|c| c == '=' || c == '-')
}

fn project_profile_line(line: &str) -> bool {
    let lower = line.to_lowercase();
    [
        "name:",
        "course:",
        "college:",
        "my goal:",
        "favourite subject:",
        "languages i want to learn:",
        "my introduction",
    ]
    .iter()
    .any(|label| lower.starts_with(label))
}

fn project_requirement_passed(index: usize, source: &str, lines: &[String]) -> bool {
    match index {
        0 => lines.iter().any(|l| l.to_lowercase().contains("my introduction")),
        1 => ["Name", "Course", "College"].iter().all(|label| has_field(lines, label)),
        2 => has_field(lines, "My Goal"),
        3 => non_empty_comments(source).len() >= 2,
        4 => {
            let Some(label_index) = lines
                .iter()
                .position(|line| line.trim() == "Languages I want to learn:")
            else {
                return false;
            };
            let Some(language_list) = lines.iter().skip(label_index + 1).find(|line| !line.trim().is_empty()) else {
                return false;
            };
            let language_count = language_list
                .split(',')
                .filter(|item| !item.trim().is_empty())
                .count();
            language_count >= 3
                && uses_comma_separator(source, language_list)
                && has_field(lines, "Favourite subject")
        }
        5 => {
            let non_empty: Vec<&str> = lines
                .iter()
                .map(|line| line.trim())
                .filter(|line| !line.is_empty())
                .collect();
            let Some(last) = non_empty.last().copied() else {
                return false;
            };
            if last.chars().count() < 8 {
                return false;
            }
            if !last.ends_with('!') && !last.ends_with('.') {
                return false;
            }
            if last.split_whitespace().count() < 2 {
                return false;
            }
            !project_profile_line(last) && !project_separator(last)
        }
        6 => {
            let non_empty: Vec<&str> = lines
                .iter()
                .map(|line| line.trim())
                .filter(|line| !line.is_empty())
                .collect();
            let Some(heading_index) = non_empty
                .iter()
                .position(|line| line.contains("MY INTRODUCTION"))
            else {
                return false;
            };
            heading_index > 0
                && heading_index + 1 < non_empty.len()
                && project_separator(non_empty[heading_index - 1])
                && project_separator(non_empty[heading_index + 1])
        }
        _ => false,
    }
}

fn project_requirement_feedback(index: usize) -> &'static str {
    match index {
        0 => "Step 1 needs a line of output containing MY INTRODUCTION. Add a print() statement for the heading.",
        1 => "Step 2 needs three separate lines that start with the exact labels Name:, Course:, and College:, each followed by a value. Check the capital letters and put the colon immediately after the label.",
        2 => "Step 3 needs a line that starts with My Goal: and has a goal after the colon.",
        3 => "Step 4 needs at least two separate comment lines. Each line must start with # and contain text. Comments at the end of a print() line do not count.",
        4 => "Step 5 needs a non-empty Favourite subject: line, a line that is exactly Languages I want to learn:, and the next non-empty line must contain at least three languages separated by commas from one print(..., sep=\", \") call.",
        5 => "Step 6 needs one final encouraging line after the profile. It must be the last non-empty line, contain at least 8 characters, and end with ! or . It cannot be a profile label or a separator.",
        _ => "Step 7 needs a separator line of at least 8 = or - characters directly above the MY INTRODUCTION line and another directly below it. For example: ====================.",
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
        return (
            false,
            format!(
                "Python could not run your code, so the requirements were not checked. Fix the error shown in the Console, run the code again, and then check the solution. Error: {error}"
            ),
        );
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

fn project_lines_in_order(lines: &[String], expected: &[&str]) -> bool {
    let mut search_from = 0usize;
    for want in expected {
        let found = (search_from..lines.len()).find(|&i| lines[i].trim() == *want);
        match found {
            Some(index) => search_from = index + 1,
            None => return false,
        }
    }
    true
}

fn project_heading_surrounded(lines: &[String], heading: &str) -> bool {
    let non_empty: Vec<&str> = lines
        .iter()
        .map(|line| line.trim())
        .filter(|line| !line.is_empty())
        .collect();
    let Some(heading_index) = non_empty.iter().position(|line| line.contains(heading)) else {
        return false;
    };
    heading_index > 0
        && heading_index + 1 < non_empty.len()
        && project_separator(non_empty[heading_index - 1])
        && project_separator(non_empty[heading_index + 1])
}

fn project_last_line_encouraging(lines: &[String]) -> bool {
    let non_empty: Vec<&str> = lines
        .iter()
        .map(|line| line.trim())
        .filter(|line| !line.is_empty())
        .collect();
    let Some(last) = non_empty.last().copied() else {
        return false;
    };
    last.chars().count() >= 8
        && (last.ends_with('!') || last.ends_with('.'))
        && !project_separator(last)
}

fn module2_project_requirement_passed(index: usize, source: &str, lines: &[String]) -> bool {
    match index {
        0 => {
            lines.iter().any(|line| line.contains("STUDY SESSION TRACKER"))
                && has_field(lines, "Sessions completed")
                && has_field(lines, "Best score")
        }
        1 => {
            let band_ok = lines.iter().any(|line| {
                line.trim()
                    .strip_prefix("Result:")
                    .map(|rest| matches!(rest.trim(), "Excellent" | "Pass" | "Retry"))
                    .unwrap_or(false)
            });
            band_ok && regex_search("\\belif\\b", "", source)
        }
        2 => {
            project_lines_in_order(
                lines,
                &[
                    "Session 1 complete",
                    "Session 2 complete",
                    "Session 3 complete",
                    "Session 4 complete",
                ],
            ) && regex_search("\\bfor\\s+\\w+\\s+in\\s+range\\s*\\(", "", source)
        }
        3 => {
            project_lines_in_order(lines, &["Countdown: 3", "Countdown: 2", "Countdown: 1"])
                && regex_search("\\bwhile\\b", "", source)
        }
        4 => {
            lines.iter().any(|line| line.trim() == "Even total: 30")
                && regex_search("\\bcontinue\\b", "", source)
                && regex_search("\\bfor\\s+\\w+\\s+in\\s+range\\s*\\(", "", source)
        }
        5 => {
            project_heading_surrounded(lines, "STUDY SESSION TRACKER")
                && project_last_line_encouraging(lines)
        }
        _ => false,
    }
}

fn module2_project_requirement_feedback(index: usize) -> &'static str {
    match index {
        0 => "Step 1 needs the heading STUDY SESSION TRACKER plus Sessions completed: 4 and Best score: 82 lines, each with a value after the colon.",
        1 => "Step 2 needs an if/elif/else decision on the best score: test >= 90 first, then >= 60 with elif, and print a Result: Excellent, Pass or Retry line. A best score of 82 shows Result: Pass.",
        2 => "Step 3 needs Session 1 complete to Session 4 complete printed from one for loop over range(1, 5), in order.",
        3 => "Step 4 needs Countdown: 3, Countdown: 2 and Countdown: 1 in order from a while loop whose variable decreases inside the block.",
        4 => "Step 5 needs the line Even total: 30, built by looping over 1 to 10, skipping odd numbers with continue, and accumulating the evens.",
        _ => "Step 6 needs a separator of at least 8 = or - characters directly above and below the STUDY SESSION TRACKER heading, and an encouraging final line ending with ! or .",
    }
}

/// Removes Python comments while respecting quoted strings, so validators
/// cannot be satisfied by logic that only exists in a comment.
fn code_without_comments(source: &str) -> String {
    let mut out = String::new();
    for line in source.lines() {
        let mut in_single = false;
        let mut in_double = false;
        let mut cut = line.len();
        for (idx, ch) in line.char_indices() {
            match ch {
                '\'' if !in_double => in_single = !in_single,
                '"' if !in_single => in_double = !in_double,
                '#' if !in_single && !in_double => {
                    cut = idx;
                    break;
                }
                _ => {}
            }
        }
        out.push_str(&line[..cut]);
        out.push('\n');
    }
    out
}

fn has_string_literal(code: &str, literal: &str) -> bool {
    code.contains(&format!("\"{literal}\"")) || code.contains(&format!("'{literal}'"))
}

fn calls_at_least(code: &str, needle: &str, minimum: usize) -> bool {
    code.matches(needle).count() >= minimum
}

fn project_field_value<'a>(lines: &'a [String], label: &str) -> Option<&'a str> {
    let prefix = format!("{label}:");
    lines.iter().find_map(|line| {
        line.trim()
            .strip_prefix(&prefix)
            .map(str::trim)
            .filter(|value| !value.is_empty())
    })
}

fn project_score_values(lines: &[String]) -> Option<Vec<i64>> {
    serde_json::from_str(project_field_value(lines, "Scores")?).ok()
}

fn project_grade_label(score: i64) -> &'static str {
    if score >= 90 {
        "Excellent"
    } else if score >= 60 {
        "Pass"
    } else {
        "Retry"
    }
}

fn project_score_total(scores: &[i64]) -> Option<i64> {
    scores
        .iter()
        .try_fold(0i64, |total, score| total.checked_add(*score))
}

fn project_expected_average(scores: &[i64]) -> Option<f64> {
    if scores.is_empty() {
        return None;
    }
    let total = project_score_total(scores)?;
    Some(round_half_even((total as f64 / scores.len() as f64) * 100.0) / 100.0)
}

/// The sample values in the brief are examples; its scenario permits changing
/// them consistently. These checks keep the report labels and calculations
/// tied to the displayed score list instead of one literal output.
fn final_project_requirement_passed(index: usize, source: &str, lines: &[String]) -> bool {
    match index {
        0 => {
            lines.iter().any(|line| line.contains("STUDY PROGRESS TRACKER"))
                && lines.iter().any(|line| {
                    line.trim()
                        .strip_prefix("Welcome, ")
                        .map(|name| name.ends_with('!') && name.len() > 1)
                        .unwrap_or(false)
                })
                && regex_search("\\bdef\\s+greet\\s*\\(", "", source)
                && regex_search("\\breturn\\b", "", source)
        }
        1 => {
            has_field(lines, "Course")
                && regex_search("\\{\\s*\"name\"\\s*:", "", source)
                && regex_search("\"course\"\\s*:", "", source)
        }
        2 => {
            let scores = project_score_values(lines);
            let attempts = project_field_value(lines, "Attempts")
                .and_then(|value| value.parse::<usize>().ok());
            scores.as_ref().zip(attempts).map(|(scores, attempts)| scores.len() == attempts).unwrap_or(false)
                && regex_search("\\bscores\\s*=\\s*\\[", "", source)
        }
        3 => {
            let expected = project_score_values(lines)
                .and_then(|scores| scores.last().copied())
                .map(project_grade_label);
            expected.is_some_and(|expected| project_field_value(lines, "Latest grade") == Some(expected))
                && regex_search("\\bdef\\s+grade_for\\s*\\(", "", source)
                && regex_search("\\breturn\\b", "", source)
        }
        4 => {
            let scores = project_score_values(lines);
            let expected_total = scores.as_deref().and_then(project_score_total);
            let expected_average = scores.as_deref().and_then(project_expected_average);
            let actual_total = project_field_value(lines, "Total").and_then(|value| value.parse::<i64>().ok());
            let actual_average = project_field_value(lines, "Average").and_then(|value| value.parse::<f64>().ok());
            expected_total == actual_total
                && expected_average.zip(actual_average).map(|(expected, actual)| (expected - actual).abs() < 0.000_001).unwrap_or(false)
                && regex_search("\\bdef\\s+total_score\\s*\\(", "", source)
                && regex_search("\\bfor\\b", "", source)
        }
        5 => {
            let expected = project_score_values(lines).map(|scores| scores.iter().filter(|score| **score >= 60).count());
            let actual = project_field_value(lines, "Passed subjects").and_then(|value| value.parse::<usize>().ok());
            expected == actual
                && regex_search("\\bdef\\s+passed_count\\s*\\(", "", source)
        }
        6 => {
            let summary = project_score_values(lines).map(|scores| {
                let passed = scores.iter().filter(|score| **score >= 60).count();
                format!("Passed {passed} of {} subjects", scores.len())
            });
            summary.as_ref().is_some_and(|expected| lines.iter().any(|line| line.trim() == expected))
                && project_heading_surrounded(lines, "STUDY PROGRESS TRACKER")
                && project_last_line_encouraging(lines)
                && regex_search("\\bdef\\s+summary_line\\s*\\(", "", source)
        }
        _ => false,
    }
}

/// Hardened structural checks complement the changed-input executions below:
/// comments cannot satisfy the source checks, named helpers remain required,
/// and the taught collection/loop structures stay present. Functional
/// correctness comes from the actual sample and changed-input runs.
fn final_project_requirement_passed_hardened(index: usize, source: &str, lines: &[String]) -> bool {
    if !final_project_requirement_passed(index, source, lines) {
        return false;
    }
    let code = code_without_comments(source);
    match index {
        0 => {
            calls_at_least(&code, "greet(", 2)
                && code.contains("return")
                && code.contains("name")
                && code.contains("print(")
        }
        1 => code.contains("learner[\"course\"]") || code.contains("learner['course']"),
        2 => {
            (code.contains("learner[\"scores\"]") || code.contains("learner['scores']"))
                && code.contains("len(")
        }
        3 => {
            calls_at_least(&code, "grade_for(", 2)
                && code.contains("elif")
                && code.contains("[-1]")
        }
        4 => {
            calls_at_least(&code, "total_score(", 2)
                && code.contains("for ")
                && has_accumulator_update(&code)
                && code.contains("return")
                && code.contains("round(")
        }
        5 => {
            calls_at_least(&code, "passed_count(", 2)
                && code.contains("for ")
                && code.contains("if ")
                && has_accumulator_update(&code)
                && code.contains("return")
        }
        6 => calls_at_least(&code, "summary_line(", 2) && code.contains("print("),
        _ => false,
    }
}

fn final_project_requirement_feedback(index: usize) -> &'static str {
    match index {
        0 => "Step 1 needs the STUDY PROGRESS TRACKER heading and a greet(name) function that returns \"Welcome, \" + name + \"!\"; print greet(\"Asha\") so the console shows Welcome, Asha!.",
        1 => "Step 2 needs a learner dictionary with \"name\", \"course\" and \"goal\" keys, and a Course: line read back with learner[\"course\"].",
        2 => "Step 3 needs the line Scores: [70, 82, 65, 90] from a scores list, plus Attempts: 4 printed with len(scores).",
        3 => "Step 4 needs a grade_for(score) function returning Excellent, Pass or Retry from if/elif/else branches, and the line Latest grade: Excellent for scores[-1].",
        4 => "Step 5 needs a total_score(values) function that loops and returns the sum, plus Total: 307 and Average: 76.75 printed with round(..., 2).",
        5 => "Step 6 needs a passed_count(values) function counting scores of at least 60, and the line Passed subjects: 4.",
        _ => "Step 7 needs a summary_line(passed, attempts) function printing Passed 4 of 4 subjects, separators directly above and below the heading, and an encouraging final line ending with ! or .",
    }
}

pub fn validate_project_step_for(
    project: &ProjectDef,
    step_index: usize,
    source: &str,
    output: &str,
    error: &str,
) -> (bool, String) {
    if step_index >= project.steps.len() {
        return (false, "Project step is out of range.".to_string());
    }
    if !error.is_empty() {
        return (
            false,
            format!(
                "Python could not run your code, so the requirements were not checked. Fix the error shown in the Console, run the code again, and then check the solution. Error: {error}"
            ),
        );
    }
    let lines = output_lines(output);
    for index in 0..=step_index {
        let passed = match project.id {
            "study-session-tracker" => module2_project_requirement_passed(index, source, &lines),
            "study-progress-tracker" => final_project_requirement_passed_hardened(index, source, &lines),
            _ => project_requirement_passed(index, source, &lines),
        };
        if !passed {
            let feedback = match project.id {
                "study-session-tracker" => module2_project_requirement_feedback(index),
                "study-progress-tracker" => final_project_requirement_feedback(index),
                _ => project_requirement_feedback(index),
            };
            return (false, feedback.to_string());
        }
    }
    (
        true,
        format!("Step {} passed. {}", step_index + 1, project.steps[step_index].success),
    )
}
#[cfg(feature = "ssr")]
fn labelled_values(lines: &[String], prefix: &str, suffix: &str) -> Vec<String> {
    lines
        .iter()
        .filter_map(|line| {
            let trimmed = line.trim();
            trimmed
                .strip_prefix(prefix)?
                .strip_suffix(suffix)
                .map(|value| value.trim().to_string())
        })
        .collect()
}

#[cfg(feature = "ssr")]
async fn run_module2_project_case(
    source: &str,
    case: &BehaviorCase,
) -> Result<Vec<String>, String> {
    let (program_run, _test_run) = run_python_behavior_test(
        source,
        &case.inputs,
        &case.range_values,
        &case.call_overrides,
        case.list_values.as_deref(),
        case.test_source,
    )
    .await;
    if !program_run.ok {
        return Err(format!(
            "The project could not run with changed values. {}",
            python_error_feedback(&program_run.error, source)
        ));
    }
    Ok(output_lines(&program_run.stdout))
}

/// Re-runs the Study Session Tracker with server-owned values. Each scenario
/// targets the checkpoint's actual objective: branch selection, loop bounds,
/// loop progress, and the continue-based even total.
#[cfg(feature = "ssr")]
async fn validate_module2_project_with_behavior(
    step_index: usize,
    source: &str,
    base: (bool, String),
) -> (bool, String) {
    if step_index >= 1 {
        for (score, expected) in [(95i64, "Excellent"), (59, "Retry"), (60, "Pass")] {
            let case = behavior_case(
                vec![behavior_input("best_score", BehaviorInputValue::Int(score))],
                None,
                "",
                None,
                "",
            );
            let lines = match run_module2_project_case(source, &case).await {
                Ok(lines) => lines,
                Err(feedback) => return (false, feedback),
            };
            if project_field_value(&lines, "Result") != Some(expected) {
                return (
                    false,
                    "The Result line did not follow the best score. Use best_score in the if/elif/else chain and test >= 90 before >= 60.".to_string(),
                );
            }
        }
    }
    if step_index >= 2 {
        let case = behavior_case_with_range_queue(
            behavior_case(Vec::new(), None, "", None, ""),
            &[&[10, 11]],
        );
        let lines = match run_module2_project_case(source, &case).await {
            Ok(lines) => lines,
            Err(feedback) => return (false, feedback),
        };
        if labelled_values(&lines, "Session ", " complete") != ["10", "11"] {
            return (
                false,
                "The session lines did not follow the loop values. Print each value from the range loop instead of four fixed lines.".to_string(),
            );
        }
    }
    if step_index >= 3 {
        let case = behavior_case(
            vec![behavior_input("remaining", BehaviorInputValue::Int(2))],
            None,
            "",
            None,
            "",
        );
        let lines = match run_module2_project_case(source, &case).await {
            Ok(lines) => lines,
            Err(feedback) => return (false, feedback),
        };
        if labelled_values(&lines, "Countdown: ", "") != ["2", "1"] {
            return (
                false,
                "The countdown did not follow its starting value. Print the loop variable and decrease it on every pass.".to_string(),
            );
        }
    }
    if step_index >= 4 {
        let case = behavior_case_with_range_queue(
            behavior_case(Vec::new(), None, "", None, ""),
            &[&[1, 2, 3, 4], &[2, 4, 6]],
        );
        let lines = match run_module2_project_case(source, &case).await {
            Ok(lines) => lines,
            Err(feedback) => return (false, feedback),
        };
        if project_field_value(&lines, "Even total") != Some("12") {
            return (
                false,
                "The even total did not follow the loop range. Use continue for odd values and add only the even ones to the accumulator.".to_string(),
            );
        }
    }
    if step_index >= 5 {
        let case = behavior_case_with_range_queue(
            behavior_case(
                vec![
                    behavior_input("best_score", BehaviorInputValue::Int(95)),
                    behavior_input("remaining", BehaviorInputValue::Int(2)),
                ],
                None,
                "",
                None,
                "",
            ),
            &[&[10, 11], &[2, 4, 6]],
        );
        let lines = match run_module2_project_case(source, &case).await {
            Ok(lines) => lines,
            Err(feedback) => return (false, feedback),
        };
        let consistent = project_field_value(&lines, "Result") == Some("Excellent")
            && labelled_values(&lines, "Session ", " complete") == ["10", "11"]
            && labelled_values(&lines, "Countdown: ", "") == ["2", "1"]
            && project_field_value(&lines, "Even total") == Some("12")
            && project_heading_surrounded(&lines, "STUDY SESSION TRACKER")
            && project_last_line_encouraging(&lines);
        if !consistent {
            return (
                false,
                "The finished tracker did not stay consistent when several values changed. Every line must come from the variables and loops, not from copied sample output.".to_string(),
            );
        }
    }
    base
}

#[cfg(feature = "ssr")]
pub async fn validate_project_step_for_with_behavior(
    project: &ProjectDef,
    step_index: usize,
    source: &str,
    run: &RunResult,
) -> (bool, String) {
    let error = if run.ok { "" } else { run.error.as_str() };
    let base = validate_project_step_for(project, step_index, source, &run.stdout, error);
    if !base.0 {
        return base;
    }
    if project.id == "study-session-tracker" {
        return validate_module2_project_with_behavior(step_index, source, base).await;
    }
    if project.id != "study-progress-tracker" {
        return base;
    }

    let inputs = if step_index >= 2 {
        vec![behavior_input("scores", behavior_ints(&[59, 60, 91]))]
    } else if step_index == 1 {
        vec![behavior_input(
            "learner",
            behavior_dict(vec![
                ("name", BehaviorInputValue::Text("Mia")),
                ("course", BehaviorInputValue::Text("Rust")),
                ("goal", BehaviorInputValue::Text("Build a tracker")),
            ]),
        )]
    } else {
        Vec::new()
    };
    let test_source = match step_index {
        0 => "print(greet(\"Noor\"))\n",
        1 => "print(learner[\"course\"])\n",
        2 => "print(learner[\"scores\"])\nprint(len(learner[\"scores\"]))\n",
        3 => "print(grade_for(59))\nprint(grade_for(60))\nprint(grade_for(90))\n",
        4 => "print(total_score([3, 5]))\n",
        5 => "print(passed_count([59, 60, 91]))\n",
        _ => "print(summary_line(2, 3))\n",
    };
    let expected_test_output = match step_index {
        0 => "Welcome, Noor!",
        1 => "Rust",
        2 => "[59, 60, 91]\n3",
        3 => "Retry\nPass\nExcellent",
        4 => "8",
        5 => "2",
        _ => "Passed 2 of 3 subjects",
    };
    let case = behavior_case_with_call_override(
        behavior_case(inputs, None, test_source, None, expected_test_output),
        "greet",
        0,
        BehaviorInputValue::Text("Mia"),
    );
    let (changed_run, test_run) = run_python_behavior_test(
        source,
        &case.inputs,
        &case.range_values,
        &case.call_overrides,
        case.list_values.as_deref(),
        case.test_source,
    )
    .await;
    if !changed_run.ok {
        return (
            false,
            format!(
                "The sample passed, but the changed-input project check could not run. {}",
                python_error_feedback(&changed_run.error, source)
            ),
        );
    }
    let changed_lines = output_lines(&changed_run.stdout);
    let changed_matches = changed_lines
        .iter()
        .any(|line| line.trim() == "Welcome, Mia!")
        && match step_index {
            0 => true,
            1 => project_field_value(&changed_lines, "Course") == Some("Rust"),
            2 => project_score_values(&changed_lines).as_deref() == Some(&[59, 60, 91])
                && project_field_value(&changed_lines, "Attempts") == Some("3"),
            3 => project_field_value(&changed_lines, "Latest grade") == Some("Excellent"),
            4 => {
                project_field_value(&changed_lines, "Total") == Some("210")
                    && project_field_value(&changed_lines, "Average") == Some("70.0")
            }
            5 => project_field_value(&changed_lines, "Passed subjects") == Some("2"),
            _ => changed_lines
                .iter()
                .any(|line| line.trim() == "Passed 2 of 3 subjects"),
        };
    if !changed_matches {
        return (
            false,
            "The sample passed, but a changed name or score list did not update the project report. Use the stored values and calculate each result from them.".to_string(),
        );
    }
    let changed_base = validate_project_step_for(
        project,
        step_index,
        source,
        &changed_run.stdout,
        "",
    );
    if !changed_base.0 {
        return (
            false,
            format!(
                "The sample passed, but the changed-input report failed: {}",
                changed_base.1
            ),
        );
    }
    if !test_run.ok || normalize_guided_output(&test_run.stdout) != normalize_guided_output(&case.expected_test_output) {
        return (
            false,
            "The sample passed, but a helper returned a hard-coded result for a changed input. Check that each function uses its arguments and handles the boundary values.".to_string(),
        );
    }
    base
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
    List(Vec<PyVal>),
    Tuple(Vec<PyVal>),
    Dict(Vec<(PyVal, PyVal)>),
    Builtin(String),
    Func(String),
}

#[cfg(feature = "ssr")]
#[derive(Clone, Debug)]
enum BehaviorInputValue {
    None,
    Bool(bool),
    Int(i64),
    Float(f64),
    Text(&'static str),
    List(Vec<BehaviorInputValue>),
    Dict(Vec<(&'static str, BehaviorInputValue)>),
}

#[cfg(feature = "ssr")]
#[derive(Clone, Debug)]
struct BehaviorInput {
    variable: &'static str,
    value: BehaviorInputValue,
}

#[cfg(feature = "ssr")]
#[derive(Clone, Debug)]
struct BehaviorCallOverride {
    function: &'static str,
    argument_index: usize,
    value: BehaviorInputValue,
}

#[cfg(feature = "ssr")]
#[derive(Clone, Debug)]
struct BehaviorCase {
    inputs: Vec<BehaviorInput>,
    /// Server-owned range() sequences, consumed in call order.
    range_values: Vec<Vec<i64>>,
    call_overrides: Vec<BehaviorCallOverride>,
    list_values: Option<Vec<BehaviorInputValue>>,
    test_source: &'static str,
    expected_program_output: Option<String>,
    expected_test_output: String,
}

#[cfg(feature = "ssr")]
const SAFE_BUILTINS: &[&str] = &[
    "print", "str", "int", "float", "bool", "len", "abs", "round", "range", "list", "tuple",
    "dict", "min", "max", "sum", "sorted", "enumerate", "zip", "any", "all", "reversed",
];

#[cfg(feature = "ssr")]
const PERMISSION_NODE_MSG: &str =
    "PermissionError: This workspace supports beginner Python - values, assignments, arithmetic, conditionals, loops, functions, lists and dictionaries - but not imports or unsafe operations outside the taught subset.";

#[cfg(feature = "ssr")]
const MAX_SANDBOX_STEPS: usize = 200_000;
#[cfg(feature = "ssr")]
const MAX_SANDBOX_OUTPUT_CHARS: usize = 4_000;
#[cfg(feature = "ssr")]
const MAX_SANDBOX_OUTPUT_LINES: usize = 200;
#[cfg(feature = "ssr")]
const OUTPUT_LIMIT_ERROR: &str =
    "RuntimeError: TooMuchOutput: this program printed too much output and was stopped.";
#[cfg(feature = "ssr")]
const MAX_COLLECTION_ITEMS: usize = 100_000;
#[cfg(feature = "ssr")]
const MAX_CALL_DEPTH: usize = 100;

#[cfg(feature = "ssr")]
fn py_type_name(value: &PyVal) -> &'static str {
    match value {
        PyVal::None => "NoneType",
        PyVal::Bool(_) => "bool",
        PyVal::Int(_) => "int",
        PyVal::Float(_) => "float",
        PyVal::Str(_) => "str",
        PyVal::List(_) => "list",
        PyVal::Tuple(_) => "tuple",
        PyVal::Dict(_) => "dict",
        PyVal::Builtin(_) => "builtin_function_or_method",
        PyVal::Func(_) => "function",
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
        PyVal::List(items) => !items.is_empty(),
        PyVal::Tuple(items) => !items.is_empty(),
        PyVal::Dict(pairs) => !pairs.is_empty(),
        PyVal::Builtin(_) | PyVal::Func(_) => true,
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
        PyVal::List(items) => format!(
            "[{}]",
            items.iter().map(py_repr).collect::<Vec<String>>().join(", ")
        ),
        PyVal::Tuple(items) => {
            if items.len() == 1 {
                format!("({},)", py_repr(&items[0]))
            } else {
                format!(
                    "({})",
                    items.iter().map(py_repr).collect::<Vec<String>>().join(", ")
                )
            }
        }
        PyVal::Dict(pairs) => format!(
            "{{{}}}",
            pairs
                .iter()
                .map(|(k, v)| format!("{}: {}", py_repr(k), py_repr(v)))
                .collect::<Vec<String>>()
                .join(", ")
        ),
        PyVal::Builtin(name) => format!("<built-in function {name}>"),
        PyVal::Func(name) => format!("<function {name}>"),
    }
}

#[cfg(feature = "ssr")]
fn py_repr(value: &PyVal) -> String {
    match value {
        PyVal::Str(s) => {
            let quote = if s.contains('\'') && !s.contains('"') { '"' } else { '\'' };
            let mut out = String::new();
            out.push(quote);
            for ch in s.chars() {
                match ch {
                    '\\' => out.push_str("\\\\"),
                    '\n' => out.push_str("\\n"),
                    '\r' => out.push_str("\\r"),
                    '\t' => out.push_str("\\t"),
                    c if c == quote => {
                        out.push('\\');
                        out.push(c);
                    }
                    c => out.push(c),
                }
            }
            out.push(quote);
            out
        }
        _ => py_to_str(value),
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
fn py_to_int(value: &PyVal) -> Option<i64> {
    match value {
        PyVal::Bool(b) => Some(if *b { 1 } else { 0 }),
        PyVal::Int(i) => Some(*i),
        _ => None,
    }
}

#[cfg(feature = "ssr")]
fn check_hashable(value: &PyVal) -> Result<(), String> {
    match value {
        PyVal::List(_) => Err("TypeError: unhashable type: 'list'".to_string()),
        PyVal::Dict(_) => Err("TypeError: unhashable type: 'dict'".to_string()),
        PyVal::Tuple(items) => {
            for item in items {
                check_hashable(item)?;
            }
            Ok(())
        }
        _ => Ok(()),
    }
}

#[cfg(feature = "ssr")]
fn dict_get(pairs: &[(PyVal, PyVal)], key: &PyVal) -> Option<PyVal> {
    pairs
        .iter()
        .find(|(k, _)| values_equal(k, key))
        .map(|(_, v)| v.clone())
}

#[cfg(feature = "ssr")]
fn dict_set(pairs: &mut Vec<(PyVal, PyVal)>, key: PyVal, value: PyVal) {
    if let Some(slot) = pairs.iter_mut().find(|(k, _)| values_equal(k, &key)) {
        slot.1 = value;
    } else {
        pairs.push((key, value));
    }
}

#[cfg(feature = "ssr")]
fn iterable_to_vec(value: &PyVal) -> Result<Vec<PyVal>, String> {
    match value {
        PyVal::List(items) => Ok(items.clone()),
        PyVal::Tuple(items) => Ok(items.clone()),
        PyVal::Str(s) => Ok(s.chars().map(|c| PyVal::Str(c.to_string())).collect()),
        PyVal::Dict(pairs) => Ok(pairs.iter().map(|(k, _)| k.clone()).collect()),
        other => Err(format!(
            "TypeError: '{}' object is not iterable",
            py_type_name(other)
        )),
    }
}

#[cfg(feature = "ssr")]
#[derive(Clone, Debug)]
enum Flow {
    Normal,
    Break,
    Continue,
    Return(Option<PyVal>),
}

#[cfg(feature = "ssr")]
#[derive(Clone, Debug)]
struct Param {
    name: String,
    has_default: bool,
    default_value: PyVal,
}

#[cfg(feature = "ssr")]
#[derive(Clone, Debug)]
struct UserFunction {
    name: String,
    params: Vec<Param>,
    vararg: Option<String>,
    kwonly: Vec<Param>,
    kwarg: Option<String>,
    body: Vec<ast::Stmt>,
}

#[cfg(feature = "ssr")]
struct Interp {
    scopes: Vec<std::collections::HashMap<String, PyVal>>,
    funcs: Vec<std::collections::HashMap<String, UserFunction>>,
    test_overrides: std::collections::HashMap<String, PyVal>,
    test_call_overrides: Vec<BehaviorCallOverride>,
    test_range_values: Vec<Vec<i64>>,
    test_list_values: Option<Vec<PyVal>>,
    out: String,
    out_chars: usize,
    out_lines: usize,
    truncated: bool,
    steps: usize,
    call_depth: usize,
}

#[cfg(feature = "ssr")]
impl Interp {
    fn new() -> Self {
        Self::with_test_overrides(Vec::new(), Vec::new(), Vec::new(), None)
    }

    fn with_test_overrides(
        overrides: Vec<(String, PyVal)>,
        range_values: Vec<Vec<i64>>,
        call_overrides: Vec<BehaviorCallOverride>,
        list_values: Option<Vec<PyVal>>,
    ) -> Self {
        Interp {
            scopes: vec![std::collections::HashMap::new()],
            funcs: vec![std::collections::HashMap::new()],
            test_overrides: overrides.into_iter().collect(),
            test_call_overrides: call_overrides,
            test_range_values: range_values,
            test_list_values: list_values,
            out: String::new(),
            out_chars: 0,
            out_lines: 0,
            truncated: false,
            steps: 0,
            call_depth: 0,
        }
    }

    fn assign_with_test_override(&mut self, target: &ast::Expr, value: PyVal) -> PyVal {
        if self.scopes.len() == 1 {
            if let ast::Expr::Name(name) = target {
                if let Some(replacement) = self.test_overrides.remove(&name.id.to_string()) {
                    return replacement;
                }
            }
        }
        value
    }

    fn take_test_iterable(&mut self, iterable: PyVal) -> Result<Vec<PyVal>, String> {
        if matches!(iterable, PyVal::List(_)) {
            if let Some(values) = self.test_list_values.take() {
                if values.len() > MAX_COLLECTION_ITEMS {
                    return Err(
                        "OverflowError: list is too large for this workspace".to_string()
                    );
                }
                return Ok(values);
            }
        }
        iterable_to_vec(&iterable)
    }

    fn missing_test_overrides(&self) -> Vec<String> {
        let mut names: Vec<String> = self.test_overrides.keys().cloned().collect();
        names.extend(self.test_call_overrides.iter().map(|call| {
            format!("{} argument {}", call.function, call.argument_index + 1)
        }));
        names.sort();
        names
    }

    fn clear_output(&mut self) {
        self.out.clear();
        self.out_chars = 0;
        self.out_lines = 0;
        self.truncated = false;
    }

    // Output is capped *during* execution: once a print() would pass the
    // limit, the run aborts immediately instead of producing unbounded
    // output and truncating it afterwards.
    fn write_out(&mut self, text: &str) -> Result<(), String> {
        let text_chars = text.chars().count();
        let text_lines = text.matches('\n').count();
        if self.out_chars + text_chars > MAX_SANDBOX_OUTPUT_CHARS
            || self.out_lines + text_lines > MAX_SANDBOX_OUTPUT_LINES
        {
            let remaining_chars = MAX_SANDBOX_OUTPUT_CHARS.saturating_sub(self.out_chars);
            let remaining_lines = MAX_SANDBOX_OUTPUT_LINES.saturating_sub(self.out_lines);
            let mut chunk: String = text.chars().take(remaining_chars).collect();
            if chunk.matches('\n').count() > remaining_lines {
                let mut seen = 0usize;
                let mut cut = chunk.len();
                for (index, ch) in chunk.char_indices() {
                    if ch == '\n' {
                        seen += 1;
                        if seen >= remaining_lines {
                            cut = index + 1;
                            break;
                        }
                    }
                }
                chunk.truncate(cut);
            }
            self.out_chars += chunk.chars().count();
            self.out_lines += chunk.matches('\n').count();
            self.out.push_str(&chunk);
            self.truncated = true;
            return Err(OUTPUT_LIMIT_ERROR.to_string());
        }
        self.out_chars += text_chars;
        self.out_lines += text_lines;
        self.out.push_str(text);
        Ok(())
    }

    fn out_text(&self) -> String {
        if self.truncated {
            format!("{}\n[Output stopped here: too much output]", self.out.trim_end_matches('\n'))
        } else {
            self.out.clone()
        }
    }

    fn bump(&mut self) -> Result<(), String> {
        self.steps += 1;
        if self.steps > MAX_SANDBOX_STEPS {
            return Err(
                "RuntimeError: This program ran for too long without finishing. Check that loops change their condition correctly so they finish."
                    .to_string(),
            );
        }
        Ok(())
    }

    fn get_var(&self, name: &str) -> Option<PyVal> {
        self.scopes.iter().rev().find_map(|scope| scope.get(name).cloned())
    }

    fn set_var(&mut self, name: &str, value: PyVal) {
        if let Some(scope) = self.scopes.last_mut() {
            scope.insert(name.to_string(), value);
        }
    }

    fn lookup_function(&self, name: &str) -> Option<UserFunction> {
        self.funcs
            .iter()
            .rev()
            .find_map(|frame| frame.get(name).cloned())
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
        for scope in &self.scopes {
            for key in scope.keys() {
                consider(key, &mut best);
            }
        }
        for frame in &self.funcs {
            for key in frame.keys() {
                consider(key, &mut best);
            }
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

    fn exec_suite(&mut self, stmts: &[ast::Stmt]) -> Result<Flow, String> {
        for stmt in stmts {
            match self.exec_stmt(stmt)? {
                Flow::Normal => {}
                flow => return Ok(flow),
            }
        }
        Ok(Flow::Normal)
    }

    fn exec_stmt(&mut self, stmt: &ast::Stmt) -> Result<Flow, String> {
        self.bump()?;
        match stmt {
            ast::Stmt::Expr(e) => {
                self.eval(&e.value)?;
                Ok(Flow::Normal)
            }
            ast::Stmt::Assign(a) => {
                let value = self.eval(&a.value)?;
                for target in &a.targets {
                    let assigned = self.assign_with_test_override(target, value.clone());
                    self.assign_target(target, assigned)?;
                }
                Ok(Flow::Normal)
            }
            ast::Stmt::AnnAssign(a) => {
                if let Some(value_expr) = &a.value {
                    let value = self.eval(value_expr)?;
                    let assigned = self.assign_with_test_override(&a.target, value);
                    self.assign_target(&a.target, assigned)?;
                }
                Ok(Flow::Normal)
            }
            ast::Stmt::AugAssign(a) => {
                let current = self.eval(&a.target)?;
                let rhs = self.eval(&a.value)?;
                let result = binop_values(&a.op, &current, &rhs)?;
                self.assign_target(&a.target, result)?;
                Ok(Flow::Normal)
            }
            ast::Stmt::If(i) => {
                if py_truthy(&self.eval(&i.test)?) {
                    self.exec_suite(&i.body)
                } else {
                    self.exec_suite(&i.orelse)
                }
            }
            ast::Stmt::For(f) => {
                let iterable = self.eval(&f.iter)?;
                let items = self.take_test_iterable(iterable)?;
                let mut broke = false;
                for item in items {
                    self.bump()?;
                    self.assign_target(&f.target, item)?;
                    match self.exec_suite(&f.body)? {
                        Flow::Normal | Flow::Continue => {}
                        Flow::Break => {
                            broke = true;
                            break;
                        }
                        flow @ Flow::Return(_) => return Ok(flow),
                    }
                }
                if broke {
                    Ok(Flow::Normal)
                } else {
                    self.exec_suite(&f.orelse)
                }
            }
            ast::Stmt::While(w) => {
                let mut broke = false;
                loop {
                    self.bump()?;
                    if !py_truthy(&self.eval(&w.test)?) {
                        break;
                    }
                    match self.exec_suite(&w.body)? {
                        Flow::Normal | Flow::Continue => {}
                        Flow::Break => {
                            broke = true;
                            break;
                        }
                        flow @ Flow::Return(_) => return Ok(flow),
                    }
                }
                if broke {
                    Ok(Flow::Normal)
                } else {
                    self.exec_suite(&w.orelse)
                }
            }
            ast::Stmt::FunctionDef(fd) => {
                if !fd.decorator_list.is_empty() {
                    return Err(
                        "PermissionError: Decorators are not supported in this workspace yet."
                            .to_string(),
                    );
                }
                let fname = fd.name.to_string();
                if fname.starts_with("__") {
                    return Err(
                        "PermissionError: Names beginning with double underscores are reserved in this workspace."
                            .to_string(),
                    );
                }
                let mut params: Vec<Param> = Vec::new();
                for argw in fd.args.posonlyargs.iter().chain(fd.args.args.iter()) {
                    let has_default = argw.default.is_some();
                    let default_value = match &argw.default {
                        Some(expr) => self.eval(expr)?,
                        None => PyVal::None,
                    };
                    params.push(Param {
                        name: argw.def.arg.to_string(),
                        has_default,
                        default_value,
                    });
                }
                let mut kwonly: Vec<Param> = Vec::new();
                for argw in &fd.args.kwonlyargs {
                    let has_default = argw.default.is_some();
                    let default_value = match &argw.default {
                        Some(expr) => self.eval(expr)?,
                        None => PyVal::None,
                    };
                    kwonly.push(Param {
                        name: argw.def.arg.to_string(),
                        has_default,
                        default_value,
                    });
                }
                let function = UserFunction {
                    name: fname.clone(),
                    params,
                    vararg: fd.args.vararg.as_ref().map(|a| a.arg.to_string()),
                    kwonly,
                    kwarg: fd.args.kwarg.as_ref().map(|a| a.arg.to_string()),
                    body: fd.body.clone(),
                };
                if let Some(frame) = self.funcs.last_mut() {
                    frame.insert(fname, function);
                }
                Ok(Flow::Normal)
            }
            ast::Stmt::Return(r) => {
                let value = match &r.value {
                    Some(expr) => Some(self.eval(expr)?),
                    None => None,
                };
                Ok(Flow::Return(value))
            }
            ast::Stmt::Break(_) => Ok(Flow::Break),
            ast::Stmt::Continue(_) => Ok(Flow::Continue),
            ast::Stmt::Pass(_) => Ok(Flow::Normal),
            ast::Stmt::Delete(d) => {
                for target in &d.targets {
                    self.delete_target(target)?;
                }
                Ok(Flow::Normal)
            }
            _ => Err(PERMISSION_NODE_MSG.to_string()),
        }
    }

    fn delete_target(&mut self, target: &ast::Expr) -> Result<(), String> {
        match target {
            ast::Expr::Name(n) => {
                let name = n.id.to_string();
                let removed = self
                    .scopes
                    .last_mut()
                    .map(|scope| scope.remove(&name).is_some())
                    .unwrap_or(false);
                if removed {
                    Ok(())
                } else {
                    Err(self.name_error(&name))
                }
            }
            ast::Expr::Subscript(s) => {
                let container = self.eval(&s.value)?;
                let index = self.eval(&s.slice)?;
                let new_container = match (container, index) {
                    (PyVal::List(mut items), idx) => {
                        let pos = normalize_index(&idx, items.len(), "list")?;
                        items.remove(pos);
                        PyVal::List(items)
                    }
                    (PyVal::Dict(mut pairs), key) => {
                        check_hashable(&key)?;
                        let before = pairs.len();
                        pairs.retain(|(k, _)| !values_equal(k, &key));
                        if pairs.len() == before {
                            return Err(format!("KeyError: {}", py_repr(&key)));
                        }
                        PyVal::Dict(pairs)
                    }
                    (other, _) => {
                        return Err(format!(
                            "TypeError: '{}' object does not support item deletion",
                            py_type_name(&other)
                        ))
                    }
                };
                self.store_back(&s.value, new_container)
            }
            _ => Err(PERMISSION_NODE_MSG.to_string()),
        }
    }

    fn assign_target(&mut self, target: &ast::Expr, value: PyVal) -> Result<(), String> {
        match target {
            ast::Expr::Name(n) => {
                self.set_var(&n.id.to_string(), value);
                Ok(())
            }
            ast::Expr::Tuple(t) => self.assign_unpack(&t.elts, value),
            ast::Expr::List(l) => self.assign_unpack(&l.elts, value),
            ast::Expr::Subscript(s) => {
                let container = self.eval(&s.value)?;
                let new_container = self.store_into(container, &s.slice, value)?;
                self.store_back(&s.value, new_container)
            }
            ast::Expr::Starred(_) => Err(
                "PermissionError: Starred assignment targets are not supported in this workspace yet."
                    .to_string(),
            ),
            _ => Err(PERMISSION_NODE_MSG.to_string()),
        }
    }

    fn assign_unpack(&mut self, targets: &[ast::Expr], value: PyVal) -> Result<(), String> {
        if targets.iter().any(|t| matches!(t, ast::Expr::Starred(_))) {
            return Err(
                "PermissionError: Starred assignment targets are not supported in this workspace yet."
                    .to_string(),
            );
        }
        let items = iterable_to_vec(&value)?;
        if items.len() > targets.len() {
            return Err(format!(
                "ValueError: too many values to unpack (expected {})",
                targets.len()
            ));
        }
        if items.len() < targets.len() {
            return Err(format!(
                "ValueError: not enough values to unpack (expected {}, got {})",
                targets.len(),
                items.len()
            ));
        }
        for (target, item) in targets.iter().zip(items) {
            self.assign_target(target, item)?;
        }
        Ok(())
    }

    fn store_into(&mut self, container: PyVal, slice: &ast::Expr, value: PyVal) -> Result<PyVal, String> {
        if matches!(slice, ast::Expr::Slice(_)) {
            return Err(
                "PermissionError: Slice assignment is not supported in this workspace yet."
                    .to_string(),
            );
        }
        let index = self.eval(slice)?;
        match container {
            PyVal::List(mut items) => {
                let pos = normalize_index(&index, items.len(), "list")?;
                items[pos] = value;
                Ok(PyVal::List(items))
            }
            PyVal::Dict(mut pairs) => {
                check_hashable(&index)?;
                dict_set(&mut pairs, index, value);
                Ok(PyVal::Dict(pairs))
            }
            other => Err(format!(
                "TypeError: '{}' object does not support item assignment",
                py_type_name(&other)
            )),
        }
    }

    fn store_back(&mut self, target: &ast::Expr, new_value: PyVal) -> Result<(), String> {
        match target {
            ast::Expr::Name(n) => {
                self.set_var(&n.id.to_string(), new_value);
                Ok(())
            }
            ast::Expr::Subscript(s) => {
                let container = self.eval(&s.value)?;
                let new_container = self.store_into(container, &s.slice, new_value)?;
                self.store_back(&s.value, new_container)
            }
            _ => Err(PERMISSION_NODE_MSG.to_string()),
        }
    }

    fn eval(&mut self, expr: &ast::Expr) -> Result<PyVal, String> {
        match expr {
            ast::Expr::Constant(c) => self.eval_constant(&c.value),
            ast::Expr::Name(n) => {
                let id = n.id.to_string();
                if let Some(v) = self.get_var(&id) {
                    return Ok(v);
                }
                if self.lookup_function(&id).is_some() {
                    return Ok(PyVal::Func(id));
                }
                if SAFE_BUILTINS.contains(&id.as_str()) {
                    return Ok(PyVal::Builtin(id));
                }
                Err(self.name_error(&id))
            }
            ast::Expr::Call(call) => self.eval_call(call),
            ast::Expr::BinOp(b) => {
                let left = self.eval(&b.left)?;
                let right = self.eval(&b.right)?;
                binop_values(&b.op, &left, &right)
            }
            ast::Expr::UnaryOp(u) => {
                let operand = self.eval(&u.operand)?;
                match u.op {
                    ast::UnaryOp::Not => Ok(PyVal::Bool(!py_truthy(&operand))),
                    ast::UnaryOp::UAdd | ast::UnaryOp::USub => {
                        let neg = u.op == ast::UnaryOp::USub;
                        match operand {
                            PyVal::Bool(v) => Ok(PyVal::Int(if neg { if v { -1 } else { 0 } } else if v { 1 } else { 0 })),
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
            ast::Expr::List(l) => {
                let mut items = Vec::new();
                for elt in &l.elts {
                    self.eval_maybe_starred(elt, &mut items)?;
                }
                Ok(PyVal::List(items))
            }
            ast::Expr::Tuple(t) => {
                let mut items = Vec::new();
                for elt in &t.elts {
                    self.eval_maybe_starred(elt, &mut items)?;
                }
                Ok(PyVal::Tuple(items))
            }
            ast::Expr::Set(s) => {
                let mut items: Vec<PyVal> = Vec::new();
                for elt in &s.elts {
                    let v = self.eval(elt)?;
                    check_hashable(&v)?;
                    if !items.iter().any(|existing| values_equal(existing, &v)) {
                        items.push(v);
                    }
                }
                Ok(PyVal::List(items))
            }
            ast::Expr::Dict(d) => {
                let mut pairs: Vec<(PyVal, PyVal)> = Vec::new();
                for (key_expr, value_expr) in d.keys.iter().zip(d.values.iter()) {
                    let value = self.eval(value_expr)?;
                    match key_expr {
                        Some(k) => {
                            let key = self.eval(k)?;
                            check_hashable(&key)?;
                            dict_set(&mut pairs, key, value);
                        }
                        None => match value {
                            PyVal::Dict(extra) => {
                                for (k, v) in extra {
                                    dict_set(&mut pairs, k, v);
                                }
                            }
                            other => {
                                return Err(format!(
                                    "TypeError: '{}' object is not a mapping",
                                    py_type_name(&other)
                                ))
                            }
                        },
                    }
                }
                Ok(PyVal::Dict(pairs))
            }
            ast::Expr::Subscript(s) => {
                let container = self.eval(&s.value)?;
                self.eval_subscript(container, &s.slice)
            }
            ast::Expr::Slice(s) => {
                let lower = match &s.lower {
                    Some(e) => Some(self.eval(e)?),
                    None => None,
                };
                let upper = match &s.upper {
                    Some(e) => Some(self.eval(e)?),
                    None => None,
                };
                let step = match &s.step {
                    Some(e) => Some(self.eval(e)?),
                    None => None,
                };
                let pack = |v: Option<PyVal>| v.unwrap_or(PyVal::None);
                Ok(PyVal::Tuple(vec![pack(lower), pack(upper), pack(step)]))
            }
            ast::Expr::JoinedStr(j) => {
                let mut text = String::new();
                for part in &j.values {
                    match self.eval(part)? {
                        PyVal::Str(s) => text.push_str(&s),
                        other => text.push_str(&py_to_str(&other)),
                    }
                }
                Ok(PyVal::Str(text))
            }
            ast::Expr::FormattedValue(fv) => {
                let value = self.eval(&fv.value)?;
                let spec = match &fv.format_spec {
                    Some(e) => match self.eval(e)? {
                        PyVal::Str(s) => s,
                        other => py_to_str(&other),
                    },
                    None => String::new(),
                };
                Ok(PyVal::Str(format_value(&value, &spec, fv.conversion.to_byte())?))
            }
            ast::Expr::ListComp(c) => {
                let mut items = Vec::new();
                self.eval_comprehension_list(&c.generators, 0, &c.elt, &mut items)?;
                Ok(PyVal::List(items))
            }
            ast::Expr::DictComp(c) => {
                let mut pairs: Vec<(PyVal, PyVal)> = Vec::new();
                self.eval_comprehension_dict(&c.generators, 0, &c.key, &c.value, &mut pairs)?;
                Ok(PyVal::Dict(pairs))
            }
            ast::Expr::Attribute(_) => Err(
                "PermissionError: Attribute access is only supported for beginner-safe methods such as list.append(), dict.get() and string.upper()."
                    .to_string(),
            ),
            _ => Err(PERMISSION_NODE_MSG.to_string()),
        }
    }

    fn eval_maybe_starred(&mut self, expr: &ast::Expr, items: &mut Vec<PyVal>) -> Result<(), String> {
        match expr {
            ast::Expr::Starred(s) => {
                let value = self.eval(&s.value)?;
                items.extend(iterable_to_vec(&value)?);
                Ok(())
            }
            _ => {
                items.push(self.eval(expr)?);
                Ok(())
            }
        }
    }

    fn restore_bindings(&mut self, saved: &[(String, Option<PyVal>)]) {
        for (name, old) in saved.iter().rev() {
            match (self.scopes.last_mut(), old) {
                (Some(scope), Some(value)) => {
                    scope.insert(name.clone(), value.clone());
                }
                (Some(scope), None) => {
                    scope.remove(name);
                }
                _ => {}
            }
        }
    }

    fn eval_comprehension_list(
        &mut self,
        generators: &[ast::Comprehension],
        index: usize,
        elt: &ast::Expr,
        out: &mut Vec<PyVal>,
    ) -> Result<(), String> {
        if index >= generators.len() {
            out.push(self.eval(elt)?);
            return Ok(());
        }
        let gen = &generators[index];
        if gen.is_async {
            return Err(PERMISSION_NODE_MSG.to_string());
        }
        let items = {
            let value = self.eval(&gen.iter)?;
            self.take_test_iterable(value)?
        };
        let mut names = Vec::new();
        collect_target_names(&gen.target, &mut names);
        let saved: Vec<(String, Option<PyVal>)> = names
            .iter()
            .map(|name| {
                (
                    name.clone(),
                    self.scopes.last().and_then(|scope| scope.get(name).cloned()),
                )
            })
            .collect();
        let result = (|| {
            for item in items {
                self.bump()?;
                self.assign_target(&gen.target, item)?;
                let mut passes = true;
                for condition in &gen.ifs {
                    if !py_truthy(&self.eval(condition)?) {
                        passes = false;
                        break;
                    }
                }
                if passes {
                    self.eval_comprehension_list(generators, index + 1, elt, out)?;
                }
            }
            Ok(())
        })();
        self.restore_bindings(&saved);
        result
    }

    fn eval_comprehension_dict(
        &mut self,
        generators: &[ast::Comprehension],
        index: usize,
        key_expr: &ast::Expr,
        value_expr: &ast::Expr,
        out: &mut Vec<(PyVal, PyVal)>,
    ) -> Result<(), String> {
        if index >= generators.len() {
            let key = self.eval(key_expr)?;
            check_hashable(&key)?;
            let value = self.eval(value_expr)?;
            dict_set(out, key, value);
            return Ok(());
        }
        let gen = &generators[index];
        if gen.is_async {
            return Err(PERMISSION_NODE_MSG.to_string());
        }
        let items = {
            let value = self.eval(&gen.iter)?;
            self.take_test_iterable(value)?
        };
        let mut names = Vec::new();
        collect_target_names(&gen.target, &mut names);
        let saved: Vec<(String, Option<PyVal>)> = names
            .iter()
            .map(|name| {
                (
                    name.clone(),
                    self.scopes.last().and_then(|scope| scope.get(name).cloned()),
                )
            })
            .collect();
        let result = (|| {
            for item in items {
                self.bump()?;
                self.assign_target(&gen.target, item)?;
                let mut passes = true;
                for condition in &gen.ifs {
                    if !py_truthy(&self.eval(condition)?) {
                        passes = false;
                        break;
                    }
                }
                if passes {
                    self.eval_comprehension_dict(generators, index + 1, key_expr, value_expr, out)?;
                }
            }
            Ok(())
        })();
        self.restore_bindings(&saved);
        result
    }

    fn eval_subscript(&mut self, container: PyVal, slice: &ast::Expr) -> Result<PyVal, String> {
        if let ast::Expr::Slice(s) = slice {
            let lower = match &s.lower {
                Some(e) => optional_int(&self.eval(e)?, "slice")?,
                None => None,
            };
            let upper = match &s.upper {
                Some(e) => optional_int(&self.eval(e)?, "slice")?,
                None => None,
            };
            let step = match &s.step {
                Some(e) => optional_int(&self.eval(e)?, "slice")?,
                None => None,
            };
            return slice_value(&container, lower, upper, step);
        }
        let index = self.eval(slice)?;
        match container {
            PyVal::List(items) => {
                let pos = normalize_index(&index, items.len(), "list")?;
                Ok(items[pos].clone())
            }
            PyVal::Tuple(items) => {
                let pos = normalize_index(&index, items.len(), "tuple")?;
                Ok(items[pos].clone())
            }
            PyVal::Str(text) => {
                let chars: Vec<char> = text.chars().collect();
                let pos = normalize_index(&index, chars.len(), "string")?;
                Ok(PyVal::Str(chars[pos].to_string()))
            }
            PyVal::Dict(pairs) => {
                check_hashable(&index)?;
                dict_get(&pairs, &index).ok_or_else(|| format!("KeyError: {}", py_repr(&index)))
            }
            other => Err(format!(
                "TypeError: '{}' object is not subscriptable",
                py_type_name(&other)
            )),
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

    fn collect_call_args(
        &mut self,
        call: &ast::ExprCall,
    ) -> Result<(Vec<PyVal>, Vec<(String, PyVal)>), String> {
        let mut args: Vec<PyVal> = Vec::new();
        for arg in &call.args {
            self.eval_maybe_starred(arg, &mut args)?;
        }
        let mut kwargs: Vec<(String, PyVal)> = Vec::new();
        for kw in &call.keywords {
            let value = self.eval(&kw.value)?;
            match &kw.arg {
                Some(key) => kwargs.push((key.to_string(), value)),
                None => match value {
                    PyVal::Dict(pairs) => {
                        for (k, v) in pairs {
                            match k {
                                PyVal::Str(s) => kwargs.push((s, v)),
                                other => {
                                    return Err(format!(
                                        "TypeError: keywords must be strings, not '{}'",
                                        py_type_name(&other)
                                    ))
                                }
                            }
                        }
                    }
                    other => {
                        return Err(format!(
                            "TypeError: '{}' object is not a mapping",
                            py_type_name(&other)
                        ))
                    }
                },
            }
        }
        Ok((args, kwargs))
    }

    fn eval_call(&mut self, call: &ast::ExprCall) -> Result<PyVal, String> {
        match &*call.func {
            ast::Expr::Name(func) => {
                let fn_name = func.id.to_string();
                let (args, kwargs) = self.collect_call_args(call)?;
                if let Some(function) = self.lookup_function(&fn_name) {
                    return self.call_user_function(function, args, kwargs);
                }
                if let Some(existing) = self.get_var(&fn_name) {
                    return match existing {
                        PyVal::Builtin(name) => self.call_builtin(&name, args, kwargs),
                        PyVal::Func(name) => match self.lookup_function(&name) {
                            Some(function) => self.call_user_function(function, args, kwargs),
                            None => Err(self.name_error(&name)),
                        },
                        other => Err(format!(
                            "TypeError: '{}' object is not callable",
                            py_type_name(&other)
                        )),
                    };
                }
                if SAFE_BUILTINS.contains(&fn_name.as_str()) {
                    return self.call_builtin(&fn_name, args, kwargs);
                }
                Err(self.name_error(&fn_name))
            }
            ast::Expr::Attribute(attr) => {
                let (args, kwargs) = self.collect_call_args(call)?;
                self.call_method(attr, args, kwargs)
            }
            other => {
                let target = self.eval(other)?;
                let (args, kwargs) = self.collect_call_args(call)?;
                match target {
                    PyVal::Builtin(name) => self.call_builtin(&name, args, kwargs),
                    PyVal::Func(name) => match self.lookup_function(&name) {
                        Some(function) => self.call_user_function(function, args, kwargs),
                        None => Err(self.name_error(&name)),
                    },
                    other => Err(format!(
                        "TypeError: '{}' object is not callable",
                        py_type_name(&other)
                    )),
                }
            }
        }
    }

    fn call_user_function(
        &mut self,
        function: UserFunction,
        args: Vec<PyVal>,
        kwargs: Vec<(String, PyVal)>,
    ) -> Result<PyVal, String> {
        let mut args = args;
        if let Some(position) = self
            .test_call_overrides
            .iter()
            .position(|override_value| override_value.function == function.name)
        {
            let override_value = self.test_call_overrides.remove(position);
            let value = behavior_value_to_py(&override_value.value);
            if override_value.argument_index < args.len() {
                args[override_value.argument_index] = value;
            } else {
                return Err(format!(
                    "The behavior test could not override argument {} for {}.",
                    override_value.argument_index + 1,
                    function.name
                ));
            }
        }
        if self.call_depth >= MAX_CALL_DEPTH {
            return Err(
                "RecursionError: maximum recursion depth exceeded in this workspace. Check that recursive functions have a base case."
                    .to_string(),
            );
        }
        self.bump()?;
        let mut remaining_kwargs: Vec<(String, PyVal)> = kwargs;
        let take_kwarg = |remaining: &mut Vec<(String, PyVal)>, name: &str| -> Option<PyVal> {
            let pos = remaining.iter().position(|(k, _)| k == name)?;
            Some(remaining.remove(pos).1)
        };
        let mut bound: Vec<(String, PyVal)> = Vec::new();
        let params_len = function.params.len();
        for (index, param) in function.params.iter().enumerate() {
            if index < args.len() {
                if remaining_kwargs.iter().any(|(k, _)| k == &param.name) {
                    return Err(format!(
                        "TypeError: {}() got multiple values for argument '{}'",
                        function.name, param.name
                    ));
                }
                bound.push((param.name.clone(), args[index].clone()));
            } else if let Some(value) = take_kwarg(&mut remaining_kwargs, &param.name) {
                bound.push((param.name.clone(), value));
            } else if param.has_default {
                bound.push((param.name.clone(), param.default_value.clone()));
            } else {
                return Err(format!(
                    "TypeError: {}() missing 1 required positional argument: '{}'",
                    function.name, param.name
                ));
            }
        }
        let extra_positional: Vec<PyVal> = if args.len() > params_len {
            args[params_len..].to_vec()
        } else {
            Vec::new()
        };
        if !extra_positional.is_empty() && function.vararg.is_none() {
            return Err(format!(
                "TypeError: {}() takes {} positional argument(s) but {} were given",
                function.name,
                params_len,
                args.len()
            ));
        }
        for param in &function.kwonly {
            if let Some(value) = take_kwarg(&mut remaining_kwargs, &param.name) {
                bound.push((param.name.clone(), value));
            } else if param.has_default {
                bound.push((param.name.clone(), param.default_value.clone()));
            } else {
                return Err(format!(
                    "TypeError: {}() missing 1 required keyword-only argument: '{}'",
                    function.name, param.name
                ));
            }
        }
        self.scopes.push(std::collections::HashMap::new());
        self.funcs.push(std::collections::HashMap::new());
        self.call_depth += 1;
        if let Some(vararg) = &function.vararg {
            self.set_var(vararg, PyVal::Tuple(extra_positional));
        }
        for (name, value) in bound {
            self.set_var(&name, value);
        }
        let outcome = if let Some(kwarg) = &function.kwarg {
            let mut pairs: Vec<(PyVal, PyVal)> = Vec::new();
            for (key, value) in remaining_kwargs.drain(..) {
                pairs.push((PyVal::Str(key), value));
            }
            self.set_var(kwarg, PyVal::Dict(pairs));
            self.exec_suite(&function.body)
        } else if !remaining_kwargs.is_empty() {
            Err(format!(
                "TypeError: {}() got an unexpected keyword argument '{}'",
                function.name, remaining_kwargs[0].0
            ))
        } else {
            self.exec_suite(&function.body)
        };
        self.scopes.pop();
        self.funcs.pop();
        self.call_depth -= 1;
        match outcome? {
            Flow::Return(value) => Ok(value.unwrap_or(PyVal::None)),
            Flow::Normal => Ok(PyVal::None),
            Flow::Break => Err("SyntaxError: 'break' outside loop".to_string()),
            Flow::Continue => Err("SyntaxError: 'continue' not properly in loop".to_string()),
        }
    }

    fn call_method(
        &mut self,
        attr: &ast::ExprAttribute,
        args: Vec<PyVal>,
        kwargs: Vec<(String, PyVal)>,
    ) -> Result<PyVal, String> {
        let method = attr.attr.to_string();
        let receiver_expr: &ast::Expr = &attr.value;
        let receiver = self.eval(receiver_expr)?;
        let (new_receiver, result, mutated) = call_method_on(receiver.clone(), &method, args, kwargs)?;
        if mutated {
            self.store_back(receiver_expr, new_receiver)?;
        }
        Ok(result)
    }

    fn call_builtin(
        &mut self,
        name: &str,
        args: Vec<PyVal>,
        kwargs: Vec<(String, PyVal)>,
    ) -> Result<PyVal, String> {
        let allowed_kwargs = matches!(name, "print" | "sorted" | "dict" | "enumerate");
        if !allowed_kwargs {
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
                        _ => {
                            return Err(format!(
                                "TypeError: print() got an unexpected keyword argument '{key}'"
                            ))
                        }
                    }
                }
                let parts: Vec<String> = args.iter().map(py_to_str).collect();
                let line = format!("{}{}", parts.join(&sep), end);
                self.write_out(&line)?;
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
                    PyVal::List(items) => Ok(PyVal::Int(items.len() as i64)),
                    PyVal::Tuple(items) => Ok(PyVal::Int(items.len() as i64)),
                    PyVal::Dict(pairs) => Ok(PyVal::Int(pairs.len() as i64)),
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
            "range" => {
                if args.is_empty() || args.len() > 3 {
                    return Err(format!(
                        "TypeError: range expected at most 3 arguments, got {}",
                        args.len()
                    ));
                }
                let mut ints: Vec<i64> = Vec::new();
                for arg in &args {
                    match py_to_int(arg) {
                        Some(v) => ints.push(v),
                        None => {
                            return Err(format!(
                                "TypeError: '{}' object cannot be interpreted as an integer",
                                py_type_name(arg)
                            ))
                        }
                    }
                }
                let (start, stop, step) = match ints.len() {
                    1 => (0, ints[0], 1),
                    2 => (ints[0], ints[1], 1),
                    _ => (ints[0], ints[1], ints[2]),
                };
                if step == 0 {
                    return Err("ValueError: range() arg 3 must not be zero".to_string());
                }
                if !self.test_range_values.is_empty() {
                    let values = self.test_range_values.remove(0);
                    if values.len() > MAX_COLLECTION_ITEMS {
                        return Err("OverflowError: range() result is too large for this workspace".to_string());
                    }
                    return Ok(PyVal::List(values.into_iter().map(PyVal::Int).collect()));
                }
                let count: i128 = if step > 0 {
                    if stop > start {
                        ((stop as i128 - start as i128) + step as i128 - 1) / step as i128
                    } else {
                        0
                    }
                } else if start > stop {
                    ((start as i128 - stop as i128) + (-step) as i128 - 1) / (-step) as i128
                } else {
                    0
                };
                if count > MAX_COLLECTION_ITEMS as i128 {
                    return Err(
                        "OverflowError: range() result is too large for this workspace"
                            .to_string(),
                    );
                }
                let mut items = Vec::new();
                let mut current = start as i128;
                while (step > 0 && current < stop as i128) || (step < 0 && current > stop as i128) {
                    items.push(PyVal::Int(current as i64));
                    current += step as i128;
                }
                Ok(PyVal::List(items))
            }
            "list" => {
                if args.len() > 1 {
                    return Err(format!("TypeError: list expected at most 1 argument, got {}", args.len()));
                }
                match args.first() {
                    None => Ok(PyVal::List(Vec::new())),
                    Some(value) => Ok(PyVal::List(iterable_to_vec(value)?)),
                }
            }
            "tuple" => {
                if args.len() > 1 {
                    return Err(format!("TypeError: tuple expected at most 1 argument, got {}", args.len()));
                }
                match args.first() {
                    None => Ok(PyVal::Tuple(Vec::new())),
                    Some(value) => Ok(PyVal::Tuple(iterable_to_vec(value)?)),
                }
            }
            "dict" => {
                if args.len() > 1 {
                    return Err(format!("TypeError: dict expected at most 1 argument, got {}", args.len()));
                }
                let mut pairs: Vec<(PyVal, PyVal)> = Vec::new();
                if let Some(value) = args.first() {
                    match value {
                        PyVal::Dict(existing) => pairs = existing.clone(),
                        other => {
                            for item in iterable_to_vec(other)? {
                                let pair = iterable_to_vec(&item)?;
                                if pair.len() != 2 {
                                    return Err(format!(
                                        "ValueError: dictionary update sequence element #0 has length {}; 2 is required",
                                        pair.len()
                                    ));
                                }
                                check_hashable(&pair[0])?;
                                dict_set(&mut pairs, pair[0].clone(), pair[1].clone());
                            }
                        }
                    }
                }
                for (key, value) in kwargs {
                    dict_set(&mut pairs, PyVal::Str(key), value);
                }
                Ok(PyVal::Dict(pairs))
            }
            "min" | "max" => {
                if args.is_empty() {
                    return Err(format!("TypeError: {name}() requires at least one argument"));
                }
                let candidates = if args.len() == 1 {
                    iterable_to_vec(&args[0])?
                } else {
                    args.clone()
                };
                let first = candidates.first().ok_or_else(|| {
                    format!("ValueError: {name}() arg is an empty sequence")
                })?;
                let mut best = first.clone();
                for candidate in &candidates[1..] {
                    let ordering = ordering_values(candidate, &best).ok_or_else(|| {
                        format!(
                            "TypeError: '{}' not supported between instances of '{}' and '{}'",
                            (if name == "min" { "<" } else { ">" }),
                            py_type_name(candidate),
                            py_type_name(&best)
                        )
                    })?;
                    if (name == "min" && ordering == std::cmp::Ordering::Less)
                        || (name == "max" && ordering == std::cmp::Ordering::Greater)
                    {
                        best = candidate.clone();
                    }
                }
                Ok(best)
            }
            "sum" => {
                if args.is_empty() || args.len() > 2 {
                    return Err(format!(
                        "TypeError: sum expected at most 2 arguments, got {}",
                        args.len()
                    ));
                }
                let items = iterable_to_vec(&args[0])?;
                let mut total = args.get(1).cloned().unwrap_or(PyVal::Int(0));
                for item in &items {
                    total = binop_values(&ast::Operator::Add, &total, item)?;
                }
                Ok(total)
            }
            "sorted" => {
                if args.len() != 1 {
                    return Err(format!("TypeError: sorted expected exactly 1 argument, got {}", args.len()));
                }
                let mut reverse = false;
                for (key, value) in &kwargs {
                    match (key.as_str(), value) {
                        ("reverse", PyVal::Bool(b)) => reverse = *b,
                        ("reverse", other) => {
                            return Err(format!(
                                "TypeError: reverse must be a boolean, not {}",
                                py_type_name(other)
                            ))
                        }
                        _ => {
                            return Err(format!(
                                "TypeError: sorted() got an unexpected keyword argument '{key}'"
                            ))
                        }
                    }
                }
                let mut items = iterable_to_vec(&args[0])?;
                sort_values(&mut items, reverse)?;
                Ok(PyVal::List(items))
            }
            "enumerate" => {
                if args.is_empty() || args.len() > 2 {
                    return Err(format!(
                        "TypeError: enumerate expected at most 2 arguments, got {}",
                        args.len()
                    ));
                }
                let mut start: i64 = 0;
                if let Some(second) = args.get(1) {
                    start = py_to_int(second).ok_or_else(|| {
                        "TypeError: 'start' must be an integer".to_string()
                    })?;
                }
                for (key, value) in &kwargs {
                    if key == "start" {
                        start = py_to_int(value).ok_or_else(|| {
                            "TypeError: 'start' must be an integer".to_string()
                        })?;
                    } else {
                        return Err(format!(
                            "TypeError: enumerate() got an unexpected keyword argument '{key}'"
                        ));
                    }
                }
                let items = iterable_to_vec(&args[0])?;
                Ok(PyVal::List(
                    items
                        .into_iter()
                        .enumerate()
                        .map(|(i, item)| PyVal::Tuple(vec![PyVal::Int(start + i as i64), item]))
                        .collect(),
                ))
            }
            "zip" => {
                if args.is_empty() {
                    return Ok(PyVal::List(Vec::new()));
                }
                let columns: Vec<Vec<PyVal>> = args
                    .iter()
                    .map(iterable_to_vec)
                    .collect::<Result<Vec<_>, String>>()?;
                let shortest = columns.iter().map(|c| c.len()).min().unwrap_or(0);
                let mut rows = Vec::new();
                for index in 0..shortest {
                    rows.push(PyVal::Tuple(
                        columns.iter().map(|c| c[index].clone()).collect(),
                    ));
                }
                Ok(PyVal::List(rows))
            }
            "any" | "all" => {
                if args.len() != 1 {
                    return Err(format!("TypeError: {name}() takes exactly one argument ({} given)", args.len()));
                }
                let items = iterable_to_vec(&args[0])?;
                let result = if name == "any" {
                    items.iter().any(py_truthy)
                } else {
                    items.iter().all(py_truthy)
                };
                Ok(PyVal::Bool(result))
            }
            "reversed" => {
                if args.len() != 1 {
                    return Err(format!("TypeError: reversed() takes exactly one argument ({} given)", args.len()));
                }
                let mut items = iterable_to_vec(&args[0])?;
                items.reverse();
                Ok(PyVal::List(items))
            }
            _ => Err(self.name_error(name)),
        }
    }
}

#[cfg(feature = "ssr")]
fn sort_values(items: &mut Vec<PyVal>, reverse: bool) -> Result<(), String> {
    for pair in items.windows(2) {
        if ordering_values(&pair[0], &pair[1]).is_none() {
            return Err(format!(
                "TypeError: '<' not supported between instances of '{}' and '{}'",
                py_type_name(&pair[1]),
                py_type_name(&pair[0])
            ));
        }
    }
    items.sort_by(|a, b| {
        let ordering = ordering_values(a, b).unwrap_or(std::cmp::Ordering::Equal);
        if reverse { ordering.reverse() } else { ordering }
    });
    Ok(())
}

#[cfg(feature = "ssr")]
fn need_args(method: &str, args: &[PyVal], expected: usize) -> Result<(), String> {
    if args.len() != expected {
        return Err(format!(
            "TypeError: {method}() takes {} argument(s) ({} given)",
            expected + 1,
            args.len() + 1
        ));
    }
    Ok(())
}

#[cfg(feature = "ssr")]
fn int_arg(value: &PyVal, what: &str) -> Result<i64, String> {
    py_to_int(value).ok_or_else(|| {
        format!(
            "TypeError: '{}' object cannot be interpreted as an integer ({what})",
            py_type_name(value)
        )
    })
}

#[cfg(feature = "ssr")]
fn optional_int(value: &PyVal, what: &str) -> Result<Option<i64>, String> {
    match value {
        PyVal::None => Ok(None),
        _ => Ok(Some(int_arg(value, what)?)),
    }
}

#[cfg(feature = "ssr")]
fn normalize_index(index: &PyVal, len: usize, kind: &str) -> Result<usize, String> {
    let raw = int_arg(index, "index").map_err(|_| {
        format!(
            "TypeError: {} indices must be integers or slices, not {}",
            kind,
            py_type_name(index)
        )
    })?;
    let len_i = len as i64;
    let pos = if raw < 0 { raw + len_i } else { raw };
    if pos < 0 || pos >= len_i {
        return Err(format!("IndexError: {kind} index out of range"));
    }
    Ok(pos as usize)
}

#[cfg(feature = "ssr")]
fn slice_indices(len: usize, lower: Option<i64>, upper: Option<i64>, step: Option<i64>) -> Result<Vec<usize>, String> {
    let step = step.unwrap_or(1);
    if step == 0 {
        return Err("ValueError: slice step cannot be zero".to_string());
    }
    let n = len as i64;
    let mut indices = Vec::new();
    if step > 0 {
        let mut start = lower.unwrap_or(0);
        if start < 0 {
            start = (n + start).max(0);
        } else {
            start = start.min(n);
        }
        let mut stop = upper.unwrap_or(n);
        if stop < 0 {
            stop = (n + stop).max(0);
        } else {
            stop = stop.min(n);
        }
        let mut i = start;
        while i < stop {
            indices.push(i as usize);
            i += step;
        }
    } else {
        let mut start = match lower {
            Some(v) if v < 0 => (n + v).max(-1),
            Some(v) => v.min(n - 1),
            None => n - 1,
        };
        let stop = match upper {
            Some(v) if v < 0 => (n + v).max(-1),
            Some(v) => v.min(n - 1),
            None => -1,
        };
        while start > stop {
            if start >= 0 && start < n {
                indices.push(start as usize);
            }
            start += step;
        }
    }
    Ok(indices)
}

#[cfg(feature = "ssr")]
fn slice_value(container: &PyVal, lower: Option<i64>, upper: Option<i64>, step: Option<i64>) -> Result<PyVal, String> {
    match container {
        PyVal::List(items) => {
            let indices = slice_indices(items.len(), lower, upper, step)?;
            Ok(PyVal::List(
                indices.iter().map(|&i| items[i].clone()).collect(),
            ))
        }
        PyVal::Tuple(items) => {
            let indices = slice_indices(items.len(), lower, upper, step)?;
            Ok(PyVal::Tuple(
                indices.iter().map(|&i| items[i].clone()).collect(),
            ))
        }
        PyVal::Str(text) => {
            let chars: Vec<char> = text.chars().collect();
            let indices = slice_indices(chars.len(), lower, upper, step)?;
            Ok(PyVal::Str(
                indices.iter().map(|&i| chars[i]).collect::<String>(),
            ))
        }
        other => Err(format!(
            "TypeError: '{}' object is not subscriptable",
            py_type_name(other)
        )),
    }
}

#[cfg(feature = "ssr")]
fn collect_target_names(target: &ast::Expr, names: &mut Vec<String>) {
    match target {
        ast::Expr::Name(n) => names.push(n.id.to_string()),
        ast::Expr::Tuple(t) => {
            for elt in &t.elts {
                collect_target_names(elt, names);
            }
        }
        ast::Expr::List(l) => {
            for elt in &l.elts {
                collect_target_names(elt, names);
            }
        }
        ast::Expr::Starred(s) => collect_target_names(&s.value, names),
        _ => {}
    }
}

#[cfg(feature = "ssr")]
fn format_value(value: &PyVal, spec: &str, conversion: Option<u8>) -> Result<String, String> {
    let base = if matches!(conversion, Some(b'r') | Some(b'a')) {
        py_repr(value)
    } else {
        py_to_str(value)
    };
    if spec.is_empty() {
        return Ok(base);
    }
    let mut fill = ' ';
    let mut align: Option<char> = None;
    let mut rest = spec;
    let chars: Vec<char> = spec.chars().collect();
    if chars.len() >= 2 && matches!(chars[1], '>' | '<' | '^') && !chars[0].is_ascii_digit() {
        fill = chars[0];
        align = Some(chars[1]);
        rest = &spec[chars[0].len_utf8() + 1..];
    } else if matches!(chars.first(), Some('>' | '<' | '^')) {
        align = Some(chars[0]);
        rest = &spec[1..];
    }
    let is_number = matches!(value, PyVal::Int(_) | PyVal::Float(_) | PyVal::Bool(_));
    let pad = |text: String, width: Option<usize>| -> String {
        let Some(width) = width else { return text };
        let len = text.chars().count();
        if len >= width {
            return text;
        }
        let total = width - len;
        match align {
            Some('<') => format!("{text}{}", fill.to_string().repeat(total)),
            Some('^') => {
                let left = total / 2;
                let right = total - left;
                format!(
                    "{}{}{}",
                    fill.to_string().repeat(left),
                    text,
                    fill.to_string().repeat(right)
                )
            }
            Some('>') | None if is_number => format!("{}{text}", fill.to_string().repeat(total)),
            _ => format!("{text}{}", fill.to_string().repeat(total)),
        }
    };
    if let Some(stripped) = rest.strip_suffix('f') {
        let precision: usize = if stripped.is_empty() {
            6
        } else if let Some(digits) = stripped.strip_prefix('.') {
            digits.parse::<usize>().map_err(|_| {
                format!("ValueError: Invalid format specifier '{spec}' for object of type '{type}'", type = py_type_name(value))
            })?
        } else {
            return Err(format!(
                "ValueError: Invalid format specifier '{spec}' for object of type '{type}'",
                type = py_type_name(value)
            ));
        };
        let num = py_to_number(value).ok_or_else(|| {
            format!(
                "ValueError: Unknown format code 'f' for object of type '{}'",
                py_type_name(value)
            )
        })?;
        let rendered = format!("{:.*}", precision, num);
        return Ok(pad(rendered, None));
    }
    let mut width_text = String::new();
    let mut remainder = rest;
    for ch in rest.chars() {
        if ch.is_ascii_digit() && !(width_text.is_empty() && ch == '0' && rest.len() > 1) {
            width_text.push(ch);
            remainder = &rest[width_text.len()..];
        } else {
            break;
        }
    }
    let width: Option<usize> = if width_text.is_empty() {
        None
    } else {
        width_text.parse::<usize>().ok()
    };
    match remainder {
        "" => Ok(pad(base, width)),
        "d" => {
            let raw = int_arg(value, "format").ok();
            match raw {
                Some(v) => Ok(pad(v.to_string(), width)),
                None => Err(format!(
                    "ValueError: Unknown format code 'd' for object of type '{}'",
                    py_type_name(value)
                )),
            }
        }
        "s" => Ok(pad(base, width)),
        other => Err(format!(
            "ValueError: Invalid format specifier '{other}' for object of type '{}'",
            py_type_name(value)
        )),
    }
}

#[cfg(feature = "ssr")]
fn call_method_on(
    receiver: PyVal,
    method: &str,
    args: Vec<PyVal>,
    kwargs: Vec<(String, PyVal)>,
) -> Result<(PyVal, PyVal, bool), String> {
    let reject_kwargs = |kwargs: &[(String, PyVal)]| -> Result<(), String> {
        if let Some((key, _)) = kwargs.first() {
            return Err(format!(
                "TypeError: {method}() got an unexpected keyword argument '{key}'"
            ));
        }
        Ok(())
    };
    match receiver {
        PyVal::List(mut items) => {
            let original = items.clone();
            let result = match method {
                "append" => {
                    reject_kwargs(&kwargs)?;
                    need_args(method, &args, 1)?;
                    if items.len() >= MAX_COLLECTION_ITEMS {
                        return Err("OverflowError: list is too large for this workspace".to_string());
                    }
                    items.push(args[0].clone());
                    PyVal::None
                }
                "extend" => {
                    reject_kwargs(&kwargs)?;
                    need_args(method, &args, 1)?;
                    let extra = iterable_to_vec(&args[0])?;
                    if items.len() + extra.len() > MAX_COLLECTION_ITEMS {
                        return Err("OverflowError: list is too large for this workspace".to_string());
                    }
                    items.extend(extra);
                    PyVal::None
                }
                "insert" => {
                    reject_kwargs(&kwargs)?;
                    need_args(method, &args, 2)?;
                    let raw = int_arg(&args[0], "insert index")?;
                    let len_i = items.len() as i64;
                    let pos = if raw < 0 { (len_i + raw).max(0) } else { raw.min(len_i) };
                    items.insert(pos as usize, args[1].clone());
                    PyVal::None
                }
                "pop" => {
                    reject_kwargs(&kwargs)?;
                    if args.len() > 1 {
                        return Err(format!("TypeError: pop expected at most 1 argument, got {}", args.len()));
                    }
                    if items.is_empty() {
                        return Err("IndexError: pop from empty list".to_string());
                    }
                    let pos = match args.first() {
                        None => items.len() - 1,
                        Some(idx) => normalize_index(idx, items.len(), "list").map_err(|_| {
                            "IndexError: pop index out of range".to_string()
                        })?,
                    };
                    items.remove(pos)
                }
                "remove" => {
                    reject_kwargs(&kwargs)?;
                    need_args(method, &args, 1)?;
                    match items.iter().position(|item| values_equal(item, &args[0])) {
                        Some(pos) => {
                            items.remove(pos);
                            PyVal::None
                        }
                        None => return Err("ValueError: list.remove(x): x not in list".to_string()),
                    }
                }
                "clear" => {
                    reject_kwargs(&kwargs)?;
                    need_args(method, &args, 0)?;
                    items.clear();
                    PyVal::None
                }
                "index" => {
                    reject_kwargs(&kwargs)?;
                    if args.is_empty() || args.len() > 3 {
                        return Err(format!("TypeError: index expected 1 to 3 arguments, got {}", args.len()));
                    }
                    let start = match args.get(1) {
                        Some(v) => {
                            let raw = int_arg(v, "index start")?;
                            if raw < 0 { (items.len() as i64 + raw).max(0) } else { raw }
                        }
                        None => 0,
                    };
                    let stop = match args.get(2) {
                        Some(v) => {
                            let raw = int_arg(v, "index stop")?;
                            if raw < 0 { (items.len() as i64 + raw).max(0) } else { raw.min(items.len() as i64) }
                        }
                        None => items.len() as i64,
                    };
                    let mut found = None;
                    let mut i = start;
                    while i < stop && i < items.len() as i64 {
                        if i >= 0 && values_equal(&items[i as usize], &args[0]) {
                            found = Some(i);
                            break;
                        }
                        i += 1;
                    }
                    match found {
                        Some(i) => PyVal::Int(i),
                        None => return Err(format!("ValueError: {} is not in list", py_repr(&args[0]))),
                    }
                }
                "count" => {
                    reject_kwargs(&kwargs)?;
                    need_args(method, &args, 1)?;
                    PyVal::Int(items.iter().filter(|item| values_equal(item, &args[0])).count() as i64)
                }
                "copy" => {
                    reject_kwargs(&kwargs)?;
                    need_args(method, &args, 0)?;
                    PyVal::List(items.clone())
                }
                "sort" => {
                    let mut reverse = false;
                    for (key, value) in &kwargs {
                        match (key.as_str(), value) {
                            ("reverse", PyVal::Bool(b)) => reverse = *b,
                            ("reverse", other) => {
                                return Err(format!(
                                    "TypeError: reverse must be a boolean, not {}",
                                    py_type_name(other)
                                ))
                            }
                            _ => {
                                return Err(format!(
                                    "TypeError: sort() got an unexpected keyword argument '{key}'"
                                ))
                            }
                        }
                    }
                    need_args(method, &args, 0)?;
                    sort_values(&mut items, reverse)?;
                    PyVal::None
                }
                "reverse" => {
                    reject_kwargs(&kwargs)?;
                    need_args(method, &args, 0)?;
                    items.reverse();
                    PyVal::None
                }
                _ => return Err(format!("AttributeError: 'list' object has no attribute '{method}'")),
            };
            let mutated = !values_equal(&PyVal::List(original), &PyVal::List(items.clone()));
            Ok((PyVal::List(items), result, mutated))
        }
        PyVal::Tuple(items) => {
            reject_kwargs(&kwargs)?;
            let result = match method {
                "count" => {
                    need_args(method, &args, 1)?;
                    PyVal::Int(items.iter().filter(|item| values_equal(item, &args[0])).count() as i64)
                }
                "index" => {
                    need_args(method, &args, 1)?;
                    match items.iter().position(|item| values_equal(item, &args[0])) {
                        Some(pos) => PyVal::Int(pos as i64),
                        None => return Err(format!("ValueError: {} is not in tuple", py_repr(&args[0]))),
                    }
                }
                _ => return Err(format!("AttributeError: 'tuple' object has no attribute '{method}'")),
            };
            Ok((PyVal::Tuple(items), result, false))
        }
        PyVal::Dict(mut pairs) => {
            let original = PyVal::Dict(pairs.clone());
            let result = match method {
                "get" => {
                    reject_kwargs(&kwargs)?;
                    if args.is_empty() || args.len() > 2 {
                        return Err(format!("TypeError: get expected 1 or 2 arguments, got {}", args.len()));
                    }
                    check_hashable(&args[0])?;
                    dict_get(&pairs, &args[0]).unwrap_or_else(|| {
                        args.get(1).cloned().unwrap_or(PyVal::None)
                    })
                }
                "keys" => {
                    reject_kwargs(&kwargs)?;
                    need_args(method, &args, 0)?;
                    PyVal::List(pairs.iter().map(|(k, _)| k.clone()).collect())
                }
                "values" => {
                    reject_kwargs(&kwargs)?;
                    need_args(method, &args, 0)?;
                    PyVal::List(pairs.iter().map(|(_, v)| v.clone()).collect())
                }
                "items" => {
                    reject_kwargs(&kwargs)?;
                    need_args(method, &args, 0)?;
                    PyVal::List(
                        pairs
                            .iter()
                            .map(|(k, v)| PyVal::Tuple(vec![k.clone(), v.clone()]))
                            .collect(),
                    )
                }
                "pop" => {
                    reject_kwargs(&kwargs)?;
                    if args.is_empty() || args.len() > 2 {
                        return Err(format!("TypeError: pop expected 1 or 2 arguments, got {}", args.len()));
                    }
                    check_hashable(&args[0])?;
                    match pairs.iter().position(|(k, _)| values_equal(k, &args[0])) {
                        Some(pos) => pairs.remove(pos).1,
                        None => match args.get(1) {
                            Some(default) => default.clone(),
                            None => return Err(format!("KeyError: {}", py_repr(&args[0]))),
                        },
                    }
                }
                "setdefault" => {
                    reject_kwargs(&kwargs)?;
                    if args.is_empty() || args.len() > 2 {
                        return Err(format!("TypeError: setdefault expected 1 or 2 arguments, got {}", args.len()));
                    }
                    check_hashable(&args[0])?;
                    match dict_get(&pairs, &args[0]) {
                        Some(existing) => existing,
                        None => {
                            let value = args.get(1).cloned().unwrap_or(PyVal::None);
                            dict_set(&mut pairs, args[0].clone(), value.clone());
                            value
                        }
                    }
                }
                "update" => {
                    if args.len() > 1 {
                        return Err(format!("TypeError: update expected at most 1 argument, got {}", args.len()));
                    }
                    if let Some(value) = args.first() {
                        match value {
                            PyVal::Dict(extra) => {
                                for (k, v) in extra.clone() {
                                    dict_set(&mut pairs, k, v);
                                }
                            }
                            other => {
                                for item in iterable_to_vec(other)? {
                                    let pair = iterable_to_vec(&item)?;
                                    if pair.len() != 2 {
                                        return Err("ValueError: dictionary update sequence element has length != 2".to_string());
                                    }
                                    check_hashable(&pair[0])?;
                                    dict_set(&mut pairs, pair[0].clone(), pair[1].clone());
                                }
                            }
                        }
                    }
                    for (key, value) in kwargs {
                        dict_set(&mut pairs, PyVal::Str(key), value);
                    }
                    PyVal::None
                }
                "copy" => {
                    reject_kwargs(&kwargs)?;
                    need_args(method, &args, 0)?;
                    PyVal::Dict(pairs.clone())
                }
                "clear" => {
                    reject_kwargs(&kwargs)?;
                    need_args(method, &args, 0)?;
                    pairs.clear();
                    PyVal::None
                }
                _ => return Err(format!("AttributeError: 'dict' object has no attribute '{method}'")),
            };
            let mutated = !values_equal(&original, &PyVal::Dict(pairs.clone()));
            Ok((PyVal::Dict(pairs), result, mutated))
        }
        PyVal::Str(text) => {
            reject_kwargs(&kwargs)?;
            let result = match method {
                "upper" => {
                    need_args(method, &args, 0)?;
                    PyVal::Str(text.to_uppercase())
                }
                "lower" => {
                    need_args(method, &args, 0)?;
                    PyVal::Str(text.to_lowercase())
                }
                "capitalize" => {
                    need_args(method, &args, 0)?;
                    let mut chars = text.chars();
                    let first = chars.next().map(|c| c.to_uppercase().collect::<String>()).unwrap_or_default();
                    let rest: String = chars.flat_map(|c| c.to_lowercase()).collect();
                    PyVal::Str(format!("{first}{rest}"))
                }
                "title" => {
                    need_args(method, &args, 0)?;
                    let mut out = String::new();
                    let mut word_start = true;
                    for ch in text.chars() {
                        if ch.is_alphabetic() {
                            if word_start {
                                out.extend(ch.to_uppercase());
                            } else {
                                out.extend(ch.to_lowercase());
                            }
                            word_start = false;
                        } else {
                            out.push(ch);
                            word_start = true;
                        }
                    }
                    PyVal::Str(out)
                }
                "swapcase" => {
                    need_args(method, &args, 0)?;
                    PyVal::Str(
                        text.chars()
                            .map(|c| {
                                if c.is_uppercase() {
                                    c.to_lowercase().collect::<String>()
                                } else {
                                    c.to_uppercase().collect::<String>()
                                }
                            })
                            .collect(),
                    )
                }
                "strip" | "lstrip" | "rstrip" => {
                    if args.len() > 1 {
                        return Err(format!("TypeError: {method} expected at most 1 argument, got {}", args.len()));
                    }
                    let chars: Option<Vec<char>> = match args.first() {
                        None => None,
                        Some(PyVal::Str(s)) => Some(s.chars().collect()),
                        Some(other) => {
                            return Err(format!(
                                "TypeError: strip arg must be None or str, not {}",
                                py_type_name(other)
                            ))
                        }
                    };
                    let trimmed: String = match chars {
                        None => match method {
                            "strip" => text.trim().to_string(),
                            "lstrip" => text.trim_start().to_string(),
                            _ => text.trim_end().to_string(),
                        },
                        Some(set) => match method {
                            "strip" => text.trim_matches(|c| set.contains(&c)).to_string(),
                            "lstrip" => text.trim_start_matches(|c| set.contains(&c)).to_string(),
                            _ => text.trim_end_matches(|c| set.contains(&c)).to_string(),
                        },
                    };
                    PyVal::Str(trimmed)
                }
                "split" => {
                    if args.len() > 2 {
                        return Err(format!("TypeError: split expected at most 2 arguments, got {}", args.len()));
                    }
                    let maxsplit: i64 = match args.get(1) {
                        None => -1,
                        Some(v) => int_arg(v, "maxsplit")?,
                    };
                    match args.first() {
                        None | Some(PyVal::None) => PyVal::List(
                            text.split_whitespace()
                                .map(|part| PyVal::Str(part.to_string()))
                                .collect(),
                        ),
                        Some(PyVal::Str(sep)) => {
                            if sep.is_empty() {
                                return Err("ValueError: empty separator".to_string());
                            }
                            let parts: Vec<PyVal> = if maxsplit >= 0 {
                                text.splitn((maxsplit as usize) + 1, sep.as_str())
                                    .map(|part| PyVal::Str(part.to_string()))
                                    .collect()
                            } else {
                                text.split(sep.as_str())
                                    .map(|part| PyVal::Str(part.to_string()))
                                    .collect()
                            };
                            PyVal::List(parts)
                        }
                        Some(other) => {
                            return Err(format!(
                                "TypeError: must be str or None, not {}",
                                py_type_name(other)
                            ))
                        }
                    }
                }
                "join" => {
                    need_args(method, &args, 1)?;
                    let items = iterable_to_vec(&args[0])?;
                    let mut parts: Vec<String> = Vec::new();
                    for (index, item) in items.iter().enumerate() {
                        match item {
                            PyVal::Str(s) => parts.push(s.clone()),
                            other => {
                                return Err(format!(
                                    "TypeError: sequence item {index}: expected str instance, {} found",
                                    py_type_name(other)
                                ))
                            }
                        }
                    }
                    PyVal::Str(parts.join(&text))
                }
                "replace" => {
                    if args.len() < 2 || args.len() > 3 {
                        return Err(format!("TypeError: replace expected 2 or 3 arguments, got {}", args.len()));
                    }
                    let (old, new) = match (&args[0], &args[1]) {
                        (PyVal::Str(o), PyVal::Str(n)) => (o.clone(), n.clone()),
                        _ => return Err("TypeError: replace() arguments must be strings".to_string()),
                    };
                    let replaced = match args.get(2) {
                        None => text.replace(&old, &new),
                        Some(count) => {
                            let count = int_arg(count, "replace count")?;
                            if count < 0 {
                                text.replace(&old, &new)
                            } else {
                                text.replacen(&old, &new, count as usize)
                            }
                        }
                    };
                    PyVal::Str(replaced)
                }
                "startswith" | "endswith" => {
                    need_args(method, &args, 1)?;
                    let prefixes: Vec<String> = match &args[0] {
                        PyVal::Str(s) => vec![s.clone()],
                        PyVal::Tuple(items) => {
                            let mut out = Vec::new();
                            for item in items {
                                match item {
                                    PyVal::Str(s) => out.push(s.clone()),
                                    other => {
                                        return Err(format!(
                                            "TypeError: expected str, {} found",
                                            py_type_name(other)
                                        ))
                                    }
                                }
                            }
                            out
                        }
                        other => {
                            return Err(format!(
                                "TypeError: expected str or tuple, not {}",
                                py_type_name(other)
                            ))
                        }
                    };
                    let matched = prefixes.iter().any(|prefix| {
                        if method == "startswith" {
                            text.starts_with(prefix.as_str())
                        } else {
                            text.ends_with(prefix.as_str())
                        }
                    });
                    PyVal::Bool(matched)
                }
                "find" => {
                    if args.is_empty() || args.len() > 3 {
                        return Err(format!("TypeError: find expected 1 to 3 arguments, got {}", args.len()));
                    }
                    let needle = match &args[0] {
                        PyVal::Str(s) => s.clone(),
                        other => {
                            return Err(format!(
                                "TypeError: must be str, not {}",
                                py_type_name(other)
                            ))
                        }
                    };
                    let chars: Vec<char> = text.chars().collect();
                    let start = match args.get(1) {
                        None => 0usize,
                        Some(v) => {
                            let raw = int_arg(v, "find start")?;
                            if raw < 0 {
                                (chars.len() as i64 + raw).max(0) as usize
                            } else {
                                (raw as usize).min(chars.len())
                            }
                        }
                    };
                    let stop = match args.get(2) {
                        None => chars.len(),
                        Some(v) => {
                            let raw = int_arg(v, "find stop")?;
                            if raw < 0 {
                                (chars.len() as i64 + raw).clamp(0, chars.len() as i64) as usize
                            } else {
                                (raw as usize).min(chars.len())
                            }
                        }
                    };
                    let window: String = chars[start..stop.min(chars.len())].iter().collect();
                    match window.find(&needle) {
                        Some(byte_pos) => {
                            PyVal::Int((start + window[..byte_pos].chars().count()) as i64)
                        }
                        None => PyVal::Int(-1),
                    }
                }
                "count" => {
                    need_args(method, &args, 1)?;
                    match &args[0] {
                        PyVal::Str(sub) => {
                            let count = if sub.is_empty() {
                                text.chars().count() + 1
                            } else {
                                text.matches(sub.as_str()).count()
                            };
                            PyVal::Int(count as i64)
                        }
                        other => return Err(format!(
                            "TypeError: must be str, not {}",
                            py_type_name(other)
                        )),
                    }
                }
                _ => return Err(format!("AttributeError: 'str' object has no attribute '{method}'")),
            };
            Ok((PyVal::Str(text), result, false))
        }
        other => Err(format!(
            "AttributeError: '{}' object has no attribute '{}'",
            py_type_name(&other),
            method
        )),
    }
}

#[cfg(feature = "ssr")]
fn binop_symbol(op: &ast::Operator) -> &'static str {
    use ast::Operator;
    match op {
        Operator::Add => "+",
        Operator::Sub => "-",
        Operator::Mult => "*",
        Operator::MatMult => "@",
        Operator::Div => "/",
        Operator::Mod => "%",
        Operator::Pow => "**",
        Operator::LShift => "<<",
        Operator::RShift => ">>",
        Operator::BitOr => "|",
        Operator::BitXor => "^",
        Operator::BitAnd => "&",
        Operator::FloorDiv => "//",
    }
}

#[cfg(feature = "ssr")]
fn binop_values(op: &ast::Operator, left: &PyVal, right: &PyVal) -> Result<PyVal, String> {
    use ast::Operator;
    let unsupported = || {
        format!(
            "TypeError: unsupported operand type(s) for {}: '{}' and '{}'",
            binop_symbol(op),
            py_type_name(left),
            py_type_name(right)
        )
    };
    let int_pair = |a: &PyVal, b: &PyVal| -> Option<(i64, i64)> {
        match (py_to_int(a), py_to_int(b)) {
            (Some(x), Some(y)) => Some((x, y)),
            _ => None,
        }
    };
    match op {
        Operator::Add => {
            if let Some((x, y)) = int_pair(left, right) {
                return Ok(match x.checked_add(y) {
                    Some(v) => PyVal::Int(v),
                    None => PyVal::Float(x as f64 + y as f64),
                });
            }
            if let (Some(x), Some(y)) = (py_to_number(left), py_to_number(right)) {
                return Ok(PyVal::Float(x + y));
            }
            match (left, right) {
                (PyVal::Str(a), PyVal::Str(b)) => return Ok(PyVal::Str(format!("{a}{b}"))),
                (PyVal::List(a), PyVal::List(b)) => {
                    if a.len() + b.len() > MAX_COLLECTION_ITEMS {
                        return Err("OverflowError: list is too large for this workspace".to_string());
                    }
                    let mut out = a.clone();
                    out.extend(b.iter().cloned());
                    return Ok(PyVal::List(out));
                }
                (PyVal::Tuple(a), PyVal::Tuple(b)) => {
                    if a.len() + b.len() > MAX_COLLECTION_ITEMS {
                        return Err("OverflowError: tuple is too large for this workspace".to_string());
                    }
                    let mut out = a.clone();
                    out.extend(b.iter().cloned());
                    return Ok(PyVal::Tuple(out));
                }
                _ => {}
            }
            Err(unsupported())
        }
        Operator::Sub => {
            if let Some((x, y)) = int_pair(left, right) {
                return Ok(match x.checked_sub(y) {
                    Some(v) => PyVal::Int(v),
                    None => PyVal::Float(x as f64 - y as f64),
                });
            }
            if let (Some(x), Some(y)) = (py_to_number(left), py_to_number(right)) {
                return Ok(PyVal::Float(x - y));
            }
            Err(unsupported())
        }
        Operator::Mult => {
            if let Some((x, y)) = int_pair(left, right) {
                return Ok(match x.checked_mul(y) {
                    Some(v) => PyVal::Int(v),
                    None => PyVal::Float(x as f64 * y as f64),
                });
            }
            if let (Some(x), Some(y)) = (py_to_number(left), py_to_number(right)) {
                return Ok(PyVal::Float(x * y));
            }
            let repeated_str = |text: &str, count: i64| -> Result<PyVal, String> {
                if count <= 0 {
                    return Ok(PyVal::Str(String::new()));
                }
                let total = text.chars().count() as i128 * count as i128;
                if total > MAX_COLLECTION_ITEMS as i128 {
                    return Err("OverflowError: string repetition is too large for this workspace".to_string());
                }
                Ok(PyVal::Str(text.repeat(count as usize)))
            };
            let repeated_items = |items: &[PyVal], count: i64, is_tuple: bool| -> Result<PyVal, String> {
                if count <= 0 {
                    return Ok(if is_tuple { PyVal::Tuple(Vec::new()) } else { PyVal::List(Vec::new()) });
                }
                let total = items.len() as i128 * count as i128;
                if total > MAX_COLLECTION_ITEMS as i128 {
                    return Err("OverflowError: sequence repetition is too large for this workspace".to_string());
                }
                let mut out = Vec::new();
                for _ in 0..count {
                    out.extend(items.iter().cloned());
                }
                Ok(if is_tuple { PyVal::Tuple(out) } else { PyVal::List(out) })
            };
            match (left, right) {
                (PyVal::Str(s), PyVal::Int(n)) => repeated_str(s, *n),
                (PyVal::Int(n), PyVal::Str(s)) => repeated_str(s, *n),
                (PyVal::Str(s), PyVal::Bool(b)) => repeated_str(s, if *b { 1 } else { 0 }),
                (PyVal::Bool(b), PyVal::Str(s)) => repeated_str(s, if *b { 1 } else { 0 }),
                (PyVal::List(items), PyVal::Int(n)) => repeated_items(items, *n, false),
                (PyVal::Int(n), PyVal::List(items)) => repeated_items(items, *n, false),
                (PyVal::Tuple(items), PyVal::Int(n)) => repeated_items(items, *n, true),
                (PyVal::Int(n), PyVal::Tuple(items)) => repeated_items(items, *n, true),
                _ => Err(unsupported()),
            }
        }
        Operator::Div => {
            let (Some(x), Some(y)) = (py_to_number(left), py_to_number(right)) else {
                return Err(unsupported());
            };
            if y == 0.0 {
                return Err(if int_pair(left, right).is_some() {
                    "ZeroDivisionError: division by zero".to_string()
                } else {
                    "ZeroDivisionError: float division by zero".to_string()
                });
            }
            Ok(PyVal::Float(x / y))
        }
        Operator::FloorDiv => {
            if let Some((x, y)) = int_pair(left, right) {
                if y == 0 {
                    return Err("ZeroDivisionError: integer division or modulo by zero".to_string());
                }
                return Ok(PyVal::Int(x.div_euclid(y)));
            }
            let (Some(x), Some(y)) = (py_to_number(left), py_to_number(right)) else {
                return Err(unsupported());
            };
            if y == 0.0 {
                return Err("ZeroDivisionError: float floor division by zero".to_string());
            }
            Ok(PyVal::Float((x / y).floor()))
        }
        Operator::Mod => {
            if let Some((x, y)) = int_pair(left, right) {
                if y == 0 {
                    return Err("ZeroDivisionError: integer division or modulo by zero".to_string());
                }
                return Ok(PyVal::Int(x.rem_euclid(y)));
            }
            let (Some(x), Some(y)) = (py_to_number(left), py_to_number(right)) else {
                return Err(unsupported());
            };
            if y == 0.0 {
                return Err("ZeroDivisionError: float modulo".to_string());
            }
            Ok(PyVal::Float(x.rem_euclid(y)))
        }
        Operator::Pow => {
            if let Some((x, y)) = int_pair(left, right) {
                if y >= 0 && y <= 10_000 {
                    if let Some(v) = x.checked_pow(y as u32) {
                        return Ok(PyVal::Int(v));
                    }
                }
                if x == 0 && y < 0 {
                    return Err("ZeroDivisionError: 0.0 cannot be raised to a negative power".to_string());
                }
                let result = (x as f64).powf(y as f64);
                return Ok(PyVal::Float(result));
            }
            let (Some(x), Some(y)) = (py_to_number(left), py_to_number(right)) else {
                return Err(unsupported());
            };
            if x == 0.0 && y < 0.0 {
                return Err("ZeroDivisionError: 0.0 cannot be raised to a negative power".to_string());
            }
            Ok(PyVal::Float(x.powf(y)))
        }
        Operator::LShift | Operator::RShift | Operator::BitOr | Operator::BitXor | Operator::BitAnd => {
            let Some((x, y)) = int_pair(left, right) else {
                return Err(unsupported());
            };
            if matches!(op, Operator::LShift | Operator::RShift) {
                if y < 0 {
                    return Err("ValueError: negative shift count".to_string());
                }
                if y > 4096 {
                    return Err("OverflowError: shift count is too large for this workspace".to_string());
                }
                return Ok(PyVal::Int(match op {
                    Operator::LShift => x.wrapping_shl(y as u32),
                    _ => x.wrapping_shr(y as u32),
                }));
            }
            Ok(PyVal::Int(match op {
                Operator::BitOr => x | y,
                Operator::BitXor => x ^ y,
                _ => x & y,
            }))
        }
        Operator::MatMult => Err(unsupported()),
    }
}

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
            (needle, PyVal::List(items)) => Ok(items.iter().any(|item| values_equal(item, needle))),
            (needle, PyVal::Tuple(items)) => Ok(items.iter().any(|item| values_equal(item, needle))),
            (needle, PyVal::Dict(pairs)) => Ok(pairs.iter().any(|(k, _)| values_equal(k, needle))),
            (_, PyVal::Str(_)) => Err(format!(
                "TypeError: 'in <string>' requires string as left operand, not {}",
                py_type_name(left)
            )),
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
        (Some(a), Some(b)) => return a == b,
        _ => {}
    }
    match (left, right) {
        (PyVal::None, PyVal::None) => true,
        (PyVal::Str(a), PyVal::Str(b)) => a == b,
        (PyVal::List(a), PyVal::List(b)) => {
            a.len() == b.len() && a.iter().zip(b.iter()).all(|(x, y)| values_equal(x, y))
        }
        (PyVal::Tuple(a), PyVal::Tuple(b)) => {
            a.len() == b.len() && a.iter().zip(b.iter()).all(|(x, y)| values_equal(x, y))
        }
        (PyVal::Dict(a), PyVal::Dict(b)) => {
            a.len() == b.len()
                && a.iter().all(|(k, v)| match dict_get(b, k) {
                    Some(other) => values_equal(v, &other),
                    None => false,
                })
        }
        (PyVal::Builtin(a), PyVal::Builtin(b)) => a == b,
        (PyVal::Func(a), PyVal::Func(b)) => a == b,
        _ => false,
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
        (PyVal::List(a), PyVal::List(b)) => ordering_sequence(a, b),
        (PyVal::Tuple(a), PyVal::Tuple(b)) => ordering_sequence(a, b),
        _ => None,
    }
}

#[cfg(feature = "ssr")]
fn ordering_sequence(a: &[PyVal], b: &[PyVal]) -> Option<std::cmp::Ordering> {
    for (x, y) in a.iter().zip(b.iter()) {
        let ordering = ordering_values(x, y)?;
        if ordering != std::cmp::Ordering::Equal {
            return Some(ordering);
        }
    }
    Some(a.len().cmp(&b.len()))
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
            validate_expr(&a.target, count)?;
            match &a.value {
                Some(v) => validate_expr(v, count),
                None => Ok(()),
            }
        }
        ast::Stmt::AugAssign(a) => {
            validate_expr(&a.target, count)?;
            validate_expr(&a.value, count)
        }
        ast::Stmt::If(i) => {
            validate_expr(&i.test, count)?;
            validate_suite(&i.body, count)?;
            validate_suite(&i.orelse, count)
        }
        ast::Stmt::For(f) => {
            validate_expr(&f.target, count)?;
            validate_expr(&f.iter, count)?;
            validate_suite(&f.body, count)?;
            validate_suite(&f.orelse, count)
        }
        ast::Stmt::While(w) => {
            validate_expr(&w.test, count)?;
            validate_suite(&w.body, count)?;
            validate_suite(&w.orelse, count)
        }
        ast::Stmt::FunctionDef(fd) => {
            if !fd.decorator_list.is_empty() {
                return Err(
                    "PermissionError: Decorators are not supported in this workspace yet."
                        .to_string(),
                );
            }
            if fd.name.to_string().starts_with("__") {
                return Err(
                    "PermissionError: Names beginning with double underscores are reserved in this workspace."
                        .to_string(),
                );
            }
            for argw in fd.args.posonlyargs.iter().chain(fd.args.args.iter()).chain(fd.args.kwonlyargs.iter()) {
                if let Some(default) = &argw.default {
                    validate_expr(default, count)?;
                }
            }
            validate_suite(&fd.body, count)
        }
        ast::Stmt::Return(r) => match &r.value {
            Some(v) => validate_expr(v, count),
            None => Ok(()),
        },
        ast::Stmt::Break(_) | ast::Stmt::Continue(_) | ast::Stmt::Pass(_) => Ok(()),
        ast::Stmt::Delete(d) => {
            for target in &d.targets {
                validate_expr(target, count)?;
            }
            Ok(())
        }
        _ => Err(PERMISSION_NODE_MSG.to_string()),
    }
}

#[cfg(feature = "ssr")]
fn validate_comprehension(gen: &ast::Comprehension, count: &mut usize) -> Result<(), String> {
    if gen.is_async {
        return Err(PERMISSION_NODE_MSG.to_string());
    }
    validate_expr(&gen.target, count)?;
    validate_expr(&gen.iter, count)?;
    for condition in &gen.ifs {
        validate_expr(condition, count)?;
    }
    Ok(())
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
            validate_expr(&call.func, count)?;
            for arg in &call.args {
                validate_expr(arg, count)?;
            }
            for kw in &call.keywords {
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
        ast::Expr::BinOp(b) => {
            validate_expr(&b.left, count)?;
            validate_expr(&b.right, count)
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
        ast::Expr::List(l) => {
            for elt in &l.elts {
                validate_expr(elt, count)?;
            }
            Ok(())
        }
        ast::Expr::Tuple(t) => {
            for elt in &t.elts {
                validate_expr(elt, count)?;
            }
            Ok(())
        }
        ast::Expr::Set(s) => {
            for elt in &s.elts {
                validate_expr(elt, count)?;
            }
            Ok(())
        }
        ast::Expr::Dict(d) => {
            for key in d.keys.iter().flatten() {
                validate_expr(key, count)?;
            }
            for value in &d.values {
                validate_expr(value, count)?;
            }
            Ok(())
        }
        ast::Expr::Subscript(s) => {
            validate_expr(&s.value, count)?;
            validate_expr(&s.slice, count)
        }
        ast::Expr::Slice(s) => {
            if let Some(lower) = &s.lower {
                validate_expr(lower, count)?;
            }
            if let Some(upper) = &s.upper {
                validate_expr(upper, count)?;
            }
            if let Some(step) = &s.step {
                validate_expr(step, count)?;
            }
            Ok(())
        }
        ast::Expr::Attribute(a) => validate_expr(&a.value, count),
        ast::Expr::Starred(s) => validate_expr(&s.value, count),
        ast::Expr::JoinedStr(j) => {
            for value in &j.values {
                validate_expr(value, count)?;
            }
            Ok(())
        }
        ast::Expr::FormattedValue(fv) => {
            validate_expr(&fv.value, count)?;
            if let Some(spec) = &fv.format_spec {
                validate_expr(spec, count)?;
            }
            Ok(())
        }
        ast::Expr::ListComp(c) => {
            validate_expr(&c.elt, count)?;
            for gen in &c.generators {
                validate_comprehension(gen, count)?;
            }
            Ok(())
        }
        ast::Expr::DictComp(c) => {
            validate_expr(&c.key, count)?;
            validate_expr(&c.value, count)?;
            for gen in &c.generators {
                validate_comprehension(gen, count)?;
            }
            Ok(())
        }
        _ => Err(PERMISSION_NODE_MSG.to_string()),
    }
}

#[cfg(feature = "ssr")]
const MAX_SANDBOX_TEST_CODE_CHARS: usize = 2_000;

#[cfg(feature = "ssr")]
fn sandbox_failure(error: impl Into<String>) -> RunResult {
    RunResult {
        ok: false,
        stdout: String::new(),
        stderr: String::new(),
        error: error.into(),
    }
}

#[cfg(feature = "ssr")]
fn parse_sandbox_suite(source: &str) -> Result<Vec<ast::Stmt>, RunResult> {
    match rustpython_parser::parse_program(source, "<student-code>") {
        Ok(suite) => {
            let mut count = 0usize;
            validate_suite(&suite, &mut count).map_err(sandbox_failure)?;
            Ok(suite)
        }
        Err(error) => {
            let detail = error.to_string();
            let first = detail.lines().next().unwrap_or("invalid syntax").to_string();
            let message = if first.to_lowercase().contains("syntaxerror") {
                first
            } else {
                format!("SyntaxError: {first}")
            };
            Err(sandbox_failure(message.chars().take(4_000).collect::<String>()))
        }
    }
}

#[cfg(feature = "ssr")]
fn sandbox_run_suite(interp: &mut Interp, suite: &[ast::Stmt]) -> RunResult {
    let outcome = interp.exec_suite(suite);
    match outcome {
        Ok(Flow::Normal) => RunResult {
            ok: true,
            stdout: interp.out_text(),
            stderr: String::new(),
            error: String::new(),
        },
        Ok(Flow::Break) => RunResult {
            ok: false,
            stdout: interp.out_text(),
            stderr: String::new(),
            error: "SyntaxError: 'break' outside loop".to_string(),
        },
        Ok(Flow::Continue) => RunResult {
            ok: false,
            stdout: interp.out_text(),
            stderr: String::new(),
            error: "SyntaxError: 'continue' not properly in loop".to_string(),
        },
        Ok(Flow::Return(_)) => RunResult {
            ok: false,
            stdout: interp.out_text(),
            stderr: String::new(),
            error: "SyntaxError: 'return' outside function".to_string(),
        },
        Err(message) => RunResult {
            ok: false,
            stdout: interp.out_text(),
            stderr: String::new(),
            error: message.chars().take(4_000).collect(),
        },
    }
}

#[cfg(feature = "ssr")]
fn behavior_value_to_py(value: &BehaviorInputValue) -> PyVal {
    match value {
        BehaviorInputValue::None => PyVal::None,
        BehaviorInputValue::Bool(value) => PyVal::Bool(*value),
        BehaviorInputValue::Int(value) => PyVal::Int(*value),
        BehaviorInputValue::Float(value) => PyVal::Float(*value),
        BehaviorInputValue::Text(value) => PyVal::Str((*value).to_string()),
        BehaviorInputValue::List(values) => {
            PyVal::List(values.iter().map(behavior_value_to_py).collect())
        }
        BehaviorInputValue::Dict(values) => PyVal::Dict(
            values
                .iter()
                .map(|(key, value)| {
                    (PyVal::Str((*key).to_string()), behavior_value_to_py(value))
                })
                .collect(),
        ),
    }
}

#[cfg(feature = "ssr")]
fn run_python_behavior_case(
    source: &str,
    inputs: &[BehaviorInput],
    range_values: &[Vec<i64>],
    call_overrides: &[BehaviorCallOverride],
    list_values: Option<&[BehaviorInputValue]>,
    test_source: &str,
) -> (RunResult, RunResult) {
    if source.chars().count() > MAX_STUDENT_CODE_LENGTH {
        let error = sandbox_failure(format!(
            "Keep your Python program under {MAX_STUDENT_CODE_LENGTH} characters."
        ));
        return (error, RunResult::default());
    }
    if test_source.chars().count() > MAX_SANDBOX_TEST_CODE_CHARS {
        return (
            sandbox_failure("The server behavior check exceeded its fixed size limit."),
            RunResult::default(),
        );
    }
    let source_suite = match parse_sandbox_suite(source) {
        Ok(suite) => suite,
        Err(error) => return (error, RunResult::default()),
    };
    let test_suite = match parse_sandbox_suite(test_source) {
        Ok(suite) => suite,
        Err(error) => {
            return (
                sandbox_failure("The server behavior check could not be parsed."),
                error,
            )
        }
    };
    let mut override_names = std::collections::HashSet::new();
    let mut overrides = Vec::with_capacity(inputs.len());
    for input in inputs {
        if !override_names.insert(input.variable) {
            return (
                sandbox_failure("The server behavior check has duplicate input overrides."),
                RunResult::default(),
            );
        }
        overrides.push((input.variable.to_string(), behavior_value_to_py(&input.value)));
    }
    let list_values: Option<Vec<PyVal>> = list_values
        .map(|values| values.iter().map(behavior_value_to_py).collect());
    let mut interp = Interp::with_test_overrides(
        overrides,
        range_values.to_vec(),
        call_overrides.to_vec(),
        list_values,
    );
    let program_run = sandbox_run_suite(&mut interp, &source_suite);
    if !program_run.ok {
        return (program_run, RunResult::default());
    }
    let missing = interp.missing_test_overrides();
    if !missing.is_empty() {
        return (
            sandbox_failure(format!(
                "The behavior check could not replace the required input(s): {}.",
                missing.join(", ")
            )),
            RunResult::default(),
        );
    }
    interp.clear_output();
    let test_run = sandbox_run_suite(&mut interp, &test_suite);
    (program_run, test_run)
}

#[cfg(feature = "ssr")]
pub async fn run_python_sandbox(source: &str) -> RunResult {
    run_python_behavior_case(source, &[], &[], &[], None, "").0
}

#[cfg(feature = "ssr")]
async fn run_python_behavior_test(
    source: &str,
    inputs: &[BehaviorInput],
    range_values: &[Vec<i64>],
    call_overrides: &[BehaviorCallOverride],
    list_values: Option<&[BehaviorInputValue]>,
    test_source: &str,
) -> (RunResult, RunResult) {
    run_python_behavior_case(
        source,
        inputs,
        range_values,
        call_overrides,
        list_values,
        test_source,
    )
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

// === Python guided learning (Module 1) ===
// Ported from frontend/static/assets/python-guided.mjs,
// frontend/static/assets/python-curriculum/validation.mjs and lesson custom validators.
// Data lives in crate::python_curriculum (generated by scripts/generate-rust-curriculum.mjs).

pub use crate::python_curriculum::{
    CodeCheck, CommonMistake, FinalProjectBrief, GuidedKind, GuidedLesson, GuidedOption,
    GuidedStep, SourceRule, FINAL_PROJECT_BRIEF as GUIDED_FINAL_PROJECT_BRIEF,
    MODULE_OUTCOMES as GUIDED_MODULE_OUTCOMES, MODULE_REVISION as GUIDED_MODULE_REVISION,
    PYTHON_GUIDED_COURSE_SLUG, PYTHON_GUIDED_MODULE_SORT_ORDER, PYTHON_GUIDED_MODULE_TWO_SORT_ORDER,
    PYTHON_GUIDED_MODULE_THREE_SORT_ORDER, PYTHON_MODULE_ONE_LESSONS, PYTHON_MODULE_TWO_LESSONS,
    PYTHON_MODULE_THREE_LESSONS, MODULE_TWO_PROJECT_BRIEF as GUIDED_MODULE_TWO_PROJECT_BRIEF,
    BEGINNER_FINAL_PROJECT_BRIEF as GUIDED_BEGINNER_FINAL_PROJECT_BRIEF,
};

pub const GUIDED_STORAGE_VERSION: u32 = 1;
pub const MAX_GUIDED_ANSWER_LENGTH: usize = 5000;
pub const MAX_GUIDED_DRAFT_LENGTH: usize = 20000;
pub const GUIDED_PROGRESS_UNREADABLE_MSG: &str =
    "Saved lesson progress is unreadable. Reset it to start this lesson again.";
pub const GUIDED_PROGRESS_INVALID_MSG: &str =
    "Saved lesson progress is invalid. Reset it to start this lesson again.";

pub fn is_python_guided_lesson(
    course_slug: Option<&str>,
    module_sort_order: i64,
    lesson_sort_order: i64,
) -> bool {
    course_slug == Some(PYTHON_GUIDED_COURSE_SLUG)
        && guided_lesson_in_module(module_sort_order as u32, lesson_sort_order as u32).is_some()
}

pub fn guided_lesson(sort_order: u32) -> Option<&'static GuidedLesson> {
    crate::python_curriculum::lesson_by_sort_order(sort_order)
}

pub fn guided_lesson_in_module(
    module_sort_order: u32,
    lesson_sort_order: u32,
) -> Option<&'static GuidedLesson> {
    crate::python_curriculum::lesson_by_module(module_sort_order, lesson_sort_order)
}

pub fn guided_storage_key(student_id: Option<&str>, lesson_id: &str) -> Option<String> {
    let student_id = student_id.map(str::trim).filter(|id| !id.is_empty())?;
    Some(format!("edunexa:python-guided:v{GUIDED_STORAGE_VERSION}:{student_id}:{lesson_id}"))
}

pub fn project_storage_key(user_id: Option<&str>, lesson_id: &str) -> Option<String> {
    let user_id = user_id.map(str::trim).filter(|id| !id.is_empty())?;
    Some(format!("edunexa:python-project:v1:{user_id}:{lesson_id}"))
}

// ---------- deterministic RNG (mulberry32, ported from python-guided.mjs) ----------

pub struct Mulberry32 {
    state: u32,
}

impl Mulberry32 {
    pub fn new(seed: u32) -> Self {
        Self { state: seed }
    }
    pub fn next_f64(&mut self) -> f64 {
        self.state = self.state.wrapping_add(0x6D2B79F5);
        let mut value = self.state;
        value = (value ^ (value >> 15)).wrapping_mul(value | 1);
        value ^= value.wrapping_add(
            (value ^ (value >> 7)).wrapping_mul(value | 61),
        );
        ((value ^ (value >> 14)) as f64) / 4294967296.0
    }
}

pub fn shuffle_with_random<T: Clone>(values: &[T], rng: &mut Mulberry32) -> Vec<T> {
    let mut result: Vec<T> = values.to_vec();
    if result.len() < 2 {
        return result;
    }
    for index in (1..result.len()).rev() {
        let swap = (rng.next_f64() * ((index + 1) as f64)) as usize;
        let swap = swap.min(index);
        result.swap(index, swap);
    }
    result
}

pub fn plan_choice_option_orders(
    steps: &[&GuidedStep],
    rng: &mut Mulberry32,
) -> std::collections::BTreeMap<String, Vec<String>> {
    let mut orders: std::collections::BTreeMap<String, Vec<String>> =
        std::collections::BTreeMap::new();
    let choice_steps: Vec<&GuidedStep> = steps
        .iter()
        .copied()
        .filter(|s| s.kind == GuidedKind::Choice && s.options.len() >= 2)
        .collect();
    if choice_steps.is_empty() {
        return orders;
    }
    let max_options = choice_steps.iter().map(|s| s.options.len()).max().unwrap_or(0);
    if max_options == 0 {
        return orders;
    }
    let full_cycles = choice_steps.len() / max_options;
    let remainder = choice_steps.len() % max_options;
    let mut position_counts = vec![full_cycles; max_options];
    let positions: Vec<usize> = (0..max_options).collect();
    for position in shuffle_with_random(&positions, rng).into_iter().take(remainder) {
        position_counts[position] += 1;
    }
    let mut target_pool: Vec<usize> = Vec::new();
    for (position, count) in position_counts.iter().enumerate() {
        for _ in 0..*count {
            target_pool.push(position);
        }
    }
    let targets = shuffle_with_random(&target_pool, rng);
    for (step_index, step) in choice_steps.iter().enumerate() {
        let values: Vec<&str> = step.options.iter().map(|o| o.value).collect();
        if !values.contains(&step.correct) {
            continue;
        }
        let distractors: Vec<&str> =
            values.iter().copied().filter(|v| *v != step.correct).collect();
        let distractors = shuffle_with_random(&distractors, rng);
        let mut ordered: Vec<Option<&str>> = vec![None; values.len()];
        let target = targets[step_index] % values.len();
        ordered[target] = Some(step.correct);
        let mut d = 0usize;
        for spot in ordered.iter_mut() {
            if spot.is_some() {
                continue;
            }
            *spot = Some(distractors[d]);
            d += 1;
        }
        orders.insert(
            step.id.to_string(),
            ordered.into_iter().flatten().map(|s| s.to_string()).collect(),
        );
    }
    orders
}

pub fn ordered_options<'a>(
    step: &'a GuidedStep,
    order_values: &[String],
) -> Vec<&'a GuidedOption> {
    if order_values.is_empty() {
        return step.options.iter().collect();
    }
    let mut ordered: Vec<&GuidedOption> = Vec::new();
    for value in order_values {
        if let Some(option) = step.options.iter().find(|o| o.value == value.as_str()) {
            if !ordered.iter().any(|o| o.value == option.value) {
                ordered.push(option);
            }
        }
    }
    for option in step.options.iter() {
        if !ordered.iter().any(|o| o.value == option.value) {
            ordered.push(option);
        }
    }
    ordered
}

// ---------- guided progress model (localStorage-compatible JSON) ----------

#[derive(Clone, Debug, serde::Serialize, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GuidedProgress {
    pub version: u32,
    pub active_step_id: String,
    /// Slide the learner was reading; empty in records saved before slides.
    #[serde(default)]
    pub active_slide_key: String,
    #[serde(default)]
    pub completed_step_ids: Vec<String>,
    #[serde(default)]
    pub answers: std::collections::BTreeMap<String, String>,
    #[serde(default)]
    pub drafts: std::collections::BTreeMap<String, String>,
    #[serde(default)]
    pub hint_index: std::collections::BTreeMap<String, i64>,
    #[serde(default)]
    pub solution_revealed: std::collections::BTreeMap<String, bool>,
    #[serde(default)]
    pub option_orders: std::collections::BTreeMap<String, Vec<String>>,
}

impl Default for GuidedProgress {
    fn default() -> Self {
        Self {
            version: GUIDED_STORAGE_VERSION,
            active_step_id: String::new(),
            active_slide_key: String::new(),
            completed_step_ids: Vec::new(),
            answers: std::collections::BTreeMap::new(),
            drafts: std::collections::BTreeMap::new(),
            hint_index: std::collections::BTreeMap::new(),
            solution_revealed: std::collections::BTreeMap::new(),
            option_orders: std::collections::BTreeMap::new(),
        }
    }
}

pub fn required_guided_steps(lesson: &GuidedLesson) -> Vec<&'static GuidedStep> {
    lesson.steps.iter().collect()
}

pub fn guided_lesson_is_complete(lesson: &GuidedLesson, progress: &GuidedProgress) -> bool {
    required_guided_steps(lesson)
        .iter()
        .all(|s| progress.completed_step_ids.iter().any(|id| id == s.id))
}

pub fn guided_step_unlocked(lesson: &GuidedLesson, index: usize, completed: &[String]) -> bool {
    if index >= lesson.steps.len() {
        return false;
    }
    lesson.steps[..index]
        .iter()
        .all(|s| completed.iter().any(|id| id == s.id))
}

pub fn create_guided_progress(lesson: &GuidedLesson, rng: &mut Mulberry32) -> GuidedProgress {
    let step_refs: Vec<&GuidedStep> = lesson.steps.iter().collect();
    GuidedProgress {
        version: GUIDED_STORAGE_VERSION,
        active_step_id: lesson.steps.first().map(|s| s.id.to_string()).unwrap_or_default(),
        active_slide_key: guided_slides::build_guided_slides(lesson)
            .first()
            .map(|slide| slide.key.clone())
            .unwrap_or_default(),
        completed_step_ids: Vec::new(),
        answers: std::collections::BTreeMap::new(),
        drafts: std::collections::BTreeMap::new(),
        hint_index: std::collections::BTreeMap::new(),
        solution_revealed: std::collections::BTreeMap::new(),
        option_orders: plan_choice_option_orders(&step_refs, rng),
    }
}

pub fn ensure_choice_option_orders(
    lesson: &GuidedLesson,
    progress: &mut GuidedProgress,
    rng: &mut Mulberry32,
) {
    let missing: Vec<&GuidedStep> = lesson
        .steps
        .iter()
        .filter(|s| {
            s.kind == GuidedKind::Choice
                && s.options.len() >= 2
                && !progress.option_orders.contains_key(s.id)
        })
        .collect();
    if !missing.is_empty() {
        let planned = plan_choice_option_orders(&missing, rng);
        progress.option_orders.extend(planned);
    }
}

pub fn valid_guided_progress(lesson: &GuidedLesson, saved: &GuidedProgress) -> bool {
    if saved.version != GUIDED_STORAGE_VERSION {
        return false;
    }
    let ids: Vec<&str> = lesson.steps.iter().map(|s| s.id).collect();
    if ids.is_empty() || !ids.iter().any(|id| *id == saved.active_step_id.as_str()) {
        return false;
    }
    if saved.active_slide_key.chars().count() > guided_slides::MAX_SLIDE_KEY_LENGTH {
        return false;
    }
    if !saved.active_slide_key.is_empty()
        && !saved
            .active_slide_key
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
    {
        return false;
    }
    let completed: std::collections::BTreeSet<&str> =
        saved.completed_step_ids.iter().map(|s| s.as_str()).collect();
    if completed.len() != saved.completed_step_ids.len() {
        return false;
    }
    if !saved.completed_step_ids.iter().all(|id| ids.contains(&id.as_str())) {
        return false;
    }
    for (index, step) in lesson.steps.iter().enumerate() {
        if !completed.contains(step.id) {
            continue;
        }
        let previous_complete = lesson.steps[..index]
            .iter()
            .all(|s| completed.contains(s.id));
        if !previous_complete {
            return false;
        }
    }
    let maps_ok = [&saved.answers, &saved.drafts]
        .iter()
        .all(|m| m.keys().all(|id| ids.contains(&id.as_str())))
        && saved.hint_index.keys().all(|id| ids.contains(&id.as_str()))
        && saved.solution_revealed.keys().all(|id| ids.contains(&id.as_str()));
    if !maps_ok {
        return false;
    }
    for (id, value) in &saved.answers {
        if value.chars().count() > MAX_GUIDED_ANSWER_LENGTH {
            return false;
        }
        if let Some(step) = lesson.steps.iter().find(|s| s.id == id.as_str()) {
            if step.kind != GuidedKind::Choice && step.kind != GuidedKind::Text {
                return false;
            }
        }
    }
    for (id, value) in &saved.drafts {
        if value.chars().count() > MAX_GUIDED_DRAFT_LENGTH {
            return false;
        }
        if let Some(step) = lesson.steps.iter().find(|s| s.id == id.as_str()) {
            if step.kind != GuidedKind::Code && step.kind != GuidedKind::Debug {
                return false;
            }
        }
    }
    for (id, value) in &saved.hint_index {
        let hint_count = lesson
            .steps
            .iter()
            .find(|s| s.id == id.as_str())
            .map(|s| s.hints.len() as i64)
            .unwrap_or(0);
        if *value < 0 || *value > hint_count {
            return false;
        }
    }
    for (id, value) in &saved.option_orders {
        let Some(step) = lesson.steps.iter().find(|s| s.id == id.as_str()) else {
            return false;
        };
        if step.kind != GuidedKind::Choice {
            return false;
        }
        let expected: Vec<&str> = step.options.iter().map(|o| o.value).collect();
        if value.len() != expected.len() {
            return false;
        }
        let mut remaining: Vec<&str> = expected.clone();
        for entry in value {
            let Some(at) = remaining.iter().position(|e| *e == entry.as_str()) else {
                return false;
            };
            remaining.remove(at);
        }
        if !remaining.is_empty() {
            return false;
        }
    }
    true
}

pub fn parse_guided_progress(
    lesson: &GuidedLesson,
    raw: &str,
    rng: &mut Mulberry32,
) -> Result<GuidedProgress, String> {
    let mut saved: GuidedProgress =
        serde_json::from_str(raw).map_err(|_| GUIDED_PROGRESS_UNREADABLE_MSG.to_string())?;
    if !valid_guided_progress(lesson, &saved) {
        return Err(GUIDED_PROGRESS_INVALID_MSG.to_string());
    }
    ensure_choice_option_orders(lesson, &mut saved, rng);
    guided_slides::normalize_slide_key(lesson, &mut saved);
    Ok(saved)
}

pub fn guided_progress_to_json(
    lesson: &GuidedLesson,
    progress: &GuidedProgress,
) -> Result<String, String> {
    if !valid_guided_progress(lesson, progress) {
        return Err(
            "Lesson progress cannot be saved because its data is invalid.".to_string(),
        );
    }
    serde_json::to_string(progress).map_err(|_| {
        "Lesson progress cannot be saved because its data is invalid.".to_string()
    })
}

pub fn guided_random_seed() -> u32 {
    #[cfg(feature = "ssr")]
    {
        use std::time::{SystemTime, UNIX_EPOCH};
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_nanos() as u64)
            .unwrap_or(0);
        ((nanos ^ (nanos >> 32)) & 0xFFFF_FFFF) as u32
    }
    #[cfg(not(feature = "ssr"))]
    {
        0x9E37_79B9u32
    }
}

// ---------- mini regex (subset sufficient for curriculum rules) ----------
// Supports: literals, ., * + ? {m,n}, classes []/[^] with ranges and \s\S\w\W\d\D,
// escapes \b \B \n \r \t, groups (?:...) and (...), alternation |, anchors ^ $,
// flags i (case-insensitive), m (multiline anchors), s (dotall). Thompson NFA simulation.

#[derive(Clone, Debug)]
enum ReInst {
    Char(char),
    Any,
    Class { negated: bool, ranges: Vec<(char, char)>, kinds: Vec<ClassKind> },
    Split(usize, usize),
    Jmp(usize),
    WordBoundary(bool),
    StartAnchor,
    EndAnchor,
    Match,
}

#[derive(Clone, Copy, Debug, PartialEq)]
enum ClassKind {
    Space,
    NotSpace,
    Word,
    NotWord,
    Digit,
    NotDigit,
}

fn class_kind_matches(kind: ClassKind, c: char) -> bool {
    match kind {
        ClassKind::Space => c.is_whitespace(),
        ClassKind::NotSpace => !c.is_whitespace(),
        ClassKind::Word => c.is_alphanumeric() || c == '_',
        ClassKind::NotWord => !(c.is_alphanumeric() || c == '_'),
        ClassKind::Digit => c.is_ascii_digit(),
        ClassKind::NotDigit => !c.is_ascii_digit(),
    }
}

#[derive(Clone, Debug)]
enum ReAst {
    Empty,
    Char(char),
    Any,
    Class { negated: bool, ranges: Vec<(char, char)>, kinds: Vec<ClassKind> },
    Start,
    End,
    WordBoundary(bool),
    Seq(Vec<ReAst>),
    Alt(Vec<ReAst>),
    Repeat { node: Box<ReAst>, min: usize, max: Option<usize> },
}

struct ReParser {
    chars: Vec<char>,
    pos: usize,
}

impl ReParser {
    fn peek(&self) -> Option<char> {
        self.chars.get(self.pos).copied()
    }
    fn bump(&mut self) -> Option<char> {
        let c = self.peek();
        if c.is_some() {
            self.pos += 1;
        }
        c
    }
    fn parse_alt(&mut self) -> ReAst {
        let mut alts = vec![self.parse_seq()];
        while self.peek() == Some('|') {
            self.bump();
            alts.push(self.parse_seq());
        }
        if alts.len() == 1 {
            alts.into_iter().next().unwrap_or(ReAst::Empty)
        } else {
            ReAst::Alt(alts)
        }
    }
    fn parse_seq(&mut self) -> ReAst {
        let mut seq: Vec<ReAst> = Vec::new();
        while let Some(c) = self.peek() {
            if c == '|' || c == ')' {
                break;
            }
            let atom = self.parse_atom();
            seq.push(self.apply_quantifier(atom));
        }
        if seq.len() == 1 {
            seq.into_iter().next().unwrap_or(ReAst::Empty)
        } else {
            ReAst::Seq(seq)
        }
    }
    fn repeat(node: ReAst, min: usize, max: Option<usize>) -> ReAst {
        ReAst::Repeat { node: Box::new(node), min, max }
    }
    fn apply_quantifier(&mut self, atom: ReAst) -> ReAst {
        match self.peek() {
            Some('*') => {
                self.bump();
                Self::repeat(atom, 0, None)
            }
            Some('+') => {
                self.bump();
                Self::repeat(atom, 1, None)
            }
            Some('?') => {
                self.bump();
                Self::repeat(atom, 0, Some(1))
            }
            Some('{') => {
                let save = self.pos;
                self.bump();
                let mut a = String::new();
                while matches!(self.peek(), Some(c) if c.is_ascii_digit()) {
                    a.push(self.bump().unwrap());
                }
                let mut parsed: Option<(usize, Option<usize>)> = None;
                if self.peek() == Some(',') {
                    self.bump();
                    let mut b = String::new();
                    while matches!(self.peek(), Some(c) if c.is_ascii_digit()) {
                        b.push(self.bump().unwrap());
                    }
                    if self.peek() == Some('}') {
                        self.bump();
                        let min: usize = a.parse().unwrap_or(0);
                        let max = if b.is_empty() { None } else { b.parse::<usize>().ok() };
                        parsed = Some((min, max));
                    }
                } else if self.peek() == Some('}') {
                    self.bump();
                    if let Ok(n) = a.parse::<usize>() {
                        parsed = Some((n, Some(n)));
                    }
                }
                match parsed {
                    Some((min, max)) => Self::repeat(atom, min, max),
                    None => {
                        self.pos = save;
                        atom
                    }
                }
            }
            _ => atom,
        }
    }
    fn escape_atom(&mut self) -> ReAst {
        match self.bump() {
            Some('b') => ReAst::WordBoundary(true),
            Some('B') => ReAst::WordBoundary(false),
            Some('s') => ReAst::Class { negated: false, ranges: vec![], kinds: vec![ClassKind::Space] },
            Some('S') => ReAst::Class { negated: false, ranges: vec![], kinds: vec![ClassKind::NotSpace] },
            Some('w') => ReAst::Class { negated: false, ranges: vec![], kinds: vec![ClassKind::Word] },
            Some('W') => ReAst::Class { negated: false, ranges: vec![], kinds: vec![ClassKind::NotWord] },
            Some('d') => ReAst::Class { negated: false, ranges: vec![], kinds: vec![ClassKind::Digit] },
            Some('D') => ReAst::Class { negated: false, ranges: vec![], kinds: vec![ClassKind::NotDigit] },
            Some('n') => ReAst::Char('\n'),
            Some('r') => ReAst::Char('\r'),
            Some('t') => ReAst::Char('\t'),
            Some(other) => ReAst::Char(other),
            None => ReAst::Char('\\'),
        }
    }
    fn parse_atom(&mut self) -> ReAst {
        match self.bump() {
            Some('(') => {
                if self.peek() == Some('?') {
                    self.bump();
                    if self.peek() == Some(':') {
                        self.bump();
                    }
                }
                let inner = self.parse_alt();
                if self.peek() == Some(')') {
                    self.bump();
                }
                inner
            }
            Some('[') => self.parse_class(),
            Some('.') => ReAst::Any,
            Some('^') => ReAst::Start,
            Some('$') => ReAst::End,
            Some('\\') => self.escape_atom(),
            Some(c) => ReAst::Char(c),
            None => ReAst::Empty,
        }
    }
    fn parse_class(&mut self) -> ReAst {
        let mut negated = false;
        if self.peek() == Some('^') {
            self.bump();
            negated = true;
        }
        let mut ranges: Vec<(char, char)> = Vec::new();
        let mut kinds: Vec<ClassKind> = Vec::new();
        let mut first = true;
        loop {
            let Some(c) = self.bump() else { break };
            if c == ']' && !first { break; }
            first = false;
            let lo: Option<char> = if c == '\\' {
                match self.bump() {
                    Some(k) => match k {
                        's' => { kinds.push(ClassKind::Space); None }
                        'S' => { kinds.push(ClassKind::NotSpace); None }
                        'w' => { kinds.push(ClassKind::Word); None }
                        'W' => { kinds.push(ClassKind::NotWord); None }
                        'd' => { kinds.push(ClassKind::Digit); None }
                        'D' => { kinds.push(ClassKind::NotDigit); None }
                        'n' => Some('\n'),
                        'r' => Some('\r'),
                        't' => Some('\t'),
                        other => Some(other),
                    },
                    None => Some('\\'),
                }
            } else { Some(c) };
            if let Some(lo) = lo {
                if self.peek() == Some('-') && self.chars.get(self.pos + 1).copied() != Some(']') {
                    self.bump();
                    let mut hi = self.bump().unwrap_or('-');
                    if hi == '\\' {
                        hi = match self.bump() {
                            Some('n') => '\n',
                            Some('r') => '\r',
                            Some('t') => '\t',
                            Some(other) => other,
                            None => '\\',
                        };
                    }
                    ranges.push((lo, hi));
                } else {
                    ranges.push((lo, lo));
                }
            }
        }
        ReAst::Class { negated, ranges, kinds }
    }
}

fn emit_re(ast: &ReAst, prog: &mut Vec<ReInst>) {
    match ast {
        ReAst::Empty => {}
        ReAst::Char(c) => prog.push(ReInst::Char(*c)),
        ReAst::Any => prog.push(ReInst::Any),
        ReAst::Start => prog.push(ReInst::StartAnchor),
        ReAst::End => prog.push(ReInst::EndAnchor),
        ReAst::WordBoundary(positive) => prog.push(ReInst::WordBoundary(*positive)),
        ReAst::Class { negated, ranges, kinds } => prog.push(ReInst::Class {
            negated: *negated,
            ranges: ranges.clone(),
            kinds: kinds.clone(),
        }),
        ReAst::Seq(nodes) => {
            for node in nodes {
                emit_re(node, prog);
            }
        }
        ReAst::Alt(alts) => {
            let mut jmp_fixups: Vec<usize> = Vec::new();
            for (i, alt) in alts.iter().enumerate() {
                if i + 1 < alts.len() {
                    let split_at = prog.len();
                    prog.push(ReInst::Split(0, 0));
                    let body_start = prog.len();
                    emit_re(alt, prog);
                    let jmp_at = prog.len();
                    prog.push(ReInst::Jmp(0));
                    jmp_fixups.push(jmp_at);
                    let next_alt = prog.len();
                    prog[split_at] = ReInst::Split(body_start, next_alt);
                } else {
                    emit_re(alt, prog);
                }
            }
            let end = prog.len();
            for fix in jmp_fixups {
                prog[fix] = ReInst::Jmp(end);
            }
        }
        ReAst::Repeat { node, min, max } => {
            for _ in 0..*min {
                emit_re(node, prog);
            }
            match max {
                None => {
                    let split_at = prog.len();
                    prog.push(ReInst::Split(0, 0));
                    let body_start = prog.len();
                    emit_re(node, prog);
                    prog.push(ReInst::Jmp(split_at));
                    prog[split_at] = ReInst::Split(body_start, prog.len());
                }
                Some(m) => {
                    for _ in *min..*m {
                        let split_at = prog.len();
                        prog.push(ReInst::Split(0, 0));
                        let body_start = prog.len();
                        emit_re(node, prog);
                        prog[split_at] = ReInst::Split(body_start, prog.len());
                    }
                }
            }
        }
    }
}

pub fn regex_search(pattern: &str, flags: &str, text: &str) -> bool {
    if pattern.is_empty() {
        return true;
    }
    let ignore_case = flags.contains('i');
    let multiline = flags.contains('m');
    let dotall = flags.contains('s');
    let mut parser = ReParser { chars: pattern.chars().collect(), pos: 0 };
    let ast = parser.parse_alt();
    let mut prog: Vec<ReInst> = Vec::new();
    emit_re(&ast, &mut prog);
    prog.push(ReInst::Match);
    let text_chars: Vec<char> = text.chars().collect();
    let lower_char = |c: char| if ignore_case { c.to_lowercase().next().unwrap_or(c) } else { c };
    let is_word = |c: char| c.is_alphanumeric() || c == '_';

    fn add_inst(
        pc: usize,
        at: usize,
        list: &mut Vec<usize>,
        prog: &[ReInst],
        visited: &mut std::collections::BTreeSet<usize>,
        text_chars: &[char],
        multiline: bool,
    ) {
        if pc >= prog.len() || !visited.insert(pc) {
            return;
        }
        match &prog[pc] {
            ReInst::Jmp(t) => add_inst(*t, at, list, prog, visited, text_chars, multiline),
            ReInst::Split(a, b) => {
                add_inst(*a, at, list, prog, visited, text_chars, multiline);
                add_inst(*b, at, list, prog, visited, text_chars, multiline);
            }
            ReInst::WordBoundary(positive) => {
                let before = at > 0 && (text_chars[at - 1].is_alphanumeric() || text_chars[at - 1] == '_');
                let after = at < text_chars.len()
                    && (text_chars[at].is_alphanumeric() || text_chars[at] == '_');
                if (before != after) == *positive {
                    add_inst(pc + 1, at, list, prog, visited, text_chars, multiline);
                }
            }
            ReInst::StartAnchor => {
                let ok = at == 0 || (multiline && at > 0 && text_chars[at - 1] == '\n');
                if ok {
                    add_inst(pc + 1, at, list, prog, visited, text_chars, multiline);
                }
            }
            ReInst::EndAnchor => {
                let ok = at == text_chars.len()
                    || (multiline && at < text_chars.len() && text_chars[at] == '\n');
                if ok {
                    add_inst(pc + 1, at, list, prog, visited, text_chars, multiline);
                }
            }
            _ => list.push(pc),
        }
    }

    let mut clist: Vec<usize> = Vec::new();
    for at in 0..=text_chars.len() {
        let mut visited = std::collections::BTreeSet::new();
        add_inst(0, at, &mut clist, &prog, &mut visited, &text_chars, multiline);
        if clist.iter().any(|pc| matches!(prog[*pc], ReInst::Match)) {
            return true;
        }
        if at == text_chars.len() {
            break;
        }
        let c = text_chars[at];
        let mut nlist: Vec<usize> = Vec::new();
        let mut nvisited = std::collections::BTreeSet::new();
        for pc in clist.drain(..) {
            let matched = match &prog[pc] {
                ReInst::Char(want) => lower_char(*want) == lower_char(c),
                ReInst::Any => dotall || c != '\n',
                ReInst::Class { negated, ranges, kinds } => {
                    let lc = lower_char(c);
                    let mut hit = ranges.iter().any(|(lo, hi)| {
                        let lo2 = lower_char(*lo);
                        let hi2 = lower_char(*hi);
                        (lo2 <= lc && lc <= hi2) || (*lo <= c && c <= *hi)
                    });
                    if !hit {
                        for kind in kinds {
                            if class_kind_matches(*kind, c) {
                                hit = true;
                                break;
                            }
                        }
                    }
                    hit != *negated
                }
                _ => false,
            };
            if matched {
                add_inst(pc + 1, at + 1, &mut nlist, &prog, &mut nvisited, &text_chars, multiline);
            }
        }
        clist = nlist;
        let _ = is_word;
    }
    false
}

// ---------- validator ports (validation.mjs) ----------

pub fn normalize_guided_output(value: &str) -> String {
    let replaced = value.replace("\r\n", "\n").replace('\r', "\n");
    replaced.trim_end_matches('\n').to_string()
}

pub fn normalize_guided_answer(value: &str) -> String {
    value
        .trim()
        .to_lowercase()
        .split_whitespace()
        .collect::<Vec<&str>>()
        .join(" ")
}

fn count_guided_comments(source: &str) -> usize {
    source
        .lines()
        .filter(|line| {
            let trimmed = line.trim_start();
            if let Some(rest) = trimmed.strip_prefix('#') {
                rest.trim_start().chars().next().is_some_and(|c| !c.is_whitespace())
            } else {
                false
            }
        })
        .count()
}

fn meaningful_comment_count(source: &str) -> usize {
    source
        .lines()
        .filter(|line| {
            let trimmed = line.trim_start();
            if let Some(rest) = trimmed.strip_prefix('#') {
                rest.split_whitespace().count() >= 3
            } else {
                false
            }
        })
        .count()
}

fn count_guided_print_calls(source: &str) -> usize {
    let chars: Vec<char> = source.chars().collect();
    let mut count = 0usize;
    let mut i = 0usize;
    while i + 5 <= chars.len() {
        if chars[i..i + 5] == ['p', 'r', 'i', 'n', 't'] {
            let before_ok = i == 0 || !(chars[i - 1].is_alphanumeric() || chars[i - 1] == '_');
            let mut j = i + 5;
            while j < chars.len() && chars[j].is_whitespace() {
                j += 1;
            }
            if before_ok && j < chars.len() && chars[j] == '(' {
                count += 1;
                i = j;
                continue;
            }
        }
        i += 1;
    }
    count
}

fn first_difference(expected: &str, actual: &str) -> Option<(usize, String, String)> {
    let expected_lines: Vec<&str> = expected.split('\n').collect();
    let actual_lines: Vec<&str> = actual.split('\n').collect();
    let max = expected_lines.len().max(actual_lines.len());
    for index in 0..max {
        let e = expected_lines.get(index).copied().unwrap_or("(no line)");
        let a = actual_lines.get(index).copied().unwrap_or("(no line)");
        if e != a {
            return Some((index + 1, e.to_string(), a.to_string()));
        }
    }
    None
}

fn exact_output_feedback(expected: &str, actual: &str) -> String {
    if actual.trim().is_empty() {
        return "What happened: your code ran, but nothing was printed.\nWhy: the console only shows what print() sends to it, and no print() ran.\nHow to fix: add a print() statement that shows the expected result, then run the code again.\nExample: print(\"Your answer here\")".to_string();
    }
    if actual.to_lowercase() == expected.to_lowercase() && actual != expected {
        return "What happened: the words are right, but the capitalisation is different.\nWhy: Python output is case-sensitive, so Hello and hello are not the same.\nHow to fix: match the expected capital letters exactly in your print() text.".to_string();
    }
    let expected_lines: Vec<&str> = expected.lines().collect();
    let actual_lines: Vec<&str> = actual.lines().collect();
    if let Some((line, e, a)) = first_difference(expected, actual) {
        if a == "(no line)" {
            return format!(
                "What happened: your output stopped early after {} line{}; the expected output has {} lines.\nWhy: a print() for line {line} never ran, or a loop or branch stopped before it.\nWhere: line {line} should show \"{e}\" but the console shows nothing there.\nHow to fix: check that every expected line has its own print(), and that no condition or break skips the last ones.",
                actual_lines.len(),
                if actual_lines.len() == 1 { "" } else { "s" },
                expected_lines.len()
            );
        }
        if e == "(no line)" {
            return format!(
                "What happened: your output has extra line{} beyond the expected {}.\nWhy: something printed after the expected output should have ended, often a print() inside a loop that also runs for the final value.\nWhere: line {line} shows \"{a}\" but nothing is expected there.\nHow to fix: move that print() outside the loop, or stop the loop or branch so the extra line is never printed.",
                if actual_lines.len() == expected_lines.len() + 1 { "" } else { "s" },
                expected_lines.len()
            );
        }
        return format!(
            "What happened: your output differs at line {line}.\nWhy: Python prints exactly the text and order your statements produce, so one different word, space or order changes that line.\nWhere: line {line} should be \"{e}\" but the console shows \"{a}\".\nHow to fix: compare the two lines word by word - spelling, spaces, punctuation and capital letters - then check the print() that makes this line.",
        );
    }
    "What happened: your output is close, but it does not match exactly.\nWhy: Python compares the whole output text, including trailing spaces on a line.\nHow to fix: compare the expected and actual panels line by line, including spaces at the ends of lines.".to_string()
}

fn byte_offset_from_error(error: &str) -> Option<usize> {
    for marker in ["byte offset ", "offset "] {
        if let Some(index) = error.find(marker) {
            let digits: String = error[index + marker.len()..]
                .chars()
                .take_while(|c| c.is_ascii_digit())
                .collect();
            if let Ok(offset) = digits.parse::<usize>() {
                return Some(offset);
            }
        }
    }
    None
}

fn line_column_at(source: &str, offset: usize) -> (usize, usize) {
    let mut boundary = offset.min(source.len());
    while boundary > 0 && !source.is_char_boundary(boundary) {
        boundary -= 1;
    }
    let before = &source[..boundary];
    let line = before.matches('\n').count() + 1;
    let column = before
        .rsplit('\n')
        .next()
        .map(|text| text.chars().count() + 1)
        .unwrap_or(1);
    (line, column)
}

/// Extracts the first quoted value from an error message such as
/// `KeyError: 'name'` or `NameError: name 'Print' is not defined`.
fn error_quoted_value(error: &str) -> Option<String> {
    let chars: Vec<char> = error.chars().collect();
    let start = chars.iter().position(|c| *c == '\'' || *c == '"')?;
    let quote = chars[start];
    let rest = &chars[start + 1..];
    let end = rest.iter().position(|c| *c == quote)?;
    let value: String = rest[..end].iter().collect();
    if value.is_empty() {
        None
    } else {
        Some(value)
    }
}

fn quoted_repr(value: &str) -> String {
    if value.contains('"') && !value.contains('\'') {
        format!("'{value}'")
    } else {
        format!("\"{value}\"")
    }
}

fn line_containing(source: &str, needle: &str) -> Option<(usize, String)> {
    source
        .lines()
        .enumerate()
        .find(|(_, line)| line.contains(needle))
        .map(|(index, line)| (index + 1, line.trim().to_string()))
}

fn last_line_containing(source: &str, needle: &str) -> Option<(usize, String)> {
    source
        .lines()
        .enumerate()
        .filter(|(_, line)| line.contains(needle))
        .last()
        .map(|(index, line)| (index + 1, line.trim().to_string()))
}

fn identifier_before(text: &str, marker: char) -> Option<String> {
    let idx = text.find(marker)?;
    let before = text[..idx].trim_end();
    let ident: String = before
        .chars()
        .rev()
        .take_while(|c| c.is_alphanumeric() || *c == '_')
        .collect::<String>()
        .chars()
        .rev()
        .collect();
    if ident.is_empty() || ident.chars().next().map(|c| c.is_ascii_digit()).unwrap_or(false) {
        None
    } else {
        Some(ident)
    }
}

fn indent_width(line: &str) -> usize {
    let mut width = 0usize;
    for ch in line.chars() {
        match ch {
            ' ' => width += 1,
            '\t' => width += 4,
            _ => break,
        }
    }
    width
}

fn list_literal_len(source: &str, var: &str) -> Option<usize> {
    for line in source.lines() {
        let trimmed = line.trim();
        let prefix = format!("{var} =");
        if let Some(rest) = trimmed.strip_prefix(&prefix) {
            let rest = rest.trim();
            if !rest.starts_with('[') {
                continue;
            }
            let end = rest.rfind(']')?;
            let inner = &rest[1..end];
            if inner.trim().is_empty() {
                return Some(0);
            }
            let mut depth = 0i32;
            let mut commas = 0usize;
            let mut quote: Option<char> = None;
            let mut escaped = false;
            for ch in inner.chars() {
                if escaped {
                    escaped = false;
                    continue;
                }
                if ch == '\\' {
                    escaped = true;
                    continue;
                }
                if let Some(q) = quote {
                    if ch == q {
                        quote = None;
                    }
                    continue;
                }
                match ch {
                    '\'' | '"' => quote = Some(ch),
                    '[' | '{' | '(' => depth += 1,
                    ']' | '}' | ')' => depth -= 1,
                    ',' if depth == 0 => commas += 1,
                    _ => {}
                }
            }
            return Some(commas + 1);
        }
    }
    None
}

/// Finds a subscript read such as `values[2]`, preferring lines inside print().
fn subscript_info(source: &str) -> Option<(String, String, usize, String)> {
    for prefer_print in [true, false] {
        for (index, line) in source.lines().enumerate() {
            if prefer_print && !line.contains("print(") {
                continue;
            }
            let Some(open) = line.find('[') else {
                continue;
            };
            let Some(close_rel) = line[open..].find(']') else {
                continue;
            };
            let inside = line[open + 1..open + close_rel].trim();
            if inside.is_empty() || inside.contains(':') || inside.contains(',') || inside.contains('=') {
                continue;
            }
            if let Some(var) = identifier_before(line, '[') {
                return Some((var, inside.to_string(), index + 1, line.trim().to_string()));
            }
        }
    }
    None
}

/// Locates the while-loop update line for the tested variable, if present.
fn loop_update_info(source: &str) -> Option<(usize, String, String, bool)> {
    let lines: Vec<&str> = source.lines().collect();
    let while_idx = lines.iter().position(|line| {
        let trimmed = line.trim_start();
        trimmed.starts_with("while ") || trimmed.starts_with("while\t")
    })?;
    let while_line = lines[while_idx];
    let condition = while_line.trim_start().strip_prefix("while")?.trim();
    let var: String = condition
        .chars()
        .take_while(|c| c.is_alphanumeric() || *c == '_')
        .collect();
    if var.is_empty() {
        return None;
    }
    let while_indent = indent_width(while_line);
    for (index, line) in lines.iter().enumerate().skip(while_idx + 1) {
        let trimmed = line.trim();
        let is_update = trimmed.starts_with(&format!("{var} +="))
            || trimmed.starts_with(&format!("{var} -="))
            || trimmed.starts_with(&format!("{var} ="))
            || trimmed.starts_with(&format!("{var} *="))
            || trimmed.starts_with(&format!("{var} %="));
        if is_update {
            return Some((
                index + 1,
                trimmed.to_string(),
                while_line.trim().to_string(),
                indent_width(line) <= while_indent,
            ));
        }
    }
    None
}

fn range_call_args(line: &str) -> Option<Vec<String>> {
    let start = line.find("range(")? + 6;
    let rest = &line[start..];
    let end = rest.find(')')?;
    Some(
        rest[..end]
            .split(',')
            .map(|arg| arg.trim().to_string())
            .collect(),
    )
}

fn for_loop_var(source: &str) -> Option<String> {
    for line in source.lines() {
        if let Some(rest) = line.trim().strip_prefix("for ") {
            let var: String = rest
                .chars()
                .take_while(|c| c.is_alphanumeric() || *c == '_')
                .collect();
            if !var.is_empty() {
                return Some(var);
            }
        }
    }
    None
}

/// Turns a raw Python error into a beginner-readable explanation in four
/// parts: what happened, why, where, and how to fix it, with an example
/// built from the student's own code where possible. The raw error itself
/// is shown separately in the console, so it is not repeated here.
pub fn python_error_feedback(error: &str, source: &str) -> String {
    if error.trim().is_empty() {
        return String::new();
    }
    let lower = error.to_lowercase();
    let (headline, why, fix, example, hint): (String, String, String, String, Option<(usize, String)>) =
        if lower.contains("permissionerror") && source.contains("Print(") {
            (
                "This sandbox only allows the functions taught so far.".to_string(),
                "Python is case-sensitive, so Print with a capital P is a different name from the built-in print. The sandbox does not know a function called Print.".to_string(),
                "Use print with a lowercase p.".to_string(),
                "print(\"Hello\")".to_string(),
                line_containing(source, "Print("),
            )
        } else if lower.contains("toomuchoutput") || lower.contains("too much output") {
            let print_line = last_line_containing(source, "print(");
            let var = for_loop_var(source).or_else(|| {
                loop_update_info(source).and_then(|(_, _, _, _)| {
                    let while_line = line_containing(source, "while")?;
                    let condition = while_line.1.strip_prefix("while")?.trim();
                    let name: String = condition
                        .chars()
                        .take_while(|c| c.is_alphanumeric() || *c == '_')
                        .collect();
                    if name.is_empty() {
                        None
                    } else {
                        Some(name)
                    }
                })
            });
            let example = match &var {
                Some(name) => format!(
                    "total = 0\nfor {name} in range(1, 5):\n    total += {name}\nprint(total)  # outside the loop: runs once when the loop finishes"
                ),
                None => "total = 0\nfor value in range(1, 5):\n    total += value\nprint(total)  # outside the loop: runs once".to_string(),
            };
            (
                "The program printed too much output, so it was stopped.".to_string(),
                "A loop kept repeating and its print() ran on every pass, flooding the console with line after line. This is different from a program that runs too long silently: here the endless printing is the problem, so the run was stopped at the output limit.".to_string(),
                "Make the loop finish (update the tested value, or use break), or move the final print() outside the loop so it runs once. Check the indentation of the print() line.".to_string(),
                example,
                print_line,
            )
        } else if lower.contains("ran for too long") {
            let update = loop_update_info(source);
            let while_line = line_containing(source, "while");
            let (why, fix, example, hint) = match &update {
                Some((line_no, update_text, while_text, true)) => (
                    "The line that changes the loop condition sits outside the indented block, so it never runs while the loop repeats. The condition stays True on every pass, so the loop repeats forever.".to_string(),
                    "Indent the update line so it sits inside the block, at the same level as the other lines that run on every pass.".to_string(),
                    format!("{while_text}\n    ...\n    {update_text}  # indented: runs on every pass, so the condition can become False"),
                    Some((*line_no, update_text.clone())),
                ),
                Some((_, update_text, while_text, false)) => (
                    "The loop keeps repeating because its condition never becomes False: the tested value does not move toward the stopping condition on every pass. A continue can also skip the update and freeze the condition.".to_string(),
                    "Make sure the tested value moves toward False on every pass, and that no continue skips the update line.".to_string(),
                    format!("{while_text}\n    ...\n    {update_text}  # runs on every pass, including after continue"),
                    while_line.clone(),
                ),
                None => (
                    "Nothing inside the loop changes the value tested in the while condition, so the condition stays True forever.".to_string(),
                    "Add an update line inside the block that changes the tested value on every pass.".to_string(),
                    "count = 0\nwhile count < 3:\n    print(count)\n    count += 1  # update inside the block: the loop can finish".to_string(),
                    while_line.clone(),
                ),
            };
            (
                "The program did not finish, so it was stopped (timeout).".to_string(),
                why,
                fix,
                example,
                hint,
            )
        } else if lower.contains("unexpected string")
            || lower.contains("unterminated string")
            || lower.contains("eol while scanning")
            || lower.contains("string literal")
        {
            (
                "A quotation mark is missing.".to_string(),
                "Python reads text between a matching pair of quotes. When the closing quote is missing, Python keeps reading to the end of the line looking for it and then stops.".to_string(),
                "Close the text with the same quote character that opened it, before the closing parenthesis.".to_string(),
                "print(\"Python is readable\")".to_string(),
                None,
            )
        } else if lower.contains("expected an indented block") {
            (
                "The line after a colon is not indented.".to_string(),
                "In Python the indentation is what shows which lines belong to a block. A heading such as if or for must be followed by an indented block.".to_string(),
                "Add four spaces at the start of the line that belongs inside the block.".to_string(),
                "if True:\n    print(\"inside the block\")".to_string(),
                None,
            )
        } else if lower.contains("unexpected indent") {
            (
                "A line starts with more spaces than Python expects.".to_string(),
                "Extra indentation makes Python think the line starts a new block where none is allowed.".to_string(),
                "Remove the extra spaces, or move the line under the block it belongs to.".to_string(),
                "print(\"outside\")\nif True:\n    print(\"inside\")".to_string(),
                None,
            )
        } else if lower.contains("unindent does not match") {
            (
                "The indentation does not line up with any surrounding block.".to_string(),
                "Python matches each line to one block level by its number of spaces. This line matches no level that is currently open.".to_string(),
                "Use the same number of spaces as the block you are returning to, usually four spaces per level.".to_string(),
                "if True:\n    print(\"one\")\n    print(\"two\")".to_string(),
                None,
            )
        } else if lower.contains("was never closed")
            || lower.contains("unexpected eof")
            || lower.contains("expected ')'")
            || lower.contains("expected \")")
        {
            (
                "A bracket is missing.".to_string(),
                "Every opening parenthesis or bracket needs a matching closing one. Python reached the end of the code still waiting for the closer.".to_string(),
                "Count the opening and closing parentheses on the reported line and add the missing closer.".to_string(),
                "print(\"Hello\")".to_string(),
                None,
            )
        } else if lower.contains("nameerror") {
            let name = error_quoted_value(error).unwrap_or_else(|| "that name".to_string());
            if name == "Print" {
                (
                    "Python does not recognise the name 'Print'.".to_string(),
                    "print is a built-in function with a lowercase p. Python is case-sensitive, so Print is simply an unknown name.".to_string(),
                    "Use print with a lowercase p.".to_string(),
                    "print(\"Hello\")  # not Print(\"Hello\")".to_string(),
                    line_containing(source, "Print"),
                )
            } else {
                let repr = quoted_repr(&name);
                (
                    format!("Python does not recognise the name {repr}."),
                    "A name must be assigned before it is used, or be a built-in such as print. Text values also need quotes: a bare word is treated as a name, not as text.".to_string(),
                    format!("Check the spelling of {repr}. If it is your own variable, assign it before this line. If it is text you want to display, put it inside quotes."),
                    format!("print({repr})  # {name} as text, inside quotes"),
                    line_containing(source, &name),
                )
            }
        } else if lower.contains("keyerror") {
            let key_value = error_quoted_value(error);
            let key_repr = key_value
                .as_deref()
                .map(quoted_repr)
                .unwrap_or_else(|| "\"that key\"".to_string());
            let subscript_line = line_containing(source, &format!("[{key_repr}]"))
                .or_else(|| key_value.as_deref().and_then(|key| line_containing(source, key)));
            let var = subscript_line
                .as_ref()
                .and_then(|(_, line)| identifier_before(line, '['));
            let (fix, example) = match &var {
                Some(var) => {
                    let assignment = line_containing(source, &format!("{var} ="))
                        .map(|(_, line)| format!("{line}\n"))
                        .unwrap_or_default();
                    (
                        format!("Use {var}.get({key_repr}, \"not found\") when the key may be missing, or check `if {key_repr} in {var}` first. To see which keys exist, run print({var}.keys())."),
                        format!("{assignment}print({var}.get({key_repr}, \"not found\"))"),
                    )
                }
                None => (
                    format!("Use the_dictionary.get({key_repr}, \"not found\") when the key may be missing, or check `if {key_repr} in the_dictionary` first. To see which keys exist, print the dictionary."),
                    format!("data = {{\"name\": \"Asha\"}}\nprint(data.get({key_repr}, \"not found\"))"),
                ),
            };
            let fix = fix.replace("the_dictionary", "the dictionary");
            (
                format!("Python could not find the key {key_repr} in the dictionary."),
                "The dictionary has no entry stored under that key. Reading it with [key] asks Python for a value that was never stored, so Python stops with KeyError instead of inventing one.".to_string(),
                fix,
                example,
                subscript_line,
            )
        } else if lower.contains("indexerror") {
            if lower.contains("pop from empty") {
                let var = line_containing(source, ".pop(")
                    .and_then(|(_, line)| identifier_before(&line, '.'))
                    .unwrap_or_else(|| "the list".to_string());
                (
                    format!("Python tried to remove an item from the empty list {var}."),
                    format!("{var} has no items left to remove, so pop() has nothing to return."),
                    format!("Check `if {var}:` before calling pop(), or only pop as many times as the list has items."),
                    format!("if {var}:\n    print({var}.pop())"),
                    line_containing(source, ".pop("),
                )
            } else {
                let info = subscript_info(source);
                let (var, index_text, hint) = match &info {
                    Some((var, index, line_no, line)) => {
                        (var.clone(), index.clone(), Some((*line_no, line.clone())))
                    }
                    None => ("the list".to_string(), "that index".to_string(), None),
                };
                let len_opt = if var == "the list" {
                    None
                } else {
                    list_literal_len(source, &var)
                };
                let (why, fix, example) = match (len_opt, &var) {
                    (Some(len), var) if index_text.parse::<i64>().is_ok() => {
                        let last = (len as i64 - 1).max(0);
                        let assignment = line_containing(source, &format!("{var} ="))
                            .map(|(_, line)| format!("{line}\n"))
                            .unwrap_or_default();
                        (
                            format!("{var} has {len} item{}, so the valid indexes are 0 to {last}. Index {index_text} is outside that range, and negative indexes count back from the end.", if len == 1 { "" } else { "s" }),
                            format!("Use an index between 0 and {last} for this list, or check the index with len({var}) before reading."),
                            format!("{assignment}print({var}[{last}])  # the last valid index"),
                        )
                    }
                    (Some(len), var) => {
                        let assignment = line_containing(source, &format!("{var} ="))
                            .map(|(_, line)| format!("{line}\n"))
                            .unwrap_or_default();
                        (
                            format!("{var} has {len} item{}, so valid indexes run from 0 to {}. The index used here points outside that range.", if len == 1 { "" } else { "s" }, (len as i64 - 1).max(0)),
                            format!("Check the index against len({var}) before reading, for example `if {index_text} < len({var}):`."),
                            format!("{assignment}print({var}[len({var}) - 1])  # the last item, always in range"),
                        )
                    }
                    (None, var) if var != "the list" => (
                        format!("Valid indexes for {var} run from 0 to len({var}) - 1, and negative indexes count back from the end. The index used here is outside that range."),
                        format!("Check the index against len({var}) before reading, or use {var}[len({var}) - 1] for the last item."),
                        format!("print({var}[len({var}) - 1])  # the last item, always in range"),
                    ),
                    _ => (
                        "Valid indexes run from 0 to one less than the number of items. The index used here points outside the list.".to_string(),
                        "Check the list length with len() and keep the index between 0 and len(list) - 1.".to_string(),
                        "values = [10, 20]\nprint(values[0])  # first item; the last is values[len(values) - 1]".to_string(),
                    ),
                };
                (
                    "The index is outside the list.".to_string(),
                    why,
                    fix,
                    example,
                    hint,
                )
            }
        } else if lower.contains("valueerror") && lower.contains("range() arg 3 must not be zero") {
            let range_line = line_containing(source, "range(");
            let args = range_line
                .as_ref()
                .and_then(|(_, line)| range_call_args(line));
            let fixed_call = match &args {
                Some(args) if args.len() >= 2 => format!("range({}, {}, 1)", args[0], args[1]),
                _ => "range(1, 5, 1)".to_string(),
            };
            (
                "range() was given a step of 0.".to_string(),
                "The third argument of range() is the step: the sequence starts at the first value and adds the step on every pass. A step of 0 would produce the same value forever, so Python refuses it.".to_string(),
                format!("Use a non-zero step instead, such as {fixed_call}. Step 1 counts up by ones; step -1 counts down."),
                format!("for value in {fixed_call}:\n    print(value)"),
                range_line,
            )
        } else if lower.contains("valueerror") && lower.contains("slice step cannot be zero") {
            (
                "A slice step of 0 is not allowed.".to_string(),
                "In a slice such as values[start:stop:step], the step says how far to move after each item. A step of 0 would never move anywhere.".to_string(),
                "Use step 1, or leave the last part out: values[start:stop].".to_string(),
                "values = [10, 20, 30]\nprint(values[0:3:1])".to_string(),
                line_containing(source, "::"),
            )
        } else if lower.contains("valueerror")
            && (lower.contains("invalid literal for int") || lower.contains("could not convert string to float"))
        {
            let value = error_quoted_value(error);
            let value_repr = value
                .as_deref()
                .map(quoted_repr)
                .unwrap_or_else(|| "\"that text\"".to_string());
            (
                format!("Python could not turn {value_repr} into a number."),
                "int() and float() can only convert text that holds a number: digits, an optional sign, and (for float) one decimal point. Letters or symbols in the text stop the conversion.".to_string(),
                "Check that the text really holds a number before converting. For whole numbers, value.isdigit() tests this safely.".to_string(),
                "value = \"42\"\nprint(int(value))  # digits only: converts cleanly".to_string(),
                line_containing(source, "int(").or_else(|| line_containing(source, "float(")),
            )
        } else if lower.contains("valueerror") && lower.contains("not in list") {
            let value = error_quoted_value(error);
            let value_repr = value
                .as_deref()
                .map(quoted_repr)
                .unwrap_or_else(|| "\"that value\"".to_string());
            let remove_line = line_containing(source, ".remove(");
            let var = remove_line
                .as_ref()
                .and_then(|(_, line)| identifier_before(line, '.'))
                .unwrap_or_else(|| "the list".to_string());
            (
                format!("The list does not contain {value_repr} to remove."),
                format!("remove() deletes the first item that equals the given value and raises ValueError when no item matches, because there is nothing to delete."),
                format!("Check first with `if {value_repr} in {var}:`, and only then call {var}.remove({value_repr})."),
                format!("if {value_repr} in {var}:\n    {var}.remove({value_repr})"),
                remove_line,
            )
        } else if lower.contains("valueerror") {
            (
                "Python was given a value it cannot use that way.".to_string(),
                "The value itself may be fine for other operations, but this operation needs a different kind of value, or a value inside a valid range.".to_string(),
                "Check the value on the reported line: what kind of value is it, and is it inside the range this operation allows?".to_string(),
                "value = \"42\"\nprint(int(value))  # a number held as text, converted safely".to_string(),
                None,
            )
        } else if lower.contains("typeerror") && lower.contains("does not support item assignment") {
            (
                "Strings cannot be changed one character at a time.".to_string(),
                "Text in Python is fixed once created: name[0] = \"a\" tries to rewrite a character inside the existing string, which Python does not allow.".to_string(),
                "Build a new string instead, for example by joining the replacement character with name[1:], then assign it back to the same name.".to_string(),
                "name = \"Asha\"\nname = \"a\" + name[1:]\nprint(name)  # asha".to_string(),
                line_containing(source, "] ="),
            )
        } else if lower.contains("typeerror") {
            (
                "The values and the operation do not match.".to_string(),
                "Each operation needs particular kinds of values: numbers for arithmetic, text for joining, and so on. This operation received a value of the wrong kind.".to_string(),
                "Check whether you are mixing text and numbers, and convert with str() or int() when needed.".to_string(),
                "score = 82\nprint(\"Score: \" + str(score))".to_string(),
                None,
            )
        } else if lower.contains("zerodivisionerror") {
            (
                "A calculation tried to divide by zero.".to_string(),
                "Division by zero has no meaningful answer, so Python stops instead of guessing one.".to_string(),
                "Check the value used as the divisor before dividing, and guard it if it can be zero.".to_string(),
                "total = 10\ncount = 2\nprint(total / count)".to_string(),
                None,
            )
        } else if lower.contains("syntaxerror") || lower.contains("indentationerror") {
            (
                "Python could not understand the structure of the code.".to_string(),
                "The parser reads punctuation and indentation before any line runs. Something on the reported line breaks that structure, so no line runs at all.".to_string(),
                "Check the punctuation on the reported line: quotes, parentheses, and the colon at the end of if, for, and def lines.".to_string(),
                "if score >= 50:\n    print(\"Pass\")".to_string(),
                None,
            )
        } else {
            (
                "Python stopped with an error.".to_string(),
                "Something on the reported line does not match what that operation allows.".to_string(),
                "Read the line named under Where, check spelling and the values it uses, fix one thing, and run again.".to_string(),
                "print(\"Hello\")".to_string(),
                None,
            )
        };

    let mut where_info: Option<(usize, String, Option<usize>)> =
        hint.map(|(line, text)| (line, text, None));
    if let Some(offset) = byte_offset_from_error(error) {
        // An EOF error points past the last character. Trim trailing
        // whitespace first so the location lands on the last real line
        // instead of an empty line after the code.
        let effective = source.trim_end();
        let clamped = offset.min(effective.len());
        let (mut line, column) = line_column_at(effective, clamped);
        let mut text = effective.lines().nth(line.saturating_sub(1)).unwrap_or("").to_string();
        let mut where_column = Some(column);
        if text.trim().is_empty() {
            if let Some((last_line, last_text)) = effective
                .lines()
                .enumerate()
                .filter(|(_, candidate)| !candidate.trim().is_empty())
                .last()
                .map(|(index, candidate)| (index + 1, candidate.to_string()))
            {
                line = last_line;
                text = last_text;
                where_column = None;
            }
        }
        where_info = Some((line, text, where_column));
    }

    let mut message = format!("What happened: {headline}\nWhy: {why}");
    if let Some((line, text, column)) = where_info {
        message.push_str(&format!(
            "\nWhere: line {line}{}\n  {text}",
            column
                .map(|value| format!(", column {value}"))
                .unwrap_or_default()
        ));
        if let Some(value) = column {
            message.push_str(&format!("\n  {}{}", " ".repeat(value.saturating_sub(1)), "^"));
        }
    }
    message.push_str(&format!(
        "\nHow to fix: {fix}\nExample:\n  {}",
        example.replace('\n', "\n  ")
    ));
    message
}

fn contains_word(text: &str, word: &str) -> bool {
    // word-boundary substring search (text assumed lowercased by caller where needed)
    let text_l = text.to_lowercase();
    let word_l = word.to_lowercase();
    let bytes: Vec<char> = text_l.chars().collect();
    let wchars: Vec<char> = word_l.chars().collect();
    if wchars.is_empty() || wchars.len() > bytes.len() {
        return false;
    }
    let is_word = |c: char| c.is_alphanumeric() || c == '_';
    for start in 0..=(bytes.len() - wchars.len()) {
        if bytes[start..start + wchars.len()] == wchars[..] {
            let before_ok = start == 0 || !is_word(bytes[start - 1]);
            let after_idx = start + wchars.len();
            let after_ok = after_idx >= bytes.len() || !is_word(bytes[after_idx]);
            if before_ok && after_ok {
                return true;
            }
        }
    }
    false
}

fn has_any_word(text: &str, words: &[&str]) -> bool {
    words.iter().any(|w| contains_word(text, w))
}

fn has_all_substring(text: &str, words: &[&str]) -> bool {
    words.iter().all(|w| text.contains(w))
}

/// Returns Some(Ok(true)) pass, Some(Ok(false)) fail-default, Some(Err(msg)) fail-custom.
fn custom_text_validator(
    _lesson_sort: u32,
    step: &GuidedStep,
    normalized: &str,
    original: &str,
) -> Option<Result<bool, String>> {
    let len = normalized.chars().count();
    // Step ids are unique per activity kind across the curriculum, so the
    // validator stays attached to its activity even when lessons are merged.
    let result: Result<bool, String> = match step.id {
        "guided-alarm" => {
            let newline_count = original.matches('\n').count();
            let numbered = regex_search("(?:^|\\s)(?:1[.)]|2[.)]|3[.)])", "", original);
            let complete = has_all_substring(normalized, &["time", "save", "compare", "alert", "dismiss"]);
            if newline_count < 2 && !numbered {
                Err("Break the plan into at least three ordered steps so another person could follow it.".to_string())
            } else if !complete {
                Err("Your algorithm is missing one of the essential actions: choosing a time, saving it, comparing times, alerting the user, or stopping after dismissal.".to_string())
            } else {
                Ok(true)
            }
        }
        "independent-task" => {
            let steps = original.matches('\n').count() + 1;
            let vague = has_any_word(normalized, &["do it", "stuff", "things", "properly", "appropriately", "etc", "etc."]);
            if steps < 5 {
                Err("Write at least five separate steps so the plan is genuinely ordered.".to_string())
            } else if vague {
                Err("Replace vague words such as 'stuff' or 'properly' with an observable action or condition.".to_string())
            } else if len < 60 {
                Err("Add more detail: each step should say what to do and, where needed, what to check.".to_string())
            } else {
                Ok(true)
            }
        }
        "guided-scenario" => {
            let has_input = has_any_word(normalized, &["spreadsheet", "data", "record", "records", "attendance", "marks", "file", "register"]);
            let has_process = has_any_word(normalized, &["calculate", "compute", "average", "percentage", "compare", "filter", "clean", "sort", "total", "percent"]);
            let has_output = has_any_word(normalized, &["report", "list", "show", "display", "print", "warning", "output", "highlight", "name", "names"]);
            let has_reason = has_any_word(normalized, &["every week", "weekly", "repeat", "regular", "routine", "by hand", "manually", "time-consuming", "time consuming"])
                || normalized.split(|c: char| !(c.is_alphanumeric() || c == '_')).any(|w| w.starts_with("automat"));
            if !has_input || !has_process || !has_output {
                Err("Name all three parts explicitly: what data comes in, what Python does with it, and what result comes out.".to_string())
            } else if !has_reason {
                Err("Add why this suits automation: the same check happens again and again, on a regular schedule, instead of being repeated by hand.".to_string())
            } else if len < 70 {
                Err("Add a little more detail so each part of the scenario is clear.".to_string())
            } else {
                Ok(true)
            }
        }
        "independent-idea" => {
            let has_input = has_any_word(normalized, &["input", "read", "receive", "collect", "enter", "file", "form", "data", "list", "number", "name", "records", "spreadsheet"]);
            let has_process = has_any_word(normalized, &["sort", "calculate", "check", "compare", "clean", "analyse", "analyze", "summarise", "summarize", "filter", "rename", "generate", "count", "average", "total"]);
            let has_output = has_any_word(normalized, &["output", "show", "display", "report", "print", "save", "file", "chart", "message", "result", "list", "warning"]);
            if !has_input || !has_process || !has_output {
                Err("Make the input, processing, and output explicit. What goes in, what does Python do with it, and what comes out?".to_string())
            } else if len < 50 {
                Err("Add a little more detail so the problem and the result are clear.".to_string())
            } else {
                Ok(true)
            }
        }
        "guided" => {
            let has_browser = has_any_word(normalized, &["javascript", "browser", "client-side", "html", "css"]);
            let has_server = has_any_word(normalized, &["server", "backend", "python", "java", "node", "database", "stored", "save", "record", "records", "account", "accounts"]);
            let has_reason = has_any_word(normalized, &["instant", "immediate", "responsive", "react", "click", "interaction", "animation", "animations", "storage", "store", "saved", "rules", "secure", "ecosystem", "readable"]);
            if !has_browser {
                Err("Name the browser-side technology for instant reactions. Interactive browser work is normally handled by JavaScript or related browser technology.".to_string())
            } else if !has_server {
                Err("Also name the server side that saves sign-ups, such as a Python or Java backend with a database.".to_string())
            } else if !has_reason {
                Err("Give a reason for each part, such as instant browser response on one side and reliable stored records on the other.".to_string())
            } else if len < 80 {
                Err("Add a little more detail so both choices and both reasons are clear.".to_string())
            } else {
                Ok(true)
            }
        }
        "independent-language" => {
            let mentions_language = has_any_word(normalized, &["python", "javascript", "java", "c"]);
            let reason_groups = [
                has_any_word(normalized, &["pandas", "numpy", "matplotlib", "library", "libraries", "ecosystem", "package", "packages", "charts", "chart", "csv", "data"]),
                has_any_word(normalized, &["readable", "easy", "simple", "clear", "beginner", "maintain", "productive", "quick to develop", "fast to develop", "development speed", "syntax"]),
                has_any_word(normalized, &["browser", "web", "server", "platform", "runs in", "runs on", "run in", "run on", "deployment", "cross-platform"]),
                has_any_word(normalized, &["performance", "fast", "speed", "control", "low-level", "low level", "small runtime", "efficient", "memory"]),
                has_any_word(normalized, &["tooling", "community", "documentation", "support", "popular", "mature", "debug"]),
            ]
            .into_iter()
            .filter(|matched| *matched)
            .count();
            let reason_link = has_any_word(normalized, &["because", "since", "due to", "reason", "advantage", "benefit", "helps", "allows", "makes"]);
            let tradeoff = has_any_word(normalized, &["trade-off", "tradeoff", "trade off", "slower", "memory", "boilerplate", "complexity", "limitation", "downside", "however", "but", "though", "harder", "less suitable", "more work", "overhead", "cost", "not as"]);
            if !mentions_language {
                Err("Name one language clearly: Python, C, JavaScript, or Java. There is no single forced answer, but your choice must be explicit.".to_string())
            } else if reason_groups == 0 && !reason_link {
                Err("Explain why: connect your choice to the task with at least one reason (libraries, readability, platform fit, performance, or tooling).".to_string())
            } else if reason_groups + usize::from(reason_link) < 2 {
                Err("Give at least two different kinds of reason, such as available libraries, readability, platform fit, performance, or tooling. One reason is not enough.".to_string())
            } else if !tradeoff {
                Err("Name one honest trade-off or cost of your choice, such as speed, memory, extra boilerplate, or harder deployment.".to_string())
            } else if len < 70 {
                Err("Develop the answer a little further so the reasons and trade-off are clear.".to_string())
            } else {
                Ok(true)
            }
        }
        "independent-fix" => {
            let directory = has_any_word(normalized, &["folder", "directory", "desktop", "cd", "working directory", "path"]);
            let name = normalized.contains("file name")
                || normalized.contains("filename")
                || normalized.contains("hello.py")
                || normalized.contains("spelling")
                || normalized.contains("extension")
                || normalized.contains(".py");
            let interpreter = has_any_word(normalized, &["python", "py", "installed", "version", "path"]);
            if !directory || !name || !interpreter {
                Err("Cover three checks: the terminal's current folder, the exact file name, and whether the Python command itself works.".to_string())
            } else if len < 50 {
                Err("Explain what to check and what a correct result would look like.".to_string())
            } else {
                Ok(true)
            }
        }
        "independent-checklist" => {
            let python = contains_word(normalized, "python");
            let vscode = normalized.contains("vs code")
                || normalized.contains("vscode")
                || normalized.contains("visual studio code");
            let interpreter = normalized.contains("interpreter") || normalized.contains("select interpreter");
            let run = contains_word(normalized, "run")
                || normalized.contains("terminal")
                || normalized.contains("py ")
                || normalized.contains("python ")
                || normalized.contains("python3 ");
            let ordered = (normalized.contains("1.") || normalized.contains("1)"))
                && (normalized.contains("4.") || normalized.contains("4)"));
            if !python || !vscode || !interpreter || !run {
                Err("Include all four stages: install Python, install VS Code, select the interpreter, and run a file.".to_string())
            } else if !ordered {
                Err("Number the steps from 1 to 4 so the order is explicit.".to_string())
            } else {
                Ok(true)
            }
        }
        "independent-explain" => {
            let block = has_any_word(normalized, &["block", "group", "suite", "belong", "inside", "body", "part of"]);
            let space = has_any_word(normalized, &["indent", "indentation", "spaces", "whitespace", "tab"]);
            let problem = has_any_word(normalized, &["error", "fail", "invalid", "inconsistent", "wrong", "crash", "stop"]);
            if !block || !space {
                Err("Explain that indentation shows which lines belong together in a block. Mention spaces or whitespace explicitly.".to_string())
            } else if !problem {
                Err("Add what goes wrong when indentation is inconsistent, such as an IndentationError.".to_string())
            } else if len < 60 {
                Err("Develop the explanation into at least two complete sentences.".to_string())
            } else {
                Ok(true)
            }
        }
        "m3-explain-return" => {
            let mentions_print = contains_word(normalized, "print");
            let mentions_return = contains_word(normalized, "return");
            let mentions_none = contains_word(normalized, "none");
            if !mentions_print || !mentions_return || !mentions_none {
                Err("Name all three parts: what print does with the value, what the caller gets instead, and how return fixes it.".to_string())
            } else if len < 40 {
                Err("Write one or two complete sentences explaining the cause and the fix.".to_string())
            } else {
                Ok(true)
            }
        }
        "m3-explain-default" => {
            let mentions_default = contains_word(normalized, "default");
            let mentions_keyword =
                contains_word(normalized, "keyword") || contains_word(normalized, "named");
            let mentions_omitted = has_any_word(
                normalized,
                &["omit", "omitted", "missing", "only", "not supplied", "not provided", "single"],
            );
            if !mentions_default || !mentions_keyword || !mentions_omitted {
                Err("Cover three ideas: the argument is omitted so the default applies, a keyword argument labels a value by name, and one situation where that helps.".to_string())
            } else if len < 50 {
                Err("Write two or three complete sentences with an example call.".to_string())
            } else {
                Ok(true)
            }
        }
        "m3-explain-collections" => {
            let mentions_key = contains_word(normalized, "key");
            let mentions_lookup = has_any_word(
                normalized,
                &["lookup", "look", "name", "label", "unique", "index", "position"],
            );
            let mentions_error =
                normalized.contains("keyerror") || contains_word(normalized, "error");
            if !mentions_key || !mentions_lookup || !mentions_error {
                Err("Cover three ideas: a dictionary is reached by key (a label), that key enables direct lookup, and a missing key raises KeyError.".to_string())
            } else if len < 50 {
                Err("Write two or three complete sentences with an example.".to_string())
            } else {
                Ok(true)
            }
        }
        "m3-explain-accumulator" => {
            let start = has_any_word(normalized, &["0", "zero", "identity", "start", "starts"]);
            let after = has_any_word(normalized, &["after", "end", "final", "finish", "finished"]);
            let partial = has_any_word(
                normalized,
                &["partial", "incomplete", "premature", "wrong", "small", "changes", "changing"],
            );
            if !start || !after || !partial {
                Err("Cover three ideas: 0 is the starting value for a sum, the average needs the finished total and length, and a partial total would give a changing, too-small average.".to_string())
            } else if len < 50 {
                Err("Write two or three complete sentences.".to_string())
            } else {
                Ok(true)
            }
        }
        "m3-explain-strings" => {
            let strip = normalized.contains("strip");
            let space = has_any_word(normalized, &["space", "spaces", "whitespace", "blank", "empty"]);
            let immutable = normalized.contains("immutable")
                || normalized.contains("cannot be changed")
                || normalized.contains("can't be changed")
                || normalized.contains("new string");
            if !strip || !space || !immutable {
                Err("Cover three ideas: strip removes the outer whitespace, split then yields only real words, and immutable means operations build new strings.".to_string())
            } else if len < 50 {
                Err("Write two or three complete sentences.".to_string())
            } else {
                Ok(true)
            }
        }
        "m3-explain-nested" => {
            let missing = has_any_word(normalized, &["missing", "absent", "not", "never", "exist", "exists"]);
            let error = normalized.contains("keyerror") || (contains_word(normalized, "key") && contains_word(normalized, "error"));
            let safe = has_any_word(normalized, &["get", "in", "default", "check", "guard"]);
            if !missing || !error || !safe {
                Err("Cover three ideas: the key may be missing, [] raises KeyError, and get or in supplies a safe alternative.".to_string())
            } else if len < 40 {
                Err("Write two or three complete sentences.".to_string())
            } else {
                Ok(true)
            }
        }
        "m3-explain-debug" => {
            let read_error = has_any_word(normalized, &["traceback", "keyerror", "error", "last", "line"]);
            let inspect = has_any_word(normalized, &["print", "inspect", "check", "keys", "len", "type"]);
            let change = has_any_word(normalized, &["reproduce", "isolate", "hypothes", "rerun", "change", "one"]);
            if !read_error || !inspect || !change {
                Err("Cover three moves: read the traceback, inspect the actual values or keys, and change one thing before rerunning.".to_string())
            } else if len < 40 {
                Err("Write two or three complete sentences.".to_string())
            } else {
                Ok(true)
            }
        }
        _ => return None,
    };
    Some(result)
}

fn require_meaningful_comments(source: &str, minimum: usize) -> Option<(bool, String)> {
    if meaningful_comment_count(source) >= minimum {
        return None;
    }
    let feedback = if minimum == 1 {
        "Write at least one meaningful comment in your own words: a short phrase that explains why this part of the program exists. A comment that only repeats the code, or a single word, does not count.".to_string()
    } else {
        format!("Write at least {minimum} meaningful comments in your own words. Each comment should explain the purpose of a section in a short phrase, not simply repeat what the print statement says.")
    };
    Some((false, feedback))
}

fn with_correct_prefix(message: &str) -> String {
    let trimmed = message.trim();
    if trimmed.is_empty() {
        return "Correct.".to_string();
    }
    if trimmed.to_lowercase().starts_with("correct") {
        trimmed.to_string()
    } else {
        format!("Correct. {trimmed}")
    }
}

pub fn validate_guided_choice(step: &GuidedStep, answer: &str) -> (bool, String) {
    if answer == step.correct {
        return (true, with_correct_prefix(step.explanation));
    }
    if let Some(option) = step.options.iter().find(|o| o.value == answer) {
        if !option.feedback.is_empty() {
            return (false, option.feedback.to_string());
        }
    }
    if !step.wrong_feedback.is_empty() {
        return (false, step.wrong_feedback.to_string());
    }
    (
        false,
        "That choice does not fit this situation. Review the explanation and compare each option with the rule being tested.".to_string(),
    )
}

pub fn validate_guided_text(lesson_sort: u32, step: &GuidedStep, answer: &str) -> (bool, String) {
    let normalized = normalize_guided_answer(answer);
    if normalized.is_empty() {
        let feedback = if step.empty_feedback.is_empty() {
            "Write an answer before checking it."
        } else {
            step.empty_feedback
        };
        return (false, feedback.to_string());
    }
    if step.custom_validator {
        if let Some(outcome) = custom_text_validator(lesson_sort, step, &normalized, answer) {
            return match outcome {
                Ok(true) => (true, with_correct_prefix(step.explanation)),
                Ok(false) => {
                    let feedback = if step.wrong_feedback.is_empty() {
                        "That answer does not include the idea this task is checking. Re-read the prompt and try again."
                    } else {
                        step.wrong_feedback
                    };
                    (false, feedback.to_string())
                }
                Err(feedback) => (false, feedback),
            };
        }
    }
    let accepted: Vec<String> = step.accepted.iter().map(|a| normalize_guided_answer(a)).collect();
    if accepted.iter().any(|a| a == &normalized) {
        return (true, with_correct_prefix(step.explanation));
    }
    let feedback = if step.wrong_feedback.is_empty() {
        "That answer does not match yet. Compare it with the wording used in the lesson, then try again."
    } else {
        step.wrong_feedback
    };
    (false, feedback.to_string())
}

fn m3_source_rule_is_covered_by_behavior(step_id: &str, pattern: &str) -> bool {
    matches!(
        (step_id, pattern),
        ("debug-return", r"\breturn\s+a\s*\+\s*b")
            | ("guided-average", r"\btotal\s*\+=")
            | ("passing-count", r"\bpassed\s*\+=")
            | ("initials", r"\binitials\s*\+=")
            | ("robust-average", r"\btotal\s*\+=")
    )
}

fn m3_behavior_step_is_configured(lesson_sort: u32, step_id: &str) -> bool {
    matches!(
        (lesson_sort, step_id),
        (1, "guided-function" | "debug-return" | "independent-function" | "safe-divide")
            | (2, "guided-default" | "debug-comma" | "independent-default" | "clamp")
            | (3, "guided-list" | "debug-key" | "independent-list" | "student-dict")
            | (4, "guided-average" | "debug-keyerror" | "independent-count" | "passing-count")
            | (5, "guided-username" | "debug-unpack" | "independent-words" | "initials")
            | (6, "guided-profile" | "debug-nested-index" | "independent-students" | "update-nested")
            | (7, "debug-average" | "debug-two-bugs" | "fix-count" | "robust-average")
            | (8, "guided-task-a" | "debug-return-place" | "independent-task-b")
    )
}

fn has_accumulator_update(source: &str) -> bool {
    regex_search(r"\b\w+\s*\+=", "", source)
        || regex_search(r"\b\w+\s*=\s*\w+\s*\+\s*\w+", "", source)
}

pub fn validate_guided_code(
    lesson_sort: u32,
    step: &GuidedStep,
    source: &str,
    run: &RunResult,
) -> (bool, String) {
    if !run.error.is_empty() {
        return (false, python_error_feedback(&run.error, source));
    }
    if step.custom_check {
        let custom_minimum = match (lesson_sort, step.id) {
            (9, "guided") => Some(1),
            (9, "independent") => Some(2),
            _ => None,
        };
        if let Some(minimum) = custom_minimum {
            if let Some((passed, feedback)) = require_meaningful_comments(source, minimum) {
                return (passed, feedback);
            }
        }
    }
    let Some(check) = &step.check else {
        return (false, "This activity has no checker.".to_string());
    };
    if m3_behavior_step_is_configured(lesson_sort, step.id) {
        let source_requires: Vec<SourceRule> = check
            .source_requires
            .iter()
            .copied()
            .filter(|rule| !m3_source_rule_is_covered_by_behavior(step.id, rule.pattern))
            .collect();
        let checked = validate_code_check_with_source_rules(
            check,
            step.explanation,
            source,
            run,
            &source_requires,
        );
        if !checked.0 {
            return checked;
        }
        if matches!(
            step.id,
            "guided-average" | "passing-count" | "initials" | "robust-average"
        ) && !has_accumulator_update(source)
        {
            return (
                false,
                "Use a loop accumulator to build the result from the input values.".to_string(),
            );
        }
        return checked;
    }
    validate_code_check(check, step.explanation, source, run)
}

#[cfg(feature = "ssr")]
pub fn validate_authored_code(
    activity: &learn_v2::AuthoredCodeSpec,
    source: &str,
    run: &RunResult,
) -> (bool, String) {
    validate_authored_code_with_test_runs(activity, source, run, &[])
}

/// Creates the server-only changed-input programs required by authored
/// behavior activities. Only one direct literal assignment for each named
/// variable is rewritten; all other learner code is preserved.
#[cfg(feature = "ssr")]
pub fn authored_code_test_sources(
    activity: &learn_v2::AuthoredCodeSpec,
    source: &str,
) -> Result<Vec<String>, String> {
    let (variable, threshold) = match activity.output_rule {
        AuthoredOutputRule::ComparisonBoundary {
            variable,
            threshold,
        }
        | AuthoredOutputRule::DecisionBoundary {
            variable,
            threshold,
            ..
        } => (variable, threshold),
        AuthoredOutputRule::InputCases { cases } => {
            if cases.is_empty() {
                return Err("This activity has no behavioral test cases.".to_string());
            }
            let mut sources = Vec::with_capacity(cases.len());
            for case in cases {
                if case.inputs.is_empty() {
                    return Err(
                        "Each behavioral test needs at least one changed input.".to_string()
                    );
                }
                let mut test_source = source.to_string();
                for (index, input) in case.inputs.iter().enumerate() {
                    if case.inputs[..index]
                        .iter()
                        .any(|previous| previous.variable == input.variable)
                    {
                        return Err(format!(
                            "The test input {} is listed more than once.",
                            input.variable
                        ));
                    }
                    test_source = replace_authored_integer_assignment(
                        &test_source,
                        input.variable,
                        input.value,
                    )
                    .ok_or_else(|| {
                        format!(
                            "Set {} to one whole-number value so the checker can test different inputs.",
                            input.variable
                        )
                    })?;
                }
                sources.push(test_source);
            }
            return Ok(sources);
        }
        AuthoredOutputRule::TypedInputCases { cases } => {
            if cases.is_empty() {
                return Err("This activity has no behavioral test cases.".to_string());
            }
            let mut sources = Vec::with_capacity(cases.len());
            for case in cases {
                if case.inputs.is_empty() {
                    return Err(
                        "Each behavioral test needs at least one changed input.".to_string()
                    );
                }
                let mut test_source = source.to_string();
                for (index, input) in case.inputs.iter().enumerate() {
                    if case.inputs[..index]
                        .iter()
                        .any(|previous| previous.variable == input.variable)
                    {
                        return Err(format!(
                            "The test input {} is listed more than once.",
                            input.variable
                        ));
                    }
                    let literal = authored_input_python_literal(input.value);
                    test_source = replace_authored_typed_assignment(
                        &test_source,
                        input.variable,
                        &literal,
                        input.value,
                    )
                    .ok_or_else(|| {
                        format!(
                            "Set {} to one direct literal value so the checker can test different inputs.",
                            input.variable
                        )
                    })?;
                }
                sources.push(test_source);
            }
            return Ok(sources);
        }
        _ => return Ok(Vec::new()),
    };
    let values = [
        threshold.saturating_sub(1),
        threshold,
        threshold.saturating_add(1),
    ];
    values
        .into_iter()
        .map(|value| {
            replace_authored_integer_assignment(source, variable, value).ok_or_else(|| {
                format!(
                    "Set {variable} to one whole-number value so the checker can test the values around {threshold}."
                )
            })
        })
        .collect()
}

/// Validates an authored activity against its original run and any
/// server-executed changed-value cases.
#[cfg(feature = "ssr")]
pub fn validate_authored_code_with_test_runs(
    activity: &learn_v2::AuthoredCodeSpec,
    source: &str,
    run: &RunResult,
    test_runs: &[RunResult],
) -> (bool, String) {
    if !run.ok || !run.error.is_empty() {
        return (false, python_error_feedback(&run.error, source));
    }
    let (passed, feedback) =
        validate_code_check(&activity.check, activity.explanation, source, run);
    if !passed {
        return (false, feedback);
    }
    match activity.output_rule {
        AuthoredOutputRule::CheckDefinition => (true, feedback),
        AuthoredOutputRule::IncrementCurrent { variable, amount } => {
            let starting_value = source.lines().find_map(|line| {
                let (name, value) = line.trim().split_once('=')?;
                (name.trim() == variable)
                    .then(|| value.trim().parse::<i64>().ok())
                    .flatten()
            });
            let Some(starting_value) = starting_value else {
                return (
                    false,
                    format!("Start by assigning a whole number to {variable}."),
                );
            };
            let expected = starting_value.saturating_add(amount).to_string();
            let actual = normalize_guided_output(&run.stdout);
            if actual == expected {
                (true, feedback)
            } else {
                (false, format!("The output should be the starting value plus {amount}. Update and display {variable}, then compare the console."))
            }
        }
        AuthoredOutputRule::NonEmptyOutput => {
            if normalize_guided_output(&run.stdout).trim().is_empty() {
                (
                    false,
                    "Your code ran, but the console is empty. Use print() to display your own message.".to_string(),
                )
            } else {
                (true, feedback)
            }
        }
        AuthoredOutputRule::ComparisonBoundary {
            variable,
            threshold,
        } => {
            let Some(starting_value) = authored_integer_assignment(source, variable) else {
                return (
                    false,
                    format!("Set {variable} to one whole-number value so the checker can test the values around {threshold}."),
                );
            };
            let expected = if starting_value >= threshold {
                "True"
            } else {
                "False"
            };
            if normalize_guided_output(&run.stdout) != expected {
                return (
                    false,
                    format!("With {variable} set to {starting_value}, the comparison should print {expected}. Use the current value in your comparison."),
                );
            }
            validate_authored_boundary_runs(
                activity.output_rule,
                variable,
                threshold,
                test_runs,
                feedback,
            )
        }
        AuthoredOutputRule::DecisionBoundary {
            variable,
            threshold,
            ..
        } => {
            let Some(starting_value) = authored_integer_assignment(source, variable) else {
                return (
                    false,
                    format!("Set {variable} to one whole-number value so the checker can test the values around {threshold}."),
                );
            };
            let expected = expected_authored_boundary_output(activity.output_rule, starting_value);
            if normalize_guided_output(&run.stdout) != expected {
                return (
                    false,
                    format!("With {variable} set to {starting_value}, this decision should print {expected}. Check which branch runs at the boundary."),
                );
            }
            validate_authored_boundary_runs(
                activity.output_rule,
                variable,
                threshold,
                test_runs,
                feedback,
            )
        }
        AuthoredOutputRule::InputCases { cases } => {
            validate_authored_input_cases(cases, test_runs, feedback)
        }
        AuthoredOutputRule::TypedInputCases { cases } => {
            validate_authored_typed_input_cases(cases, test_runs, feedback)
        }
    }
}

fn validate_authored_input_cases(
    cases: &[learn_v2::AuthoredTestCase],
    test_runs: &[RunResult],
    success_feedback: String,
) -> (bool, String) {
    let expected: Vec<(String, &str)> = cases
        .iter()
        .map(|case| {
            let inputs = case
                .inputs
                .iter()
                .map(|input| format!("{} = {}", input.variable, input.value))
                .collect::<Vec<_>>()
                .join(", ");
            (inputs, case.expected_output)
        })
        .collect();
    validate_authored_case_outputs(&expected, test_runs, success_feedback)
}

fn validate_authored_typed_input_cases(
    cases: &[learn_v2::AuthoredTypedTestCase],
    test_runs: &[RunResult],
    success_feedback: String,
) -> (bool, String) {
    let expected: Vec<(String, &str)> = cases
        .iter()
        .map(|case| {
            let inputs = case
                .inputs
                .iter()
                .map(|input| {
                    format!(
                        "{} = {}",
                        input.variable,
                        authored_input_python_literal(input.value)
                    )
                })
                .collect::<Vec<_>>()
                .join(", ");
            (inputs, case.expected_output)
        })
        .collect();
    validate_authored_case_outputs(&expected, test_runs, success_feedback)
}

fn validate_authored_case_outputs(
    cases: &[(String, &str)],
    test_runs: &[RunResult],
    success_feedback: String,
) -> (bool, String) {
    if test_runs.len() != cases.len() {
        return (
            false,
            "The changed-input checks did not finish. Run Check answer again.".to_string(),
        );
    }
    for (case, test_run) in cases.iter().zip(test_runs) {
        let (_inputs, expected_output) = case;
        if !test_run.ok || !test_run.error.is_empty() {
            let error = if test_run.error.is_empty() {
                "Python could not finish this test.".to_string()
            } else {
                python_error_feedback(&test_run.error, "")
            };
            return (
                false,
                format!("A changed-input check could not finish. {error}"),
            );
        }
        let expected = normalize_guided_output(expected_output);
        let actual = normalize_guided_output(&test_run.stdout);
        if actual != expected {
            return (
                false,
                "The program did not produce the expected result for a changed input. Trace which value the code uses and check every branch or loop update.".to_string(),
            );
        }
    }
    (true, success_feedback)
}

fn validate_authored_boundary_runs(
    rule: AuthoredOutputRule,
    variable: &str,
    threshold: i64,
    test_runs: &[RunResult],
    success_feedback: String,
) -> (bool, String) {
    if test_runs.len() != 3 {
        return (
            false,
            "The boundary checks did not finish. Run Check answer again.".to_string(),
        );
    }
    for (value, test_run) in [
        threshold.saturating_sub(1),
        threshold,
        threshold.saturating_add(1),
    ]
    .into_iter()
    .zip(test_runs)
    {
        if !test_run.ok || !test_run.error.is_empty() {
            let error = if test_run.error.is_empty() {
                "Python could not finish this test.".to_string()
            } else {
                python_error_feedback(&test_run.error, "")
            };
            return (
                false,
                format!("The test with {variable} = {value} could not run. {error}"),
            );
        }
        let expected = expected_authored_boundary_output(rule, value);
        let actual = normalize_guided_output(&test_run.stdout);
        if actual != expected {
            return (
                false,
                format!("With {variable} set to {value}, expected {expected}, but the program printed a different result. Use the variable's current value so the result changes at the boundary."),
            );
        }
    }
    (true, success_feedback)
}

fn expected_authored_boundary_output(rule: AuthoredOutputRule, value: i64) -> &'static str {
    match rule {
        AuthoredOutputRule::ComparisonBoundary { threshold, .. } => {
            if value >= threshold {
                "True"
            } else {
                "False"
            }
        }
        AuthoredOutputRule::DecisionBoundary {
            threshold,
            pass_output,
            fail_output,
            ..
        } => {
            if value >= threshold {
                pass_output
            } else {
                fail_output
            }
        }
        _ => "",
    }
}

fn authored_integer_assignment(source: &str, variable: &str) -> Option<i64> {
    source.lines().find_map(|line| {
        let code = line.split_once('#').map_or(line, |(code, _)| code);
        let (name, value) = code.split_once('=')?;
        if name.trim() != variable || value.trim_start().starts_with('=') {
            return None;
        }
        value.trim().parse::<i64>().ok()
    })
}

fn authored_input_python_literal(value: learn_v2::AuthoredInputValue) -> String {
    match value {
        learn_v2::AuthoredInputValue::Integer(number) => number.to_string(),
        learn_v2::AuthoredInputValue::Text(text) => {
            serde_json::to_string(text).expect("a string always serializes as JSON")
        }
        learn_v2::AuthoredInputValue::Boolean(value) => {
            if value { "True" } else { "False" }.to_string()
        }
        learn_v2::AuthoredInputValue::NoneValue => "None".to_string(),
        learn_v2::AuthoredInputValue::List(values) => format!(
            "[{}]",
            values
                .iter()
                .map(|value| authored_input_python_literal(*value))
                .collect::<Vec<_>>()
                .join(", ")
        ),
        learn_v2::AuthoredInputValue::Dict(values) => format!(
            "{{{}}}",
            values
                .iter()
                .map(|(key, value)| format!(
                    "{}: {}",
                    serde_json::to_string(key).expect("a string always serializes as JSON"),
                    authored_input_python_literal(*value)
                ))
                .collect::<Vec<_>>()
                .join(", ")
        ),
    }
}

fn authored_typed_literal_matches(
    source_value: &str,
    expected: learn_v2::AuthoredInputValue,
) -> bool {
    let value = source_value.trim();
    match expected {
        learn_v2::AuthoredInputValue::Integer(_) => value.parse::<i64>().is_ok(),
        learn_v2::AuthoredInputValue::Text(_) => is_python_string_literal(value),
        learn_v2::AuthoredInputValue::Boolean(_) => matches!(value, "True" | "False"),
        learn_v2::AuthoredInputValue::NoneValue => value == "None",
        learn_v2::AuthoredInputValue::List(_) => is_balanced_literal_container(value, '[', ']'),
        learn_v2::AuthoredInputValue::Dict(_) => is_balanced_literal_container(value, '{', '}'),
    }
}

fn is_python_string_literal(value: &str) -> bool {
    let bytes = value.as_bytes();
    let Some(quote @ (b'\'' | b'"')) = bytes.first().copied() else {
        return false;
    };
    if bytes.len() < 2 || bytes.last() != Some(&quote) {
        return false;
    }
    let mut index = 1;
    while index < bytes.len() - 1 {
        match bytes[index] {
            b'\\' => index += 2,
            b'\n' | b'\r' => return false,
            byte if byte == quote => return false,
            _ => index += 1,
        }
    }
    index == bytes.len() - 1
}

fn is_balanced_literal_container(value: &str, opening: char, closing: char) -> bool {
    let trimmed = value.trim();
    if !trimmed.starts_with(opening) || !trimmed.ends_with(closing) {
        return false;
    }
    let mut stack = Vec::new();
    let mut quote = None;
    let mut escaped = false;
    for (index, character) in trimmed.char_indices() {
        if let Some(active_quote) = quote {
            if escaped {
                escaped = false;
            } else if character == '\\' {
                escaped = true;
            } else if character == active_quote {
                quote = None;
            }
            continue;
        }
        if character == '\'' || character == '"' {
            quote = Some(character);
            continue;
        }
        match character {
            '[' => stack.push(']'),
            '{' => stack.push('}'),
            ']' | '}' => {
                if stack.pop() != Some(character) {
                    return false;
                }
                if stack.is_empty() && index + character.len_utf8() != trimmed.len() {
                    return false;
                }
            }
            _ => {}
        }
    }
    quote.is_none() && !escaped && stack.is_empty()
}

fn replace_authored_typed_assignment(
    source: &str,
    variable: &str,
    replacement: &str,
    expected: learn_v2::AuthoredInputValue,
) -> Option<String> {
    let mut matching_assignments = 0usize;
    let mut lines = Vec::new();
    for line in source.lines() {
        let comment_at = line.find('#').unwrap_or(line.len());
        let code = &line[..comment_at];
        let comment = &line[comment_at..];
        let Some((name, value)) = code.split_once('=') else {
            lines.push(line.to_string());
            continue;
        };
        if name.trim() != variable || value.trim_start().starts_with('=') {
            lines.push(line.to_string());
            continue;
        }
        matching_assignments += 1;
        if !authored_typed_literal_matches(value, expected) {
            return None;
        }
        let equals_at = name.len();
        let leading_space = value.len() - value.trim_start().len();
        let trailing_space = value.len() - value.trim_end().len();
        let suffix = if trailing_space == 0 {
            ""
        } else {
            &value[value.len() - trailing_space..]
        };
        lines.push(format!(
            "{}={}{}{}{}",
            &code[..equals_at],
            &value[..leading_space],
            replacement,
            suffix,
            comment
        ));
    }
    if matching_assignments != 1 {
        return None;
    }
    let mut replaced = lines.join("\n");
    if source.ends_with('\n') {
        replaced.push('\n');
    }
    Some(replaced)
}

fn replace_authored_integer_assignment(
    source: &str,
    variable: &str,
    replacement: i64,
) -> Option<String> {
    let mut matching_assignments = 0usize;
    let mut lines = Vec::new();
    for line in source.lines() {
        let comment_at = line.find('#').unwrap_or(line.len());
        let code = &line[..comment_at];
        let comment = &line[comment_at..];
        let Some((name, value)) = code.split_once('=') else {
            lines.push(line.to_string());
            continue;
        };
        if name.trim() != variable || value.trim_start().starts_with('=') {
            lines.push(line.to_string());
            continue;
        }
        if value.trim().parse::<i64>().is_err() {
            lines.push(line.to_string());
            continue;
        }
        matching_assignments += 1;
        let equals_at = name.len();
        let leading_space = value.len() - value.trim_start().len();
        let trailing_space = value.len() - value.trim_end().len();
        let suffix = if trailing_space == 0 {
            ""
        } else {
            &value[value.len() - trailing_space..]
        };
        lines.push(format!(
            "{}={}{}{}{}",
            &code[..equals_at],
            &value[..leading_space],
            replacement,
            suffix,
            comment
        ));
    }
    if matching_assignments != 1 {
        return None;
    }
    let mut replaced = lines.join("\n");
    if source.ends_with('\n') {
        replaced.push('\n');
    }
    Some(replaced)
}

fn validate_code_check(
    check: &CodeCheck,
    explanation: &str,
    source: &str,
    run: &RunResult,
) -> (bool, String) {
    validate_code_check_with_source_rules(
        check,
        explanation,
        source,
        run,
        check.source_requires,
    )
}

fn validate_code_check_with_source_rules(
    check: &CodeCheck,
    explanation: &str,
    source: &str,
    run: &RunResult,
    source_requires: &[SourceRule],
) -> (bool, String) {
    if !run.error.is_empty() {
        return (false, python_error_feedback(&run.error, source));
    }
    let normalized_output = normalize_guided_output(&run.stdout);
    if let Some(expected_raw) = check.exact_output {
        let expected = normalize_guided_output(expected_raw);
        if normalized_output != expected {
            return (false, exact_output_feedback(&expected, &normalized_output));
        }
    }
    if !check.output_pattern.is_empty()
        && !regex_search(check.output_pattern, check.output_pattern_flags, &normalized_output)
    {
        let feedback = if check.pattern_message.is_empty() {
            "The console output does not have the expected form yet. Compare it with the example and check spelling and punctuation."
        } else {
            check.pattern_message
        };
        return (false, feedback.to_string());
    }
    if check.min_output_lines > 0 {
        let lines = normalized_output.lines().filter(|l| !l.trim().is_empty()).count();
        if lines < check.min_output_lines {
            return (
                false,
                format!(
                    "Print at least {} separate lines. Use one print() call for each line.",
                    check.min_output_lines
                ),
            );
        }
    }
    for rule in source_requires {
        if !regex_search(rule.pattern, rule.flags, source) {
            let feedback = if rule.message.is_empty() {
                "Your code is missing a required part of this task."
            } else {
                rule.message
            };
            return (false, feedback.to_string());
        }
    }
    for rule in check.source_forbids {
        if regex_search(rule.pattern, rule.flags, source) {
            let feedback = if rule.message.is_empty() {
                "Your code is missing a required part of this task."
            } else {
                rule.message
            };
            return (false, feedback.to_string());
        }
    }
    if check.min_comments > 0 && count_guided_comments(source) < check.min_comments {
        return (
            false,
            format!(
                "Add at least {} non-empty comment{} beginning with #. A comment explains the code; it does not appear in the output.",
                check.min_comments,
                if check.min_comments == 1 { "" } else { "s" }
            ),
        );
    }
    if check.min_print_calls > 0 && count_guided_print_calls(source) < check.min_print_calls {
        return (
            false,
            format!(
                "Use print() at least {} times so the required output appears.",
                check.min_print_calls
            ),
        );
    }
    (true, with_correct_prefix(explanation))
}

pub fn validate_guided_activity(
    lesson_sort: u32,
    step: &GuidedStep,
    answer: &str,
    source: &str,
    run: &RunResult,
) -> (bool, String) {
    match step.kind {
        GuidedKind::Choice => validate_guided_choice(step, answer),
        GuidedKind::Text => validate_guided_text(lesson_sort, step, answer),
        GuidedKind::Code | GuidedKind::Debug => validate_guided_code(lesson_sort, step, source, run),
        _ => (false, "This activity has no checker.".to_string()),
    }
}

#[cfg(feature = "ssr")]
fn behavior_case(
    inputs: Vec<BehaviorInput>,
    range_values: Option<Vec<i64>>,
    test_source: &'static str,
    expected_program_output: Option<&str>,
    expected_test_output: &str,
) -> BehaviorCase {
    BehaviorCase {
        inputs,
        range_values: range_values.into_iter().collect(),
        call_overrides: Vec::new(),
        list_values: None,
        test_source,
        expected_program_output: expected_program_output.map(str::to_string),
        expected_test_output: expected_test_output.to_string(),
    }
}

#[cfg(feature = "ssr")]
fn behavior_case_with_call_override(
    mut case: BehaviorCase,
    function: &'static str,
    argument_index: usize,
    value: BehaviorInputValue,
) -> BehaviorCase {
    case.call_overrides.push(BehaviorCallOverride {
        function,
        argument_index,
        value,
    });
    case
}

#[cfg(feature = "ssr")]
fn behavior_case_with_range_queue(
    mut case: BehaviorCase,
    ranges: &[&[i64]],
) -> BehaviorCase {
    case.range_values = ranges.iter().map(|range| range.to_vec()).collect();
    case
}

#[cfg(feature = "ssr")]
fn behavior_case_with_list_values(
    mut case: BehaviorCase,
    values: &[BehaviorInputValue],
) -> BehaviorCase {
    case.list_values = Some(values.to_vec());
    case
}

#[cfg(feature = "ssr")]
fn behavior_input(variable: &'static str, value: BehaviorInputValue) -> BehaviorInput {
    BehaviorInput { variable, value }
}

#[cfg(feature = "ssr")]
fn behavior_ints(values: &[i64]) -> BehaviorInputValue {
    BehaviorInputValue::List(values.iter().copied().map(BehaviorInputValue::Int).collect())
}

#[cfg(feature = "ssr")]
fn behavior_texts(values: &[&'static str]) -> BehaviorInputValue {
    BehaviorInputValue::List(
        values
            .iter()
            .copied()
            .map(BehaviorInputValue::Text)
            .collect(),
    )
}

#[cfg(feature = "ssr")]
fn behavior_dict(values: Vec<(&'static str, BehaviorInputValue)>) -> BehaviorInputValue {
    BehaviorInputValue::Dict(values)
}

/// Controlled changed-input checks for the existing M3 activity IDs. These
/// are validator data, not lesson copy or client-submitted test definitions.
#[cfg(feature = "ssr")]
fn m3_behavior_cases(lesson_sort: u32, step_id: &str) -> Vec<BehaviorCase> {
    if !(1..=8).contains(&lesson_sort) {
        return Vec::new();
    }
    let input = behavior_input;
    match (lesson_sort, step_id) {
        (1, "guided-function") => vec![behavior_case(
            Vec::new(),
            None,
            "print(area_of_square(3))\nprint(area_of_square(7))\n",
            None,
            "9\n49",
        )],
        (1, "debug-return") => vec![behavior_case(
            Vec::new(),
            None,
            "print(add(2, 10))\nprint(add(-3, 4))\n",
            None,
            "12\n1",
        )],
        (1, "independent-function") => vec![behavior_case(
            Vec::new(),
            None,
            "print(grade_label(95))\nprint(grade_label(60))\nprint(grade_label(59))\n",
            None,
            "Excellent\nPass\nRetry",
        )],
        (1, "safe-divide") => vec![behavior_case(
            Vec::new(),
            None,
            "print(safe_divide(9, 3))\nprint(safe_divide(9, 0))\nprint(safe_divide(-8, 2))\n",
            None,
            "3.0\nNone\n-4.0",
        )],
        (2, "guided-default") => vec![behavior_case(
            Vec::new(),
            None,
            "print(welcome(\"Mia\"))\nprint(welcome(\"Noor\", \"Rust\"))\n",
            None,
            "Welcome Mia to Python\nWelcome Noor to Rust",
        )],
        (2, "debug-comma") => vec![behavior_case(
            Vec::new(),
            None,
            "print(greet(\"Asha\"))\nprint(greet(\"Mia\", \"Rust\"))\n",
            None,
            "Hello Asha in Python\nHello Mia in Rust",
        )],
        (2, "independent-default") => vec![behavior_case(
            Vec::new(),
            None,
            "print(repeat_word(\"ha\"))\nprint(repeat_word(\"go\", 3))\n",
            None,
            "haha\ngogogo",
        )],
        (2, "clamp") => vec![behavior_case(
            Vec::new(),
            None,
            "print(clamp(0))\nprint(clamp(100))\nprint(clamp(-1))\nprint(clamp(101))\nprint(clamp(40))\n",
            None,
            "0\n100\n0\n100\n40",
        )],
        (3, "guided-list") => vec![behavior_case(
            vec![input("shopping", behavior_texts(&["tea", "eggs", "rice"]))],
            None,
            "",
            Some("['curd', 'rice', 'bread']\n3"),
            "",
        )],
        (3, "debug-key") => vec![behavior_case(
            vec![input(
                "student",
                behavior_dict(vec![
                    ("name", BehaviorInputValue::Text("Mia")),
                    ("score", BehaviorInputValue::Int(41)),
                ]),
            )],
            None,
            "",
            Some("41"),
            "",
        )],
        (3, "independent-list") => vec![behavior_case(
            vec![input(
                "courses",
                behavior_texts(&["Python", "Java", "Rust"]),
            )],
            None,
            "",
            Some("['C', 'Rust', 'SQL']"),
            "",
        )],
        (3, "student-dict") => vec![behavior_case(
            vec![input(
                "profile",
                behavior_dict(vec![
                    ("name", BehaviorInputValue::Text("Mia")),
                    ("course", BehaviorInputValue::Text("Rust")),
                    ("score", BehaviorInputValue::Int(42)),
                ]),
            )],
            None,
            "",
            Some("{'name': 'Mia', 'score': 85, 'city': 'Delhi'}\nTrue"),
            "",
        )],
        (4, "guided-average") => vec![behavior_case(
            vec![input("scores", behavior_ints(&[1, 2, 6]))],
            None,
            "",
            Some("9\n3.0"),
            "",
        )],
        (4, "debug-keyerror") => vec![
            behavior_case(
                vec![input(
                    "counts",
                    behavior_dict(vec![("Java", BehaviorInputValue::Int(41))]),
                )],
                None,
                "print(counts.get(\"Python\", 0))\nprint(counts.get(\"C\", 0))\nprint(counts.get(\"Java\", 0))\n",
                Some("41"),
                "2\n1\n41",
            ),
            behavior_case(
                vec![input("counts", behavior_dict(Vec::new()))],
                None,
                "print(counts.get(\"Python\", 0))\nprint(counts.get(\"C\", 0))\nprint(counts.get(\"Java\", 0))\n",
                Some("0"),
                "2\n1\n0",
            ),
            behavior_case(
                vec![input(
                    "counts",
                    behavior_dict(vec![
                        ("Python", BehaviorInputValue::Int(10)),
                        ("C", BehaviorInputValue::Int(-2)),
                        ("Java", BehaviorInputValue::Int(7)),
                    ]),
                )],
                None,
                "print(counts.get(\"Python\", 0))\nprint(counts.get(\"C\", 0))\nprint(counts.get(\"Java\", 0))\n",
                Some("7"),
                "12\n-1\n7",
            ),
        ],
        (4, "independent-count") => vec![
            behavior_case_with_list_values(
                behavior_case(
                    Vec::new(),
                    None,
                    "print(counts.get(\"Python\", 0))\nprint(counts.get(\"C\", 0))\nprint(counts.get(\"Java\", 0))\nprint(counts.get(\"Rust\", 0))\n",
                    Some("1"),
                    "1\n0\n0\n2",
                ),
                &[
                    BehaviorInputValue::Text("Python"),
                    BehaviorInputValue::Text("Rust"),
                    BehaviorInputValue::Text("Rust"),
                ],
            ),
            behavior_case_with_list_values(
                behavior_case(
                    Vec::new(),
                    None,
                    "print(counts.get(\"Python\", 0))\nprint(counts.get(\"C\", 0))\nprint(counts.get(\"Java\", 0))\nprint(counts.get(\"Rust\", 0))\n",
                    Some("2"),
                    "2\n3\n0\n0",
                ),
                &[
                    BehaviorInputValue::Text("C"),
                    BehaviorInputValue::Text("C"),
                    BehaviorInputValue::Text("C"),
                    BehaviorInputValue::Text("Python"),
                    BehaviorInputValue::Text("Python"),
                ],
            ),
            behavior_case_with_list_values(
                behavior_case(
                    Vec::new(),
                    None,
                    "print(counts.get(\"Python\", 0))\nprint(counts.get(\"C\", 0))\nprint(counts.get(\"Java\", 0))\nprint(counts.get(\"Rust\", 0))\n",
                    Some("1"),
                    "1\n0\n0\n0",
                ),
                &[BehaviorInputValue::Text("Python")],
            ),
            behavior_case_with_list_values(
                behavior_case(
                    Vec::new(),
                    None,
                    "print(counts.get(\"Python\", 0))\nprint(counts.get(\"C\", 0))\nprint(counts.get(\"Java\", 0))\nprint(counts.get(\"Rust\", 0))\n",
                    Some("1"),
                    "1\n1\n2\n0",
                ),
                &[
                    BehaviorInputValue::Text("Java"),
                    BehaviorInputValue::Text("Python"),
                    BehaviorInputValue::Text("Java"),
                    BehaviorInputValue::Text("C"),
                ],
            ),
        ],
        (4, "passing-count") => vec![behavior_case(
            vec![input("scores", behavior_ints(&[0, 59, 60, 61, 100]))],
            None,
            "",
            Some("3"),
            "",
        )],
        (5, "guided-username") => vec![behavior_case(
            vec![input("name", BehaviorInputValue::Text("Mia Chen"))],
            None,
            "",
            Some("mchen"),
            "",
        )],
        (5, "debug-unpack") => vec![behavior_case(
            vec![input(
                "line",
                BehaviorInputValue::Text("Mia, 91, Rust"),
            )],
            None,
            "",
            Some("Mia 91"),
            "",
        )],
        (5, "independent-words") => vec![behavior_case(
            vec![input(
                "sentence",
                BehaviorInputValue::Text("  rust is quite clear  "),
            )],
            None,
            "",
            Some("4\nRUST"),
            "",
        )],
        (5, "initials") => vec![behavior_case(
            vec![input(
                "name",
                BehaviorInputValue::Text("mia chen noor"),
            )],
            None,
            "",
            Some("MCN"),
            "",
        )],
        (6, "guided-profile") => vec![behavior_case(
            vec![input(
                "profile",
                behavior_dict(vec![
                    ("name", BehaviorInputValue::Text("Mia")),
                    ("scores", behavior_ints(&[10, 20])),
                ]),
            )],
            None,
            "",
            Some("Mia\n[75, 20, 90]\n3"),
            "",
        )],
        (6, "debug-nested-index") => vec![behavior_case(
            vec![input(
                "grades",
                behavior_dict(vec![
                    ("Asha", behavior_ints(&[11, 23])),
                    ("Ravi", behavior_ints(&[70])),
                ]),
            )],
            None,
            "",
            Some("23"),
            "",
        )],
        (6, "independent-students") => vec![behavior_case(
            vec![input(
                "students",
                BehaviorInputValue::List(vec![
                    behavior_dict(vec![
                        ("name", BehaviorInputValue::Text("Mia")),
                        ("score", BehaviorInputValue::Int(41)),
                    ]),
                    behavior_dict(vec![
                        ("name", BehaviorInputValue::Text("Noor")),
                        ("score", BehaviorInputValue::Int(99)),
                    ]),
                ]),
            )],
            None,
            "",
            Some("Mia 41\nNoor 99"),
            "",
        )],
        (6, "update-nested") => vec![behavior_case(
            vec![input(
                "club",
                behavior_dict(vec![
                    ("members", behavior_texts(&["Mia", "Noor", "Jay"])),
                    ("count", BehaviorInputValue::Int(3)),
                ]),
            )],
            None,
            "",
            Some("['Mia', 'Noor', 'Jay', 'Mia']\n4"),
            "",
        )],
        (7, "debug-average") => vec![behavior_case(
            vec![input("scores", behavior_ints(&[10, 20, 30]))],
            None,
            "",
            Some("20.0"),
            "",
        )],
        (7, "debug-two-bugs") => vec![behavior_case(
            vec![input(
                "student",
                behavior_dict(vec![
                    ("name", BehaviorInputValue::Text("Mia")),
                    ("scores", behavior_ints(&[20, 40, 60])),
                ]),
            )],
            None,
            "",
            Some("Average: 40.0"),
            "",
        )],
        (7, "fix-count") => vec![behavior_case(
            vec![input(
                "words",
                behavior_texts(&["go", "stop", "go", "go", "stop"]),
            )],
            None,
            "",
            Some("3"),
            "",
        )],
        (7, "robust-average") => vec![behavior_case(
            Vec::new(),
            None,
            "print(average([2, 4]))\nprint(average([1]))\n",
            None,
            "3.0\n1.0",
        )],
        (8, "guided-task-a") => vec![behavior_case_with_call_override(
            behavior_case(
                Vec::new(),
                None,
                "print(passed_count([59, 60]))\n",
                Some("2"),
                "1",
            ),
            "passed_count",
            0,
            behavior_ints(&[59, 60, 91]),
        )],
        (8, "debug-return-place") => vec![behavior_case(
            Vec::new(),
            None,
            "print(total_score([2, 3, 5, 8]))\nprint(total_score([7]))\n",
            None,
            "18\n7",
        )],
        (8, "independent-task-b") => vec![behavior_case_with_call_override(
            behavior_case(
                Vec::new(),
                None,
                "print(verdict(59))\nprint(verdict(60))\n",
                Some("Asha Retry"),
                "Retry\nPass",
            ),
            "verdict",
            0,
            BehaviorInputValue::Int(59),
        )],
        _ => Vec::new(),
    }
}

#[cfg(feature = "ssr")]
pub async fn validate_guided_activity_with_behavior(
    module_sort_order: u32,
    lesson_sort: u32,
    step: &GuidedStep,
    answer: &str,
    source: &str,
    run: &RunResult,
) -> (bool, String) {
    let base = validate_guided_activity(lesson_sort, step, answer, source, run);
    if !base.0 || module_sort_order != PYTHON_GUIDED_MODULE_THREE_SORT_ORDER as u32 {
        return base;
    }
    let cases = m3_behavior_cases(lesson_sort, step.id);
    for case in cases {
        let (program_run, test_run) = run_python_behavior_test(
            source,
            &case.inputs,
            &case.range_values,
            &case.call_overrides,
            case.list_values.as_deref(),
            case.test_source,
        )
        .await;
        if !program_run.ok {
            return (
                false,
                format!(
                    "The sample ran, but a changed-input check could not run. {}",
                    python_error_feedback(&program_run.error, source)
                ),
            );
        }
        if let Some(expected) = &case.expected_program_output {
            if normalize_guided_output(&program_run.stdout)
                != normalize_guided_output(expected)
            {
                return (
                    false,
                    "The sample output matched, but a changed-input check did not. Trace how the result is computed from each input.".to_string(),
                );
            }
        }
        if !test_run.ok {
            return (
                false,
                format!(
                    "The sample output matched, but a changed-input check failed. {}",
                    python_error_feedback(&test_run.error, source)
                ),
            );
        }
        if normalize_guided_output(&test_run.stdout)
            != normalize_guided_output(&case.expected_test_output)
        {
            return (
                false,
                "The sample output matched, but the function did not produce the expected result for a changed input. Check that it uses its argument and handles the boundary case.".to_string(),
            );
        }
    }
    base
}

#[cfg(test)]
mod guided_tests {
    use super::*;

    #[test]
    fn project_query_bypasses_guided_lesson_short_circuit() {
        assert!(guided_lesson_owns_route(None, None));
        assert!(!guided_lesson_owns_route(
            None,
            Some("personal-introduction")
        ));
        assert!(!guided_lesson_owns_route(
            None,
            Some("study-session-tracker")
        ));
        assert!(!guided_lesson_owns_route(
            None,
            Some("study-progress-tracker")
        ));
        assert!(!guided_lesson_owns_route(Some("2"), None));
    }

    fn empty_run() -> RunResult {
        RunResult {
            ok: true,
            stdout: String::new(),
            stderr: String::new(),
            error: String::new(),
        }
    }

    const TYPED_TEXT_CASES: &[learn_v2::AuthoredTypedTestCase] = &[
        learn_v2::AuthoredTypedTestCase {
            inputs: &[learn_v2::AuthoredTypedTestInput {
                variable: "name",
                value: learn_v2::AuthoredInputValue::Text("Mia"),
            }],
            expected_output: "Hello, Mia",
        },
        learn_v2::AuthoredTypedTestCase {
            inputs: &[learn_v2::AuthoredTypedTestInput {
                variable: "name",
                value: learn_v2::AuthoredInputValue::Text("Noor"),
            }],
            expected_output: "Hello, Noor",
        },
    ];

    const TYPED_LIST_CASES: &[learn_v2::AuthoredTypedTestCase] = &[
        learn_v2::AuthoredTypedTestCase {
            inputs: &[learn_v2::AuthoredTypedTestInput {
                variable: "scores",
                value: learn_v2::AuthoredInputValue::List(&[
                    learn_v2::AuthoredInputValue::Integer(1),
                    learn_v2::AuthoredInputValue::Integer(3),
                    learn_v2::AuthoredInputValue::Integer(5),
                ]),
            }],
            expected_output: "9",
        },
        learn_v2::AuthoredTypedTestCase {
            inputs: &[learn_v2::AuthoredTypedTestInput {
                variable: "scores",
                value: learn_v2::AuthoredInputValue::List(&[]),
            }],
            expected_output: "0",
        },
    ];

    const TYPED_NESTED_CASES: &[learn_v2::AuthoredTypedTestCase] = &[
        learn_v2::AuthoredTypedTestCase {
            inputs: &[learn_v2::AuthoredTypedTestInput {
                variable: "record",
                value: learn_v2::AuthoredInputValue::Dict(&[(
                    "student",
                    learn_v2::AuthoredInputValue::Dict(&[
                        ("name", learn_v2::AuthoredInputValue::Text("Mia")),
                        (
                            "scores",
                            learn_v2::AuthoredInputValue::List(&[
                                learn_v2::AuthoredInputValue::Integer(10),
                                learn_v2::AuthoredInputValue::Integer(20),
                            ]),
                        ),
                    ]),
                )]),
            }],
            expected_output: "Mia 30",
        },
        learn_v2::AuthoredTypedTestCase {
            inputs: &[learn_v2::AuthoredTypedTestInput {
                variable: "record",
                value: learn_v2::AuthoredInputValue::Dict(&[(
                    "student",
                    learn_v2::AuthoredInputValue::Dict(&[
                        ("name", learn_v2::AuthoredInputValue::Text("Noor")),
                        (
                            "scores",
                            learn_v2::AuthoredInputValue::List(&[
                                learn_v2::AuthoredInputValue::Integer(2),
                                learn_v2::AuthoredInputValue::Integer(3),
                                learn_v2::AuthoredInputValue::Integer(4),
                            ]),
                        ),
                    ]),
                )]),
            }],
            expected_output: "Noor 9",
        },
    ];

    fn typed_test_activity(cases: &'static [learn_v2::AuthoredTypedTestCase]) -> AuthoredCodeSpec {
        AuthoredCodeSpec {
            id: "test-only-typed-inputs",
            prompt: "",
            instructions: &[],
            starter: "",
            expected_output: "",
            expected_behaviour: "",
            hints: &[],
            explanation: "The program responds to each changed input.",
            #[cfg(feature = "ssr")]
            output_rule: AuthoredOutputRule::TypedInputCases { cases },
            #[cfg(feature = "ssr")]
            check: CodeCheck {
                exact_output: None,
                example_output: "",
                output_pattern: "",
                output_pattern_flags: "",
                pattern_message: "",
                min_output_lines: 0,
                min_comments: 0,
                min_print_calls: 0,
                source_requires: &[],
                source_forbids: &[],
                failure: "",
            },
        }
    }

    #[test]
    fn typed_behavior_cases_rewrite_text_lists_and_nested_records() {
        let scenarios = [
            (
                TYPED_TEXT_CASES,
                "name = 'Asha'\nprint('Hello, ' + name)\n",
                vec!["Hello, Mia\n", "Hello, Noor\n"],
            ),
            (
                TYPED_LIST_CASES,
                "scores = [70, 82, 65]\nprint(sum(scores))\n",
                vec!["9\n", "0\n"],
            ),
            (
                TYPED_NESTED_CASES,
                "record = {'student': {'name': 'Asha', 'scores': [70, 80]}}\nprint(record['student']['name'], sum(record['student']['scores']))\n",
                vec!["Mia 30\n", "Noor 9\n"],
            ),
        ];

        for (cases, source, outputs) in scenarios {
            let activity = typed_test_activity(cases);
            let sources = authored_code_test_sources(&activity, source)
                .expect("typed literal inputs should be rewritten");
            assert_eq!(sources.len(), cases.len());
            assert!(sources.iter().all(|test_source| test_source != source));
            let test_runs: Vec<RunResult> = outputs
                .into_iter()
                .map(|stdout| RunResult {
                    ok: true,
                    stdout: stdout.to_string(),
                    ..empty_run()
                })
                .collect();
            let base_run = RunResult {
                ok: true,
                stdout: "sample output\n".to_string(),
                ..empty_run()
            };
            let (passed, feedback) =
                validate_authored_code_with_test_runs(&activity, source, &base_run, &test_runs);
            assert!(passed, "typed behavior cases should pass: {feedback}");
        }
    }

    #[test]
    #[cfg(feature = "ssr")]
    #[test]
    fn assessment_cases_are_looked_up_from_server_owned_ids_only() {
        assert!(!m3_behavior_cases(4, "debug-keyerror").is_empty());
        assert!(m3_behavior_cases(4, "client-invented-step").is_empty());
        assert!(m3_behavior_cases(99, "guided-function").is_empty());

        let activity = authored_code_activity(2, 2, "test-score-bands-at-boundaries")
            .expect("authored activity");
        match activity.output_rule {
            AuthoredOutputRule::InputCases { cases } => {
                assert!(cases.len() >= 3);
                assert!(cases.iter().all(|case| !case.inputs.is_empty()));
            }
            _ => panic!("expected server-owned changed-input cases"),
        }
        assert!(authored_code_activity(2, 2, "client-invented-activity").is_none());
    }

    fn typed_behavior_cases_reject_hardcoded_output_and_nonliteral_inputs() {
        let activity = typed_test_activity(TYPED_TEXT_CASES);
        let source = "name = 'Asha'\nprint('Hello, Asha')\n";
        let generated = authored_code_test_sources(&activity, source).expect("changed inputs");
        let base = RunResult {
            ok: true,
            stdout: "Hello, Asha\n".to_string(),
            ..empty_run()
        };
        let hardcoded_runs = ["Hello, Asha\n", "Hello, Asha\n"].map(|stdout| RunResult {
            ok: true,
            stdout: stdout.to_string(),
            ..empty_run()
        });
        let (passed, feedback) =
            validate_authored_code_with_test_runs(&activity, source, &base, &hardcoded_runs);
        assert!(!passed);
        assert!(!feedback.contains("Mia"), "feedback leaked a hidden input: {feedback}");
        assert!(!feedback.contains("Hello, Mia"), "feedback leaked an expected output: {feedback}");
        assert!(authored_code_test_sources(&activity, "name = get_name()\nprint(name)\n").is_err());
        assert!(generated[0].contains("name = \"Mia\""));
    }

    #[cfg(feature = "ssr")]
    #[test]
    fn typed_text_list_and_nested_behavior_cases_execute_in_the_sandbox() {
        let runtime = tokio::runtime::Builder::new_current_thread()
            .build()
            .expect("create test runtime");
        let scenarios = [
            (
                TYPED_TEXT_CASES,
                "name = 'Asha'\nprint('Hello, ' + name)\n",
                "Hello, Asha\n",
            ),
            (
                TYPED_LIST_CASES,
                "scores = [70, 82, 65]\nprint(sum(scores))\n",
                "217\n",
            ),
            (
                TYPED_NESTED_CASES,
                "record = {'student': {'name': 'Asha', 'scores': [70, 80]}}\nprint(record['student']['name'], sum(record['student']['scores']))\n",
                "Asha 150\n",
            ),
        ];
        for (cases, source, expected_base) in scenarios {
            let activity = typed_test_activity(cases);
            let base_run = runtime.block_on(run_python_sandbox(source));
            assert!(base_run.ok, "base code did not run: {}", base_run.error);
            assert_eq!(base_run.stdout, expected_base);
            let test_sources = authored_code_test_sources(&activity, source).expect("test sources");
            let test_runs: Vec<RunResult> = test_sources
                .iter()
                .map(|test_source| runtime.block_on(run_python_sandbox(test_source)))
                .collect();
            for run in &test_runs {
                assert!(run.ok, "changed-input code did not run: {}", run.error);
            }
            let (passed, feedback) =
                validate_authored_code_with_test_runs(&activity, source, &base_run, &test_runs);
            assert!(passed, "changed-input behavior failed: {feedback}");
        }
    }

    #[test]
    fn authored_plan_to_program_check_requires_the_algorithm_and_runs_changed_input() {
        let activity = authored_code_activity(1, 1, "plan-to-program-profile-total").unwrap();
        for (source, expected) in [
            ("number = 6\nnumber = number + 2\nprint(number)\n", "8\n"),
            ("number = 10\nnumber = number + 2\nprint(number)\n", "12\n"),
            ("number = 0\nnumber = number + 2\nprint(number)\n", "2\n"),
        ] {
            let run = RunResult {
                ok: true,
                stdout: expected.into(),
                ..empty_run()
            };
            let (passed, _) = validate_authored_code(activity, source, &run);
            assert!(passed, "valid algorithm did not pass for source: {source}");
        }

        let literal = RunResult {
            ok: true,
            stdout: "8\n".into(),
            ..empty_run()
        };
        let (passed, feedback) =
            validate_authored_code(activity, "number = 6\nprint(8)\n", &literal);
        assert!(!passed);
        assert!(feedback.contains("Update number"));

        let wrong = RunResult {
            ok: true,
            stdout: "9\n".into(),
            ..empty_run()
        };
        let (passed, _) = validate_authored_code(
            activity,
            "number = 6\nnumber = number + 2\nprint(number)\n",
            &wrong,
        );
        assert!(!passed);
    }

    #[test]
    fn batch_two_authored_output_and_end_activities_check_the_real_behavior() {
        let open_output = authored_code_activity(1, 2, "say-something-with-print").unwrap();
        let message = RunResult {
            ok: true,
            stdout: "I want to build a game!\n".into(),
            ..empty_run()
        };
        assert!(
            validate_authored_code(
                open_output,
                "print(\"I want to build a game!\")\n",
                &message
            )
            .0
        );
        let empty = empty_run();
        let (passed, feedback) = validate_authored_code(open_output, "print()\n", &empty);
        assert!(!passed);
        assert!(feedback.contains("console is empty"));

        let end_activity = authored_code_activity(1, 4, "join-output-with-end").unwrap();
        let joined = RunResult {
            ok: true,
            stdout: "Loading... done\n".into(),
            ..empty_run()
        };
        assert!(
            validate_authored_code(
                end_activity,
                "print(\"Loading\", end=\"... \")\nprint(\"done\")\n",
                &joined
            )
            .0
        );
        let (passed, feedback) = validate_authored_code(
            end_activity,
            "print(\"Loading\")\nprint(\"... done\")\n",
            &joined,
        );
        assert!(!passed);
        assert!(feedback.contains("end="));
    }

    #[test]
    fn comparison_and_decision_activities_require_all_changed_value_cases() {
        let comparison = authored_code_activity(1, 5, "compare-a-score-at-the-boundary").unwrap();
        let comparison_source = "score = 60\nprint(score >= 60)\n";
        let cases = authored_code_test_sources(comparison, comparison_source).unwrap();
        assert_eq!(cases.len(), 3);
        assert!(cases[0].contains("score = 59"));
        assert!(cases[1].contains("score = 60"));
        assert!(cases[2].contains("score = 61"));
        let base = RunResult {
            ok: true,
            stdout: "True\n".into(),
            ..empty_run()
        };
        let comparison_runs = ["False\n", "True\n", "True\n"].map(|stdout| RunResult {
            ok: true,
            stdout: stdout.into(),
            ..empty_run()
        });
        assert!(
            validate_authored_code_with_test_runs(
                comparison,
                comparison_source,
                &base,
                &comparison_runs
            )
            .0
        );

        let hardcoded = "score = 60\nresult = score >= 60\nprint(\"True\")\n";
        let hardcoded_runs = ["True\n", "True\n", "True\n"].map(|stdout| RunResult {
            ok: true,
            stdout: stdout.into(),
            ..empty_run()
        });
        let (passed, feedback) =
            validate_authored_code_with_test_runs(comparison, hardcoded, &base, &hardcoded_runs);
        assert!(!passed);
        assert!(feedback.contains("59"));

        let decision = authored_code_activity(1, 7, "write-a-score-decision").unwrap();
        let decision_source = concat!(
            "score = 60\n",
            "if score >= 60:\n",
            "    print(\"Pass\")\n",
            "else:\n",
            "    print(\"Try again\")\n",
        );
        let decision_cases = authored_code_test_sources(decision, decision_source).unwrap();
        let decision_runs = ["Try again\n", "Pass\n", "Pass\n"].map(|stdout| RunResult {
            ok: true,
            stdout: stdout.into(),
            ..empty_run()
        });
        let decision_base = RunResult {
            ok: true,
            stdout: "Pass\n".into(),
            ..empty_run()
        };
        assert!(
            validate_authored_code_with_test_runs(
                decision,
                decision_source,
                &decision_base,
                &decision_runs
            )
            .0
        );
        assert!(decision_cases
            .iter()
            .any(|source| source.contains("score = 59")));
        assert!(decision_cases
            .iter()
            .any(|source| source.contains("score = 61")));

        let (passed, feedback) =
            validate_authored_code_with_test_runs(decision, decision_source, &decision_base, &[]);
        assert!(!passed);
        assert!(feedback.contains("did not finish"));
    }

    #[cfg(feature = "ssr")]
    #[test]
    fn authored_plan_to_program_executes_for_both_starting_values() {
        let activity = authored_code_activity(1, 1, "plan-to-program-profile-total").unwrap();
        let runtime = tokio::runtime::Builder::new_current_thread()
            .build()
            .expect("create test runtime");
        for (source, expected) in [
            ("number = 6\nnumber = number + 2\nprint(number)\n", "8\n"),
            ("number = 10\nnumber = number + 2\nprint(number)\n", "12\n"),
        ] {
            let run = runtime.block_on(run_python_sandbox(source));
            assert!(run.ok, "Python execution failed: {}", run.error);
            assert_eq!(run.stdout, expected);
            assert!(validate_authored_code(activity, source, &run).0);
        }
    }

    #[cfg(feature = "ssr")]
    #[test]
    fn batch_two_boundary_activities_execute_the_server_generated_cases() {
        let runtime = tokio::runtime::Builder::new_current_thread()
            .build()
            .expect("create test runtime");
        let scenarios = [
            (
                5,
                "compare-a-score-at-the-boundary",
                "score = 60\nprint(score >= 60)\n",
                ["False\n", "True\n", "True\n"],
                "True\n",
            ),
            (
                7,
                "write-a-score-decision",
                "score = 60\nif score >= 60:\n    print(\"Pass\")\nelse:\n    print(\"Try again\")\n",
                ["Try again\n", "Pass\n", "Pass\n"],
                "Pass\n",
            ),
        ];
        for (lesson, activity_id, source, expected_cases, expected_base) in scenarios {
            let activity = authored_code_activity(1, lesson, activity_id).unwrap();
            let base_run = runtime.block_on(run_python_sandbox(source));
            assert!(base_run.ok, "base program failed: {}", base_run.error);
            assert_eq!(base_run.stdout, expected_base);
            let case_sources = authored_code_test_sources(activity, source).unwrap();
            let mut case_runs = Vec::new();
            for case_source in case_sources {
                let case_run = runtime.block_on(run_python_sandbox(&case_source));
                assert!(case_run.ok, "boundary test failed: {}", case_run.error);
                case_runs.push(case_run);
            }
            assert_eq!(
                case_runs
                    .iter()
                    .map(|run| run.stdout.as_str())
                    .collect::<Vec<_>>(),
                expected_cases
            );
            let (passed, feedback) =
                validate_authored_code_with_test_runs(activity, source, &base_run, &case_runs);
            assert!(passed, "server-generated boundary check failed: {feedback}");
        }
    }

    #[cfg(feature = "ssr")]
    #[test]
    fn batch_three_module_two_activities_pass_changed_input_cases() {
        let runtime = tokio::runtime::Builder::new_current_thread()
            .build()
            .expect("create test runtime");
        let scenarios: &[(u32, &str, &str, &str, &[&str])] = &[
            (
                1,
                "write-a-boolean-boundary-check",
                "score = 60\nprint(score >= 60)\n",
                "True\n",
                &["False\n", "True\n", "True\n"],
            ),
            (
                2,
                "test-score-bands-at-boundaries",
                "score = 82\nif score >= 90:\n    print(\"Excellent\")\nelif score >= 60:\n    print(\"Pass\")\nelse:\n    print(\"Retry\")\n",
                "Pass\n",
                &["Retry\n", "Pass\n", "Pass\n", "Excellent\n", "Excellent\n"],
            ),
            (
                3,
                "independent-range-bounds",
                "start = 2\nstop = 6\nfor value in range(start, stop):\n    print(value)\n",
                "2\n3\n4\n5\n",
                &["1\n2\n3\n", "", "3\n4\n5\n6\n"],
            ),
            (
                3,
                "accumulate-a-changed-range",
                "start = 1\nstop = 5\ntotal = 10\nfor value in range(start, stop):\n    total += value\nprint(total)\n",
                "20\n",
                &["12\n", "8\n", "7\n"],
            ),
            (
                4,
                "trace-break-and-continue",
                "start = 1\nstop = 8\nskip_at = 3\nstop_at = 6\nfor value in range(start, stop):\n    print(\"Check\", value)\n    if value == skip_at:\n        print(\"Skip\", value)\n        continue\n    if value == stop_at:\n        print(\"Break\", value)\n        break\n    print(\"Keep\", value)\n",
                "Check 1\nKeep 1\nCheck 2\nKeep 2\nCheck 3\nSkip 3\nCheck 4\nKeep 4\nCheck 5\nKeep 5\nCheck 6\nBreak 6\n",
                &[
                    "Check 0\nKeep 0\nCheck 1\nSkip 1\nCheck 2\nKeep 2\nCheck 3\nKeep 3\nCheck 4\nBreak 4\n",
                    "Check 2\nKeep 2\nCheck 3\nKeep 3\nCheck 4\nSkip 4\nCheck 5\nBreak 5\n",
                ],
            ),
            (
                4,
                "repair-while-loop-progress",
                "count = 0\nlimit = 3\nwhile count < limit:\n    print(count)\n    count += 1\n",
                "0\n1\n2\n",
                &["2\n3\n4\n", "0\n1\n", ""],
            ),
            (
                5,
                "assessment-condition-behavior",
                "score = 60\nattendance = 75\nprint(score >= 60 and attendance >= 75)\n",
                "True\n",
                &["False\n", "True\n", "False\n", "True\n"],
            ),
            (
                5,
                "assessment-decision-boundaries",
                "score = 82\nif score >= 90:\n    print(\"Excellent\")\nelif score >= 60:\n    print(\"Pass\")\nelse:\n    print(\"Retry\")\n",
                "Pass\n",
                &["Retry\n", "Pass\n", "Pass\n", "Excellent\n", "Excellent\n"],
            ),
            (
                5,
                "assessment-loop-accumulator",
                "start = 1\nstop = 5\ntotal = 0\nfor value in range(start, stop):\n    total += value\nprint(total)\n",
                "10\n",
                &["12\n", "8\n", "7\n"],
            ),
        ];

        for (lesson, activity_id, source, expected_base, expected_cases) in scenarios {
            let activity = authored_code_activity(2, *lesson, activity_id).unwrap();
            let base_run = runtime.block_on(run_python_sandbox(source));
            assert!(base_run.ok, "base program failed: {}", base_run.error);
            assert_eq!(base_run.stdout, *expected_base, "{activity_id} base output");
            let test_sources = authored_code_test_sources(activity, source)
                .expect("server can rewrite the declared inputs");
            assert_eq!(test_sources.len(), expected_cases.len(), "{activity_id}");
            let test_runs: Vec<RunResult> = test_sources
                .iter()
                .map(|test_source| runtime.block_on(run_python_sandbox(test_source)))
                .collect();
            for run in &test_runs {
                assert!(run.ok, "{activity_id} test did not finish: {}", run.error);
            }
            assert_eq!(
                test_runs
                    .iter()
                    .map(|run| run.stdout.as_str())
                    .collect::<Vec<_>>(),
                *expected_cases,
                "{activity_id} changed-input outputs"
            );
            let (passed, feedback) =
                validate_authored_code_with_test_runs(activity, source, &base_run, &test_runs);
            assert!(passed, "{activity_id} should pass all cases: {feedback}");
        }
    }

    #[cfg(feature = "ssr")]
    #[test]
    fn batch_three_branch_checker_rejects_a_fixed_fallback_output() {
        let runtime = tokio::runtime::Builder::new_current_thread()
            .build()
            .expect("create test runtime");
        let activity = authored_code_activity(2, 2, "test-score-bands-at-boundaries").unwrap();
        let source = "score = 82\nif score >= 90:\n    print(\"Excellent\")\nelif score >= 60:\n    print(\"Pass\")\nelse:\n    print(\"Pass\")\n";
        let base_run = runtime.block_on(run_python_sandbox(source));
        assert!(base_run.ok, "base program failed: {}", base_run.error);
        assert_eq!(base_run.stdout, "Pass\n");
        let test_runs: Vec<RunResult> = authored_code_test_sources(activity, source)
            .unwrap()
            .iter()
            .map(|test_source| runtime.block_on(run_python_sandbox(test_source)))
            .collect();
        let (passed, feedback) =
            validate_authored_code_with_test_runs(activity, source, &base_run, &test_runs);
        assert!(
            !passed,
            "a fixed fallback label must not pass the boundary cases"
        );
        assert!(!feedback.contains("score = 59"), "feedback leaked an input: {feedback}");
        assert!(!feedback.contains("Retry"), "feedback leaked an expected output: {feedback}");
    }

    #[cfg(feature = "ssr")]
    #[test]
    fn batch_three_while_repair_uses_the_existing_execution_limit() {
        let runtime = tokio::runtime::Builder::new_current_thread()
            .build()
            .expect("create test runtime");
        let activity = authored_code_activity(2, 4, "repair-while-loop-progress").unwrap();
        let broken = "count = 0\nlimit = 3\nwhile count < limit:\n    count -= 1\n";
        let run = runtime.block_on(run_python_sandbox(broken));
        assert!(!run.ok, "the broken loop must not run forever");
        assert!(run.error.contains("ran for too long"), "{}", run.error);
        let (passed, feedback) = validate_authored_code(activity, broken, &run);
        assert!(!passed);
        assert!(feedback.contains("condition"), "{feedback}");
        assert!(feedback.contains("stopping condition"), "{feedback}");
    }

    fn all_guided_lessons() -> Vec<&'static GuidedLesson> {
        PYTHON_MODULE_ONE_LESSONS
            .iter()
            .chain(PYTHON_MODULE_TWO_LESSONS.iter())
            .chain(PYTHON_MODULE_THREE_LESSONS.iter())
            .collect()
    }

    #[test]
    fn curriculum_shape_is_complete() {
        assert_eq!(PYTHON_MODULE_ONE_LESSONS.len(), 7);
        let titles: Vec<&str> = PYTHON_MODULE_ONE_LESSONS.iter().map(|l| l.title).collect();
        assert_eq!(
            titles,
            vec![
                "Understanding Programming and Algorithms",
                "Introduction to Python and Its Applications",
                "Installing and Running Python",
                "Print, Comments and Clean Output",
                "Variables, Values and Comparisons",
                "Indentation, Decisions and Errors",
                "Putting It All Together",
            ]
        );
        let total: usize = PYTHON_MODULE_ONE_LESSONS.iter().map(|l| l.steps.len()).sum();
        let guided: usize = PYTHON_MODULE_ONE_LESSONS
            .iter()
            .flat_map(|l| l.steps.iter())
            .filter(|s| s.kind != GuidedKind::Summary)
            .count();
        assert_eq!(total, 88);
        assert_eq!(guided, 81);
        for lesson in PYTHON_MODULE_ONE_LESSONS {
            assert!(!lesson.objectives.is_empty());
            assert!(!lesson.summary.is_empty());
            assert!(!lesson.common_mistakes.is_empty());
            for step in lesson.steps {
                if step.kind == GuidedKind::Choice {
                    assert_eq!(step.options.len(), 4, "{}:{}", lesson.sort_order, step.id);
                    assert!(step.options.iter().any(|o| o.value == step.correct));
                    assert!(step.options.iter().all(|o| !o.feedback.is_empty()));
                }
            }
        }
        for step in PYTHON_MODULE_ONE_LESSONS
            .iter()
            .flat_map(|lesson| lesson.steps.iter())
            .filter(|step| step.kind == GuidedKind::Code || step.kind == GuidedKind::Debug)
        {
            assert!(!step.support_simpler.is_empty(), "{} has no simpler explanation", step.id);
            assert!(!step.support_example.is_empty(), "{} has no second example", step.id);
            assert!(!step.support_steps.is_empty(), "{} has no walkthrough", step.id);
        }
        assert_eq!(PYTHON_MODULE_TWO_LESSONS.len(), 5);
        assert_eq!(PYTHON_MODULE_THREE_LESSONS.len(), 8);
        for lesson in PYTHON_MODULE_TWO_LESSONS {
            assert_eq!(lesson.module_sort_order, 2);
            assert!(!lesson.prerequisites.is_empty());
            assert!(!lesson.objectives.is_empty());
        }
        for lesson in PYTHON_MODULE_THREE_LESSONS {
            assert_eq!(lesson.module_sort_order, 3);
            assert!(!lesson.prerequisites.is_empty());
            assert!(!lesson.objectives.is_empty());
        }
        assert!(is_python_guided_lesson(Some(PYTHON_GUIDED_COURSE_SLUG), 2, 1));
        assert!(is_python_guided_lesson(Some(PYTHON_GUIDED_COURSE_SLUG), 3, 5));
        assert!(is_python_guided_lesson(Some(PYTHON_GUIDED_COURSE_SLUG), 3, 8));
        assert!(!is_python_guided_lesson(Some(PYTHON_GUIDED_COURSE_SLUG), 4, 1));
        assert!(!is_python_guided_lesson(Some("another-course"), 2, 1));
        assert_eq!(GUIDED_FINAL_PROJECT_BRIEF.requirements.len(), 9);
        assert_eq!(GUIDED_FINAL_PROJECT_BRIEF.milestones.len(), 7);
        assert_eq!(GUIDED_FINAL_PROJECT_BRIEF.self_review.len(), 7);
        assert!(GUIDED_FINAL_PROJECT_BRIEF.sample_output.contains("MY INTRODUCTION"));
        assert!(!GUIDED_FINAL_PROJECT_BRIEF.no_solution_note.is_empty());
    }

    #[test]
    fn choice_option_labels_are_nonempty_and_exactly_distinct() {
        for lesson in all_guided_lessons() {
            for step in lesson.steps {
                if step.kind != GuidedKind::Choice {
                    continue;
                }
                let mut seen = std::collections::BTreeSet::new();
                for option in step.options {
                    let label = option.label.replace("\r\n", "\n");
                    assert!(!label.trim().is_empty(), "{}:{} empty option", lesson.sort_order, step.id);
                    assert!(
                        seen.insert(label.clone()),
                        "{}:{} duplicate option {:?}",
                        lesson.sort_order,
                        step.id,
                        label
                    );
                }
            }
        }
    }

    #[test]
    fn multiline_option_text_keeps_its_line_break() {
        // Lesson 2: the correct option is "Python\nis fun"; the distractor is
        // "Python is fun". Rendering must preserve that difference.
        let correct = "Python\nis fun";
        let distractor = "Python is fun";
        assert_eq!(correct.lines().collect::<Vec<_>>(), vec!["Python", "is fun"]);
        assert_eq!(distractor.lines().collect::<Vec<_>>(), vec!["Python is fun"]);
        assert_ne!(
            correct.lines().collect::<Vec<_>>(),
            distractor.lines().collect::<Vec<_>>()
        );
    }

    #[test]
    fn auth_cookie_chunks_join_in_order_for_student_identity() {
        let session = serde_json::json!({
            "access_token": "header.payload.signature",
            "user": { "id": "student-a" }
        })
        .to_string();
        let (first, second) = session.split_at(session.len() / 2);
        // Header order is deliberately reversed: the .0 chunk must still come first.
        let header = format!("theme=dark; sb-x-auth-token.1={second}; sb-x-auth-token.0={first}");
        let (name, raw) = session_json_from_cookie(&header).expect("chunked session");
        assert_eq!(name, "sb-x-auth-token");
        assert_eq!(raw, session);
        assert_eq!(session_json_from_cookie("theme=dark"), None);
    }

    #[test]
    fn beginner_error_explains_missing_quote_with_location() {
        let source = "print(\"Python is readable)";
        let raw = "SyntaxError: Got unexpected string at byte offset 26";
        let message = python_error_feedback(raw, source);
        assert!(message.contains("quotation mark"), "{message}");
        assert!(message.contains("Where: line 1"), "{message}");
        assert!(message.contains("How to fix:"), "{message}");
        assert!(message.contains("Example:"), "{message}");
        assert!(message.contains("Why:"), "{message}");
        assert!(!message.contains(raw), "raw error must not be repeated in the beginner feedback: {message}");
    }

    #[test]
    fn beginner_error_covers_common_mistakes_without_repeating_raw_text() {
        let indent = python_error_feedback(
            "IndentationError: expected an indented block at byte offset 10",
            "if True:\nprint(1)",
        );
        assert!(indent.contains("indented"), "{indent}");
        assert!(indent.contains("What happened:"), "{indent}");
        assert!(!indent.contains("IndentationError: expected an indented block at byte offset 10"), "{indent}");
        let name = python_error_feedback("NameError: name 'Print' is not defined", "Print(\"hi\")");
        assert!(name.contains("case-sensitive"), "{name}");
        assert!(name.contains("'Print'"), "{name}");
        assert!(!name.contains("NameError: name 'Print' is not defined"), "{name}");
        assert_eq!(python_error_feedback("", "print(1)"), "");
    }

    #[test]
    fn beginner_error_uses_student_key_dict_and_list() {
        let key = python_error_feedback(
            "KeyError: 'Java'",
            "counts = {\"Python\": 2}\nprint(counts[\"Java\"])",
        );
        assert!(key.contains("counts.get(\"Java\", \"not found\")"), "{key}");
        assert!(key.contains("Where: line 2"), "{key}");
        assert!(key.contains("Why:"), "{key}");
        let index = python_error_feedback(
            "IndexError: list index out of range",
            "values = [10, 20]\nprint(values[5])",
        );
        assert!(index.contains("values has 2 items"), "{index}");
        assert!(index.contains("values[1]"), "{index}");
        assert!(index.contains("Where: line 2"), "{index}");
    }

    #[test]
    fn beginner_error_covers_range_zero_timeout_output_and_eof() {
        let range_zero = python_error_feedback(
            "ValueError: range() arg 3 must not be zero",
            "for value in range(1, 5, 0):\n    print(value)",
        );
        assert!(range_zero.contains("range(1, 5, 1)"), "{range_zero}");
        assert!(range_zero.contains("step of 0"), "{range_zero}");
        let timeout = python_error_feedback(
            "RuntimeError: This program ran for too long without finishing. Check that loops change their condition correctly so they finish.",
            "count = 0\nwhile count < 3:\n    print(count)\ncount += 1",
        );
        assert!(timeout.contains("outside the indented block"), "{timeout}");
        assert!(timeout.contains("Indent the update"), "{timeout}");
        let output = python_error_feedback(
            "RuntimeError: TooMuchOutput: this program printed too much output and was stopped.",
            "n = 1\nwhile n < 10:\n    print(n)\n    n += 1",
        );
        assert!(output.contains("printed too much output"), "{output}");
        assert!(output.contains("Where: line 3"), "{output}");
        assert!(!output.contains("did not finish"), "{output}");
        let eof_source = "print(1)\nprint(2\n";
        let eof = python_error_feedback(
            &format!("SyntaxError: unexpected EOF at byte offset {}", eof_source.len()),
            eof_source,
        );
        assert!(eof.contains("Where: line 2"), "{eof}");
        assert!(!eof.contains("Where: line 3"), "{eof}");
    }

    #[test]
    fn correct_feedback_prefix_and_wrong_output_lines() {
        assert_eq!(with_correct_prefix("The loop adds every value."), "Correct. The loop adds every value.");
        assert_eq!(with_correct_prefix("Correct. Already explicit."), "Correct. Already explicit.");
        let missing = exact_output_feedback("1\n2", "1");
        assert!(missing.contains("stopped early"), "{missing}");
        let extra = exact_output_feedback("1", "1\n2");
        assert!(extra.contains("extra"), "{extra}");
    }

    #[test]
    fn project_sidebar_labels_are_consistent() {
        assert_eq!(project_def_by_id("personal-introduction").expect("project").sidebar_label, "MODULE 1 PROJECT");
        assert_eq!(project_def_by_id("study-session-tracker").expect("project").sidebar_label, "MODULE 2 PROJECT");
        assert_eq!(project_def_by_id("study-progress-tracker").expect("project").sidebar_label, "FINAL PROJECT");
    }

    #[test]
    fn direct_module_project_urls_open_the_requested_workspace_without_replacing_lesson_routes() {
        let course = Course {
            id: "python-course".to_string(),
            title: Some("Python Beginner".to_string()),
            slug: Some(PYTHON_COURSE_SLUG.to_string()),
            ..Course::default()
        };
        let host = |id: &str, sort_order: i64, title: &str, marker: &str| LessonData {
            id: id.to_string(),
            title: title.to_string(),
            content: marker.to_string(),
            sort_order,
            is_published: true,
        };
        let detail = CourseDetail {
            modules: vec![
                ModuleData {
                    sort_order: 2,
                    lessons: vec![host(
                        "m2-assessment",
                        5,
                        "Module 2 Assessment",
                        "# Module 2 Project -- Study Session Tracker",
                    )],
                    ..ModuleData::default()
                },
                ModuleData {
                    sort_order: 3,
                    lessons: vec![host(
                        "m3-assessment",
                        8,
                        "Module 3 Assessment",
                        "# Final Project -- Study Progress Tracker",
                    )],
                    ..ModuleData::default()
                },
            ],
            ..CourseDetail::default()
        };
        let source = LessonSource {
            catalogue: CatalogueData {
                enrollments: vec![Enrollment {
                    course_id: course.id.clone(),
                }],
                ..CatalogueData::default()
            },
            course: Some(course),
            detail: Some(detail),
        };

        let final_html = Owner::new().with(|| {
            let final_project = build_dialog_for(
                &source,
                Some("module-3-assessment".to_string()),
                false,
                Some("study-progress-tracker".to_string()),
                "",
                false,
            )
            .expect("direct Module 3 project route");
            leptos::tachys::view::RenderHtml::to_html(final_project)
        });
        assert!(final_html.contains("python-project-workspace"));
        assert!(final_html.contains("Study Progress Tracker"));
        assert!(final_html.contains("study_progress_tracker.py"));
        assert!(final_html.contains("0 of 7 steps complete"));

        let module_two_html = Owner::new().with(|| {
            let module_two_project = build_dialog_for(
                &source,
                Some("module-2-assessment".to_string()),
                false,
                Some("study-session-tracker".to_string()),
                "",
                false,
            )
            .expect("direct Module 2 project route");
            leptos::tachys::view::RenderHtml::to_html(module_two_project)
        });
        assert!(module_two_html.contains("Study Session Tracker"));
        assert!(module_two_html.contains("study_session_tracker.py"));
        assert!(!module_two_html.contains("study_progress_tracker.py"));

        let assessment_html = Owner::new().with(|| {
            let assessment = build_dialog_for(
                &source,
                Some("module-3-assessment".to_string()),
                false,
                None,
                "",
                false,
            )
            .expect("Module 3 assessment route without project query");
            leptos::tachys::view::RenderHtml::to_html(assessment)
        });
        assert!(!assessment_html.contains("python-project-workspace"));
        assert!(assessment_html.contains("Module 3 Assessment"));
    }

    #[cfg(feature = "ssr")]
    #[test]
    fn sandbox_output_limit_aborts_run_distinct_from_timeout() {
        let flooded = run_sandbox_blocking("n = 1\nwhile n < 1000000:\n    print(n)\n    n += 1");
        assert!(!flooded.ok, "flooding run must fail: {}", flooded.error);
        assert!(flooded.error.contains("TooMuchOutput"), "{}", flooded.error);
        assert!(flooded.stdout.chars().count() <= 4200, "output must be capped during the run, got {} chars", flooded.stdout.chars().count());
        assert!(flooded.stdout.lines().count() <= 202, "output lines must be capped, got {}", flooded.stdout.lines().count());
        let silent = run_sandbox_blocking("n = 1\nwhile n < 1000000:\n    n += 1");
        assert!(!silent.ok, "silent infinite run must fail: {}", silent.error);
        assert!(silent.error.contains("ran for too long"), "{}", silent.error);
        assert!(!silent.error.contains("TooMuchOutput"), "{}", silent.error);
    }

    #[test]
    fn byte_offset_maps_to_line_and_column() {
        let source = "one\ntwo\nthree";
        assert_eq!(line_column_at(source, 0), (1, 1));
        assert_eq!(line_column_at(source, 4), (2, 1));
        assert_eq!(line_column_at(source, 9), (3, 2));
        assert_eq!(byte_offset_from_error("... at byte offset 12"), Some(12));
        assert_eq!(byte_offset_from_error("no offset here"), None);
    }

    #[test]
    fn language_choice_accepts_reasoned_prose_with_a_tradeoff() {
        let step = PYTHON_MODULE_ONE_LESSONS
            .iter()
            .flat_map(|lesson| lesson.steps.iter())
            .find(|step| step.id == "independent-language")
            .expect("independent-language step");
        let labelled = "I would choose Python because pandas and matplotlib make CSV analysis and charts straightforward, and the syntax is readable for beginners. The trade-off is that it can be slower than C for heavy computation.";
        let (passed, feedback) = validate_guided_text(4, step, labelled);
        assert!(passed, "{feedback}");
        let prose = "Python is my pick. Its data libraries handle the CSV and chart work, the syntax stays beginner-readable, though it is slower than C for heavy number crunching.";
        let (passed, feedback) = validate_guided_text(4, step, prose);
        assert!(passed, "{feedback}");
        let (passed, feedback) = validate_guided_text(4, step, "Python is good.");
        assert!(!passed, "a bare preference must not pass: {feedback}");
        let (passed, feedback) = validate_guided_text(
            4,
            step,
            "I would choose Python because pandas is convenient and the syntax is readable.",
        );
        assert!(!passed, "a missing trade-off must be named: {feedback}");
    }

    #[test]
    fn archived_and_unpublished_lessons_never_reach_the_student_outline() {
        let lesson = |id: &str, sort_order: i64, is_published: bool| LessonData {
            id: id.to_string(),
            title: format!("Lesson {sort_order}"),
            content: String::new(),
            sort_order,
            is_published,
        };
        let visible = student_visible_lessons(vec![
            lesson("project", 10, true),
            lesson("new-1", 1, true),
            lesson("old-1", 101, false),
            lesson("old-2", 102, false),
            lesson("draft", 8, false),
        ]);
        assert_eq!(
            visible.iter().map(|lesson| lesson.sort_order).collect::<Vec<_>>(),
            vec![1, 10]
        );
        assert!(visible.iter().all(|lesson| lesson.is_published));
    }

    #[test]
    fn all_three_projects_are_registered_and_only_module_one_host_is_project_only() {
        let expected = [
            ("personal-introduction", 1u32, 10u32),
            ("study-session-tracker", 2, 5),
            ("study-progress-tracker", 3, 8),
        ];
        for (id, module_sort, lesson_sort) in expected {
            let project = project_def_by_id(id).expect("project def must exist");
            assert_eq!(
                (project.module_sort_order, project.lesson_sort_order),
                (module_sort, lesson_sort),
                "{id} must stay on its agreed host lesson"
            );
            assert!(project_def_by_module_lesson(module_sort, lesson_sort).is_some());
            assert!(!project.steps.is_empty(), "{id} has no checkpoints");
            assert!(!project.brief.requirements.is_empty(), "{id} has no brief");
        }
        // Module 1's project host is project-only: it is not a lesson.
        assert!(is_python_project_lesson(Some(PYTHON_COURSE_SLUG), 1, 10));
        // Module 2/3 hosts are assessment lessons: keep them in the outline once.
        assert!(!is_python_project_lesson(Some(PYTHON_COURSE_SLUG), 2, 5));
        assert!(!is_python_project_lesson(Some(PYTHON_COURSE_SLUG), 3, 8));
        // Other courses and invalid orders are never treated as project hosts.
        assert!(!is_python_project_lesson(Some("another-course"), 1, 10));
        assert!(!is_python_project_lesson(None, 1, 10));
        assert!(!is_python_project_lesson(Some(PYTHON_COURSE_SLUG), -1, 10));
    }

    #[cfg(feature = "ssr")]
    #[test]
    fn final_project_rejects_hardcoded_output() {
        let lines = vec!["STUDY PROGRESS TRACKER".to_string(), "Welcome, Asha!".to_string()];
        let placeholder = "def greet(name):\n    return \"Welcome, Asha!\"\n\nprint(\"STUDY PROGRESS TRACKER\")\nprint(greet(\"Asha\"))";
        assert!(final_project_requirement_passed(0, placeholder, &lines));
        assert!(final_project_requirement_passed_hardened(0, placeholder, &lines));
        let runtime = tokio::runtime::Builder::new_current_thread()
            .build()
            .expect("create test runtime");
        let project = project_def_by_id("study-progress-tracker").expect("final project");
        let run = run_sandbox_blocking(placeholder);
        assert!(run.ok);
        let (passed, _) = runtime.block_on(validate_project_step_for_with_behavior(
            project,
            0,
            placeholder,
            &run,
        ));
        assert!(!passed, "changed-name execution must reject a fixed greeting");
        let real = "def greet(name):\n    return f\"Welcome, {name}!\"\n\nprint(\"STUDY PROGRESS TRACKER\")\nprint(greet(\"Asha\"))";
        assert!(final_project_requirement_passed_hardened(0, real, &lines));
    }

    #[test]
    fn final_project_rejects_comment_only_logic() {
        let lines = vec![
            "Scores: [70, 82, 65, 90]".to_string(),
            "Total: 307".to_string(),
            "Average: 76.75".to_string(),
        ];
        let source = "def total_score(values):\n    # for value in values: total += value\n    return 307\nprint(\"Total:\", total_score([70, 82, 65, 90]))\nprint(\"Average:\", round(total_score([70, 82, 65, 90]) / 4, 2))";
        assert!(final_project_requirement_passed(4, source, &lines));
        assert!(!final_project_requirement_passed_hardened(4, source, &lines));
    }

    #[test]
    fn final_project_rejects_placeholder_function() {
        let lines = vec![
            "Scores: [70, 82, 65, 90]".to_string(),
            "Latest grade: Excellent".to_string(),
        ];
        let source = "def grade_for(score):\n    return \"Excellent\"\nprint(\"Latest grade:\", grade_for(90))";
        assert!(final_project_requirement_passed(3, source, &lines));
        assert!(!final_project_requirement_passed_hardened(3, source, &lines));
    }

    fn project_source_sample() -> String {
        r#"# Explain the heading
# Explain the profile
print("====================")
print("MY INTRODUCTION")
print("--------------------")
print("Name: Asha")
print("Course: Python Beginner")
print("College: Green Valley College, Main Campus")
print("My Goal: Learn Python, build projects, and help others")
print("Favourite subject: Mathematics")
print("Languages I want to learn:")
print("Python", "JavaScript", "SQL", sep=", ")
print("Great work, keep learning!")
"#
        .to_string()
    }

    fn project_output_sample() -> String {
        r#"====================
MY INTRODUCTION
--------------------
Name: Asha
Course: Python Beginner
College: Green Valley College, Main Campus
My Goal: Learn Python, build projects, and help others
Favourite subject: Mathematics
Languages I want to learn:
Python, JavaScript, SQL
Great work, keep learning!
"#
        .to_string()
    }

    #[test]
    fn project_steps_have_three_hints_each() {
        assert_eq!(PROJECT_STEPS.len(), PROJECT_STEPS_LEN);
        for step in PROJECT_STEPS {
            assert_eq!(step.hints.len(), 3, "{}", step.title);
            assert!(step.instructions.len() >= 3, "{}", step.title);
            assert!(!step.objective.is_empty(), "{}", step.title);
            assert!(!step.expected.is_empty(), "{}", step.title);
        }
    }

    #[test]
    fn project_validator_accepts_a_complete_program() {
        let source = project_source_sample();
        let output = project_output_sample();
        for step in 0..PROJECT_STEPS.len() {
            let (passed, feedback) = validate_project_step(step, &source, &output, "");
            assert!(passed, "step {}: {feedback}", step + 1);
        }
    }

    #[test]
    fn project_step_five_ignores_comma_heavy_earlier_lines() {
        let source = project_source_sample();
        let output = project_output_sample();
        let (passed, feedback) = validate_project_step(4, &source, &output, "");
        assert!(passed, "{feedback}");
    }

    #[test]
    fn project_step_five_requires_the_language_line_to_follow_the_label() {
        let source = project_source_sample();
        let output = project_output_sample().replace(
            "Languages I want to learn:
Python, JavaScript, SQL",
            "Languages I want to learn:
(blank)
Python, JavaScript, SQL",
        );
        let (passed, feedback) = validate_project_step(4, &source, &output, "");
        assert!(!passed);
        assert!(feedback.contains("next non-empty line"), "{feedback}");
    }

    #[test]
    fn project_step_two_requires_exact_field_labels() {
        let source = project_source_sample();
        let output = project_output_sample().replace("Name: Asha", "name: Asha");
        let (passed, feedback) = validate_project_step(1, &source, &output, "");
        assert!(!passed);
        assert!(feedback.contains("exact labels"), "{feedback}");

        let output = project_output_sample().replace("Course: Python Beginner", "Course : Python Beginner");
        let (passed, _) = validate_project_step(1, &source, &output, "");
        assert!(!passed);
    }

    #[test]
    fn project_step_six_accepts_any_short_encouraging_sentence() {
        let source = project_source_sample();
        let output = project_output_sample();
        assert!(validate_project_step(5, &source, &output, "").0);

        let output = project_output_sample().replace("Great work, keep learning!", "Great work, keep learning");
        let (passed, feedback) = validate_project_step(5, &source, &output, "");
        assert!(!passed);
        assert!(feedback.contains("end with ! or ."), "{feedback}");

        let output = project_output_sample().replace("Great work, keep learning!", "My Goal: Learn Python.");
        let (passed, _) = validate_project_step(5, &source, &output, "");
        assert!(!passed);
    }

    #[test]
    fn project_step_seven_requires_adjacent_separators() {
        let source = project_source_sample();
        let output = project_output_sample()
            .replace(
                "MY INTRODUCTION
--------------------
Name: Asha",
                "MY INTRODUCTION
Name: Asha",
            )
            .replace(
                "Great work, keep learning!",
                "--------------------
Great work, keep learning!",
            );
        let (passed, feedback) = validate_project_step(6, &source, &output, "");
        assert!(!passed);
        assert!(feedback.contains("directly below"), "{feedback}");

        let output = project_output_sample().replace("--------------------", "********");
        let (passed, _) = validate_project_step(6, &source, &output, "");
        assert!(!passed);

        let output = project_output_sample().replace("--------------------", "-------");
        let (passed, _) = validate_project_step(6, &source, &output, "");
        assert!(!passed);
    }

    #[test]
    fn guided_solutions_satisfy_validators() {
        for lesson in all_guided_lessons() {
            for step in lesson.steps {
                match step.kind {
                    GuidedKind::Choice => {
                        let (passed, _) = validate_guided_choice(step, step.correct);
                        assert!(passed, "{}:{} choice solution", lesson.sort_order, step.id);
                        for option in step.options {
                            if option.value != step.correct {
                                let (passed, feedback) = validate_guided_choice(step, option.value);
                                assert!(!passed);
                                assert_eq!(feedback, option.feedback);
                            }
                        }
                    }
                    GuidedKind::Text => {
                        if !step.solution_answer.is_empty() {
                            let (passed, feedback) =
                                validate_guided_text(lesson.sort_order, step, step.solution_answer);
                            assert!(
                                passed,
                                "{}:{} text solution failed: {}",
                                lesson.sort_order, step.id, feedback
                            );
                        }
                    }
                    GuidedKind::Code | GuidedKind::Debug => {
                        if !step.solution_code.is_empty() {
                            // validate with a run whose stdout is the expected output
                            let stdout = step
                                .expected_output
                                .unwrap_or_else(|| {
                                    step.check
                                        .as_ref()
                                        .map(|c| c.example_output)
                                        .unwrap_or("")
                                })
                                .to_string();
                            let run = RunResult {
                                ok: true,
                                stdout,
                                stderr: String::new(),
                                error: String::new(),
                            };
                            let (passed, feedback) = validate_guided_code(
                                lesson.sort_order,
                                step,
                                step.solution_code,
                                &run,
                            );
                            assert!(
                                passed,
                                "{}:{} code solution failed: {}",
                                lesson.sort_order, step.id, feedback
                            );
                        }
                    }
                    _ => {}
                }
            }
        }
    }

    #[test]
    fn guided_progress_rules() {
        let lesson = &PYTHON_MODULE_ONE_LESSONS[0];
        let mut rng = Mulberry32::new(42);
        let progress = create_guided_progress(lesson, &mut rng);
        assert!(!guided_lesson_is_complete(lesson, &progress));
        assert!(guided_step_unlocked(lesson, 0, &progress.completed_step_ids));
        assert!(!guided_step_unlocked(lesson, 1, &progress.completed_step_ids));
        assert!(valid_guided_progress(lesson, &progress));

        let mut complete = progress.clone();
        complete.completed_step_ids = lesson.steps.iter().map(|s| s.id.to_string()).collect();
        assert!(guided_lesson_is_complete(lesson, &complete));

        // out-of-order completion is invalid
        let mut bad = progress.clone();
        bad.completed_step_ids = vec![lesson.steps[2].id.to_string()];
        assert!(!valid_guided_progress(lesson, &bad));

        // JSON round trip keeps camelCase keys
        let json = guided_progress_to_json(lesson, &progress).expect("json");
        assert!(json.contains("\"activeStepId\""));
        let mut rng2 = Mulberry32::new(7);
        let loaded = parse_guided_progress(lesson, &json, &mut rng2).expect("parse");
        assert_eq!(loaded.active_step_id, progress.active_step_id);
        assert_eq!(loaded.option_orders.len(), progress.option_orders.len());
    }

    #[test]
    fn guided_shuffle_is_permutation_and_balanced() {
        let lesson = &PYTHON_MODULE_ONE_LESSONS[0];
        let mut rng = Mulberry32::new(1234);
        let progress = create_guided_progress(lesson, &mut rng);
        let choice_steps: Vec<&GuidedStep> = lesson
            .steps
            .iter()
            .filter(|s| s.kind == GuidedKind::Choice)
            .collect();
        let mut positions: Vec<usize> = Vec::new();
        for step in &choice_steps {
            let order = &progress.option_orders[step.id];
            let mut sorted = order.clone();
            sorted.sort();
            let mut expected: Vec<String> = step.options.iter().map(|o| o.value.to_string()).collect();
            expected.sort();
            assert_eq!(sorted, expected);
            let pos = order.iter().position(|v| v == step.correct).unwrap();
            positions.push(pos);
        }
        positions.sort();
        assert_eq!(positions.len(), choice_steps.len());
        assert!(positions.iter().all(|position| *position < 4));
        // The planner balances correct-answer positions across the lesson:
        // each position is used about equally often.
        let counts: Vec<usize> = (0..4)
            .map(|position| positions.iter().filter(|value| **value == position).count())
            .collect();
        assert!(
            counts.iter().max().unwrap() - counts.iter().min().unwrap() <= 1,
            "positions are unbalanced: {positions:?}"
        );
        // determinism with same seed
        let mut rng_a = Mulberry32::new(99);
        let p1 = create_guided_progress(lesson, &mut rng_a);
        let mut rng_b = Mulberry32::new(99);
        let p2 = create_guided_progress(lesson, &mut rng_b);
        assert_eq!(p1.option_orders, p2.option_orders);
    }

    #[test]
    fn guided_regex_subset() {
        assert!(regex_search("\\bprint\\s*\\(", "", "print(\"x\")"));
        assert!(!regex_search("\\bprint\\s*\\(", "", "Print(\"x\")"));
        assert!(regex_search("\\bPrint\\s*\\(", "i", "x = Print(1)"));
        assert!(regex_search("^\\s*//", "m", "x\n  // comment"));
        assert!(regex_search("^(?:.*\\n.*\\n.*)$", "s", "a\nb\nc"));
        assert!(!regex_search("^(?:.*\\n.*\\n.*)$", "s", "a\nb"));
        assert!(regex_search("\\bsep\\s*=\\s*[\"']-[\"']", "", "print(1, sep=\"-\")"));
        assert!(regex_search("NameError.*name ['\"]?(Print|Println|PRINT)", "i", "NameError: name 'Print' is not defined"));
        assert!(regex_search("[a-c]+", "", "zzabczz"));
        assert!(!regex_search("[a-c]+", "", "zzz"));
        assert!(regex_search("\\bscore\\s*=\\s*80\\b", "", "score = 80"));
        assert!(regex_search("\\n[ \\t]+print\\s*\\(\\s*[\"']Pass[\"']\\s*\\)", "", "if x:\n    print(\"Pass\")"));
        let _ = empty_run();
    }

    #[test]
    fn guided_source_rules_match_solutions() {
        let mut checked = 0usize;
        for lesson in all_guided_lessons() {
            for step in lesson.steps {
                let Some(check) = &step.check else { continue };
                if step.solution_code.is_empty() {
                    continue;
                }
                for rule in check.source_requires {
                    assert!(
                        regex_search(rule.pattern, rule.flags, step.solution_code),
                        "{}:{} sourceRequires {:?} must match the solution code",
                        lesson.sort_order, step.id, rule.pattern
                    );
                    checked += 1;
                }
                for rule in check.source_forbids {
                    assert!(
                        !regex_search(rule.pattern, rule.flags, step.solution_code),
                        "{}:{} sourceForbids {:?} must not match the solution code",
                        lesson.sort_order, step.id, rule.pattern
                    );
                    checked += 1;
                }
                if !check.output_pattern.is_empty() {
                    let out = step.expected_output.unwrap_or(check.example_output);
                    assert!(
                        regex_search(check.output_pattern, check.output_pattern_flags, out),
                        "{}:{} outputPattern {:?} must match its expected output",
                        lesson.sort_order, step.id, check.output_pattern
                    );
                    checked += 1;
                }
            }
        }
        assert!(checked >= 17, "all curriculum patterns exercised, got {checked}");
    }
    #[cfg(feature = "ssr")]
    fn run_sandbox_blocking(source: &str) -> RunResult {
        use std::future::Future;
        use std::pin::Pin;
        use std::task::{Context, Poll, Waker};
        let fut = run_python_sandbox(source);
        let waker = Waker::noop();
        let mut cx = Context::from_waker(&waker);
        let mut pinned: Pin<Box<dyn Future<Output = RunResult>>> = Box::pin(fut);
        match pinned.as_mut().poll(&mut cx) {
            Poll::Ready(result) => result,
            Poll::Pending => panic!("sandbox future must complete in one poll (no awaits inside)"),
        }
    }

    #[cfg(feature = "ssr")]
    #[test]
    fn guided_sandbox_parity_solutions() {
        // Parity corpus: every code/debug solution (which passes under the static
        // Pyodide worker in JS tests) must run in the Rust sandbox and produce
        // exactly its expected output where one is specified.
        let mut checked = 0usize;
        for lesson in all_guided_lessons() {
            for step in lesson.steps {
                if step.kind != GuidedKind::Code && step.kind != GuidedKind::Debug {
                    continue;
                }
                if step.solution_code.is_empty() {
                    continue;
                }
                let run = run_sandbox_blocking(step.solution_code);
                assert!(
                    run.ok,
                    "{}:{} solution failed to run in Rust sandbox: {}",
                    lesson.sort_order, step.id, run.error
                );
                if let Some(expected) = step.expected_output {
                    assert_eq!(
                        normalize_guided_output(&run.stdout),
                        normalize_guided_output(expected),
                        "{}:{} sandbox stdout != expected (Pyodide parity)",
                        lesson.sort_order, step.id
                    );
                }
                checked += 1;
            }
        }
        assert_eq!(checked, 62, "16 Module 1 + 15 Module 2 + 31 Module 3 code/debug solutions exercised");
    }

    #[cfg(feature = "ssr")]
    #[test]
    fn guided_sandbox_debug_starters_fail() {
        let mut checked = 0usize;
        for lesson in all_guided_lessons() {
            for step in lesson.steps {
                if step.kind != GuidedKind::Debug || step.starter_code.is_empty() {
                    continue;
                }
                let run = run_sandbox_blocking(step.starter_code);
                let (passed, _feedback) =
                    validate_guided_code(lesson.sort_order, step, step.starter_code, &run);
                assert!(
                    !passed,
                    "{}:{} debug starter must fail validation",
                    lesson.sort_order, step.id
                );
                checked += 1;
            }
        }
        assert!(
            checked >= 18,
            "expected at least 18 debug starters to be exercised, got {checked}"
        );
    }

    #[cfg(feature = "ssr")]
    #[test]
    fn guided_sandbox_documented_limits() {
        // The workspace now teaches the full beginner subset (arithmetic,
        // loops, functions, lists and dictionaries) while imports and other
        // unsafe operations stay blocked.
        let loop_run = run_sandbox_blocking("for i in range(3):\n    print(i)\n");
        assert!(loop_run.ok, "loops must run: {}", loop_run.error);
        assert_eq!(loop_run.stdout, "0\n1\n2\n");
        let arith_run = run_sandbox_blocking("print(1 + 2)\n");
        assert!(arith_run.ok, "arithmetic must run: {}", arith_run.error);
        assert_eq!(arith_run.stdout, "3\n");
        let import_run = run_sandbox_blocking("import math\nprint(1)\n");
        assert!(!import_run.ok && import_run.error.contains("imports"), "import rejection: {}", import_run.error);
        let ok_run = run_sandbox_blocking("name = \"Asha\"\nif name == \"Asha\":\n    print(\"hi\", name, sep=\"-\")\n");
        assert!(ok_run.ok, "allowed subset must run: {}", ok_run.error);
        assert_eq!(ok_run.stdout, "hi-Asha\n");
    }

    #[cfg(feature = "ssr")]
    #[test]
    fn guided_sandbox_module_2_3_features() {
        let cases: &[(&str, &str)] = &[
            ("total = 0\nfor value in range(1, 5):\n    total += value\nprint(total)\n", "10\n"),
            ("count = 3\nwhile count > 0:\n    print(count)\n    count -= 1\n", "3\n2\n1\n"),
            ("def double(value):\n    return value * 2\nprint(double(4))\n", "8\n"),
            ("def fact(n):\n    if n <= 1:\n        return 1\n    return n * fact(n - 1)\nprint(fact(5))\n", "120\n"),
            ("scores = [70, 82, 65]\nscores.append(90)\nprint(len(scores))\nprint(scores[-1])\n", "4\n90\n"),
            ("record = {\"name\": \"Asha\"}\nprint(record[\"name\"])\nprint(record.get(\"course\", \"Python\"))\n", "Asha\nPython\n"),
            ("name = \"Asha\"\nscore = 82\nprint(f\"{name}: {score}\")\n", "Asha: 82\n"),
            ("values = [70, 82, 65, 90]\nprint(sum(values))\nprint(round(sum(values) / len(values), 2))\n", "307\n76.75\n"),
            ("for label, score in [(\"A\", 70), (\"B\", 82)]:\n    print(label, score)\n", "A 70\nB 82\n"),
            ("counts = {}\nfor word in [\"Python\", \"C\", \"Python\"]:\n    counts[word] = counts.get(word, 0) + 1\nprint(counts[\"Python\"])\n", "2\n"),
        ];
        for (source, expected) in cases {
            let run = run_sandbox_blocking(source);
            assert!(run.ok, "feature case failed to run: {} :: {}", source.replace('\n', " | "), run.error);
            assert_eq!(run.stdout, *expected, "feature case stdout mismatch: {}", source.replace('\n', " | "));
        }
    }
    fn module2_project_source() -> &'static str {
        "print(\"====================\")\nprint(\"STUDY SESSION TRACKER\")\nprint(\"--------------------\")\nsessions_completed = 4\nbest_score = 82\nprint(\"Sessions completed:\", sessions_completed)\nprint(\"Best score:\", best_score)\nif best_score >= 90:\n    print(\"Result: Excellent\")\nelif best_score >= 60:\n    print(\"Result: Pass\")\nelse:\n    print(\"Result: Retry\")\nfor session in range(1, 5):\n    print(\"Session\", session, \"complete\")\nremaining = 3\nwhile remaining > 0:\n    print(\"Countdown:\", remaining)\n    remaining -= 1\ntotal = 0\nfor value in range(1, 11):\n    if value % 2 == 1:\n        continue\n    total += value\nprint(\"Even total:\", total)\nprint(\"Keep going!\")\n"
    }

    fn final_project_source() -> &'static str {
        "def greet(name):\n    return \"Welcome, \" + name + \"!\"\n\ndef grade_for(score):\n    if score >= 90:\n        return \"Excellent\"\n    elif score >= 60:\n        return \"Pass\"\n    else:\n        return \"Retry\"\n\ndef total_score(values):\n    total = 0\n    for value in values:\n        total += value\n    return total\n\ndef passed_count(values):\n    count = 0\n    for value in values:\n        if value >= 60:\n            count += 1\n    return count\n\ndef summary_line(passed, attempts):\n    return \"Passed \" + str(passed) + \" of \" + str(attempts) + \" subjects\"\n\nlearner = {\"name\": \"Asha\", \"course\": \"Python Beginner\", \"goal\": \"Build a study tracker\"}\nscores = [70, 82, 65, 90]\nlearner[\"scores\"] = scores\n\nprint(\"====================\")\nprint(\"STUDY PROGRESS TRACKER\")\nprint(\"--------------------\")\nprint(greet(\"Asha\"))\nprint(\"Course:\", learner[\"course\"])\nprint(\"Scores:\", learner[\"scores\"])\nprint(\"Attempts:\", len(learner[\"scores\"]))\nprint(\"Latest grade:\", grade_for(scores[-1]))\nprint(\"Total:\", total_score(scores))\nprint(\"Average:\", round(total_score(scores) / len(scores), 2))\nprint(\"Passed subjects:\", passed_count(scores))\nprint(summary_line(passed_count(scores), len(scores)))\nprint(\"Keep practising - you are improving!\")\n"
    }

    #[cfg(feature = "ssr")]
    #[test]
    fn module_projects_validate_and_run() {
        let module2 = project_def_by_module_lesson(2, 5).expect("module 2 project def");
        let module2_source = module2_project_source();
        let module2_output = "====================\nSTUDY SESSION TRACKER\n--------------------\nSessions completed: 4\nBest score: 82\nResult: Pass\nSession 1 complete\nSession 2 complete\nSession 3 complete\nSession 4 complete\nCountdown: 3\nCountdown: 2\nCountdown: 1\nEven total: 30\nKeep going!\n";
        let run2 = run_sandbox_blocking(module2_source);
        assert!(run2.ok, "module 2 project source must run: {}", run2.error);
        assert_eq!(normalize_guided_output(&run2.stdout), normalize_guided_output(module2_output));
        let (passed, feedback) = validate_project_step_for(module2, 5, module2_source, module2_output, "");
        assert!(passed, "module 2 project final step: {feedback}");
        let (passed, _) = validate_project_step_for(module2, 2, module2_source, module2_output, "");
        assert!(passed, "module 2 project cumulative steps 1-3");

        let final_project = project_def_by_module_lesson(3, 8).expect("final project def");
        let final_source = final_project_source();
        let final_output = "====================\nSTUDY PROGRESS TRACKER\n--------------------\nWelcome, Asha!\nCourse: Python Beginner\nScores: [70, 82, 65, 90]\nAttempts: 4\nLatest grade: Excellent\nTotal: 307\nAverage: 76.75\nPassed subjects: 4\nPassed 4 of 4 subjects\nKeep practising - you are improving!\n";
        let run3 = run_sandbox_blocking(final_source);
        assert!(run3.ok, "final project source must run: {}", run3.error);
        assert_eq!(normalize_guided_output(&run3.stdout), normalize_guided_output(final_output));
        let (passed, feedback) = validate_project_step_for(final_project, 6, final_source, final_output, "");
        assert!(passed, "final project step 7: {feedback}");
        let (passed, _) = validate_project_step_for(project_def_by_id("personal-introduction").unwrap(), 6, &project_source_sample(), &project_output_sample(), "");
        assert!(passed, "module 1 project still validates through the generic entry point");
    }

    #[cfg(feature = "ssr")]
    #[test]
    fn module_two_project_behavior_rejects_hardcoded_output_and_accepts_alternatives() {
        let runtime = tokio::runtime::Builder::new_current_thread()
            .build()
            .expect("create test runtime");
        let project = project_def_by_module_lesson(2, 5).expect("module 2 project def");
        let run = |source: &str| {
            let result = run_sandbox_blocking(source);
            assert!(result.ok, "project source must run: {} :: {}", result.error, source.replace('\n', " | "));
            result
        };

        let sample = module2_project_source();
        let sample_run = run(sample);
        let (passed, feedback) = runtime.block_on(validate_project_step_for_with_behavior(
            project,
            5,
            sample,
            &sample_run,
        ));
        assert!(passed, "sample project should pass behavior: {feedback}");

        let alternative = "print(\"====================\")\nprint(\"STUDY SESSION TRACKER\")\nprint(\"--------------------\")\nsessions_completed = 4\nbest_score = 82\nprint(f\"Sessions completed: {sessions_completed}\")\nprint(f\"Best score: {best_score}\")\nif best_score >= 90:\n    print(\"Result: Excellent\")\nelif best_score >= 60:\n    print(\"Result: Pass\")\nelse:\n    print(\"Result: Retry\")\nfor session in range(1, 5):\n    print(f\"Session {session} complete\")\nremaining = 3\nwhile remaining > 0:\n    print(f\"Countdown: {remaining}\")\n    remaining = remaining - 1\ntotal = 0\nfor value in range(1, 11):\n    if value % 2 != 0:\n        continue\n    total = total + value\nprint(f\"Even total: {total}\")\nprint(\"You can do this!\")\n";
        let alternative_run = run(alternative);
        let (passed, feedback) = runtime.block_on(validate_project_step_for_with_behavior(
            project,
            5,
            alternative,
            &alternative_run,
        ));
        assert!(passed, "equivalent implementation should pass: {feedback}");

        let hardcoded = "print(\"====================\")\nprint(\"STUDY SESSION TRACKER\")\nprint(\"--------------------\")\nsessions_completed = 4\nbest_score = 82\nprint(\"Sessions completed:\", sessions_completed)\nprint(\"Best score:\", best_score)\nprint(\"Result: Pass\")\nprint(\"Session 1 complete\")\nprint(\"Session 2 complete\")\nprint(\"Session 3 complete\")\nprint(\"Session 4 complete\")\nremaining = 3\nprint(\"Countdown: 3\")\nprint(\"Countdown: 2\")\nprint(\"Countdown: 1\")\nprint(\"Even total: 30\")\nprint(\"Keep going!\")\nif False:\n    pass\nelif True:\n    pass\nwhile False:\n    pass\nfor _ in range(1):\n    continue\n";
        let hardcoded_run = run(hardcoded);
        let (base_passed, _) =
            validate_project_step_for(project, 5, hardcoded, &hardcoded_run.stdout, "");
        assert!(base_passed, "hardcoded source should satisfy the old shape checks");
        let (passed, feedback) = runtime.block_on(validate_project_step_for_with_behavior(
            project,
            5,
            hardcoded,
            &hardcoded_run,
        ));
        assert!(!passed, "hardcoded sample output must fail behavior: {feedback}");

        let wrong_order = sample
            .replace("if best_score >= 90:", "if best_score >= 60:")
            .replace("elif best_score >= 60:", "elif best_score >= 90:");
        let wrong_order_run = run(&wrong_order);
        let (base_passed, _) =
            validate_project_step_for(project, 5, &wrong_order, &wrong_order_run.stdout, "");
        assert!(base_passed, "wrong branch order still matches the sample output");
        let (passed, _) = runtime.block_on(validate_project_step_for_with_behavior(
            project,
            5,
            &wrong_order,
            &wrong_order_run,
        ));
        assert!(!passed, "wrong branch order must fail a changed best score");
    }

    #[cfg(feature = "ssr")]
    #[test]
    fn module_three_code_solutions_pass_server_changed_input_checks() {
        let runtime = tokio::runtime::Builder::new_current_thread()
            .build()
            .expect("create test runtime");
        let mut checked = 0usize;
        for lesson in PYTHON_MODULE_THREE_LESSONS {
            for step in lesson.steps {
                if !matches!(step.kind, GuidedKind::Code | GuidedKind::Debug) {
                    continue;
                }
                let run = runtime.block_on(run_python_sandbox(step.solution_code));
                assert!(run.ok, "lesson {} step {} sample failed: {}", lesson.sort_order, step.id, run.error);
                let (passed, feedback) = runtime.block_on(validate_guided_activity_with_behavior(
                    3,
                    lesson.sort_order,
                    step,
                    "",
                    step.solution_code,
                    &run,
                ));
                assert!(passed, "lesson {} step {}: {feedback}", lesson.sort_order, step.id);
                checked += 1;
            }
        }
        assert!(checked >= 20, "expected broad Module 3 coverage, checked {checked} activities");
    }

    #[cfg(feature = "ssr")]
    #[test]
    fn module_three_l4_dictionary_activities_reject_hardcoded_answers_and_accept_equivalents() {
        let runtime = tokio::runtime::Builder::new_current_thread()
            .build()
            .expect("create test runtime");
        let cases = [
            (
                4u32,
                "debug-keyerror",
                "counts = {}\nfor word in [\"Python\", \"C\", \"Python\"]:\n    counts[word] = counts.get(word, 0) + 1\nprint(0)\n",
                false,
            ),
            (
                4,
                "debug-keyerror",
                "counts = {}\nfor word in [\"Python\", \"C\", \"Python\"]:\n    counts[word] = counts.get(word, 0) + 1\nif \"Java\" in counts:\n    print(counts[\"Java\"])\nelse:\n    print(0)\n",
                true,
            ),
            (
                4,
                "independent-count",
                "counts = {\"Python\": 2, \"C\": 1}\ncounts.get(\"unused\", 0)\nprint(counts[\"Python\"])\n",
                false,
            ),
            (
                4,
                "independent-count",
                "words = [\"Python\", \"C\", \"Python\"]\ncounts = {}\nfor word in words:\n    seen = counts.get(word, 0)\n    counts[word] = seen + 1\nprint(counts[\"Python\"])\n",
                true,
            ),
        ];
        for (lesson_sort, step_id, source, expected) in cases {
            let lesson = PYTHON_MODULE_THREE_LESSONS
                .iter()
                .find(|lesson| lesson.sort_order == lesson_sort)
                .expect("module 3 lesson");
            let step = lesson
                .steps
                .iter()
                .find(|step| step.id == step_id)
                .expect("activity step");
            let run = runtime.block_on(run_python_sandbox(source));
            assert!(run.ok, "{} should run: {}", step_id, run.error);
            let (passed, feedback) = runtime.block_on(validate_guided_activity_with_behavior(
                3,
                lesson_sort,
                step,
                "",
                source,
                &run,
            ));
            assert_eq!(
                passed,
                expected,
                "{} {}: {}",
                step_id,
                if expected {
                    "should accept this equivalent implementation"
                } else {
                    "must reject a hardcoded answer"
                },
                feedback
            );
        }
    }

    #[cfg(feature = "ssr")]
    #[test]
    fn final_project_changed_inputs_reject_hardcoded_and_wrong_boundary_answers() {
        let runtime = tokio::runtime::Builder::new_current_thread()
            .build()
            .expect("create test runtime");
        let project = project_def_by_id("study-progress-tracker").expect("final project");
        let sample = final_project_source();
        let sample_run = run_sandbox_blocking(sample);
        assert!(sample_run.ok, "sample project should run: {}", sample_run.error);
        for step_index in 0..project.steps.len() {
            let (passed, feedback) = runtime.block_on(validate_project_step_for_with_behavior(
                project,
                step_index,
                sample,
                &sample_run,
            ));
            assert!(passed, "sample checkpoint {}: {feedback}", step_index + 1);
        }

        let hardcoded_greeting = sample.replace(
            "return \"Welcome, \" + name + \"!\"",
            "return \"Welcome, Asha!\"",
        );
        let hardcoded_grade = sample.replace(
            "    if score >= 90:\n        return \"Excellent\"\n    elif score >= 60:\n        return \"Pass\"\n    else:\n        return \"Retry\"",
            "    if score >= 90:\n        return \"Excellent\"\n    elif score >= 60:\n        return \"Excellent\"\n    else:\n        return \"Excellent\"",
        );
        let wrong_count = sample.replace(
            "        if value >= 60:\n            count += 1",
            "        if value >= 0:\n            count += 1",
        );
        for (label, source, step_index) in [
            ("hardcoded greeting", hardcoded_greeting, 0usize),
            ("hardcoded grade", hardcoded_grade, 3usize),
            ("wrong pass boundary", wrong_count, 5usize),
        ] {
            let run = run_sandbox_blocking(&source);
            assert!(run.ok, "{label} sample should still run: {}", run.error);
            assert!(validate_project_step_for(project, step_index, &source, &run.stdout, "").0,
                "{label} should retain the original sample result to prove the changed-input check is doing the work");
            let (passed, _) = runtime.block_on(validate_project_step_for_with_behavior(
                project,
                step_index,
                &source,
                &run,
            ));
            assert!(!passed, "{label} incorrectly passed changed-input validation");
        }

        let alternative_accumulator = sample
            .replace("total += value", "total = total + value")
            .replace("count += 1", "count = count + 1");
        let alternate_run = run_sandbox_blocking(&alternative_accumulator);
        assert!(alternate_run.ok, "alternative accumulator should run: {}", alternate_run.error);
        let (passed, feedback) = runtime.block_on(validate_project_step_for_with_behavior(
            project,
            project.steps.len() - 1,
            &alternative_accumulator,
            &alternate_run,
        ));
        assert!(passed, "equivalent accumulator syntax should pass: {feedback}");
    }

    #[cfg(feature = "ssr")]
    #[test]
    fn every_project_checkpoint_validates_the_accumulated_program() {
        let samples = [
            ("personal-introduction", project_source_sample()),
            ("study-session-tracker", module2_project_source().to_string()),
            ("study-progress-tracker", final_project_source().to_string()),
        ];
        for (id, source) in samples {
            let project = project_def_by_id(id).expect("known project");
            let run = run_sandbox_blocking(&source);
            assert!(run.ok, "{id}: sample program must run: {}", run.error);
            assert!(!run.stdout.is_empty(), "{id}: sample program must produce output");
            for index in 0..project.steps.len() {
                let (passed, feedback) =
                    validate_project_step_for(project, index, &source, &run.stdout, "");
                assert!(passed, "{id} checkpoint {}: {feedback}", index + 1);
                let (empty_passed, _) = validate_project_step_for(project, index, "", "", "");
                assert!(!empty_passed, "{id} checkpoint {} accepted empty code", index + 1);
            }
            // The workspace keeps one program and extends it: checkpoints are
            // bounded by this project's own step count, not Module 1's seven.
            let mut progress = ProjectProgress {
                version: 1,
                active_step: 0,
                draft: project.initial_code.to_string(),
                completed_code: Vec::new(),
            };
            for index in 0..project.steps.len() {
                progress.completed_code.push(source.clone());
                progress.active_step = index;
                progress.draft = source.clone();
                assert!(
                    valid_project_progress_for(&progress, project.steps.len()),
                    "{id} checkpoint {index} must be valid"
                );
                assert_eq!(
                    is_project_complete_for(&progress, project.steps.len()),
                    index + 1 == project.steps.len(),
                    "{id} completes exactly at its last checkpoint"
                );
                let local_json = project_progress_to_json_for(&progress, project.steps.len())
                    .expect("checkpoint json");
                let restored = parse_project_progress_for(&local_json, project.steps.len())
                    .expect("checkpoint restore");
                assert_eq!(restored.completed_code.len(), index + 1);
                assert_eq!(restored.draft, source);
            }
            assert!(
                is_project_complete_for(&progress, project.steps.len()),
                "{id} must complete after its last checkpoint"
            );
            progress.completed_code.push(source.clone());
            progress.active_step = project.steps.len();
            assert!(
                !valid_project_progress_for(&progress, project.steps.len()),
                "{id} must reject a checkpoint beyond its step count"
            );
        }
    }

    #[test]
    fn server_progress_restores_only_when_local_has_nothing_newer() {
        let initial = "# Personal Introduction Generator\n";
        let local_empty = ProjectProgress { version: 1, active_step: 0, draft: initial.to_string(), completed_code: Vec::new() };
        let server_draft = ProjectProgress { version: 1, active_step: 0, draft: "print(1)".to_string(), completed_code: Vec::new() };
        assert!(should_restore_project_progress(&local_empty, &server_draft, initial));
        let local_ahead = ProjectProgress { version: 1, active_step: 1, draft: "x".to_string(), completed_code: vec!["x".to_string()] };
        let server_behind = ProjectProgress { version: 1, active_step: 0, draft: initial.to_string(), completed_code: Vec::new() };
        assert!(!should_restore_project_progress(&local_ahead, &server_behind, initial));
        let server_ahead = ProjectProgress { version: 1, active_step: 2, draft: "y".to_string(), completed_code: vec!["x".to_string(), "y".to_string()] };
        assert!(should_restore_project_progress(&local_ahead, &server_ahead, initial));
        let local_same = ProjectProgress { version: 1, active_step: 1, draft: "local".to_string(), completed_code: vec!["x".to_string()] };
        let server_same = ProjectProgress { version: 1, active_step: 1, draft: "server".to_string(), completed_code: vec!["x".to_string()] };
        assert!(!should_restore_project_progress(&local_same, &server_same, initial));
    }

    #[test]
    fn project_progress_rules() {
        let good = ProjectProgress {
            version: 1,
            active_step: 1,
            draft: "print(1)".to_string(),
            completed_code: vec!["x".to_string()],
        };
        assert!(valid_project_progress(&good));
        let json = project_progress_to_json(&good).expect("json");
        assert!(json.contains("\"activeStep\""));
        assert!(json.contains("\"completedCode\""));
        let parsed = parse_project_progress(&json).expect("parse");
        assert_eq!(parsed.draft, "print(1)");
        assert!(parse_project_progress("{invalid").is_err());
        let mut bad = good.clone();
        bad.active_step = 5;
        assert!(!valid_project_progress(&bad));
        let bad_json = serde_json::to_string(&bad).expect("bad json");
        assert!(parse_project_progress(&bad_json).is_err());
        let mut complete = good.clone();
        complete.completed_code = vec!["x".to_string(); 7];
        complete.active_step = 6;
        assert!(is_project_complete(&complete));
        assert!(!is_project_complete(&good));
        assert_eq!(project_storage_key(Some("u1"), "l1").as_deref(), Some("edunexa:python-project:v1:u1:l1"));
        assert_eq!(guided_storage_key(Some("u1"), "l1").as_deref(), Some("edunexa:python-guided:v1:u1:l1"));
        // An empty or missing id must never produce a shared namespace.
        assert_eq!(project_storage_key(None, "l1"), None);
        assert_eq!(project_storage_key(Some(""), "l1"), None);
        assert_eq!(project_storage_key(Some("   "), "l1"), None);
        assert_eq!(guided_storage_key(None, "l1"), None);
        assert_eq!(guided_storage_key(Some(""), "l1"), None);
        assert_ne!(
            guided_storage_key(Some("student-a"), "l1"),
            guided_storage_key(Some("student-b"), "l1")
        );
    }

    #[cfg(feature = "ssr")]
    #[test]
    fn server_verified_rewards_never_award_on_failed_or_client_only_checks() {
        use crate::app::reward_policy::{award_route, AwardRoute, ServerVerifiedEvent};

        let mut guided_code_checked = false;
        let mut guided_debug_checked = false;
        for lesson in all_guided_lessons() {
            for step in lesson.steps {
                if !guided_code_checked
                    && step.kind == GuidedKind::Code
                    && !step.solution_code.is_empty()
                    && step.check.is_some()
                {
                    let solved = run_sandbox_blocking(step.solution_code);
                    let (passed, _) = validate_guided_activity(
                        lesson.sort_order,
                        step,
                        "",
                        step.solution_code,
                        &solved,
                    );
                    assert!(passed, "{}:{} guided solution must pass", lesson.sort_order, step.id);
                    assert_eq!(
                        award_route(ServerVerifiedEvent::GuidedCodeCheck { passed }),
                        AwardRoute::DeferredNoSecureServerWritePath,
                        "passing guided validation has no secure server-to-DB write path yet"
                    );

                    let failed_run = RunResult {
                        ok: false,
                        stdout: String::new(),
                        stderr: String::new(),
                        error: "NameError: name 'Print' is not defined".to_string(),
                    };
                    let (failed, _) = validate_guided_activity(
                        lesson.sort_order,
                        step,
                        "",
                        step.starter_code,
                        &failed_run,
                    );
                    assert!(!failed, "{}:{} failing guided check must not pass", lesson.sort_order, step.id);
                    assert_eq!(
                        award_route(ServerVerifiedEvent::GuidedCodeCheck { passed: failed }),
                        AwardRoute::NotEligible
                    );
                    guided_code_checked = true;
                }

                if !guided_debug_checked
                    && step.kind == GuidedKind::Debug
                    && !step.starter_code.is_empty()
                {
                    let starter = run_sandbox_blocking(step.starter_code);
                    let (failed, _) = validate_guided_code(
                        lesson.sort_order,
                        step,
                        step.starter_code,
                        &starter,
                    );
                    assert!(!failed, "{}:{} debug starter must fail", lesson.sort_order, step.id);
                    assert_eq!(
                        award_route(ServerVerifiedEvent::GuidedDebugCheck { passed: failed }),
                        AwardRoute::NotEligible
                    );

                    if !step.solution_code.is_empty() {
                        let solved = run_sandbox_blocking(step.solution_code);
                        let (passed, _) = validate_guided_code(
                            lesson.sort_order,
                            step,
                            step.solution_code,
                            &solved,
                        );
                        assert!(passed, "{}:{} debug solution must pass", lesson.sort_order, step.id);
                        assert_eq!(
                            award_route(ServerVerifiedEvent::GuidedDebugCheck { passed }),
                            AwardRoute::DeferredNoSecureServerWritePath
                        );
                    }
                    guided_debug_checked = true;
                }
            }
        }
        assert!(guided_code_checked, "expected a guided code check case");
        assert!(guided_debug_checked, "expected a guided debug check case");

        let module2 = project_def_by_module_lesson(2, 5).expect("module 2 project def");
        let module2_source = module2_project_source();
        let module2_output = "====================\nSTUDY SESSION TRACKER\n--------------------\nSessions completed: 4\nBest score: 82\nResult: Pass\nSession 1 complete\nSession 2 complete\nSession 3 complete\nSession 4 complete\nCountdown: 3\nCountdown: 2\nCountdown: 1\nEven total: 30\nKeep going!\n";
        let (project_passed, feedback) =
            validate_project_step_for(module2, 5, module2_source, module2_output, "");
        assert!(project_passed, "module 2 project must validate: {feedback}");
        assert_eq!(
            award_route(ServerVerifiedEvent::ProjectValidation {
                passed: project_passed,
            }),
            AwardRoute::DeferredNoSecureServerWritePath,
            "passing project validation has no secure server-to-DB write path yet"
        );

        let (project_failed, _) = validate_project_step_for(module2, 5, "", "", "");
        assert!(!project_failed, "empty project code must fail validation");
        assert_eq!(
            award_route(ServerVerifiedEvent::ProjectValidation {
                passed: project_failed,
            }),
            AwardRoute::NotEligible
        );
    }
}

/// Shared, reactive source of truth for completed lesson ids inside the
/// course player. Every progress counter and outline badge reads it, and the
/// guided player only updates it after a completion POST succeeds.
#[derive(Clone, Copy)]
struct CourseCompletion(RwSignal<std::collections::BTreeSet<String>>);

impl CourseCompletion {
    fn contains(self, lesson_id: &str) -> bool {
        self.0.get().contains(lesson_id)
    }

    fn mark_completed(self, lesson_id: &str) {
        self.0.update(|set| {
            set.insert(lesson_id.to_string());
        });
    }

    fn count(self, lesson_ids: &[String]) -> usize {
        let set = self.0.get();
        lesson_ids.iter().filter(|id| set.contains(*id)).count()
    }
}

fn progress_widget_reactive<F>(completed: F, total: usize, label: &str, class_name: &str) -> AnyView
where
    F: Fn() -> usize + Clone + Send + 'static,
{
    let label = label.to_string();
    let class_name = class_name.to_string();
    let label_text = label.clone();
    let label_aria = label.clone();
    let completed_value = completed.clone();
    let completed_aria = completed.clone();
    let completed_bar = completed.clone();
    view! {
        <div class=class_name>
            <div class="course-learning-progress-copy">
                <span>{label_text}</span>
                <span class="course-learning-progress-value">{move || {
                    let count = completed_value();
                    if total > 0 {
                        format!("{} of {} · {}%", count, total, progress_percent((count, total)))
                    } else {
                        "No published lessons".to_string()
                    }
                }}</span>
            </div>
            <div
                class="course-learning-progress-track"
                role="progressbar"
                aria-label=format!("{label_aria} completion")
                aria-valuemin="0"
                aria-valuemax="100"
                aria-valuenow=move || progress_percent((completed_aria(), total)).to_string()
            >
                <span class="course-learning-progress-bar" style=move || format!("width: {}%;", progress_percent((completed_bar(), total)))></span>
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
                                        <span style="white-space: pre-wrap;">{option.label}</span>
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

fn project_workspace(
    course: &Course,
    back_href: &str,
    project_action_url: &str,
    project: &ProjectDef,
    state: &ProjectState,
) -> AnyView {
    let steps_len = project.steps.len();
    let active = state.active_step.min(steps_len - 1);
    let step = &project.steps[active];
    let brief = project.brief;
    let completed_count = state.completed_code.len();
    let effective_feedback = if state.feedback.is_empty() && completed_count == steps_len {
        format!(
            "All {} steps are complete. This project's completion and checkpoints are saved for this session.",
            steps_len
        )
    } else {
        state.feedback.clone()
    };
    let effective_kind = if state.feedback.is_empty() && completed_count == steps_len {
        "success".to_string()
    } else {
        state.feedback_kind.clone()
    };
    let next_disabled =
        active + 1 >= completed_count + 1 || active >= steps_len - 1 || completed_count <= active;
    let console_text = if state.output.is_empty() && state.error_text.is_empty() {
        "Run your code to see output.".to_string()
    } else {
        state.output.clone()
    };
    view! {
        <div class="python-project-workspace" aria-label=format!("{} coding workspace", project.title)>
            <nav class="python-project-steps-top" aria-label="Project steps">
                {project.steps.iter().enumerate().map(|(idx, step_info)| {
                    let completed = idx < completed_count;
                    let locked = idx > completed_count;
                    let current = idx == active;
                    let step_label = format!("{}  {}", if completed { "✓".to_string() } else { format!("{}", idx + 1) }, step_info.title);
                    view! {
                        <button
                            class=if completed { "python-project-step-button top completed" } else if current { "python-project-step-button top current" } else { "python-project-step-button top" }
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
            <section class="python-project-instructions">
                <header class="python-project-instruction-header">
                    <a class="btn btn-outline btn-sm" href=back_href.to_string()>"Back to lesson"</a>
                    <p class="course-learning-eyebrow">{project.sidebar_label}</p>
                    <p class="python-project-course-title">{course.title.clone().unwrap_or_else(|| "Python Beginner".to_string())}</p>
                </header>
                <h1 class="python-project-heading" tabindex="-1">{project.title}</h1>

                <p class="python-project-step-count">{format!("{} of {} steps complete · saved for this session", completed_count, steps_len)}</p>
                <div class="python-project-progress-track" role="progressbar" aria-label="Project steps completed" aria-valuemin="0" aria-valuemax=steps_len.to_string() aria-valuenow=format!("{completed_count}")>
                    <span class="python-project-progress-bar" style=format!("width: {}%;", if steps_len == 0 { 0 } else { completed_count * 100 / steps_len })></span>
                </div>
                <div class="python-project-step-content">
                    <p class="python-project-step-eyebrow">{format!("STEP {} OF {}", active + 1, steps_len)}</p>
                    <h2 class="python-project-step-title">{format!("Step {}: {}", active + 1, step.title)}</h2>
                    {(active == 0).then(|| view! {
                        <div class="python-project-intro">
                            <h3 class="python-project-section-title">"About this project"</h3>
                            <p class="python-project-brief-copy">{brief.objective}</p>
                            <p class="python-project-brief-copy">{brief.scenario}</p>
                        </div>
                    }).into_any()}
                    <h3 class="python-project-section-title">"Your task"</h3>
                    <ol class="python-project-instructions-list">
                        {step.instructions.iter().map(|ins| view! { <li>{*ins}</li> }.into_any()).collect::<Vec<_>>()}
                    </ol>
                    <h3 class="python-project-section-title">"Expected output"</h3>
                    <p class="python-project-expected">{step.expected}</p>
                </div>
                <details class="python-project-hints">
                    <summary class="python-project-hint-button">"Show hints"</summary>
                    <ol class="python-project-hint-list">
                        {step.hints.iter().map(|hint| view! { <li>{*hint}</li> }.into_any()).collect::<Vec<_>>()}
                    </ol>
                </details>

                <p class=format!("python-project-feedback{}", if effective_kind.is_empty() { "".to_string() } else { format!(" {effective_kind}") }) role="status" aria-live="polite">{effective_feedback}</p>
                <p class="python-project-storage-notice" role="status" hidden=true>{""}</p>
                <div class="python-project-step-navigation">
                    <button class="btn btn-outline btn-sm" type="submit" form="projectForm" name="action" value="previous" disabled=active == 0>"Previous step"</button>
                    <button class="btn btn-primary btn-sm" type="submit" form="projectForm" name="action" value="next" disabled=next_disabled>"Continue"</button>
                </div>
                <form id="projectForm" method="post" action=project_action_url.to_string() style="display:contents">
                    <input type="hidden" name="step" value=format!("{}", active) />
                </form>
            </section>
            <section class="python-project-editor-pane">
                <header class="python-project-editor-header">
                    <p class="python-project-section-title">"Your code"</p>
                    <span class="python-project-filename">{project.filename}</span>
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
                        <span class="python-project-runtime-label">"Python · EduNexa sandbox"</span>
                    </header>
                    <pre class="python-project-console-output" role="log" aria-live="polite">{console_text}</pre>
                    <pre class="python-project-console-error" role="alert">{state.error_text.clone()}</pre>
                </section>
            </section>
        </div>
    }.into_any()
}
// === Guided lesson view (Python Module 1) ===
// Reactive port of mountPythonGuidedLesson (python-guided.mjs). SSR renders the
// default-progress shell; hydration loads localStorage progress and upgrades in place.

#[cfg(feature = "hydrate")]
fn guided_storage_get(key: &str) -> Option<Option<String>> {
    let window = web_sys::window()?;
    let storage = window.local_storage().ok().flatten()?;
    Some(storage.get_item(key).ok().flatten())
}


#[cfg(feature = "hydrate")]
fn guided_storage_set(key: &str, value: &str) -> bool {
    let Some(window) = web_sys::window() else { return false };
    let Some(Some(storage)) = window.local_storage().ok() else {
        return false;
    };
    storage.set_item(key, value).is_ok()
}

#[cfg(not(feature = "hydrate"))]
fn guided_storage_set(_key: &str, _value: &str) -> bool {
    false
}

#[cfg(feature = "hydrate")]
fn guided_storage_remove(key: &str) {
    if let Some(window) = web_sys::window() {
        if let Ok(Some(storage)) = window.local_storage() {
            let _ = storage.remove_item(key);
        }
    }
}

#[cfg(not(feature = "hydrate"))]
fn guided_storage_remove(_key: &str) {}

#[cfg(feature = "hydrate")]
async fn guided_post_json(url: &str, payload: &serde_json::Value) -> Option<serde_json::Value> {
    use wasm_bindgen::JsCast;
    let window = web_sys::window()?;
    let init = web_sys::RequestInit::new();
    init.set_method("POST");
    let headers = web_sys::Headers::new().ok()?;
    let _ = headers.append("Content-Type", "application/json");
    init.set_headers(&headers);
    init.set_credentials(web_sys::RequestCredentials::Include);
    init.set_body(&wasm_bindgen::JsValue::from_str(&payload.to_string()));
    let promise = window.fetch_with_str_and_init(url, &init);
    let resp_value = wasm_bindgen_futures::JsFuture::from(promise).await.ok()?;
    let response: web_sys::Response = resp_value.dyn_into().ok()?;
    let status = response.status();
    let text_promise = response.text().ok()?;
    let text_value = wasm_bindgen_futures::JsFuture::from(text_promise).await.ok()?;
    let text = text_value.as_string()?;
    match serde_json::from_str(&text) {
        Ok(value) => Some(value),
        Err(_) => {
            let message = format!(
                "The server returned an unexpected response (HTTP {status}). Please refresh the page and try again."
            );
            Some(serde_json::json!({
                "ok": false,
                "stdout": "",
                "stderr": "",
                "error": message,
                "passed": false,
                "feedback": message,
            }))
        }
    }
}


#[cfg(feature = "hydrate")]
async fn learning_state_load(url: &str, kind: &str) -> Option<serde_json::Value> {
    let response = guided_post_json(
        url,
        &serde_json::json!({ "kind": kind, "action": "load" }),
    )
    .await?;
    if response.get("ok").and_then(|value| value.as_bool()) == Some(true) {
        response
            .get("state")
            .cloned()
            .filter(|state| !state.is_null())
    } else {
        None
    }
}

#[cfg(not(feature = "hydrate"))]
async fn learning_state_load(_url: &str, _kind: &str) -> Option<serde_json::Value> {
    None
}

#[cfg(feature = "hydrate")]
async fn learning_state_save(url: &str, kind: &str, state: serde_json::Value) -> bool {
    guided_post_json(
        url,
        &serde_json::json!({ "kind": kind, "action": "save", "state": state }),
    )
    .await
    .map(|response| response.get("ok").and_then(|value| value.as_bool()).unwrap_or(false))
    .unwrap_or(false)
}

#[cfg(not(feature = "hydrate"))]
async fn learning_state_save(_url: &str, _kind: &str, _state: serde_json::Value) -> bool {
    false
}

#[cfg(feature = "hydrate")]
async fn guided_post_complete(url: &str) -> bool {
    // The handler answers JSON when the request is JSON, so success is the
    // server's explicit { "ok": true } rather than an inferred redirect URL.
    guided_post_json(url, &serde_json::json!({}))
        .await
        .map(|value| value.get("ok").and_then(|ok| ok.as_bool()).unwrap_or(false))
        .unwrap_or(false)
}


#[cfg(feature = "hydrate")]
fn guided_insert_tab() -> Option<String> {
    use wasm_bindgen::JsCast;
    let window = web_sys::window()?;
    let document = window.document()?;
    let active = document.active_element()?;
    let textarea: web_sys::HtmlTextAreaElement = active.dyn_into().ok()?;
    let start = textarea.selection_start().ok()?? as usize;
    let end = textarea.selection_end().ok()?? as usize;
    let value = textarea.value();
    if start > value.len() || end > value.len() {
        return None;
    }
    let mut new_value = String::with_capacity(value.len() + 4);
    new_value.push_str(&value[..start]);
    new_value.push_str("    ");
    new_value.push_str(&value[end..]);
    textarea.set_value(&new_value);
    let _ = textarea.set_selection_range((start + 4) as u32, (start + 4) as u32);
    Some(new_value)
}

#[cfg(not(feature = "hydrate"))]
fn guided_insert_tab() -> Option<String> {
    None
}

#[cfg(feature = "hydrate")]
fn guided_sync_editor_scroll(textarea_id: &str, highlight_id: &str) {
    use wasm_bindgen::JsCast;
    let Some(window) = web_sys::window() else { return };
    let Some(document) = window.document() else { return };
    let (Some(ta), Some(pre)) = (
        document.get_element_by_id(textarea_id),
        document.get_element_by_id(highlight_id),
    ) else {
        return;
    };
    let Ok(ta) = ta.dyn_into::<web_sys::HtmlTextAreaElement>() else {
        return;
    };
    let top = ta.scroll_top();
    let left = ta.scroll_left();
    let _ = js_sys::Reflect::set(&pre, &wasm_bindgen::JsValue::from_str("scrollTop"), &top.into());
    let _ = js_sys::Reflect::set(&pre, &wasm_bindgen::JsValue::from_str("scrollLeft"), &left.into());
}

#[cfg(not(feature = "hydrate"))]
fn guided_sync_editor_scroll(_textarea_id: &str, _highlight_id: &str) {}

pub fn highlight_python_spans(source: &str) -> Vec<(String, String)> {
    // Port of appendPythonCode token classes from lesson-markdown.js.
    const KEYWORDS: &[&str] = &[
        "and", "as", "assert", "async", "await", "break", "class", "continue", "def", "del",
        "elif", "else", "except", "False", "finally", "for", "from", "global", "if", "import",
        "in", "is", "lambda", "nonlocal", "not", "or", "pass", "raise", "return", "True",
        "try", "while", "with", "yield", "None",
    ];
    const BUILTINS: &[&str] = &[
        "abs", "bool", "dict", "float", "input", "int", "len", "list", "max", "min", "open",
        "print", "range", "set", "str", "sum", "tuple", "type",
    ];
    const OPERATORS: &[&str] = &[
        "==", "!=", "<=", ">=", "->", ":=", "+=", "-=", "*=", "/=", "%=", "**", "//", "+", "-",
        "*", "/", "%", "=", "<", ">",
    ];
    let chars: Vec<char> = source.chars().collect();
    let mut spans: Vec<(String, String)> = Vec::new();
    let mut plain = String::new();
    let mut i = 0usize;
    let flush_plain = |plain: &mut String, spans: &mut Vec<(String, String)>| {
        if !plain.is_empty() {
            spans.push((std::mem::take(plain), String::new()));
        }
    };
    while i < chars.len() {
        let c = chars[i];
        // comments
        if c == '#' {
            flush_plain(&mut plain, &mut spans);
            let start = i;
            while i < chars.len() && chars[i] != '\n' {
                i += 1;
            }
            spans.push((chars[start..i].iter().collect(), "lesson-token-comment".to_string()));
            continue;
        }
        // strings (triple or single)
        if c == '"' || c == '\'' {
            flush_plain(&mut plain, &mut spans);
            let quote = c;
            let triple = i + 2 < chars.len() && chars[i + 1] == quote && chars[i + 2] == quote;
            let start = i;
            if triple {
                i += 3;
                while i + 2 < chars.len() && !(chars[i] == quote && chars[i + 1] == quote && chars[i + 2] == quote) {
                    i += 1;
                }
                i = (i + 3).min(chars.len());
            } else {
                i += 1;
                while i < chars.len() {
                    if chars[i] == '\\' {
                        i = (i + 2).min(chars.len());
                        continue;
                    }
                    if chars[i] == quote {
                        i += 1;
                        break;
                    }
                    if chars[i] == '\n' {
                        break;
                    }
                    i += 1;
                }
            }
            spans.push((chars[start..i].iter().collect(), "lesson-token-string".to_string()));
            continue;
        }
        // numbers
        if c.is_ascii_digit() {
            flush_plain(&mut plain, &mut spans);
            let start = i;
            while i < chars.len() && chars[i].is_ascii_digit() {
                i += 1;
            }
            if i + 1 < chars.len() && chars[i] == '.' && chars[i + 1].is_ascii_digit() {
                i += 1;
                while i < chars.len() && chars[i].is_ascii_digit() {
                    i += 1;
                }
            }
            spans.push((chars[start..i].iter().collect(), "lesson-token-number".to_string()));
            continue;
        }
        // identifiers
        if c.is_alphabetic() || c == '_' {
            let start = i;
            while i < chars.len() && (chars[i].is_alphanumeric() || chars[i] == '_') {
                i += 1;
            }
            let word: String = chars[start..i].iter().collect();
            if KEYWORDS.contains(&word.as_str()) || BUILTINS.contains(&word.as_str()) {
                flush_plain(&mut plain, &mut spans);
                let class = if KEYWORDS.contains(&word.as_str()) {
                    "lesson-token-keyword"
                } else {
                    "lesson-token-builtin"
                };
                spans.push((word, class.to_string()));
            } else {
                plain.push_str(&word);
            }
            continue;
        }
        // two-char operators
        if i + 1 < chars.len() {
            let two: String = chars[i..i + 2].iter().collect();
            if OPERATORS.contains(&two.as_str()) {
                flush_plain(&mut plain, &mut spans);
                spans.push((two, "lesson-token-operator".to_string()));
                i += 2;
                continue;
            }
        }
        if OPERATORS.contains(&c.to_string().as_str()) {
            flush_plain(&mut plain, &mut spans);
            spans.push((c.to_string(), "lesson-token-operator".to_string()));
            i += 1;
            continue;
        }
        plain.push(c);
        i += 1;
    }
    flush_plain(&mut plain, &mut spans);
    spans
}

fn highlight_python_view(source: &str) -> Vec<AnyView> {
    highlight_python_spans(source)
        .into_iter()
        .map(|(text, class)| {
            if class.is_empty() {
                view! { <span>{text}</span> }.into_any()
            } else {
                view! { <span class=class>{text}</span> }.into_any()
            }
        })
        .collect()
}

fn guided_persist(
    lesson: &GuidedLesson,
    key: &str,
    progress: &GuidedProgress,
    storage_message: RwSignal<String>,
) {
    match guided_progress_to_json(lesson, progress) {
        Ok(json) => {
            if guided_storage_set(key, &json) {
                if !storage_message.get_untracked().is_empty() {
                    storage_message.set(String::new());
                }
            } else {
                storage_message.set("Lesson progress could not be saved in this browser.".to_string());
            }
        }
        Err(msg) => storage_message.set(msg),
    }
}

fn guided_mark_step_complete(
    lesson: &GuidedLesson,
    progress: RwSignal<GuidedProgress>,
    step_id: &str,
) {
    progress.update(|p| {
        if !p.completed_step_ids.iter().any(|id| id == step_id) {
            p.completed_step_ids.push(step_id.to_string());
        }
        let order: Vec<String> = lesson
            .steps
            .iter()
            .filter(|s| p.completed_step_ids.iter().any(|id| id == s.id))
            .map(|s| s.id.to_string())
            .collect();
        p.completed_step_ids = order;
    });
}

// ---- Stage-based course journey + visual learning ----
// Stages are course modules (no stage entity in the schema): the ordered
// modules of a course, with lesson counts and progress derived from the
// published lessons and lesson_progress rows already loaded for the player.

/// Parses the `/courses/{*rest}` wildcard into course slug, lesson slug and
/// optional stage (module sort order). Lesson URLs stay exactly as before;
/// only the new `/courses/{course}/stage/{sort_order}` shape is claimed here,
/// so a stage segment can never collide with a lesson-title slug.
pub fn parse_course_route(rest: &str) -> (Option<String>, Option<String>, Option<String>) {
    let segments: Vec<&str> = rest.split('/').filter(|s| !s.is_empty()).collect();
    match segments.as_slice() {
        [] => (None, None, None),
        [course] => (Some(course.to_string()), None, None),
        [course, _, _] if segments[1] == "stage" => {
            (Some(course.to_string()), None, Some(segments[2].to_string()))
        }
        [course, ..] => (
            Some(course.to_string()),
            Some(segments[1..].join("/")),
            None,
        ),
    }
}

pub fn stage_href(course_slug: &str, module_sort_order: i64) -> String {
    format!("/courses/{}/stage/{}", course_slug, module_sort_order)
}

/// Lessons of one module exactly as the course outline counts them: published
/// rows (already filtered by `student_visible_lessons`) minus project-only
/// host rows. Reusing this keeps stage counts identical to the player.
pub fn module_student_lessons<'a>(course: &Course, module: &'a ModuleData) -> Vec<&'a LessonData> {
    module
        .lessons
        .iter()
        .filter(|lesson| {
            !is_python_project_lesson(course.slug.as_deref(), module.sort_order, lesson.sort_order)
        })
        .collect()
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum StageStatus {
    Locked,
    NotStarted,
    InProgress,
    Completed,
}

/// Stage state follows the existing progression rules: enrolment gates
/// access, and completion is derived from lesson_progress. There is no
/// per-stage or per-lesson lock in the current player, so none is invented.
pub fn stage_status(enrolled: bool, completed: usize, total: usize) -> StageStatus {
    if !enrolled {
        StageStatus::Locked
    } else if total > 0 && completed >= total {
        StageStatus::Completed
    } else if completed > 0 {
        StageStatus::InProgress
    } else {
        StageStatus::NotStarted
    }
}

fn stage_description(course: &Course, module: &ModuleData) -> String {
    if let Some(desc) = module.description.as_deref() {
        if !desc.trim().is_empty() {
            return desc.to_string();
        }
    }
    if course.slug.as_deref() == Some(PYTHON_COURSE_SLUG) {
        return match module.sort_order {
            1 => "Get started with programming and Python.".to_string(),
            2 => "Make decisions and repeat tasks.".to_string(),
            3 => "Build reusable code and work with data.".to_string(),
            _ => "Lessons in this stage.".to_string(),
        };
    }
    "Lessons in this stage.".to_string()
}

fn stage_illustration(position: usize) -> AnyView {
    match position {
        0 => view! {
            <svg width="200" height="96" viewBox="0 0 200 96" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false">
                <rect x="24" y="14" width="152" height="68" rx="10" />
                <path d="M24 30h152" />
                <circle cx="36" cy="22" r="2.5" fill="currentColor" stroke="none" />
                <circle cx="48" cy="22" r="2.5" fill="currentColor" stroke="none" />
                <path d="M38 44l10 8-10 8" />
                <path d="M56 60h22" />
                <path d="M54 42h72M54 58h44" stroke-dasharray="1 6" />
            </svg>
        }
        .into_any(),
        1 => view! {
            <svg width="200" height="96" viewBox="0 0 200 96" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false">
                <path d="M100 12l20 22-20 22-20-22z" />
                <path d="M92 66v10h-34V54" />
                <path d="M108 66v10h34V54" />
                <path d="M52 44h-8M156 44h-8" />
                <rect x="18" y="34" width="34" height="20" rx="6" />
                <rect x="148" y="34" width="34" height="20" rx="6" />
                <path d="M100 56v18" />
                <path d="M94 68l6 7 6-7" />
            </svg>
        }
        .into_any(),
        _ => view! {
            <svg width="200" height="96" viewBox="0 0 200 96" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false">
                <rect x="14" y="32" width="52" height="32" rx="8" />
                <path d="M66 48h26" />
                <path d="M86 42l8 6-8 6" />
                <rect x="98" y="28" width="88" height="40" rx="8" />
                <path d="M112 42v14M126 42v14M140 42v14M154 42v14" />
                <path d="M112 72h60" stroke-dasharray="1 6" />
            </svg>
        }
        .into_any(),
    }
}

// ---- Visual learning: topic mapping, static diagrams, code trace, explorers ----

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum VisualKind {
    Variable,
    DataType,
    Condition,
    Loop,
    Function,
    List,
    Dict,
    NestedData,
}

impl VisualKind {
    pub fn as_str(self) -> &'static str {
        match self {
            VisualKind::Variable => "variable",
            VisualKind::DataType => "datatype",
            VisualKind::Condition => "condition",
            VisualKind::Loop => "loop",
            VisualKind::Function => "function",
            VisualKind::List => "list",
            VisualKind::Dict => "dict",
            VisualKind::NestedData => "nested",
        }
    }
}

fn visual_kind_from_text(text: &str) -> Option<VisualKind> {
    if text.contains("nested") {
        Some(VisualKind::NestedData)
    } else if text.contains("dictionary") || text.contains("dictionaries") || text.contains("key-value") {
        Some(VisualKind::Dict)
    } else if text.contains("function") || text.contains(" def ") {
        Some(VisualKind::Function)
    } else if text.contains("list") {
        Some(VisualKind::List)
    } else if text.contains("while") || text.contains("for loop") || text.contains("loop") {
        Some(VisualKind::Loop)
    } else if text.contains("elif") || text.contains("branch") || text.contains("condition") {
        Some(VisualKind::Condition)
    } else if text.contains("variable") {
        Some(VisualKind::Variable)
    } else if text.contains("data type") {
        Some(VisualKind::DataType)
    } else {
        None
    }
}

/// Picks the visual that matches a step: the step title wins, then the lesson
/// title/prompt/opening body text. Pure and unit-tested; never changes content.
pub fn visual_kind_for(title: &str, rest: &str) -> Option<VisualKind> {
    visual_kind_from_text(&title.to_lowercase())
        .or_else(|| visual_kind_from_text(&rest.to_lowercase()))
}

fn explorer_kind(kind: VisualKind) -> Option<&'static str> {
    match kind {
        VisualKind::Variable | VisualKind::DataType => Some("variable"),
        VisualKind::Condition => Some("condition"),
        VisualKind::Loop => Some("loop"),
        VisualKind::Function => Some("function"),
        VisualKind::List => Some("list"),
        VisualKind::Dict | VisualKind::NestedData => Some("dict"),
    }
}

/// First python code fence in a step body (falling back to an untagged fence
/// that looks like code), so the trace never picks up an output block.
pub fn extract_python_block(body: &str) -> Option<String> {
    let mut python_block: Option<String> = None;
    let mut fallback: Option<String> = None;
    let mut in_fence = false;
    let mut tag = "";
    let mut current: Vec<&str> = Vec::new();
    for line in body.lines() {
        let trimmed = line.trim_start();
        if let Some(rest) = trimmed.strip_prefix("```") {
            if in_fence {
                let text = current.join("\n");
                if tag == "python" {
                    if python_block.is_none() {
                        python_block = Some(text);
                    }
                } else if tag.is_empty()
                    && fallback.is_none()
                    && (text.contains('(') || text.contains('='))
                {
                    fallback = Some(text);
                }
                in_fence = false;
                current.clear();
            } else {
                in_fence = true;
                tag = rest.trim();
                current.clear();
            }
        } else if in_fence {
            current.push(line);
        }
    }
    python_block.or(fallback)
}

fn valid_ident(name: &str) -> bool {
    let mut chars = name.chars();
    match chars.next() {
        Some(first) => (first.is_alphabetic() || first == '_') && chars.all(|c| c.is_alphanumeric() || c == '_'),
        None => false,
    }
}

fn literal_display(value: &str) -> Option<String> {
    let v = value.trim();
    if v.is_empty() {
        return None;
    }
    if v.parse::<i64>().is_ok() || v.parse::<f64>().is_ok() || v == "True" || v == "False" {
        return Some(v.to_string());
    }
    let quoted = v.len() >= 2
        && ((v.starts_with('"') && v.ends_with('"')) || (v.starts_with('\'') && v.ends_with('\'')));
    if quoted || (v.starts_with('[') && v.ends_with(']')) {
        return Some(v.to_string());
    }
    None
}

fn unquote(value: &str) -> String {
    let v = value.trim();
    if v.len() >= 2
        && ((v.starts_with('"') && v.ends_with('"')) || (v.starts_with('\'') && v.ends_with('\'')))
    {
        v[1..v.len() - 1].to_string()
    } else {
        v.to_string()
    }
}

fn format_trace_number(value: f64) -> String {
    if value == value.trunc() && value.abs() < 1_000_000_000_000.0 {
        format!("{}", value as i64)
    } else {
        format!("{}", value)
    }
}

/// Variable watch for the trace: only top-level simple assignments and `+=`
/// with literal numbers are evaluated. Indented lines (loop/branch bodies)
/// and expressions are never guessed at — a variable whose value cannot be
/// known simply leaves the watch instead of showing a made-up value.
pub fn trace_assignments(lines: &[String], upto: usize) -> Vec<(String, String)> {
    let mut vars: Vec<(String, String)> = Vec::new();
    let end = (upto + 1).min(lines.len());
    for line in &lines[..end] {
        let first = line.chars().next();
        if first.map(|c| c.is_whitespace()).unwrap_or(false) {
            continue;
        }
        let text = line.trim();
        if text.is_empty() || text.starts_with('#') {
            continue;
        }
        let (name, rhs, is_add) = if let Some((lhs, rhs)) = text.split_once("+=") {
            (lhs.trim().to_string(), rhs, true)
        } else if let Some((lhs, rhs)) = text.split_once('=') {
            if rhs.starts_with('=') {
                continue;
            }
            (lhs.trim().to_string(), rhs, false)
        } else {
            continue;
        };
        if !valid_ident(&name) {
            continue;
        }
        let position = vars.iter().position(|(n, _)| n == &name);
        let new_value = if is_add {
            match (
                position.and_then(|p| vars[p].1.parse::<f64>().ok()),
                rhs.trim().parse::<f64>().ok(),
            ) {
                (Some(current), Some(add)) => Some(format_trace_number(current + add)),
                _ => None,
            }
        } else {
            literal_display(rhs)
        };
        match (position, new_value) {
            (Some(p), Some(v)) => vars[p].1 = v,
            (Some(p), None) => {
                vars.remove(p);
            }
            (None, Some(v)) => vars.push((name, v)),
            (None, None) => {}
        }
    }
    vars
}

/// Output preview for the trace, covering only top-level `print()` of a
/// literal or a watched variable. Anything else is skipped, not invented.
pub fn trace_outputs(lines: &[String], upto: usize) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    let end = (upto + 1).min(lines.len());
    for index in 0..end {
        let line = &lines[index];
        if line.chars().next().map(|c| c.is_whitespace()).unwrap_or(false) {
            continue;
        }
        let text = line.trim();
        let Some(inner) = text.strip_prefix("print(").and_then(|s| s.strip_suffix(')')) else {
            continue;
        };
        let arg = inner.trim();
        if arg.starts_with("f\"") || arg.starts_with("f'") {
            continue;
        }
        if let Some(literal) = literal_display(arg) {
            out.push(unquote(&literal));
        } else if valid_ident(arg) {
            let vars = trace_assignments(lines, index);
            if let Some((_, v)) = vars.iter().find(|(n, _)| n == arg) {
                out.push(unquote(v));
            }
        }
    }
    out
}

pub fn python_type_label(value: &str) -> &'static str {
    let v = value.trim();
    if v == "True" || v == "False" {
        "boolean"
    } else if v.parse::<i64>().is_ok() {
        "integer"
    } else if v.parse::<f64>().is_ok() {
        "float"
    } else if (v.starts_with('"') && v.ends_with('"') && v.len() >= 2)
        || (v.starts_with('\'') && v.ends_with('\'') && v.len() >= 2)
    {
        "string"
    } else if v.starts_with('[') {
        "list"
    } else if v.starts_with('{') {
        "dictionary"
    } else {
        "text"
    }
}

#[cfg(feature = "hydrate")]
thread_local! {
    static TRACE_PLAYBACK: std::cell::RefCell<Option<(wasm_bindgen::closure::Closure<dyn FnMut()>, i32)>> =
        std::cell::RefCell::new(None);
}

#[cfg(feature = "hydrate")]
fn trace_playback_stop() {
    let taken = TRACE_PLAYBACK.with(|slot| slot.borrow_mut().take());
    if let Some((callback, id)) = taken {
        if let Some(window) = web_sys::window() {
            window.clear_interval_with_handle(id);
        }
        drop(callback);
    }
}

#[cfg(not(feature = "hydrate"))]
fn trace_playback_stop() {}

#[cfg(feature = "hydrate")]
fn trace_playback_start(current: RwSignal<usize>, playing: RwSignal<bool>, total: usize) {
    use wasm_bindgen::JsCast;
    trace_playback_stop();
    let Some(window) = web_sys::window() else { return; };
    let callback = wasm_bindgen::closure::Closure::wrap(Box::new(move || {
        if !playing.get_untracked() {
            return;
        }
        let idx = current.get_untracked();
        if idx + 1 >= total {
            playing.set(false);
            return;
        }
        current.set(idx + 1);
    }) as Box<dyn FnMut()>);
    let id = match window.set_interval_with_callback_and_timeout_and_arguments_0(
        callback.as_ref().unchecked_ref(),
        1100,
    ) {
        Ok(id) => id,
        Err(_) => return,
    };
    TRACE_PLAYBACK.with(|slot| {
        *slot.borrow_mut() = Some((callback, id));
    });
}

#[cfg(not(feature = "hydrate"))]
fn trace_playback_start(_current: RwSignal<usize>, _playing: RwSignal<bool>, _total: usize) {}

#[component]
fn StaticVisualView(kind: &'static str) -> impl IntoView {
    let (svg, caption): (AnyView, &'static str) = match kind {
        "datatype" => (
            view! {
                <svg width="320" height="110" viewBox="0 0 320 110" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" class="visual-svg" aria-hidden="true" focusable="false">
                    <rect x="16" y="34" width="84" height="42" rx="8" /><text x="58" y="60" text-anchor="middle">42</text>
                    <rect x="118" y="34" width="84" height="42" rx="8" /><text x="160" y="60" text-anchor="middle">"hi"</text>
                    <rect x="220" y="34" width="84" height="42" rx="8" /><text x="262" y="60" text-anchor="middle">True</text>
                    <text x="58" y="26" text-anchor="middle">integer</text>
                    <text x="160" y="26" text-anchor="middle">string</text>
                    <text x="262" y="26" text-anchor="middle">boolean</text>
                </svg>
            }
            .into_any(),
            "Values come in types: whole numbers, text and True/False are different kinds of data, and Python keeps track of each one.",
        ),
        "condition" => (
            view! {
                <svg width="320" height="110" viewBox="0 0 320 110" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" class="visual-svg" aria-hidden="true" focusable="false">
                    <path d="M120 30l28 25-28 25-28-25z" />
                    <text x="120" y="59" text-anchor="middle">score?</text>
                    <path d="M148 55h54M202 55v-14" />
                    <path d="M196 35l8 6-8 6" />
                    <path d="M120 80v14M120 94h82" />
                    <rect x="202" y="18" width="92" height="30" rx="8" /><text x="248" y="38" text-anchor="middle">Pass</text>
                    <rect x="202" y="72" width="92" height="30" rx="8" /><text x="248" y="92" text-anchor="middle">Retry</text>
                </svg>
            }
            .into_any(),
            "A condition asks a yes/no question. Python follows the branch whose answer is True and skips the other one.",
        ),
        "loop" => (
            view! {
                <svg width="320" height="110" viewBox="0 0 320 110" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" class="visual-svg" aria-hidden="true" focusable="false">
                    <rect x="28" y="36" width="56" height="38" rx="8" /><text x="56" y="60" text-anchor="middle">n=1</text>
                    <rect x="104" y="36" width="56" height="38" rx="8" /><text x="132" y="60" text-anchor="middle">n=2</text>
                    <rect x="180" y="36" width="56" height="38" rx="8" /><text x="208" y="60" text-anchor="middle">n=3</text>
                    <path d="M236 55h30M260 47l8 8-8 8" />
                    <path d="M266 78H62" stroke-dasharray="1 6" />
                    <path d="M62 78l-8-6M62 78l8-6" />
                    <text x="160" y="24" text-anchor="middle">repeat for each value</text>
                </svg>
            }
            .into_any(),
            "A loop repeats the same lines once for each value in a sequence, then moves on when the values run out.",
        ),
        "function" => (
            view! {
                <svg width="320" height="110" viewBox="0 0 320 110" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" class="visual-svg" aria-hidden="true" focusable="false">
                    <rect x="14" y="36" width="64" height="38" rx="8" /><text x="46" y="60" text-anchor="middle">input</text>
                    <path d="M78 55h30M102 48l8 7-8 7" />
                    <rect x="116" y="30" width="88" height="50" rx="8" /><text x="160" y="60" text-anchor="middle">function</text>
                    <path d="M204 55h30M228 48l8 7-8 7" />
                    <rect x="242" y="36" width="64" height="38" rx="8" /><text x="274" y="60" text-anchor="middle">output</text>
                </svg>
            }
            .into_any(),
            "A function takes an input, does its work, and hands back an output. Calling it with a different input gives a matching output.",
        ),
        "list" => (
            view! {
                <svg width="320" height="110" viewBox="0 0 320 110" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" class="visual-svg" aria-hidden="true" focusable="false">
                    <rect x="28" y="36" width="62" height="38" rx="8" /><text x="59" y="60" text-anchor="middle">Asha</text>
                    <rect x="98" y="36" width="62" height="38" rx="8" /><text x="129" y="60" text-anchor="middle">Rahul</text>
                    <rect x="168" y="36" width="62" height="38" rx="8" /><text x="199" y="60" text-anchor="middle">Meera</text>
                    <rect x="238" y="36" width="62" height="38" rx="8" /><text x="269" y="60" text-anchor="middle">Sara</text>
                    <text x="59" y="94" text-anchor="middle">0</text>
                    <text x="129" y="94" text-anchor="middle">1</text>
                    <text x="199" y="94" text-anchor="middle">2</text>
                    <text x="269" y="94" text-anchor="middle">3</text>
                </svg>
            }
            .into_any(),
            "A list keeps items in order. Each item has an index number starting at 0, which is how the program finds it again.",
        ),
        "dict" => (
            view! {
                <svg width="320" height="110" viewBox="0 0 320 110" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" class="visual-svg" aria-hidden="true" focusable="false">
                    <rect x="28" y="22" width="104" height="28" rx="8" /><text x="80" y="41" text-anchor="middle">"name"</text>
                    <path d="M132 36h34M160 30l8 6-8 6" />
                    <rect x="174" y="22" width="118" height="28" rx="8" /><text x="233" y="41" text-anchor="middle">"Asha"</text>
                    <rect x="28" y="62" width="104" height="28" rx="8" /><text x="80" y="81" text-anchor="middle">"level"</text>
                    <path d="M132 76h34M160 70l8 6-8 6" />
                    <rect x="174" y="62" width="118" height="28" rx="8" /><text x="233" y="81" text-anchor="middle">"beginner"</text>
                </svg>
            }
            .into_any(),
            "A dictionary pairs each key with a value. Give Python the key, and it finds the matching value straight away.",
        ),
        "nested" => (
            view! {
                <svg width="320" height="110" viewBox="0 0 320 110" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" class="visual-svg" aria-hidden="true" focusable="false">
                    <rect x="64" y="18" width="192" height="74" rx="10" />
                    <text x="160" y="38" text-anchor="middle">student</text>
                    <rect x="92" y="48" width="136" height="32" rx="8" />
                    <text x="160" y="69" text-anchor="middle">"scores": [72, 85]</text>
                </svg>
            }
            .into_any(),
            "Data can nest: a dictionary can hold a list inside it. You reach the inner items by following keys, then indexes.",
        ),
        _ => (
            view! {
                <svg width="320" height="110" viewBox="0 0 320 110" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" class="visual-svg" aria-hidden="true" focusable="false">
                    <rect x="110" y="32" width="100" height="46" rx="8" />
                    <text x="160" y="60" text-anchor="middle">score = 72</text>
                    <path d="M48 55h40M94 48l8 7-8 7" />
                    <text x="68" y="42" text-anchor="middle">name</text>
                    <path d="M232 55h40M266 48l8 7-8 7" />
                    <text x="252" y="42" text-anchor="middle">value</text>
                </svg>
            }
            .into_any(),
            "A variable is a named box in memory. The name stays the same while the value inside can change as the program runs.",
        ),
    };
    view! {
        <figure class="visual-figure">
            <figcaption>{caption}</figcaption>
            {svg}
        </figure>
    }
}

#[component]
fn CodeTraceView(code: String) -> impl IntoView {
    let lines_store = StoredValue::new(code.lines().map(|l| l.to_string()).collect::<Vec<String>>());
    let total = lines_store.with_value(|lines| lines.len());
    let current = RwSignal::new(0usize);
    let playing = RwSignal::new(false);
    on_cleanup(move || {
        trace_playback_stop();
        playing.set(false);
    });
    view! {
        <section class="visual-trace" aria-label="Code walkthrough">
            <h3 class="visual-title">"Watch the code run, line by line"</h3>
            <ol class="trace-lines">
                {lines_store.with_value(|lines| {
                    lines
                        .iter()
                        .enumerate()
                        .map(|(idx, line)| {
                            let line_text = line.clone();
                            view! {
                                <li
                                    class=move || if current.get() == idx { "trace-line current" } else { "trace-line" }
                                    aria-current=move || if current.get() == idx { Some("true") } else { None }
                                >
                                    <code>{highlight_python(&line_text)}</code>
                                </li>
                            }
                            .into_any()
                        })
                        .collect::<Vec<_>>()
                })}
            </ol>
            <div class="trace-controls">
                <button
                    type="button"
                    class="btn btn-outline btn-sm"
                    disabled=move || current.get() == 0
                    on:click=move |_| {
                        trace_playback_stop();
                        playing.set(false);
                        if current.get_untracked() > 0 {
                            current.update(|c| *c -= 1);
                        }
                    }
                >
                    "Previous line"
                </button>
                <button
                    type="button"
                    class="btn btn-outline btn-sm"
                    on:click=move |_| {
                        if playing.get_untracked() {
                            playing.set(false);
                            trace_playback_stop();
                        } else {
                            if current.get_untracked() + 1 >= total {
                                current.set(0);
                            }
                            playing.set(true);
                            trace_playback_start(current, playing, total);
                        }
                    }
                >
                    {move || if playing.get() { "Pause" } else { "Play" }}
                </button>
                <button
                    type="button"
                    class="btn btn-outline btn-sm"
                    disabled=move || current.get() + 1 >= total
                    on:click=move |_| {
                        trace_playback_stop();
                        playing.set(false);
                        if current.get_untracked() + 1 < total {
                            current.update(|c| *c += 1);
                        }
                    }
                >
                    "Next line"
                </button>
                <button
                    type="button"
                    class="btn btn-outline btn-sm"
                    disabled=move || current.get() == 0
                    on:click=move |_| {
                        trace_playback_stop();
                        playing.set(false);
                        current.set(0);
                    }
                >
                    "Reset"
                </button>
            </div>
            <div class="trace-watch">
                <h4>"Variables so far"</h4>
                {move || {
                    let vars = lines_store.with_value(|lines| trace_assignments(lines, current.get()));
                    if vars.is_empty() {
                        view! { <p class="caption">"No top-level assignments yet."</p> }.into_any()
                    } else {
                        let rows = vars
                            .iter()
                            .map(|(name, value)| {
                                view! {
                                    <p class="trace-var">
                                        <code>{name.clone()}</code>
                                        " = "
                                        <code>{value.clone()}</code>
                                    </p>
                                }
                                .into_any()
                            })
                            .collect::<Vec<_>>();
                        view! { <>{rows}</> }.into_any()
                    }
                }}
            </div>
            <div class="trace-watch">
                <h4>"Output so far"</h4>
                {move || {
                    let outputs = lines_store.with_value(|lines| trace_outputs(lines, current.get()));
                    if outputs.is_empty() {
                        view! { <p class="caption">"Nothing printed yet."</p> }.into_any()
                    } else {
                        let rows = outputs
                            .iter()
                            .map(|line| view! { <p class="trace-output-line"><code>{line.clone()}</code></p> }.into_any())
                            .collect::<Vec<_>>();
                        view! { <>{rows}</> }.into_any()
                    }
                }}
            </div>
            <p class="caption">"This walkthrough highlights lines in order and watches top-level assignments. Lines inside loops or branches are not executed here — use Run Code in the guided tasks for real output. Exploring here is practice only and does not change your lesson progress."</p>
        </section>
    }
}

#[component]
fn VariableExplorer() -> impl IntoView {
    let name = RwSignal::new("score".to_string());
    let value = RwSignal::new("72".to_string());
    view! {
        <section class="visual-explorer" aria-label="Interactive variable explorer">
            <h3 class="visual-title">"Try it: change the variable"</h3>
            <div class="viz-fields">
                <label class="viz-field">
                    <span class="caption">"Variable name"</span>
                    <span class="control">
                        <input type="text" value="score" aria-label="Variable name" on:input=move |ev| name.set(event_target_value(&ev)) />
                    </span>
                </label>
                <label class="viz-field">
                    <span class="caption">"Value"</span>
                    <span class="control">
                        <input type="text" value="72" aria-label="Variable value" on:input=move |ev| value.set(event_target_value(&ev)) />
                    </span>
                </label>
            </div>
            <p class="viz-varbox">
                <code>
                    {move || {
                        let shown = name.get();
                        let shown = shown.trim();
                        format!("{} = {}", if shown.is_empty() { "variable" } else { shown }, value.get())
                    }}
                </code>
                <span class="badge">{move || python_type_label(&value.get()).to_string()}</span>
            </p>
            <p class="caption">"Same name, new value — the box holds whatever you type. Exploring here is practice only and does not change your lesson progress."</p>
        </section>
    }
}

#[component]
fn ListExplorer() -> impl IntoView {
    let items = RwSignal::new(vec!["Asha".to_string(), "Rahul".to_string(), "Meera".to_string()]);
    let new_item = RwSignal::new(String::new());
    view! {
        <section class="visual-explorer" aria-label="Interactive list explorer">
            <h3 class="visual-title">"Try it: add and remove list items"</h3>
            <div class="viz-fields">
                <label class="viz-field">
                    <span class="caption">"New item"</span>
                    <span class="control">
                        <input type="text" prop:value=move || new_item.get() aria-label="New list item" on:input=move |ev| new_item.set(event_target_value(&ev)) />
                    </span>
                </label>
                <button
                    type="button"
                    class="btn btn-outline btn-sm"
                    on:click=move |_| {
                        let item = new_item.get_untracked();
                        let item = item.trim().to_string();
                        if !item.is_empty() {
                            items.update(|xs| xs.push(item));
                            new_item.set(String::new());
                        }
                    }
                >
                    "Add item"
                </button>
            </div>
            <div class="viz-cells">
                {move || {
                    items
                        .get()
                        .iter()
                        .enumerate()
                        .map(|(idx, item)| {
                            let item_label = item.clone();
                            view! {
                                <span class="viz-cell">
                                    <span class="viz-cell-index">{idx}</span>
                                    <span>{item.clone()}</span>
                                    <button
                                        type="button"
                                        class="icon-btn viz-remove"
                                        aria-label=format!("Remove {}", item_label)
                                        on:click=move |_| {
                                            items.update(|xs| {
                                                if idx < xs.len() {
                                                    xs.remove(idx);
                                                }
                                            });
                                        }
                                    >
                                        "×"
                                    </button>
                                </span>
                            }
                            .into_any()
                        })
                        .collect::<Vec<_>>()
                }}
            </div>
            {move || {
                if items.get().is_empty() {
                    view! { <p class="caption">"The list is empty. Add an item to see it appear at index 0."</p> }.into_any()
                } else {
                    view! { <span></span> }.into_any()
                }
            }}
            <p class="caption">"Indexes always start at 0 and shift when an item leaves. Exploring here is practice only and does not change your lesson progress."</p>
        </section>
    }
}

#[component]
fn DictExplorer() -> impl IntoView {
    let pairs = RwSignal::new(vec![
        ("name".to_string(), "Asha".to_string()),
        ("level".to_string(), "beginner".to_string()),
    ]);
    let key = RwSignal::new(String::new());
    let pair_value = RwSignal::new(String::new());
    view! {
        <section class="visual-explorer" aria-label="Interactive dictionary explorer">
            <h3 class="visual-title">"Try it: add key-value pairs"</h3>
            <div class="viz-fields">
                <label class="viz-field">
                    <span class="caption">"Key"</span>
                    <span class="control">
                        <input type="text" prop:value=move || key.get() aria-label="Dictionary key" on:input=move |ev| key.set(event_target_value(&ev)) />
                    </span>
                </label>
                <label class="viz-field">
                    <span class="caption">"Value"</span>
                    <span class="control">
                        <input type="text" prop:value=move || pair_value.get() aria-label="Dictionary value" on:input=move |ev| pair_value.set(event_target_value(&ev)) />
                    </span>
                </label>
                <button
                    type="button"
                    class="btn btn-outline btn-sm"
                    on:click=move |_| {
                        let k = key.get_untracked();
                        let k = k.trim().to_string();
                        let v = pair_value.get_untracked();
                        if !k.is_empty() {
                            pairs.update(|xs| {
                                if let Some(existing) = xs.iter_mut().find(|(name, _)| *name == k) {
                                    existing.1 = v.clone();
                                } else {
                                    xs.push((k.clone(), v.clone()));
                                }
                            });
                            key.set(String::new());
                            pair_value.set(String::new());
                        }
                    }
                >
                    "Add pair"
                </button>
            </div>
            <div class="viz-pairs">
                {move || {
                    pairs
                        .get()
                        .iter()
                        .enumerate()
                        .map(|(idx, (k, v))| {
                            let key_label = k.clone();
                            view! {
                                <span class="viz-pair">
                                    <span class="viz-cell viz-key">{k.clone()}</span>
                                    <span aria-hidden="true">"→"</span>
                                    <span class="viz-cell">{v.clone()}</span>
                                    <button
                                        type="button"
                                        class="icon-btn viz-remove"
                                        aria-label=format!("Remove pair {}", key_label)
                                        on:click=move |_| {
                                            pairs.update(|xs| {
                                                if idx < xs.len() {
                                                    xs.remove(idx);
                                                }
                                            });
                                        }
                                    >
                                        "×"
                                    </button>
                                </span>
                            }
                            .into_any()
                        })
                        .collect::<Vec<_>>()
                }}
            </div>
            <p class="caption">"Each key points at one value. Using an existing key replaces its value. Exploring here is practice only and does not change your lesson progress."</p>
        </section>
    }
}

#[component]
fn LoopExplorer() -> impl IntoView {
    let bound = RwSignal::new(5i32);
    view! {
        <section class="visual-explorer" aria-label="Interactive loop explorer">
            <h3 class="visual-title">"Try it: change the loop range"</h3>
            <p class="viz-code">
                <code>{move || format!("for n in range(1, {}):", bound.get() + 1)}</code>
            </p>
            <div class="viz-fields">
                <button type="button" class="btn btn-outline btn-sm" disabled=move || bound.get() <= 0 on:click=move |_| bound.update(|b| *b = (*b - 1).max(0))>"Fewer values"</button>
                <label class="viz-field viz-field-range">
                    <span class="caption">"Visited values"</span>
                    <input
                        type="range"
                        min="0"
                        max="10"
                        step="1"
                        prop:value=move || bound.get().to_string()
                        aria-label="Number of values the loop visits"
                        on:input=move |ev| {
                            if let Ok(n) = event_target_value(&ev).parse::<i32>() {
                                bound.set(n.clamp(0, 10));
                            }
                        }
                    />
                </label>
                <button type="button" class="btn btn-outline btn-sm" disabled=move || bound.get() >= 10 on:click=move |_| bound.update(|b| *b = (*b + 1).min(10))>"More values"</button>
            </div>
            <div class="viz-cells">
                {move || (1..=bound.get()).map(|n| view! { <span class="viz-cell active">{n}</span> }.into_any()).collect::<Vec<_>>()}
            </div>
            <p class="caption">
                {move || {
                    let b = bound.get();
                    format!(
                        "range excludes its stop, so the loop visits 1 to {}. The values add up to {}.",
                        b,
                        b * (b + 1) / 2
                    )
                }}
            </p>
            <p class="caption">"Exploring here is practice only and does not change your lesson progress."</p>
        </section>
    }
}

#[component]
fn ConditionExplorer() -> impl IntoView {
    let score = RwSignal::new(72i32);
    view! {
        <section class="visual-explorer" aria-label="Interactive condition explorer">
            <h3 class="visual-title">"Try it: change the score"</h3>
            <p class="viz-code">
                <code>{"if score >= 60: print(\"Pass\")  else: print(\"Retry\")"}</code>
            </p>
            <div class="viz-fields">
                <label class="viz-field viz-field-range">
                    <span class="caption">"Score"</span>
                    <input
                        type="range"
                        min="0"
                        max="100"
                        step="1"
                        prop:value=move || score.get().to_string()
                        aria-label="Score value"
                        on:input=move |ev| {
                            if let Ok(n) = event_target_value(&ev).parse::<i32>() {
                                score.set(n.clamp(0, 100));
                            }
                        }
                    />
                </label>
                <span class="viz-score">{move || score.get()}</span>
            </div>
            <div class="viz-branches">
                <div class=move || { if score.get() >= 60 { "viz-branch active" } else { "viz-branch" } }>
                    <strong>"Pass"</strong>
                    <span class="caption">"score >= 60 is True"</span>
                </div>
                <div class=move || { if score.get() >= 60 { "viz-branch" } else { "viz-branch active" } }>
                    <strong>"Retry"</strong>
                    <span class="caption">"score >= 60 is False"</span>
                </div>
            </div>
            <p class="caption">
                {move || format!("score = {} → the condition is {}. Only one branch runs.", score.get(), if score.get() >= 60 { "True" } else { "False" })}
            </p>
            <p class="caption">"Exploring here is practice only and does not change your lesson progress."</p>
        </section>
    }
}

#[component]
fn FunctionExplorer() -> impl IntoView {
    let input = RwSignal::new("4".to_string());
    view! {
        <section class="visual-explorer" aria-label="Interactive function explorer">
            <h3 class="visual-title">"Try it: change the function input"</h3>
            <div class="viz-fields">
                <label class="viz-field">
                    <span class="caption">"Input x"</span>
                    <span class="control">
                        <input type="text" value="4" aria-label="Function input" on:input=move |ev| input.set(event_target_value(&ev)) />
                    </span>
                </label>
            </div>
            <div class="viz-flow">
                <span class="viz-cell active">
                    {move || format!("x = {}", if input.get().trim().is_empty() { "?".to_string() } else { input.get().trim().to_string() })}
                </span>
                <span aria-hidden="true">"→"</span>
                <span class="viz-cell">"double(x) = x × 2"</span>
                <span aria-hidden="true">"→"</span>
                <span class="viz-cell active">
                    {move || format!("returns {}", input.get().trim().parse::<i64>().unwrap_or(0) * 2)}
                </span>
            </div>
            <p class="caption">"The function receives the input, does its one job, and returns a matching output. Exploring here is practice only and does not change your lesson progress."</p>
        </section>
    }
}

#[component]
fn VisualExplorerView(kind: &'static str) -> impl IntoView {
    match kind {
        "list" => view! { <ListExplorer /> }.into_any(),
        "dict" => view! { <DictExplorer /> }.into_any(),
        "loop" => view! { <LoopExplorer /> }.into_any(),
        "condition" => view! { <ConditionExplorer /> }.into_any(),
        "function" => view! { <FunctionExplorer /> }.into_any(),
        _ => view! { <VariableExplorer /> }.into_any(),
    }
}

fn build_progress_bar(completed: usize, total: usize, label: &str) -> AnyView {
    let percent = progress_percent((completed, total));
    view! {
        <div>
            <p class="caption">{format!("{} of {} · {}%", completed, total, percent)}</p>
            <div
                class="progress"
                role="progressbar"
                aria-label=format!("{} completion", label)
                aria-valuemin="0"
                aria-valuemax="100"
                aria-valuenow=percent.to_string()
            >
                <span class="progress-bar" style=format!("width: {}%;", percent)></span>
            </div>
        </div>
    }
    .into_any()
}

/// Screen one: the course overview with exactly the course's stages (three
/// published modules for Python Beginner) and no lesson list.
fn build_course_overview_view(src: &LessonSource) -> Option<AnyView> {
    let course = src.course.as_ref()?;
    let detail = src.detail.as_ref()?;
    let enrolled = src.catalogue.enrollments.iter().any(|e| e.course_id == course.id);
    let course_slug = course_slug_of(course);
    let course_title = course.title.clone().unwrap_or_else(|| "Course".to_string());
    let mut modules: Vec<&ModuleData> = detail.modules.iter().collect();
    modules.sort_by_key(|m| m.sort_order);
    let mut stage_rows: Vec<(usize, &ModuleData, usize, usize, StageStatus)> = Vec::new();
    let mut total_lessons = 0usize;
    let mut total_completed = 0usize;
    for (position, module) in modules.iter().enumerate() {
        let lessons = module_student_lessons(course, module);
        let completed = lessons.iter().filter(|l| detail.completed_ids.contains(&l.id)).count();
        total_lessons += lessons.len();
        total_completed += completed;
        stage_rows.push((
            position,
            module,
            completed,
            lessons.len(),
            stage_status(enrolled, completed, lessons.len()),
        ));
    }
    let current_position = stage_rows
        .iter()
        .find(|(_, _, done, total, status)| {
            *status == StageStatus::InProgress || (*status == StageStatus::NotStarted && *done == 0 && *total > 0)
        })
        .map(|(pos, _, _, _, _)| *pos);
    let stage_cards: Vec<AnyView> = stage_rows
        .iter()
        .map(|(position, module, completed, total, status)| {
            let description = stage_description(course, module);
            let href = stage_href(&course_slug, module.sort_order);
            let stage_number = position + 1;
            let (status_text, meta_text) = match status {
                StageStatus::Locked => (
                    "Locked".to_string(),
                    "Enroll to access lessons in this stage.".to_string(),
                ),
                StageStatus::Completed => (
                    "Completed".to_string(),
                    format!("{} of {} lessons complete", completed, total),
                ),
                StageStatus::InProgress => (
                    "In progress".to_string(),
                    format!("{} of {} lessons complete", completed, total),
                ),
                StageStatus::NotStarted => (
                    "Not started".to_string(),
                    format!("{} {}", total, if *total == 1 { "lesson" } else { "lessons" }),
                ),
            };
            let is_current = enrolled && current_position == Some(*position);
            let cta: AnyView = match status {
                StageStatus::Locked => view! {
                    <button type="button" class="btn btn-outline btn-sm" disabled=true aria-disabled="true">"Locked"</button>
                }
                .into_any(),
                StageStatus::Completed => view! {
                    <a class="btn btn-outline btn-sm" href=href.clone()>"Review stage"</a>
                }
                .into_any(),
                StageStatus::InProgress => view! {
                    <a class="btn btn-primary btn-sm" href=href.clone()>"Continue stage"</a>
                }
                .into_any(),
                StageStatus::NotStarted => {
                    if is_current {
                        view! { <a class="btn btn-primary btn-sm" href=href.clone()>"Start stage"</a> }.into_any()
                    } else {
                        view! { <a class="btn btn-outline btn-sm" href=href.clone()>"Start stage"</a> }.into_any()
                    }
                }
            };
            let media_class = if *status == StageStatus::Locked {
                "stage-media locked"
            } else {
                "stage-media"
            };
            view! {
                <article class="course-card stage-card">
                    <div class=media_class aria-hidden="true">{stage_illustration(*position)}</div>
                    <div class="course-body">
                        <div class="course-row">
                            <span class="stat-label">{format!("STAGE {}", stage_number)}</span>
                            <span class="badge">{status_text}</span>
                        </div>
                        <h3 class="course-title">{module.title.clone()}</h3>
                        <p class="course-desc">{description}</p>
                        <p class="course-meta">{meta_text}</p>
                        {build_progress_bar(*completed, *total, &format!("Stage {}", stage_number))}
                        <div class="course-foot">{cta}</div>
                    </div>
                </article>
            }
            .into_any()
        })
        .collect();
    Some(view! {
        <section class="stage-overview">
            <nav class="stage-breadcrumb" aria-label="Course breadcrumb">
                <a href="/courses">"Courses"</a>
                <span aria-hidden="true">"›"</span>
                <span aria-current="page">{course_title.clone()}</span>
            </nav>
            <p class="stat-label">"YOUR COURSE"</p>
            <h2 class="heading-md stage-title">{course_title.clone()}</h2>
            <p class="body-sm stage-description">
                {course.description.clone().unwrap_or_else(|| "Choose a stage to see its lessons.".to_string())}
            </p>
            {build_progress_bar(total_completed, total_lessons, "Course")}
            {if modules.is_empty() {
                view! { <p class="empty-state">"No stages are available for this course yet."</p> }.into_any()
            } else {
                view! { <div class="stage-grid">{stage_cards}</div> }.into_any()
            }}
            {if !enrolled {
                view! {
                    <div class="panel stage-enroll">
                        <h3 class="heading-sm">"Enroll to start learning"</h3>
                        <p class="body-sm">"Enroll in this course to unlock every stage and lesson."</p>
                        <form method="post" action="/courses/enroll">
                            <input type="hidden" name="course_id" value=course.id.clone() />
                            <button class="btn btn-primary btn-sm" type="submit">"Enroll in this course"</button>
                        </form>
                    </div>
                }
                .into_any()
            } else {
                view! { <span></span> }.into_any()
            }}
        </section>
    }
    .into_any())
}

/// Screen two: one stage's published lessons, derived from the same module
/// data and completion records as the course outline.
fn build_stage_lessons_view(src: &LessonSource, stage_param: &str) -> Option<AnyView> {
    let course = src.course.as_ref()?;
    let detail = src.detail.as_ref()?;
    let wanted_sort: i64 = stage_param.parse().ok()?;
    let enrolled = src.catalogue.enrollments.iter().any(|e| e.course_id == course.id);
    let course_slug = course_slug_of(course);
    let course_title = course.title.clone().unwrap_or_else(|| "Course".to_string());
    let mut sorted_modules: Vec<&ModuleData> = detail.modules.iter().collect();
    sorted_modules.sort_by_key(|m| m.sort_order);
    let position = sorted_modules.iter().position(|m| m.sort_order == wanted_sort)?;
    let module = sorted_modules[position];
    let stage_number = position + 1;
    let lessons = module_student_lessons(course, module);
    let completed = lessons.iter().filter(|l| detail.completed_ids.contains(&l.id)).count();
    let total = lessons.len();
    let description = stage_description(course, module);
    let current_lesson_id = if enrolled {
        lessons
            .iter()
            .find(|l| !detail.completed_ids.contains(&l.id))
            .map(|l| l.id.clone())
    } else {
        None
    };
    let lesson_rows: Vec<AnyView> = lessons
        .iter()
        .enumerate()
        .map(|(idx, lesson)| {
            let done = detail.completed_ids.contains(&lesson.id);
            let is_current = current_lesson_id.as_deref() == Some(lesson.id.as_str());
            let (state_text, cta_text, cta_class) = if done {
                ("Completed", "Review", "btn btn-outline btn-sm")
            } else if is_current {
                ("Current lesson", "Continue", "btn btn-primary btn-sm")
            } else {
                ("Not started", "Start", "btn btn-outline btn-sm")
            };
            view! {
                <div class="stage-lesson-row">
                    <span class=if done { "stage-lesson-indicator completed" } else { "stage-lesson-indicator" } aria-hidden="true">
                        {if done { "✓".to_string() } else { (idx + 1).to_string() }}
                    </span>
                    <div class="stage-lesson-copy">
                        <p class="stage-lesson-title">{lesson.title.clone()}</p>
                        <p class="caption">{state_text}</p>
                    </div>
                    <a class=cta_class href=lesson_url(&course_slug, lesson) aria-label=format!("{}: {}", cta_text, lesson.title)>{cta_text}</a>
                </div>
            }
            .into_any()
        })
        .collect();
    let project_panels: Vec<AnyView> = PROJECT_DEFS
        .iter()
        .filter(|def| def.module_sort_order as i64 == module.sort_order)
        .filter_map(|def| {
            let host = module.lessons.iter().find(|l| {
                l.sort_order as u32 == def.lesson_sort_order
                    && project_def_for_lesson(course.slug.as_deref(), module.sort_order, l.sort_order, &l.content)
                        .map(|found| found.id)
                        == Some(def.id)
            })?;
            Some(view! {
                <div class="panel stage-project">
                    <p class="stat-label">{def.sidebar_label}</p>
                    <h3 class="heading-sm">{def.title}</h3>
                    <p class="caption">{format!("{} coding steps", def.steps.len())}</p>
                    <a class="btn btn-primary btn-sm" href=format!("{}?project={}", lesson_url(&course_slug, host), def.id)>"Open project"</a>
                </div>
            }
            .into_any())
        })
        .collect();
    let back_href = format!("/courses/{}", course_slug);
    Some(view! {
        <section class="stage-page">
            <nav class="stage-breadcrumb" aria-label="Stage breadcrumb">
                <a href="/courses">"Courses"</a>
                <span aria-hidden="true">"›"</span>
                <a href=back_href.clone()>{course_title.clone()}</a>
                <span aria-hidden="true">"›"</span>
                <span aria-current="page">{format!("Stage {}", stage_number)}</span>
            </nav>
            <a class="btn btn-outline btn-sm stage-back" href=back_href>"Back to course overview"</a>
            <p class="stat-label">{format!("STAGE {}", stage_number)}</p>
            <h2 class="heading-md stage-title">{module.title.clone()}</h2>
            <p class="body-sm stage-description">{description}</p>
            {build_progress_bar(completed, total, &format!("Stage {}", stage_number))}
            <p class="caption">{format!("{} {}", total, if total == 1 { "lesson" } else { "lessons" })}</p>
            {if !enrolled {
                view! {
                    <div class="panel stage-enroll">
                        <h3 class="heading-sm">"Lessons are locked"</h3>
                        <p class="body-sm">"Enroll in this course to access the lessons in this stage."</p>
                        <form method="post" action="/courses/enroll">
                            <input type="hidden" name="course_id" value=course.id.clone() />
                            <button class="btn btn-primary btn-sm" type="submit">"Enroll in this course"</button>
                        </form>
                    </div>
                }
                .into_any()
            } else if lessons.is_empty() {
                view! { <p class="empty-state">"No published lessons in this stage yet."</p> }.into_any()
            } else {
                view! {
                    <>
                        <div class="panel stage-lesson-panel">{lesson_rows}</div>
                        {project_panels}
                    </>
                }
                .into_any()
            }}
        </section>
    }
    .into_any())
}

#[cfg(test)]
mod stage_visual_tests {
    use super::*;

    fn lesson(sort_order: i64) -> LessonData {
        LessonData {
            id: format!("lesson-{}", sort_order),
            title: format!("Lesson {}", sort_order),
            content: String::new(),
            sort_order,
            is_published: true,
        }
    }

    #[test]
    fn course_route_parsing_keeps_lesson_urls_and_claims_only_stage_shape() {
        assert_eq!(parse_course_route(""), (None, None, None));
        assert_eq!(
            parse_course_route("python-programming-basic"),
            (Some("python-programming-basic".to_string()), None, None)
        );
        assert_eq!(
            parse_course_route("python-programming-basic/variables-values-and-comparisons"),
            (
                Some("python-programming-basic".to_string()),
                Some("variables-values-and-comparisons".to_string()),
                None
            )
        );
        assert_eq!(
            parse_course_route("python-programming-basic/stage/2"),
            (
                Some("python-programming-basic".to_string()),
                None,
                Some("2".to_string())
            )
        );
        assert_eq!(
            parse_course_route("python-programming-basic/stage-2"),
            (
                Some("python-programming-basic".to_string()),
                Some("stage-2".to_string()),
                None
            )
        );
    }

    #[test]
    fn stage_href_uses_module_sort_order() {
        assert_eq!(
            stage_href("python-programming-basic", 2),
            "/courses/python-programming-basic/stage/2"
        );
    }

    #[test]
    fn stage_status_follows_existing_enrollment_and_completion_rules() {
        assert_eq!(stage_status(false, 0, 7), StageStatus::Locked);
        assert_eq!(stage_status(true, 0, 7), StageStatus::NotStarted);
        assert_eq!(stage_status(true, 3, 7), StageStatus::InProgress);
        assert_eq!(stage_status(true, 7, 7), StageStatus::Completed);
        assert_eq!(stage_status(true, 0, 0), StageStatus::NotStarted);
    }

    #[test]
    fn module_lesson_counts_exclude_only_project_only_hosts() {
        let course = Course {
            slug: Some(PYTHON_COURSE_SLUG.to_string()),
            ..Course::default()
        };
        let module1 = ModuleData {
            sort_order: 1,
            lessons: (1..=7).map(lesson).chain(std::iter::once(lesson(10))).collect(),
            ..ModuleData::default()
        };
        assert_eq!(module_student_lessons(&course, &module1).len(), 7);
        let module2 = ModuleData {
            sort_order: 2,
            lessons: (1..=5).map(lesson).collect(),
            ..ModuleData::default()
        };
        assert_eq!(module_student_lessons(&course, &module2).len(), 5);
        let module3 = ModuleData {
            sort_order: 3,
            lessons: (1..=8).map(lesson).collect(),
            ..ModuleData::default()
        };
        assert_eq!(module_student_lessons(&course, &module3).len(), 8);
    }

    #[test]
    fn visual_kind_prefers_step_title_then_body() {
        assert_eq!(
            visual_kind_for("Lists and Dictionaries", ""),
            Some(VisualKind::Dict)
        );
        assert_eq!(
            visual_kind_for("Variables, Values and Comparisons", "for loop examples"),
            Some(VisualKind::Variable)
        );
        assert_eq!(
            visual_kind_for("Getting started", "A for loop repeats the work"),
            Some(VisualKind::Loop)
        );
        assert_eq!(visual_kind_for("Welcome", "general words"), None);
    }

    #[test]
    fn python_block_extraction_skips_output_fences() {
        let body = "Text\n\n```output\nPass\n```\n\n```python\nscore = 72\nprint(score)\n```\n";
        assert_eq!(
            extract_python_block(body).as_deref(),
            Some("score = 72\nprint(score)")
        );
        assert_eq!(extract_python_block("no fences here"), None);
    }

    #[test]
    fn trace_watches_only_top_level_literal_assignments() {
        let lines: Vec<String> = vec![
            "score = 72".to_string(),
            "name = \"Asha\"".to_string(),
            "score += 8".to_string(),
            "print(score)".to_string(),
            "    hidden = 1".to_string(),
        ];
        assert_eq!(
            trace_assignments(&lines, 0),
            vec![("score".to_string(), "72".to_string())]
        );
        assert_eq!(
            trace_assignments(&lines, 4),
            vec![
                ("score".to_string(), "80".to_string()),
                ("name".to_string(), "\"Asha\"".to_string()),
            ]
        );
        assert_eq!(trace_outputs(&lines, 3), vec!["80".to_string()]);
    }

    #[test]
    fn overview_and_stage_pages_render_from_course_data() {
        fn titled_lesson(id: &str, title: &str, sort_order: i64) -> LessonData {
            LessonData {
                id: id.to_string(),
                title: title.to_string(),
                content: String::new(),
                sort_order,
                is_published: true,
            }
        }
        fn titled_module(sort_order: i64, title: &str, lessons: Vec<LessonData>) -> ModuleData {
            ModuleData {
                id: format!("module-{}", sort_order),
                title: title.to_string(),
                description: None,
                sort_order,
                lessons,
            }
        }
        let course = Course {
            id: "c1".to_string(),
            title: Some("Python Beginner".to_string()),
            slug: Some(PYTHON_COURSE_SLUG.to_string()),
            description: Some("Learn Python step by step.".to_string()),
            programming_language: Some("Python".to_string()),
            level: Some("Basic".to_string()),
            price_inr: None,
            created_at: None,
        };
        let mut m1_lessons: Vec<LessonData> = (1..=7)
            .map(|n| {
                let title = if n == 1 {
                    "Alpha Lesson One".to_string()
                } else {
                    format!("Foundations Lesson {}", n)
                };
                titled_lesson(&format!("m1-l{}", n), &title, n)
            })
            .collect();
        m1_lessons.push(titled_lesson("m1-host", "Project Host Title", 10));
        let modules = vec![
            titled_module(1, "Introduction to Python and Programming", m1_lessons),
            titled_module(
                2,
                "Conditions and Loops",
                (1..=5)
                    .map(|n| titled_lesson(&format!("m2-l{}", n), &format!("Control Lesson {}", n), n))
                    .collect(),
            ),
            titled_module(
                3,
                "Functions and Collections",
                (1..=8)
                    .map(|n| titled_lesson(&format!("m3-l{}", n), &format!("Collection Lesson {}", n), n))
                    .collect(),
            ),
        ];
        let mut completed_ids = std::collections::HashSet::new();
        completed_ids.insert("m1-l1".to_string());
        let src = LessonSource {
            catalogue: CatalogueData {
                courses: vec![course.clone()],
                enrollments: vec![Enrollment { course_id: "c1".to_string() }],
                progress: Default::default(),
                learner_counts: Default::default(),
            },
            course: Some(course),
            detail: Some(CourseDetail { modules, completed_ids }),
        };
        let overview = leptos::tachys::view::RenderHtml::to_html(build_course_overview_view(&src).expect("overview"));
        assert!(overview.contains("STAGE 1"), "overview missing stage 1: {}", overview);
        assert!(overview.contains("STAGE 2"), "overview missing stage 2");
        assert!(overview.contains("STAGE 3"), "overview missing stage 3");
        assert!(overview.contains("Introduction to Python and Programming"));
        assert!(overview.contains("Conditions and Loops"));
        assert!(overview.contains("Functions and Collections"));
        assert!(overview.contains("1 of 7 lessons complete"), "stage 1 progress missing: {}", overview);
        assert!(overview.contains("5 lessons"), "stage 2 count missing");
        assert!(overview.contains("8 lessons"), "stage 3 count missing");
        assert!(overview.contains("of 20"), "course total must exclude the project host: {}", overview);
        assert!(overview.contains("/courses/python-programming-basic/stage/1"));
        assert!(overview.contains("/courses/python-programming-basic/stage/2"));
        assert!(overview.contains("/courses/python-programming-basic/stage/3"));
        assert!(!overview.contains("Alpha Lesson One"), "overview must not list lessons");
        assert!(!overview.contains("Project Host Title"), "project host must not be a lesson card");
        let stage = leptos::tachys::view::RenderHtml::to_html(build_stage_lessons_view(&src, "1").expect("stage page"));
        assert!(stage.contains("Alpha Lesson One"), "stage page missing lesson: {}", stage);
        assert!(stage.contains("/courses/python-programming-basic/alpha-lesson-one"));
        assert!(stage.contains("1 of 7"), "stage progress missing: {}", stage);
        assert!(stage.contains("Continue"), "first incomplete lesson should be the Continue target");
        assert!(!stage.contains("Project Host Title"));
        assert!(build_stage_lessons_view(&src, "99").is_none());
        let unenrolled = LessonSource {
            catalogue: CatalogueData {
                courses: vec![],
                enrollments: vec![],
                progress: Default::default(),
                learner_counts: Default::default(),
            },
            ..src.clone()
        };
        let locked = leptos::tachys::view::RenderHtml::to_html(build_course_overview_view(&unenrolled).expect("locked overview"));
        assert!(locked.contains("Locked"), "unenrolled overview must show locked stages: {}", locked);
        assert!(locked.contains("Enroll in this course"));
    }
    #[test]
    fn trace_outputs_unquotes_printed_strings_and_skips_unknowns() {
        let lines: Vec<String> = vec![
            "name = \"Asha\"".to_string(),
            "print(name)".to_string(),
            "print(f\"Hi {name}\")".to_string(),
            "print(\"Done\")".to_string(),
        ];
        assert_eq!(
            trace_outputs(&lines, 3),
            vec!["Asha".to_string(), "Done".to_string()]
        );
        assert_eq!(python_type_label("72"), "integer");
        assert_eq!(python_type_label("\"hi\""), "string");
        assert_eq!(python_type_label("True"), "boolean");
    }
}
// === Final Project workspace (reactive, localStorage checkpoints) ===
// Port of mountPythonProject (python-project.mjs) + load/saveProjectProgress.
// Completion is from local checkpoints, NOT lesson_progress (matches static).

#[derive(Clone, Debug, serde::Serialize, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProjectProgress {
    pub version: u32,
    pub active_step: usize,
    pub draft: String,
    #[serde(default)]
    pub completed_code: Vec<String>,
}

impl Default for ProjectProgress {
    fn default() -> Self {
        Self {
            version: 1,
            active_step: 0,
            draft: PROJECT_INITIAL_CODE.to_string(),
            completed_code: Vec::new(),
        }
    }
}

/// Step count of the Module 1 project (Personal Introduction Generator).
/// Module 2 has 6 steps and Module 3 has 7, so progress rules take the owning
/// project's step count instead of assuming this one.
pub const PROJECT_STEPS_LEN: usize = 7;

pub fn valid_project_progress_for(progress: &ProjectProgress, steps_len: usize) -> bool {
    steps_len > 0
        && progress.version == 1
        && progress.completed_code.len() <= steps_len
        && progress.active_step < steps_len
        && progress.active_step <= progress.completed_code.len()
        && progress.draft.chars().count() <= MAX_STUDENT_CODE_LENGTH
        && progress
            .completed_code
            .iter()
            .all(|c| c.chars().count() <= MAX_STUDENT_CODE_LENGTH)
}

pub fn valid_project_progress(progress: &ProjectProgress) -> bool {
    valid_project_progress_for(progress, PROJECT_STEPS_LEN)
}

pub fn parse_project_progress_for(
    raw: &str,
    steps_len: usize,
) -> Result<ProjectProgress, String> {
    let saved: ProjectProgress = serde_json::from_str(raw)
        .map_err(|_| "Saved project progress is unreadable. Reset it to start again.".to_string())?;
    if !valid_project_progress_for(&saved, steps_len) {
        return Err("Saved project progress is invalid. Reset it to start again.".to_string());
    }
    Ok(saved)
}

pub fn parse_project_progress(raw: &str) -> Result<ProjectProgress, String> {
    parse_project_progress_for(raw, PROJECT_STEPS_LEN)
}

pub fn project_progress_to_json_for(
    progress: &ProjectProgress,
    steps_len: usize,
) -> Result<String, String> {
    if !valid_project_progress_for(progress, steps_len) {
        return Err(
            "Project progress cannot be saved because its data is invalid.".to_string(),
        );
    }
    serde_json::to_string(progress).map_err(|_| {
        "Project progress cannot be saved because its data is invalid.".to_string()
    })
}

pub fn project_progress_to_json(progress: &ProjectProgress) -> Result<String, String> {
    project_progress_to_json_for(progress, PROJECT_STEPS_LEN)
}

pub fn is_project_complete_for(progress: &ProjectProgress, steps_len: usize) -> bool {
    steps_len > 0 && progress.completed_code.len() == steps_len
}

pub fn is_project_complete(progress: &ProjectProgress) -> bool {
    is_project_complete_for(progress, PROJECT_STEPS_LEN)
}

/// The account copy fills a pristine local cache (for example a new device)
/// or replaces a cache that is behind. It never overwrites a local draft at
/// the same checkpoint count, because that draft may be newer unsaved work.
pub fn should_restore_project_progress(
    local: &ProjectProgress,
    server: &ProjectProgress,
    initial_code: &str,
) -> bool {
    if server.completed_code.len() != local.completed_code.len() {
        return server.completed_code.len() > local.completed_code.len();
    }
    local.completed_code.is_empty()
        && local.draft.trim() == initial_code.trim()
        && server.draft.trim() != initial_code.trim()
}

#[cfg(feature = "hydrate")]
fn guided_editor_focus(id: &str) {
    use wasm_bindgen::JsCast;
    let Some(window) = web_sys::window() else { return };
    let Some(document) = window.document() else { return };
    if let Some(el) = document.get_element_by_id(id) {
        if let Ok(el) = el.dyn_into::<web_sys::HtmlTextAreaElement>() {
            let _ = el.focus();
        }
    }
}

#[cfg(not(feature = "hydrate"))]
fn guided_editor_focus(_id: &str) {}

#[cfg(feature = "hydrate")]
fn guided_editor_dom_value(id: &str) -> Option<String> {
    use wasm_bindgen::JsCast;
    let window = web_sys::window()?;
    let document = window.document()?;
    let el = document.get_element_by_id(id)?;
    let input = el.dyn_into::<web_sys::HtmlTextAreaElement>().ok()?;
    Some(input.value())
}

#[cfg(not(feature = "hydrate"))]
fn guided_editor_dom_value(_id: &str) -> Option<String> {
    None
}

#[cfg(feature = "hydrate")]
fn guided_confirm(message: &str) -> bool {
    use wasm_bindgen::JsCast;
    let Some(window) = web_sys::window() else { return false };
    let Ok(f) = js_sys::Reflect::get(window.as_ref(), &wasm_bindgen::JsValue::from_str("confirm")) else {
        return false;
    };
    let Ok(f) = f.dyn_into::<js_sys::Function>() else {
        return false;
    };
    f.call1(window.as_ref(), &wasm_bindgen::JsValue::from_str(message))
        .ok()
        .and_then(|v| v.as_bool())
        .unwrap_or(false)
}

#[cfg(not(feature = "hydrate"))]
fn guided_confirm(_message: &str) -> bool {
    false
}

fn project_persist(
    key_val: StoredValue<Option<String>>,
    progress: &ProjectProgress,
    steps_len: usize,
    storage_message: RwSignal<String>,
) -> bool {
    match project_progress_to_json_for(progress, steps_len) {
        Ok(json) => {
            let ok = key_val.with_value(|key| match key {
                Some(key) => guided_storage_set(key, &json),
                None => {
                    storage_message.set("Sign in to save your project progress.".to_string());
                    false
                }
            });
            if ok {
                if !storage_message.get_untracked().is_empty() {
                    storage_message.set(String::new());
                }
            } else {
                storage_message.set("Project progress could not be saved.".to_string());
            }
            ok
        }
        Err(msg) => {
            storage_message.set(msg);
            false
        }
    }
}

#[component]
#[allow(unused_variables)]
fn ProjectWorkspaceView(
    course_title: String,
    lesson_id: String,
    student_id: Option<String>,
    back_href: String,
    endpoint_url: String,
    state_url: String,
    project_id: String,
) -> impl IntoView {
    let project: &'static ProjectDef =
        project_def_by_id(&project_id).expect("project workspace requires a known project");
    let steps_len = project.steps.len();
    let brief = project.brief;
    let storage_key = project_storage_key(student_id.as_deref(), &lesson_id);
    let storage_key_val = StoredValue::new(storage_key.clone());
    let endpoint_val = StoredValue::new(endpoint_url.clone());
    let state_url_val = StoredValue::new(state_url.clone());

    let initial_progress = move || ProjectProgress {
        version: 1,
        active_step: 0,
        draft: project.initial_code.to_string(),
        completed_code: Vec::new(),
    };
    let progress = RwSignal::new(initial_progress());
    let loaded = RwSignal::new(false);
    let storage_message = RwSignal::new(String::new());
    let needs_reset = RwSignal::new(false);
    let feedback = RwSignal::new((String::new(), String::new()));
    let output = RwSignal::new((String::new(), String::new()));
    let busy = RwSignal::new(false);
    let busy_action = RwSignal::new(String::new());
    let hint_revealed = RwSignal::new(0usize);

    {
        let storage_key = storage_key.clone();
        let state_url = state_url.clone();
        Effect::new(move |_| {
            if loaded.get_untracked() {
                return;
            }
            #[cfg(feature = "hydrate")]
            {
                match storage_key.as_deref() {
                    None => {
                        storage_message.set(
                            "Sign in to save your project draft and progress.".to_string(),
                        );
                        needs_reset.set(false);
                        progress.set(initial_progress());
                    }
                    Some(storage_key) => match guided_storage_get(storage_key) {
                    Some(Some(raw)) => match parse_project_progress_for(&raw, steps_len) {
                        Ok(saved) => {
                            let complete = saved.completed_code.len() == steps_len;
                            progress.set(saved);
                            if complete {
                                feedback.set((
                                    format!(
                                        "All {} steps are complete. This project's completion and checkpoints are saved to your EduNexa account.",
                                        steps_len
                                    ),
                                    "success".to_string(),
                                ));
                            }
                        }
                        Err(msg) => {
                            storage_message.set(msg);
                            needs_reset.set(true);
                            progress.set(initial_progress());
                        }
                    },
                    Some(None) => {
                        progress.set(initial_progress());
                    }
                    None => {
                        storage_message.set(
                            "Project progress could not be read from this browser.".to_string(),
                        );
                        needs_reset.set(false);
                        progress.set(initial_progress());
                    }
                    },
                }
                // The account record wins when it has more completed steps
                // than the offline cache (for example after switching device).
                let storage_key = storage_key.clone();
                let state_url = state_url.clone();
                wasm_bindgen_futures::spawn_local(async move {
                    if let Some(server_state) = learning_state_load(&state_url, "project").await {
                        if let Ok(saved) = parse_project_progress_for(&server_state.to_string(), steps_len) {
                            if should_restore_project_progress(
                                &progress.get_untracked(),
                                &saved,
                                project.initial_code,
                            ) {
                                progress.set(saved);
                                if let Some(key) = storage_key.as_deref() {
                                    if let Ok(json) = project_progress_to_json_for(&progress.get_untracked(), steps_len) {
                                        guided_storage_set(key, &json);
                                    }
                                }
                            }
                        }
                    }
                });
            }
            #[cfg(not(feature = "hydrate"))]
            {
                let _ = (&storage_key, &state_url);
            }
            loaded.set(true);
        });
    }

    let current_pass = move || {
        let p = progress.get();
        p.completed_code.get(p.active_step).map(|c| c == &p.draft).unwrap_or(false)
    };

    // Keystrokes autosave to the offline cache immediately; the account copy
    // is written on blur, checkpoint changes and run/check results, so typing
    // does not send one request per character.
    let persist_local = move || {
        project_persist(
            storage_key_val,
            &progress.get_untracked(),
            steps_len,
            storage_message,
        )
    };
    let persist_account = move || {
        #[cfg(feature = "hydrate")]
        {
            if let Ok(json) = project_progress_to_json_for(&progress.get_untracked(), steps_len) {
                if let Ok(state) = serde_json::from_str::<serde_json::Value>(&json) {
                    let url = state_url_val.with_value(|url| url.clone());
                    wasm_bindgen_futures::spawn_local(async move {
                        let _ = learning_state_save(&url, "project", state).await;
                    });
                }
            }
        }
    };
    let persist_now = move || {
        let saved = persist_local();
        if saved {
            persist_account();
        }
        saved
    };

    let select_step = move |index: usize| {
        if busy.get_untracked() || index >= steps_len {
            return;
        }
        let len = progress.get_untracked().completed_code.len();
        if index > len {
            return;
        }
        progress.update(|p| {
            if index < p.completed_code.len() {
                p.draft = p.completed_code[index].clone();
            }
            p.active_step = index;
        });
        hint_revealed.set(0);
        feedback.set((String::new(), String::new()));
        output.set((String::new(), String::new()));
        persist_now();
        guided_editor_focus("projectEditorInput");
    };

    let finish_project = move || {
        if busy.get_untracked() {
            return;
        }
        let snapshot = progress.get_untracked();
        if snapshot.completed_code.len() != steps_len {
            feedback.set((
                "Complete every project step before finishing the project.".to_string(),
                "error".to_string(),
            ));
            return;
        }
        busy.set(true);
        busy_action.set("finish".to_string());
        feedback.set((
            "Rechecking every project step before marking the project complete…".to_string(),
            String::new(),
        ));
        #[cfg(feature = "hydrate")]
        {
            let endpoint = endpoint_val.with_value(|e| e.clone());
            let completed_code = snapshot.completed_code.clone();
            wasm_bindgen_futures::spawn_local(async move {
                let payload = serde_json::json!({
                    "action": "finish",
                    "completed_code": completed_code,
                });
                let resp = guided_post_json(&endpoint, &payload).await;
                busy.set(false);
                busy_action.set(String::new());
                let Some(resp) = resp else {
                    feedback.set((
                        "The project check could not be completed. Check your connection and try again.".to_string(),
                        "error".to_string(),
                    ));
                    return;
                };
                let passed = resp.get("passed").and_then(|v| v.as_bool()).unwrap_or(false);
                if passed {
                    let saved = persist_now();
                    if saved {
                        feedback.set((
                            format!(
                                "All project steps passed. You completed the {}. Its checkpoints are saved to your EduNexa account; this does not change your course progress.",
                                project.title
                            ),
                            "success".to_string(),
                        ));
                    } else {
                        let msg = storage_message.get_untracked();
                        feedback.set((
                            format!(
                                "All project steps passed, but your checkpoints could not be saved in this browser: {}",
                                if msg.is_empty() { "storage is unavailable.".to_string() } else { msg }
                            ),
                            "error".to_string(),
                        ));
                    }
                    return;
                }
                let failed = resp
                    .get("failed_step")
                    .and_then(|v| v.as_u64())
                    .map(|v| v as usize);
                let fb = resp.get("feedback").and_then(|v| v.as_str()).unwrap_or_default().to_string();
                output.set((
                    resp.get("stdout").and_then(|v| v.as_str()).unwrap_or_default().to_string(),
                    [
                        resp.get("stderr").and_then(|v| v.as_str()).unwrap_or_default().to_string(),
                        resp.get("error").and_then(|v| v.as_str()).unwrap_or_default().to_string(),
                    ]
                    .into_iter()
                    .filter(|s| !s.is_empty())
                    .collect::<Vec<String>>()
                    .join("\n"),
                ));
                if let Some(failed) = failed {
                    if failed < completed_code.len() {
                        let failed_code = completed_code[failed].clone();
                        progress.update(|p| {
                            p.completed_code.truncate(failed);
                            p.active_step = failed;
                            p.draft = failed_code;
                        });
                    } else if failed < steps_len {
                        progress.update(|p| {
                            p.active_step = failed;
                            p.draft = p
                                .completed_code
                                .get(failed)
                                .cloned()
                                .unwrap_or_else(|| project.initial_code.to_string());
                        });
                    }
                    hint_revealed.set(0);
                }
                persist_now();
                feedback.set((fb, "error".to_string()));
            });
        }
        #[cfg(not(feature = "hydrate"))]
        {
            busy.set(false);
            busy_action.set(String::new());
        }
    };

    let run_code = move |check_solution: bool| {
        if busy.get_untracked() {
            return;
        }
        let snapshot = progress.get_untracked();
        let active = snapshot.active_step;
        let mut code = snapshot.draft.clone();
        #[cfg(feature = "hydrate")]
        {
            if let Some(dom_value) = guided_editor_dom_value("projectEditorInput") {
                let latest: String = dom_value.chars().take(MAX_STUDENT_CODE_LENGTH).collect();
                if latest != code {
                    code = latest;
                    progress.update(|p| p.draft = code.clone());
                    persist_now();
                }
            }
        }
        busy.set(true);
        busy_action.set(if check_solution { "check".to_string() } else { "run".to_string() });
        feedback.set((
            "Starting the Python sandbox…".to_string(),
            String::new(),
        ));
        #[cfg(feature = "hydrate")]
        {
            let endpoint = endpoint_val.with_value(|e| e.clone());
            wasm_bindgen_futures::spawn_local(async move {
                let payload = serde_json::json!({
                    "action": if check_solution { "check" } else { "run" },
                    "step_index": active,
                    "code": code,
                });
                let resp = guided_post_json(&endpoint, &payload).await;
                busy.set(false);
                busy_action.set(String::new());
                let Some(resp) = resp else {
                    output.set((String::new(), "Python could not run.".to_string()));
                    feedback.set((
                        "Python reported an error. Read the console, correct the code, and run it again.".to_string(),
                        "error".to_string(),
                    ));
                    return;
                };
                let stdout = resp.get("stdout").and_then(|v| v.as_str()).unwrap_or_default().to_string();
                let stderr = resp.get("stderr").and_then(|v| v.as_str()).unwrap_or_default().to_string();
                let error = resp.get("error").and_then(|v| v.as_str()).unwrap_or_default().to_string();
                let ok = resp.get("ok").and_then(|v| v.as_bool()).unwrap_or(false);
                output.set((
                    if stdout.is_empty() && ok { "(No output)".to_string() } else { stdout.clone() },
                    [stderr, error].into_iter().filter(|s| !s.is_empty()).collect::<Vec<String>>().join("\n"),
                ));
                if !check_solution {
                    if ok {
                        feedback.set((
                            "Code ran. Review the output, then check the requirements.".to_string(),
                            String::new(),
                        ));
                    } else {
                        feedback.set((
                            "Python reported an error. Read the console, correct the code, and run it again.".to_string(),
                            "error".to_string(),
                        ));
                    }
                    return;
                }
                let passed = resp.get("passed").and_then(|v| v.as_bool()).unwrap_or(false);
                let fb = resp.get("feedback").and_then(|v| v.as_str()).unwrap_or_default().to_string();
                if passed {
                    progress.update(|p| {
                        if active < p.completed_code.len() {
                            p.completed_code[active] = code.clone();
                        } else {
                            p.completed_code.push(code.clone());
                        }
                    });
                    persist_now();
                    feedback.set((fb, "success".to_string()));
                    if active == steps_len - 1 {
                        finish_project();
                    }
                } else {
                    feedback.set((fb, "error".to_string()));
                    persist_now();
                }
            });
        }
        #[cfg(not(feature = "hydrate"))]
        {
            busy.set(false);
            busy_action.set(String::new());
        }
    };

    let reset_code = move |_| {
        if busy.get_untracked() {
            return;
        }
        let reset_to = {
            let p = progress.get_untracked();
            if p.active_step > 0 {
                p.completed_code
                    .get(p.active_step - 1)
                    .cloned()
                    .unwrap_or_else(|| project.initial_code.to_string())
            } else {
                project.initial_code.to_string()
            }
        };
        progress.update(|p| p.draft = reset_to);
        output.set((String::new(), String::new()));
        feedback.set((
            "Code reset to the previous checkpoint. Add this step's changes and run it.".to_string(),
            String::new(),
        ));
        persist_now();
        guided_editor_focus("projectEditorInput");
    };

    let reset_storage = move |_| {
        if !guided_confirm("Clear this student's saved project draft and step checkpoints?") {
            return;
        }
        if let Some(key) = storage_key_val.with_value(|k| k.clone()) {
            guided_storage_remove(&key);
        }
        progress.set(initial_progress());
        // Also overwrite the account copy; otherwise the next load restores
        // the progress the student just cleared.
        persist_now();
        output.set((String::new(), String::new()));
        storage_message.set(String::new());
        needs_reset.set(false);
        hint_revealed.set(0);
        feedback.set((
            "Saved project data was reset. Start again with the first step.".to_string(),
            String::new(),
        ));
    };

    view! {
        <div class="python-project-workspace" aria-label=format!("{} coding workspace", project.title)>
            <nav class="python-project-steps-top" aria-label="Project steps">
                {project.steps.iter().enumerate().map(|(idx, step_info)| {
                    let title = step_info.title;
                    view! {
                        <button
                            type="button"
                            class=move || {
                                let p = progress.get();
                                let completed = idx < p.completed_code.len();
                                let mut cls = "python-project-step-button top".to_string();
                                if completed { cls.push_str(" completed"); }
                                if idx == p.active_step { cls.push_str(" current"); }
                                cls
                            }
                            disabled=move || {
                                let p = progress.get();
                                idx > p.completed_code.len() || busy.get()
                            }
                            aria-current=move || if idx == progress.get().active_step { Some("step") } else { None }
                            aria-label=move || {
                                let p = progress.get();
                                let completed = idx < p.completed_code.len();
                                format!("Step {}: {}{}{}", idx + 1, title,
                                    if completed { ", completed" } else { "" },
                                    if idx > p.completed_code.len() { ", locked" } else { "" })
                            }
                            on:click=move |_| select_step(idx)
                        >
                            {move || {
                                let p = progress.get();
                                if idx < p.completed_code.len() {
                                    format!("✓  {title}")
                                } else {
                                    format!("{}  {title}", idx + 1)
                                }
                            }}
                        </button>
                    }
                }).collect::<Vec<_>>()}
            </nav>
            <section class="python-project-instructions">
                <header class="python-project-instruction-header">
                    <a class="btn btn-outline btn-sm" href=back_href.clone()>"Back to lesson"</a>
                    <p class="course-learning-eyebrow">{project.sidebar_label}</p>
                    <p class="python-project-course-title">{course_title.clone()}</p>
                </header>
                <h1 class="python-project-heading" tabindex="-1">{project.title}</h1>

                <p class="python-project-step-count">
                    {move || format!("{} of {} steps complete · saved to your account", progress.get().completed_code.len(), steps_len)}
                </p>
                <div
                    class="python-project-progress-track"
                    role="progressbar"
                    aria-label="Project steps completed"
                    aria-valuemin="0"
                    aria-valuemax=steps_len.to_string()
                    aria-valuenow=move || progress.get().completed_code.len().to_string()
                >
                    <span class="python-project-progress-bar" style=move || format!("width: {}%;", if steps_len == 0 { 0 } else { progress.get().completed_code.len() * 100 / steps_len })></span>
                </div>
                {move || {
                    let p = progress.get();
                    let step = &project.steps[p.active_step.min(steps_len - 1)];
                    view! {
                        <div class="python-project-step-content">
                            <p class="python-project-step-eyebrow">{format!("STEP {} OF {}", p.active_step + 1, steps_len)}</p>
                            <h2 class="python-project-step-title">{format!("Step {}: {}", p.active_step + 1, step.title)}</h2>
                            {(p.active_step == 0).then(|| view! {
                                <div class="python-project-intro">
                                    <h3 class="python-project-section-title">"About this project"</h3>
                                    <p class="python-project-brief-copy">{brief.objective}</p>
                                    <p class="python-project-brief-copy">{brief.scenario}</p>
                                </div>
                            }).into_any()}
                            <h3 class="python-project-section-title">"Your task"</h3>
                            <ol class="python-project-instructions-list">
                                {step.instructions.iter().map(|ins| view! { <li>{*ins}</li> }.into_any()).collect::<Vec<_>>()}
                            </ol>
                            <h3 class="python-project-section-title">"Expected output"</h3>
                            <p class="python-project-expected">{step.expected}</p>
                        </div>
                    }.into_any()
                }}
                <div class="python-project-hints">
                    {move || {
                        let p = progress.get();
                        let step = &project.steps[p.active_step.min(steps_len - 1)];
                        let revealed = hint_revealed.get().min(step.hints.len());
                        if revealed == 0 {
                            view! {
                                <p class="python-project-hint-copy">"Try the step first. Show one hint at a time when you need help."</p>
                            }.into_any()
                        } else {
                            let items: Vec<AnyView> = step.hints.iter().take(revealed).map(|hint| {
                                view! { <li>{*hint}</li> }.into_any()
                            }).collect();
                            view! { <ol class="python-project-hint-list">{items}</ol> }.into_any()
                        }
                    }}
                    {move || {
                        let p = progress.get();
                        let step = &project.steps[p.active_step.min(steps_len - 1)];
                        let revealed = hint_revealed.get().min(step.hints.len());
                        if revealed < step.hints.len() {
                            view! {
                                <button
                                    type="button"
                                    class="python-project-hint-button"
                                    on:click=move |_| hint_revealed.update(|n| {
                                        if *n < step.hints.len() {
                                            *n += 1;
                                        }
                                    })
                                >
                                    {format!("Show hint {} of {}", revealed + 1, step.hints.len())}
                                </button>
                            }.into_any()
                        } else {
                            view! {
                                <p class="python-project-hint-copy">"All hints for this step are shown."</p>
                            }.into_any()
                        }
                    }}
                </div>

                <p
                    class=move || {
                        let kind = feedback.get().1;
                        if kind.is_empty() {
                            "python-project-feedback".to_string()
                        } else {
                            format!("python-project-feedback {kind}")
                        }
                    }
                    role="status"
                    aria-live="polite"
                >
                    {move || feedback.get().0}
                </p>
                <p class="python-project-storage-notice" role="status" hidden=move || storage_message.get().is_empty()>
                    {move || storage_message.get()}
                </p>
                <button
                    type="button"
                    class="btn btn-outline btn-sm reset-storage"
                    hidden=move || {
                        // Reachable for valid saved work too, not only for
                        // unreadable data, so a student can start over.
                        let p = progress.get();
                        !needs_reset.get()
                            && p.completed_code.is_empty()
                            && p.draft == project.initial_code
                    }
                    on:click=reset_storage
                >"Reset saved project data"</button>
                <div class="python-project-step-navigation">
                    <button
                        type="button"
                        class="btn btn-outline btn-sm"
                        disabled=move || progress.get().active_step == 0 || busy.get()
                        on:click=move |_| {
                            let idx = progress.get_untracked().active_step;
                            if idx > 0 {
                                select_step(idx - 1);
                            }
                        }
                    >"Previous step"</button>
                    <button
                        type="button"
                        class="btn btn-primary btn-sm"
                        disabled=move || { !current_pass() || progress.get().active_step >= steps_len - 1 || busy.get() }
                        on:click=move |_| {
                            let idx = progress.get_untracked().active_step;
                            if idx + 1 < steps_len {
                                select_step(idx + 1);
                            }
                        }
                    >
                        {move || if progress.get().active_step >= steps_len - 1 { "All steps complete" } else { "Continue" }}
                    </button>
                </div>
            </section>
            <section class="python-project-editor-pane">
                <header class="python-project-editor-header">
                    <p class="python-project-section-title">"Your code"</p>
                    <span class="python-project-filename">{project.filename}</span>
                </header>
                <div class="python-project-editor-actions">
                    <button type="button" class="btn btn-outline btn-sm" disabled=move || busy.get() on:click=move |_| run_code(false)>
                        {move || if busy.get() && busy_action.get() == "run" { "Running…" } else { "Run Code" }}
                    </button>
                    <button type="button" class="btn btn-primary btn-sm" disabled=move || busy.get() on:click=move |_| run_code(true)>
                        {move || if busy.get() && busy_action.get() == "check" { "Checking…" } else { "Check Solution" }}
                    </button>
                    <button type="button" class="btn btn-outline btn-sm" disabled=move || busy.get() on:click=reset_code>"Reset Code"</button>
                </div>
                <div class="python-editor-shell">
                    <pre class="python-editor-highlight" id="projectEditorHighlight" aria-hidden="true">
                        <code class="language-python">
                            {move || highlight_python_view(&progress.get().draft)}
                        </code>
                    </pre>
                    <textarea
                        id="projectEditorInput"
                        class="python-editor-input"
                        aria-label="Python code editor"
                        spellcheck="false"
                        autocapitalize="off"
                        autocomplete="off"
                        wrap="off"
                        prop:value=move || progress.get().draft.clone()
                        on:input=move |ev| {
                            let value = event_target_value(&ev);
                            progress.update(|p| {
                                p.draft = value.chars().take(MAX_STUDENT_CODE_LENGTH).collect();
                            });
                            feedback.set((String::new(), String::new()));
                            persist_local();
                        }
                        on:blur=move |_| {
                            persist_now();
                        }
                        on:keydown=move |ev| {
                            if ev.key() == "Tab" {
                                ev.prevent_default();
                                if let Some(value) = guided_insert_tab() {
                                    progress.update(|p| { p.draft = value; });
                                    persist_now();
                                }
                            }
                        }
                        on:scroll=move |_| guided_sync_editor_scroll("projectEditorInput", "projectEditorHighlight")
                    ></textarea>
                </div>
                <section class="python-project-console">
                    <header class="python-project-console-header">
                        <p class="python-project-section-title">"Console"</p>
                        <span class="python-project-runtime-label">"Python · EduNexa sandbox"</span>
                    </header>
                    <pre class="python-project-console-output" role="log" aria-live="polite">
                        {move || {
                            let out = output.get().0;
                            if out.is_empty() { "Run your code to see output.".to_string() } else { out }
                        }}
                    </pre>
                    <pre class="python-project-console-error" role="alert">{move || output.get().1}</pre>
                </section>
            </section>
        </div>
    }
}
// === Independent Python playground + fullscreen/outline helpers (Phase 5) ===

#[cfg(feature = "hydrate")]
fn guided_toggle_fullscreen() {
    // NOTE: requestFullscreen() must target the inner experience container,
    // NOT the <dialog> element — Chrome rejects dialog elements with
    // "TypeError: Dialog elements are invalid" (verified in-browser).
    // Called synchronously from the click handler to preserve transient
    // user activation; UI state is synced from fullscreenchange events.
    let Some(window) = web_sys::window() else { return };
    let Some(document) = window.document() else { return };
    if document.fullscreen_element().is_some() {
        document.exit_fullscreen();
        return;
    }
    let Some(el) = document.get_element_by_id("courseLearningExperience") else {
        return;
    };
    if let Err(err) = el.request_fullscreen() {
        web_sys::console::error_1(&err);
    }
}
#[cfg(not(feature = "hydrate"))]
fn guided_toggle_fullscreen() {}

#[cfg(feature = "hydrate")]
fn guided_install_fullscreen_sync(sig: RwSignal<bool>) {
    use wasm_bindgen::closure::Closure;
    use wasm_bindgen::JsCast;
    let Some(window) = web_sys::window() else { return };
    let cb = Closure::wrap(Box::new(move || {
        if let Some(document) = web_sys::window().and_then(|w| w.document()) {
            sig.set(document.fullscreen_element().is_some());
        }
    }) as Box<dyn FnMut()>);
    let _ = window.add_event_listener_with_callback(
        "fullscreenchange",
        cb.as_ref().unchecked_ref(),
    );
    cb.forget();
}
#[cfg(not(feature = "hydrate"))]
#[allow(dead_code)]
fn guided_install_fullscreen_sync(_sig: RwSignal<bool>) {}

#[cfg(feature = "hydrate")]
fn guided_default_sidebar_open(sig: RwSignal<bool>) {
    let Some(window) = web_sys::window() else { return };
    let wide = window
        .match_media("(min-width: 901px)")
        .ok()
        .flatten()
        .map(|m| m.matches())
        .unwrap_or(false);
    if !wide {
        sig.set(false);
    }
}

#[cfg(not(feature = "hydrate"))]
#[allow(dead_code)]
fn guided_default_sidebar_open(_sig: RwSignal<bool>) {}
#[component]
#[allow(unused_variables)]
fn PlaygroundPanel(student_id: Option<String>, open: RwSignal<bool>) -> impl IntoView {
    let key = student_id
        .as_deref()
        .map(str::trim)
        .filter(|id| !id.is_empty())
        .map(|id| format!("edunexa:playground:v1:{id}"));
    let key_val = StoredValue::new(key.clone());
    let source = RwSignal::new(String::new());
    let output = RwSignal::new((String::new(), String::new()));
    let busy = RwSignal::new(false);
    let loaded = RwSignal::new(false);

    {
        let key = key.clone();
        Effect::new(move |_| {
            if loaded.get_untracked() {
                return;
            }
            #[cfg(feature = "hydrate")]
            {
                if let Some(key) = key.as_deref() {
                    if let Some(Some(raw)) = guided_storage_get(key) {
                        source.set(raw);
                    }
                }
            }
            #[cfg(not(feature = "hydrate"))]
            {
                let _ = &key;
            }
            loaded.set(true);
        });
    }

    let run = move |_| {
        if busy.get_untracked() {
            return;
        }
        let src = source.get_untracked();
        busy.set(true);
        #[cfg(feature = "hydrate")]
        {
            wasm_bindgen_futures::spawn_local(async move {
                let payload = serde_json::json!({ "source": src });
                let resp = guided_post_json("/playground/run", &payload).await;
                busy.set(false);
                let Some(resp) = resp else {
                    output.set((
                        String::new(),
                        "Python could not run.".to_string(),
                    ));
                    return;
                };
                let stdout = resp
                    .get("stdout")
                    .and_then(|v| v.as_str())
                    .unwrap_or_default()
                    .to_string();
                let ok = resp.get("ok").and_then(|v| v.as_bool()).unwrap_or(false);
                let combined = [
                    resp.get("stderr").and_then(|v| v.as_str()).unwrap_or_default().to_string(),
                    resp.get("error").and_then(|v| v.as_str()).unwrap_or_default().to_string(),
                ]
                .into_iter()
                .filter(|s| !s.is_empty())
                .collect::<Vec<String>>()
                .join("\n");
                output.set((
                    if stdout.is_empty() && ok { "(No output)".to_string() } else { stdout },
                    combined,
                ));
            });
        }
        #[cfg(not(feature = "hydrate"))]
        {
            busy.set(false);
        }
    };

    let clear = move |_| {
        source.set(String::new());
        output.set((String::new(), String::new()));
        key_val.with_value(|k| {
            if let Some(k) = k {
                guided_storage_set(k, "");
            }
        });
    };

    view! {
        <aside
            class=move || if open.get() { "guided-playground open" } else { "guided-playground" }
            aria-label="Python playground"
            aria-hidden=move || if open.get() { "false" } else { "true" }
        >
            <div class="guided-playground-header">
                <h3 class="guided-playground-title">"Python playground"</h3>
                <button
                    type="button"
                    class="icon-btn"
                    aria-label="Close playground"
                    on:click=move |_| open.set(false)
                >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
                        <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                </button>
            </div>
            <p class="guided-playground-note">
                "Runs the same beginner-safe Python as the lessons: values, assignments, arithmetic, conditionals, loops, functions, lists, dictionaries and the safe built-ins introduced in the course. Imports and unsafe operations are not supported here. Your playground draft is saved in this browser."
            </p>
            <div class="guided-playground-body">
                <div class="guided-playground-editor-actions">
                    <span class="python-project-filename">"playground.py"</span>
                    <span class="python-guided-runtime">"Python · EduNexa sandbox"</span>
                    <button type="button" class="btn btn-outline btn-sm" disabled=move || busy.get() on:click=run>
                        {move || if busy.get() { "Running…" } else { "Run Code" }}
                    </button>
                    <button type="button" class="btn btn-outline btn-sm" on:click=clear>"Clear"</button>
                </div>
                <div class="python-editor-shell">
                    <pre class="python-editor-highlight" id="playgroundHighlight" aria-hidden="true">
                        <code class="language-python">{move || highlight_python_view(&source.get())}</code>
                    </pre>
                    <textarea
                        id="playgroundEditor"
                        class="python-editor-input"
                        aria-label="Python playground editor"
                        spellcheck="false"
                        autocapitalize="off"
                        autocomplete="off"
                        wrap="off"
                        placeholder="Write Python, then press Run Code"
                        prop:value=move || source.get()
                        on:input=move |ev| {
                            let value = event_target_value(&ev);
                            let truncated: String =
                                value.chars().take(MAX_STUDENT_CODE_LENGTH).collect();
                            source.set(truncated.clone());
                            key_val.with_value(|k| {
                                if let Some(k) = k {
                                    guided_storage_set(k, &truncated);
                                }
                            });
                        }
                        on:keydown=move |ev| {
                            if ev.key() == "Tab" {
                                ev.prevent_default();
                                if let Some(value) = guided_insert_tab() {
                                    let truncated: String =
                                        value.chars().take(MAX_STUDENT_CODE_LENGTH).collect();
                                    source.set(truncated.clone());
                                    key_val.with_value(|k| {
                                        if let Some(k) = k {
                                            guided_storage_set(k, &truncated);
                                        }
                                    });
                                }
                            }
                        }
                        on:scroll=move |_| guided_sync_editor_scroll("playgroundEditor", "playgroundHighlight")
                    ></textarea>
                </div>
                <div class="guided-playground-console">
                    <p class="python-guided-panel-label">"OUTPUT"</p>
                    <pre class="python-guided-console-output" role="log" aria-live="polite">
                        {move || {
                            let out = output.get().0;
                            if out.is_empty() { "Run your code to see output.".to_string() } else { out }
                        }}
                    </pre>
                    <pre class="python-guided-console-error" role="alert">{move || output.get().1}</pre>
                </div>
            </div>
        </aside>
    }
}
fn build_lesson_dialog(
    course: &Course,
    detail: &CourseDetail,
    enrolled: bool,
    selected_lesson_id: Option<String>,
    active_project: Option<(&'static ProjectDef, &ModuleData, &LessonData)>,
    student_id: Option<String>,
    pstate: Option<PracticeUiState>,
    complete_error: bool,
) -> AnyView {
    let course_slug = course_slug_of(course);
    let playground_open = RwSignal::new(false);
    let is_fullscreen = RwSignal::new(false);
    let sidebar_open = RwSignal::new(true);
    Effect::new(move |_| {
        #[cfg(feature = "hydrate")]
        {
            guided_install_fullscreen_sync(is_fullscreen);
            guided_default_sidebar_open(sidebar_open);
        }
    });
    let course_title = course.title.clone().unwrap_or_else(|| "Course learning".to_string());
    // The lesson row that hosts a project is not an ordinary lesson: the
    // project is rendered once through PROJECT_DEFS below. Excluding it here
    // also keeps project completion out of the lesson percentage.
    let all_lessons: Vec<(&ModuleData, &LessonData)> = detail
        .modules
        .iter()
        .flat_map(|m| m.lessons.iter().map(move |l| (m, l)))
        .filter(|(m, l)| {
            !is_python_project_lesson(
                course.slug.as_deref(),
                m.sort_order,
                l.sort_order,
            )
        })
        .collect();
    let completion = CourseCompletion(RwSignal::new(detail.completed_ids.iter().cloned().collect()));
    let lesson_ids = StoredValue::new(
        all_lessons.iter().map(|(_, lesson)| lesson.id.clone()).collect::<Vec<String>>(),
    );
    let completed_count = move || lesson_ids.with_value(|ids| completion.count(ids));
    let total_lessons = all_lessons.len();
    let overall = progress_widget_reactive(completed_count, total_lessons, "Course progress", "course-learning-overall-progress");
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
            let module_lessons: Vec<&LessonData> = module
                .lessons
                .iter()
                .filter(|lesson| {
                    !is_python_project_lesson(
                        course.slug.as_deref(),
                        module.sort_order,
                        lesson.sort_order,
                    )
                })
                .collect();
            let count_text = if enrolled {
                format!("{} {}", module_lessons.len(), if module_lessons.len() == 1 { "lesson" } else { "lessons" })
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
            } else if module_lessons.is_empty() {
                children.push(view! { <p class="course-learning-empty">"No published lessons in this module yet."</p> }.into_any());
            } else {
                let module_ids = StoredValue::new(
                    module_lessons.iter().map(|l| l.id.clone()).collect::<Vec<String>>(),
                );
                children.push(progress_widget_reactive(
                    move || module_ids.with_value(|ids| completion.count(ids)),
                    module_lessons.len(),
                    "Module progress",
                    "course-learning-module-progress",
                ));
                let mut lesson_views: Vec<AnyView> = Vec::new();
                for lesson in module_lessons.iter().copied() {
                    let is_completed = {
                        let lesson_id = lesson.id.clone();
                        move || completion.contains(&lesson_id)
                    };
                    let is_active = selected.map(|(_, l)| l.id == lesson.id).unwrap_or(false);
                    let indicator_class = {
                        let is_completed = is_completed.clone();
                        move || if is_completed() {
                            "course-learning-lesson-indicator completed"
                        } else {
                            "course-learning-lesson-indicator"
                        }
                    };
                    let indicator_text = {
                        let is_completed = is_completed.clone();
                        let sort_order = lesson.sort_order;
                        move || if is_completed() { "Done".to_string() } else { sort_order.to_string() }
                    };
                    let aria = {
                        let is_completed = is_completed.clone();
                        let title = lesson.title.clone();
                        move || format!(
                            "{}{}{}",
                            title,
                            if is_completed() { ", completed" } else { "" },
                            if is_active { ", current lesson" } else { "" }
                        )
                    };
                    let state_text = {
                        let is_completed = is_completed.clone();
                        move || if is_completed() { "Completed" } else { "" }
                    };
                    lesson_views.push(view! {
                        <a
                            class=if is_active { "course-learning-lesson active" } else { "course-learning-lesson" }
                            href=lesson_url(&course_slug, lesson)
                            aria-current=if is_active { Some("page") } else { None }
                            aria-label=aria
                        >
                            <span class=indicator_class>{indicator_text}</span>
                            <span class="course-learning-lesson-title">{lesson.title.clone()}</span>
                            <span class="course-learning-lesson-state">{state_text}</span>
                        </a>
                    }.into_any());
                }
                children.push(view! { <div class="course-learning-lessons">{lesson_views}</div> }.into_any());
                for def in PROJECT_DEFS {
                    if def.module_sort_order as i64 != module.sort_order {
                        continue;
                    }
                    let Some(pl) = module.lessons.iter().find(|l| {
                        l.sort_order as u32 == def.lesson_sort_order
                            && project_def_for_lesson(
                                course.slug.as_deref(),
                                module.sort_order,
                                l.sort_order,
                                &l.content,
                            )
                            .map(|found| found.id)
                            == Some(def.id)
                    }) else {
                        continue;
                    };
                    let is_active_project =
                        active_project.map(|(active, _, _)| active.id) == Some(def.id);
                    children.push(view! {
                        <section class="course-learning-project-section">
                            <p class="course-learning-project-label">{def.sidebar_label}</p>
                            <a
                                class=if is_active_project { "course-learning-project active" } else { "course-learning-project" }
                                href=format!("{}?project={}", lesson_url(&course_slug, pl), def.id)
                                aria-current=if is_active_project { Some("page") } else { None }
                                aria-label=format!("{}: {}{}", def.sidebar_label, def.title, if is_active_project { ", current project" } else { "" })
                            >
                                <span class="course-learning-project-icon">"✦"</span>
                                <span class="course-learning-project-title">{def.title}</span>
                                <span class="course-learning-project-state">{format!("Start {} · {} coding steps", match def.id { "personal-introduction" => "Module 1 Project", "study-session-tracker" => "Module 2 Project", _ => "Final Project" }, def.steps.len())}</span>
                            </a>
                        </section>
                    }.into_any());
                }
            }            module_views.push(view! {
                <details class="course-learning-module" data-module-id=module.id.clone() open=open>
                    {children}
                </details>
            }.into_any());
        }
        view! {
            <aside class="course-learning-sidebar" id="courseLearningSidebar">
                <div class="course-outline-header">
                    <p class="course-learning-sidebar-label">"COURSE OUTLINE"</p>
                    <button type="button" class="icon-btn course-outline-hide-btn" aria-label="Hide course outline" aria-expanded=move || if sidebar_open.get() { "true" } else { "false" } on:click=move |_| sidebar_open.set(false)>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                    </button>
                </div>
                {progress_widget_reactive(completed_count, total_lessons, "Course progress", "course-learning-sidebar-progress")}
                <nav class="course-learning-modules branched-menu" aria-label="Course modules and lessons" data-hydration-gate="true">
                    {module_views}
                </nav>
            </aside>
        }
    };
    let main_view: AnyView = if let Some((project_def, _project_module, project_lesson)) = active_project {
        let back = lesson_url(&course_slug, project_lesson);
        let use_reactive = cfg!(feature = "hydrate") || student_id.is_some();
        if use_reactive {
            view! { <main class="course-learning-main">
                <ProjectWorkspaceView
                    course_title=course.title.clone().unwrap_or_else(|| "Python Beginner".to_string())
                    lesson_id=project_lesson.id.clone()
                    student_id=student_id.clone()
                    back_href=back.clone()
                    endpoint_url=format!("{back}/project-run")
                    state_url=format!("{back}/learning-state")
                    project_id=project_def.id.to_string()
                />
            </main> }.into_any()
        } else {
            let action_url = format!("{back}/project");
            let fallback_state = ProjectState {
                draft: project_def.initial_code.to_string(),
                ..ProjectState::default()
            };
            view! { <main class="course-learning-main">{project_workspace(course, &back, &action_url, project_def, &fallback_state)}</main> }.into_any()
        }
    } else {        match selected {
            Some((module, lesson)) => {
                let lesson_index = all_lessons.iter().position(|(_, l)| l.id == lesson.id).unwrap_or(0);
                let is_completed = detail.completed_ids.contains(&lesson.id);
                let guided = if is_python_guided_lesson(course.slug.as_deref(), module.sort_order, lesson.sort_order) {
                    guided_lesson_in_module(module.sort_order as u32, lesson.sort_order as u32)
                } else {
                    None
                };
                let practice = if course.slug.as_deref() == Some(PYTHON_COURSE_SLUG) && module.sort_order == 1 {
                    python_practice(lesson.sort_order as u32)
                } else {
                    None
                };
                let embedded_project = project_def_for_lesson(
                    course.slug.as_deref(),
                    module.sort_order,
                    lesson.sort_order,
                    &lesson.content,
                );
                let content = if let Some(def) = embedded_project {
                    strip_embedded_project_for(&lesson.content, def)
                } else if lesson.content.is_empty() {
                    "No lesson content is available yet.".to_string()
                } else {
                    lesson.content.clone()
                };
                if let Some(guided) = guided {
                    let guided_url = lesson_url(&course_slug, lesson);
                    view! {
                        <main class="course-learning-main course-learning-main--guided">
                            <GuidedLessonView
                                module_sort=guided.module_sort_order
                                lesson_sort=guided.sort_order
                                lesson_id=lesson.id.clone()
                                student_id=student_id.clone()
                                module_title=module.title.clone()
                                course_title=course_title.clone()
                                course_slug=course_slug.clone()
                                server_completed=is_completed
                                completion=completion
                                complete_url=format!("{guided_url}/complete")
                                endpoint_url=format!("{guided_url}/guided-run")
                                state_url=format!("{guided_url}/learning-state")
                            />
                        </main>
                    }.into_any()
                } else {
                view! {
                    <main class="course-learning-main">
                        <div class="course-learning-reading">
                            <nav class="stage-breadcrumb stage-breadcrumb--lesson" aria-label="Lesson breadcrumb">
                                <a href=format!("/courses/{}", course_slug)>{course_title.clone()}</a>
                                <span aria-hidden="true">"›"</span>
                                <a href=stage_href(&course_slug, module.sort_order)>{module.title.clone()}</a>
                                <span aria-hidden="true">"›"</span>
                                <span aria-current="page">{lesson.title.clone()}</span>
                            </nav>
                            <h1 class="course-learning-lesson-heading" tabindex="-1" autofocus=true>{lesson.title.clone()}</h1>
                            <div class="lesson-markdown">{render_lesson_markdown(&content)}</div>
                            {visual_kind_for(&lesson.title, "").map(|kind| view! { <StaticVisualView kind=kind.as_str() /> }.into_any()).into_any()}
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
                                view! {
                                    <div class="course-learning-empty">
                                        <p>"Enroll in this course to access lesson content."</p>
                                        <form method="post" action="/courses/enroll" style="display:contents">
                                            <input type="hidden" name="course_id" value=course.id.clone() />
                                            <button class="btn btn-primary btn-sm" type="submit">"Enroll in this course"</button>
                                        </form>
                                    </div>
                                }.into_any()
                            } else {
                                view! { <p class="course-learning-empty">"No published lessons are available in this course yet."</p> }.into_any()
                            }}
                        </div>
                    </main>
                }.into_any()
            }
        }
    };
    let project_open = active_project.is_some();
    view! {
        <dialog id="courseDialog" class="course-dialog course-learning-dialog" aria-labelledby="courseDialogTitle" open=true>
            <div class="course-dialog-inner course-learning-inner" id="courseLearningExperience">
                <header class="course-learning-topbar">
                    <a class="course-learning-brand" href="/dashboard" aria-label="EduNexa dashboard">
                        <img class="brand-mark" src="/assets/logos/logo-obj-white.svg" alt="" width="31" height="22" />
                        <img class="brand-word" src="/assets/logos/whitetext-transparentbg.svg" alt="EduNexa" width="93" height="18" />
                    </a>
                    <div class="course-learning-identity">
                        <h2 id="courseDialogTitle">{course_title.clone()}</h2>
                    </div>
                    <div id="courseLearningProgress" class="course-learning-progress" aria-live="polite">{overall}</div>
                    <button
                        type="button"
                        class="icon-btn course-learning-code-btn"
                        aria-label="Open Python playground"
                        aria-expanded=move || if playground_open.get() { "true" } else { "false" }
                        on:click=move |_| playground_open.set(!playground_open.get_untracked())
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="m8 6-5 6 5 6M16 6l5 6-5 6" />
                        </svg>
                    </button>
                    <button
                        type="button"
                        class="icon-btn course-learning-fullscreen-btn"
                        id="courseLearningFullscreenBtn"
                        aria-label="Toggle fullscreen"
                        aria-pressed=move || if is_fullscreen.get() { "true" } else { "false" }
                        on:click=move |_| guided_toggle_fullscreen()
                    >
                        {move || if is_fullscreen.get() {
                            view! { <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5" /></svg> }.into_any()
                        } else {
                            view! { <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8V3h5M16 3h5v5M21 16v5h-5M3 16v5h5" /></svg> }.into_any()
                        }}
                    </button>
                    <a class="btn btn-outline btn-sm course-learning-return" href="/courses">"Return to dashboard"</a>
                </header>
                <div class=move || {
                        let mut cls = "course-learning-layout".to_string();
                        if project_open {
                            cls.push_str(" python-project-open");
                        }
                        if !sidebar_open.get() {
                            cls.push_str(" sidebar-collapsed");
                        }
                        cls
                    }>
                    {sidebar_view}
                    {move || {
                        if sidebar_open.get() && !project_open {
                            view! { <button type="button" class="course-learning-backdrop" aria-label="Close course outline" on:click=move |_| sidebar_open.set(false)></button> }.into_any()
                        } else {
                            view! { <span></span> }.into_any()
                        }
                    }}
                    {main_view}
                </div>
                {move || {
                    if !sidebar_open.get() {
                        view! { <button type="button" class="course-outline-reopen" aria-label="Show course outline" aria-expanded="false" on:click=move |_| sidebar_open.set(true)><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16M14 10l3 2-3 2" /></svg></button> }.into_any()
                    } else {
                        view! { <span></span> }.into_any()
                    }
                }}
                <PlaygroundPanel student_id=student_id.clone() open=playground_open />
            </div>
        </dialog>
        
    }.into_any()
}

fn build_dialog_for(
    src: &LessonSource,
    lesson_slug_param: Option<String>,
    resume_flag: bool,
    project_param: Option<String>,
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
    let mut active_project = project_param.as_deref().and_then(|requested| {
        let def = if requested == "1" {
            project_def_by_id("personal-introduction")
        } else {
            project_def_by_id(requested)
        }?;
        detail.modules.iter().find_map(|m| {
            if m.sort_order as u32 != def.module_sort_order {
                return None;
            }
            m.lessons
                .iter()
                .filter(|l| l.sort_order as u32 == def.lesson_sort_order)
                .find(|l| {
                    project_def_for_lesson(course.slug.as_deref(), m.sort_order, l.sort_order, &l.content)
                        .map(|found| found.id)
                        == Some(def.id)
                })
                .map(|l| (def, m, l))
        })
    });
    // Opening a project-only host lesson directly (an old bookmark or the
    // former in-list link) resolves to the project instead of a dead page.
    // Guided host lessons are assessment lessons and must open as lessons.
    if active_project.is_none() {
        if let Some(selected_id) = selected_lesson_id.as_deref() {
            active_project = PROJECT_DEFS.iter().find_map(|def| {
                detail.modules.iter().find_map(|module| {
                    if module.sort_order as u32 != def.module_sort_order {
                        return None;
                    }
                    module
                        .lessons
                        .iter()
                        .find(|lesson| {
                            lesson.id == selected_id
                                && !is_python_guided_lesson(
                                    course.slug.as_deref(),
                                    module.sort_order,
                                    lesson.sort_order,
                                )
                                && project_def_for_lesson(
                                    course.slug.as_deref(),
                                    module.sort_order,
                                    lesson.sort_order,
                                    &lesson.content,
                                )
                                .map(|found| found.id)
                                    == Some(def.id)
                        })
                        .map(|lesson| (def, module, lesson))
                })
            });
        }
    }
    let student_id = current_student_id();
    let pstate = decode_pstate(pstate_raw);
    Some(build_lesson_dialog(
        course,
        detail,
        enrolled,
        selected_lesson_id,
        active_project,
        student_id,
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

// Language -> (gradient class, logo file) for the reference-style course card.
fn course_lang_theme(language: &str) -> (&'static str, Option<&'static str>) {
    match language.trim().to_lowercase().as_str() {
        "python" => ("python", Some("python")),
        "javascript" | "js" => ("javascript", Some("javascript")),
        "typescript" | "ts" => ("typescript", Some("typescript")),
        "java" => ("java", Some("java")),
        "c++" | "cpp" => ("cplusplus", Some("cplusplus")),
        "c#" | "csharp" => ("csharp", Some("csharp")),
        "c" => ("c", Some("c")),
        "rust" => ("rust", Some("rust")),
        "go" | "golang" => ("go", Some("go")),
        "php" => ("php", Some("php")),
        "ruby" => ("ruby", Some("ruby")),
        "swift" => ("swift", Some("swift")),
        "kotlin" => ("kotlin", Some("kotlin")),
        "html" | "html5" => ("html5", Some("html5")),
        "css" | "css3" => ("css3", Some("css3")),
        "dart" => ("dart", Some("dart")),
        "r" => ("r", Some("r")),
        _ => ("generic", None),
    }
}

fn course_arrow_icon() -> impl IntoView {
    view! {
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 12h14" />
            <path d="m11 5 7 7-7 7" />
        </svg>
    }
}

/// "New" badge window: a course counts as new for 15 days after it was created.
fn is_new_course(created_at: Option<&str>) -> bool {
    const WINDOW_SECS: i64 = 15 * 24 * 60 * 60;
    let Some(created) = created_at.map(comp_epoch) else {
        return false;
    };
    if created == i64::MIN {
        return false;
    }
    #[cfg(feature = "ssr")]
    let now = epoch_of(&chrono::Local::now().to_rfc3339());
    #[cfg(not(feature = "ssr"))]
    let now = (js_sys::Date::now() / 1000.0) as i64;
    now - created <= WINDOW_SECS
}

fn course_card(course: &Course, enrolled: bool, progress: Option<(usize, usize)>, learners: Option<i64>) -> impl IntoView {
    let title = course.title.clone().unwrap_or_default();
    let language = course.programming_language.clone().unwrap_or_default();
    let level = course.level.clone().unwrap_or_default();
    let price = course.price_inr.unwrap_or(0.0);
    let slug_source = course.slug.clone().unwrap_or_else(|| slugify_rust(&title));
    let slug = slugify_rust(&slug_source);
    let (completed, total) = progress.unwrap_or((0, 0));
    let percent = progress_percent((completed, total));
    let (theme, logo) = course_lang_theme(&language);
    let is_new = is_new_course(course.created_at.as_deref());
    let glyph: String = language.chars().take(3).collect();
    let people_text = match learners {
        Some(n) if n > 1 => format!("{n} learners enrolled"),
        Some(1) => "1 learner enrolled".to_string(),
        Some(_) => "No learners yet".to_string(),
        None => {
            let mut parts: Vec<String> = Vec::new();
            if !level.is_empty() {
                parts.push(level.clone());
            }
            if !language.is_empty() {
                parts.push(language.clone());
            }
            if parts.is_empty() {
                "Explore the curriculum".to_string()
            } else {
                parts.join(" · ")
            }
        }
    };
    let people_text = if learners.is_some() && !level.is_empty() {
        format!("{people_text} · {level}")
    } else {
        people_text
    };
    let action_label = if total > 0 && percent >= 100 {
        format!("Review {title}")
    } else {
        format!("Continue {title}")
    };
    view! {
        <article class=format!("course-card lang-{theme}") data-course-id=course.id.clone() data-title=title.clone() data-level=level.clone() data-language=language.clone() data-price=format!("{price}")>
            {match logo {
                Some(logo_slug) => view! {
                    <img class="course-logo-bg" src=format!("/assets/course-logos/{logo_slug}.svg") alt="" aria-hidden="true" loading="lazy" />
                }.into_any(),
                None => view! {
                    <span class="course-logo-bg-fallback" aria-hidden="true">{"</>"}</span>
                }.into_any(),
            }}
            <div class="course-tile" aria-hidden="true">
                {match logo {
                    Some(logo_slug) => view! {
                        <img class="course-tile-img" src=format!("/assets/course-logos/{logo_slug}.svg") alt="" />
                    }.into_any(),
                    None => view! {
                        <span class="course-tile-glyph">{glyph.clone()}</span>
                    }.into_any(),
                }}
            </div>
            {is_new.then(|| view! { <span class="course-new-badge" data-glass="badge">"New"</span> })}
            <div class="course-card-main">
                <h3 class="course-title">{title.clone()}</h3>
                <p class="course-people">{people_text}</p>
                {if enrolled {
                    view! { <p class="course-meta">{format!("{completed} of {total} lessons completed")}</p> }.into_any()
                } else {
                    view! { <span></span> }.into_any()
                }}
                <div class="course-card-foot">
                    <span class="price">{format_price_inr(price)}</span>
                    <a class="course-curriculum-link" href=format!("/courses/{slug}")>"View curriculum"</a>
                </div>
            </div>
            {if enrolled {
                view! {
                    <a class="course-arrow" href=format!("/courses/{slug}") aria-label=action_label>
                        {course_arrow_icon()}
                    </a>
                }.into_any()
            } else if price == 0.0 {
                view! {
                    <form method="post" action="/courses/enroll" style="display:contents">
                        <input type="hidden" name="course_id" value=course.id.clone() />
                        <button class="course-arrow" type="submit" aria-label=format!("Enroll in {title}")>
                            {course_arrow_icon()}
                        </button>
                    </form>
                }.into_any()
            } else {
                view! {
                    <button class="course-arrow" type="button" disabled=true aria-label="Paid enrollment unavailable">
                        {course_arrow_icon()}
                    </button>
                }.into_any()
            }}
        </article>
    }
}

#[cfg(feature = "ssr")]
fn oauth_google_href() -> String {
    let parts = use_context::<axum::http::request::Parts>();
    let host = parts
        .as_ref()
        .and_then(|p| p.headers.get(axum::http::header::HOST).and_then(|v| v.to_str().ok()).map(|s| s.to_string()))
        .unwrap_or_else(|| "127.0.0.1:3000".to_string());
    let scheme = parts
        .and_then(|p| {
            p.headers
                .get("x-forwarded-proto")
                .and_then(|v| v.to_str().ok())
                .map(|s| s.to_string())
        })
        .unwrap_or_else(|| "http".to_string());
    format!("{}/auth/v1/authorize?provider=google&redirect_to={scheme}://{host}/login", supabase_url())
}

#[cfg(not(feature = "ssr"))]
fn oauth_google_href() -> String {
    let origin = oauth_origin();
    format!("{}/auth/v1/authorize?provider=google&redirect_to={origin}/login", supabase_url())
}

#[allow(dead_code)]
fn oauth_origin() -> String {
    #[cfg(feature = "ssr")]
    {
        if let Some(parts) = use_context::<axum::http::request::Parts>() {
            if let Some(host) = parts.headers.get(axum::http::header::HOST).and_then(|v| v.to_str().ok()) {
                let scheme = parts
                    .headers
                    .get("x-forwarded-proto")
                    .and_then(|v| v.to_str().ok())
                    .unwrap_or("http");
                return format!("{scheme}://{host}");
            }
        }
    }
    #[cfg(feature = "hydrate")]
    {
        if let Some(window) = web_sys::window() {
            if let Ok(origin) = window.location().origin() {
                if !origin.is_empty() && origin != "null" {
                    return origin;
                }
            }
        }
    }
    "http://127.0.0.1:3000".to_string()
}

#[cfg(feature = "ssr")]
async fn sb_is_admin(user: &SessionUser) -> bool {
    let resp = http_client()
        .post(format!("{}/rest/v1/rpc/is_course_admin", supabase_url()))
        .header("apikey", supabase_publishable_key())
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
    pub start_at: Option<String>,
    pub end_at: Option<String>,
}

#[derive(Clone, Debug, Default, serde::Serialize, serde::Deserialize)]
pub struct SearchData {
    pub courses: Vec<Course>,
    pub competitions: Vec<CompetitionLite>,
}

#[cfg(feature = "ssr")]
async fn load_search_data(user: &SessionUser) -> SearchData {
    let courses = load_courses_cached(&user.token).await;
    let mut competitions: Vec<CompetitionLite> = sb_get(
        &user.token,
        "/rest/v1/competitions?select=id,title,description,status,start_at,end_at&status=neq.cancelled&order=start_at.asc",
    )
    .await
    .unwrap_or_default();
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);
    for comp in &mut competitions {
        let effective = effective_competition_status(
            comp.status.as_deref().unwrap_or(""),
            comp.start_at.as_deref().unwrap_or(""),
            comp.end_at.as_deref().unwrap_or(""),
            now,
        );
        comp.status = Some(effective.to_string());
    }
    SearchData { courses, competitions }
}

#[cfg(not(feature = "ssr"))]
async fn load_search_data(_user: &SessionUser) -> SearchData {
    SearchData::default()
}

#[cfg(feature = "ssr")]
pub async fn search_api_handler(
    req: axum::http::Request<axum::body::Body>,
) -> axum::response::Response {
    use base64::Engine;
    fn json_response(status: axum::http::StatusCode, value: serde_json::Value) -> axum::response::Response {
        axum::response::Response::builder()
            .status(status)
            .header(axum::http::header::CONTENT_TYPE, "application/json")
            .body(axum::body::Body::from(value.to_string()))
            .expect("json response")
    }
    let user = (|| -> Option<SessionUser> {
        let cookie = req.headers().get(axum::http::header::COOKIE)?.to_str().ok()?;
        let (_name, raw) = session_json_from_cookie(cookie)?;
        let session: serde_json::Value = serde_json::from_str(&raw).ok()?;
        let token = session.get("access_token")?.as_str()?.to_string();
        let segments: Vec<&str> = token.split('.').collect();
        if segments.len() != 3 {
            return None;
        }
        let payload = base64::engine::general_purpose::URL_SAFE_NO_PAD.decode(segments[1]).ok()?;
        let claims: serde_json::Value = serde_json::from_slice(&payload).ok()?;
        let exp = claims.get("exp")?.as_i64()?;
        let now = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).ok()?.as_secs() as i64;
        if exp <= now {
            return None;
        }
        Some(SessionUser {
            token,
            sub: claims.get("sub")?.as_str()?.to_string(),
            email: claims.get("email").and_then(|v| v.as_str()).unwrap_or("").to_string(),
            name: claims.get("user_metadata").and_then(|m| m.get("full_name")).and_then(|v| v.as_str()).unwrap_or("").to_string(),
        })
    })();
    let Some(user) = user else {
        return json_response(axum::http::StatusCode::UNAUTHORIZED, serde_json::json!({ "courses": [], "competitions": [] }));
    };
    let q = req.uri().query().unwrap_or_default()
        .split('&')
        .find_map(|pair| { let (k, v) = pair.split_once('=')?; if k == "q" { Some(percent_decode_str(v)) } else { None } })
        .unwrap_or_default();
    let tokens: Vec<String> = q.to_lowercase().split_whitespace().map(|t| t.to_string()).collect();
    let matches = |fields: &[String]| -> bool {
        if tokens.is_empty() { return false; }
        let haystack = fields.join(" ").to_lowercase();
        tokens.iter().all(|t| haystack.contains(t))
    };
    let rank_of = |title: &str| -> usize {
        let t = title.to_lowercase();
        let needle = q.trim().to_lowercase();
        if !needle.is_empty() && t.starts_with(&needle) { 3 } else if !needle.is_empty() && t.contains(&needle) { 2 } else { 1 }
    };
    let data = load_search_data(&user).await;
    // Empty query (a layer droplet was pressed): courses lists the student's
    // enrolled courses, competitions lists current competitions.
    let enrolled_ids: std::collections::HashSet<String> = if tokens.is_empty() {
        load_catalogue_data(&user).await.enrollments.iter().map(|e| e.course_id.clone()).collect()
    } else {
        std::collections::HashSet::new()
    };
    let mut courses: Vec<&Course> = data.courses.iter().filter(|c| {
        if tokens.is_empty() {
            enrolled_ids.contains(&c.id)
        } else {
            matches(&[
                c.title.clone().unwrap_or_default(),
                c.description.clone().unwrap_or_default(),
                c.level.clone().unwrap_or_default(),
                c.programming_language.clone().unwrap_or_default(),
            ])
        }
    }).collect();
    if !tokens.is_empty() {
        courses.sort_by_key(|c| std::cmp::Reverse(rank_of(c.title.as_deref().unwrap_or(""))));
    }
    courses.truncate(6);
    let mut comps: Vec<&CompetitionLite> = data.competitions.iter()
        .filter(|c| tokens.is_empty() || matches(&[
            c.title.clone(),
            c.description.clone().unwrap_or_default(),
            c.status.clone().unwrap_or_default(),
        ]))
        .collect();
    if !tokens.is_empty() {
        comps.sort_by_key(|c| std::cmp::Reverse(rank_of(&c.title)));
    }
    comps.truncate(6);
    json_response(
        axum::http::StatusCode::OK,
        serde_json::json!({
            "courses": courses.iter().map(|c| {
                let title = c.title.clone().unwrap_or_default();
                let meta = [c.level.clone().unwrap_or_default(), c.programming_language.clone().unwrap_or_default()]
                    .into_iter().filter(|s| !s.is_empty()).collect::<Vec<_>>().join(" \u{00B7} ");
                serde_json::json!({
                    "value": format!("/courses/{}", slugify_rust(&c.slug.clone().filter(|s| !s.is_empty()).unwrap_or_else(|| title.clone()))),
                    "label": title,
                    "description": if meta.is_empty() { "Course".to_string() } else { meta },
                })
            }).collect::<Vec<_>>(),
            "competitions": comps.iter().map(|c| serde_json::json!({
                "value": format!("/competitions?q={}", pct_encode(&c.title)),
                "label": c.title,
                "description": match &c.status { Some(s) if !s.is_empty() => format!("Competition \u{00B7} {s}"), _ => "Competition".to_string() },
            })).collect::<Vec<_>>(),
        }),
    )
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
                <Topbar title="Search" subtitle="Find courses, competitions and pages " search_action="/search" search_value=q.clone() />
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
        .post(format!("{}{path}", supabase_url()))
        .header("apikey", supabase_publishable_key())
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

/// Effective competition status, mirroring
/// public.competition_effective_status (see migration
/// 20261215120000_dynamic_competition_status.sql): upcoming before start_at,
/// live from start_at until end_at, completed from end_at on; a stored
/// 'cancelled' always wins. Applied at the SSR loader boundary so every
/// consumer sees clock-derived status even if a stored column went stale.
#[allow(dead_code)]
fn effective_competition_status(
    stored_status: &str,
    start_at: &str,
    end_at: &str,
    now: i64,
) -> &'static str {
    if stored_status == "cancelled" {
        return "cancelled";
    }
    if now < epoch_of(start_at) {
        "upcoming"
    } else if now < epoch_of(end_at) {
        "live"
    } else {
        "completed"
    }
}

#[cfg(all(test, feature = "ssr"))]
mod competition_status_tests {
    use super::*;

    const START: &str = "2026-12-15T10:00:00+00:00";
    const END: &str = "2026-12-15T12:00:00+00:00";

    #[test]
    fn derives_status_from_the_clock_not_the_stored_value() {
        let start = epoch_of(START);
        let end = epoch_of(END);
        // Stale stored values are ignored at every point in time.
        assert_eq!(effective_competition_status("live", START, END, start - 1), "upcoming");
        assert_eq!(effective_competition_status("completed", START, END, start - 1), "upcoming");
        assert_eq!(effective_competition_status("upcoming", START, END, start), "live");
        assert_eq!(effective_competition_status("live", START, END, end - 1), "live");
        assert_eq!(effective_competition_status("upcoming", START, END, end), "completed");
        assert_eq!(effective_competition_status("live", START, END, end + 3600), "completed");
    }

    #[test]
    fn cancelled_is_a_permanent_override() {
        let start = epoch_of(START);
        let end = epoch_of(END);
        assert_eq!(effective_competition_status("cancelled", START, END, start - 1), "cancelled");
        assert_eq!(effective_competition_status("cancelled", START, END, start), "cancelled");
        assert_eq!(effective_competition_status("cancelled", START, END, end + 3600), "cancelled");
    }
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
    #[serde(default)]
    pub image_url: Option<String>,
    #[serde(default)]
    pub prize_inr: i64,
    #[serde(default)]
    pub entry_fee_inr: i64,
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
    #[serde(default)]
    pub avatar_id: Option<String>,
    #[serde(default)]
    pub avatar_image_path: Option<String>,
}

impl LeaderboardRow {
    fn avatar_choice(&self) -> AvatarChoice {
        AvatarChoice {
            avatar_id: self.avatar_id.clone(),
            avatar_image_path: self.avatar_image_path.clone(),
        }
    }
}

#[derive(Clone, Debug, Default, serde::Serialize, serde::Deserialize)]
pub struct ProfileFull {
    pub full_name: Option<String>,
    pub mobile: Option<String>,
    pub college: Option<String>,
    pub degree: Option<String>,
    #[serde(default)]
    pub avatar_id: Option<String>,
    #[serde(default)]
    pub avatar_image_path: Option<String>,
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
    pub streak_days: Option<f64>,
    pub own_rank: Option<f64>,
    pub own_points: Option<f64>,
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
    let (competitions, attempts, leaderboard, profile): (
        Option<Vec<CompetitionRow>>,
        Option<Vec<AttemptRow>>,
        Option<Vec<LeaderboardRow>>,
        Option<ProfileFull>,
    ) = tokio::join!(
        sb_post(&user.token, "/rest/v1/rpc/list_competitions", serde_json::json!({})),
        sb_get(&user.token, &attempts_path),
        sb_post(
            &user.token,
            "/rest/v1/rpc/get_leaderboard",
            serde_json::json!({ "p_limit": 10 })
        ),
        load_profile_full(user)
    );
    let mut competitions = competitions.unwrap_or_default();
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);
    for comp in &mut competitions {
        comp.status = effective_competition_status(
            &comp.status,
            &comp.start_at,
            comp.end_at.as_deref().unwrap_or(""),
            now,
        )
        .to_string();
    }
    let data = CompetitionsData {
        competitions,
        attempts: attempts.unwrap_or_default(),
        leaderboard: leaderboard.unwrap_or_default(),
        streak_days: profile.as_ref().and_then(|p| p.streak_days.or(p.streak)),
        own_rank: profile.as_ref().and_then(|p| p.rank),
        own_points: profile.as_ref().and_then(|p| p.total_points.or(p.points)),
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

/// Local-only draft preview switch. Never set in production: it lets the
/// admin preview show the compiled Module 3 curriculum without production rows.
#[cfg(feature = "ssr")]
pub fn local_draft_preview_enabled() -> bool {
    std::env::var("EDUNEXA_LOCAL_DRAFT_PREVIEW")
        .map(|value| value == "1")
        .unwrap_or(false)
}

#[cfg(not(feature = "ssr"))]
pub fn local_draft_preview_enabled() -> bool {
    false
}

/// The compiled Module 3 lessons as read-only preview rows with local ids, so
/// no production lesson row or student progress is touched.
#[cfg(feature = "ssr")]
fn local_module_three_lessons() -> Vec<LessonData> {
    crate::python_curriculum::PYTHON_MODULE_THREE_LESSONS
        .iter()
        .map(|lesson| LessonData {
            id: format!("local-module3-lesson-{}", lesson.sort_order),
            title: lesson.title.to_string(),
            content: if lesson.sort_order == 8 {
                "# Final Project -- Study Progress Tracker\n".to_string()
            } else {
                String::new()
            },
            sort_order: lesson.sort_order as i64,
            is_published: false,
        })
        .collect()
}

#[cfg(feature = "ssr")]
fn merge_local_module_three(modules: &mut [ModuleData]) {
    if let Some(module) = modules.iter_mut().find(|module| module.sort_order == 3) {
        module.lessons = local_module_three_lessons();
    }
}

#[cfg(feature = "ssr")]
pub async fn load_admin_content(token: &str, course_id: &str) -> Vec<ModuleData> {
    let rows: Vec<AdminContentRow> = sb_post(
        token,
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
    if local_draft_preview_enabled() {
        merge_local_module_three(&mut modules);
    }
    modules
}

#[cfg(not(feature = "ssr"))]
pub async fn load_admin_content(_token: &str, _course_id: &str) -> Vec<ModuleData> {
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
        // Pointer coordinates and rects are in zoomed (visual) px, but --glass-x/y
        // are consumed inside the zoomed element's own layout space: divide by
        // the root zoom (base.css) so the highlight lands under the cursor.
        let site_zoom = document
            .document_element()
            .and_then(|el| window.get_computed_style(&el).ok().flatten())
            .and_then(|cs| cs.get_property_value("--site-zoom").ok())
            .and_then(|v| v.trim().parse::<f64>().ok())
            .filter(|z| *z > 0.0)
            .unwrap_or(1.0);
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
                    let x = ((pe.client_x() as f64 - rect.x()) / site_zoom).round() as i64;
                    let y = ((pe.client_y() as f64 - rect.y()) / site_zoom).round() as i64;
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
                    .and_then(|d| {
                        // Island GlassSearch has no id; fall back to its input.
                        d.get_element_by_id("globalSearch").or_else(|| {
                            d.query_selector(".global-search input").ok().flatten()
                        })
                    })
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
                .matches("#filterDifficulty,#filterLanguage,#sortBy")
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

    // --- Profile photo preview before upload (delegated) ---
    {
        let cb = Closure::wrap(Box::new(move |event: web_sys::Event| {
            let Some(target) = event.target() else { return };
            let Ok(input) = target.dyn_into::<web_sys::HtmlInputElement>() else { return };
            if input.id() != "avatarPhotoInput" {
                return;
            }
            let Some(document) = web_sys::window().and_then(|w| w.document()) else { return };
            let Some(preview) = document.get_element_by_id("avatarUploadPreview") else { return };
            let Some(preview_name) = document.get_element_by_id("avatarUploadPreviewName") else { return };
            let Some(status) = document.get_element_by_id("avatarUploadStatus") else { return };
            let Some(submit) = document
                .query_selector("form.avatar-upload button[type='submit']")
                .ok()
                .flatten()
                .and_then(|el| el.dyn_into::<web_sys::HtmlButtonElement>().ok())
            else { return };
            let Some(preview_img) = document
                .get_element_by_id("avatarUploadPreviewImg")
                .and_then(|el| el.dyn_into::<web_sys::HtmlImageElement>().ok())
            else { return };
            if let Some(old) = preview_img.get_attribute("src") {
                if old.starts_with("blob:") {
                    let _ = web_sys::Url::revoke_object_url(&old);
                }
            }
            let Some(file) = input.files().and_then(|files| files.get(0)) else {
                let _ = preview.set_attribute("hidden", "");
                let _ = preview_img.remove_attribute("src");
                preview_name.set_text_content(Some(""));
                status.set_text_content(Some("PNG, JPG, WEBP or GIF, up to 2 MB. Pick a file to preview it before saving."));
                let _ = status.class_list().remove_1("is-error");
                submit.set_disabled(false);
                return;
            };
            let kind = file.type_();
            let kind_ok = matches!(kind.as_str(), "image/png" | "image/jpeg" | "image/webp" | "image/gif");
            let size = file.size();
            let size_ok = size > 0.0 && size <= 2_097_152.0;
            if !kind_ok || !size_ok {
                let _ = preview.set_attribute("hidden", "");
                let _ = preview_img.remove_attribute("src");
                preview_name.set_text_content(Some(""));
                status.set_text_content(Some(if !kind_ok {
                    "That file is not a PNG, JPG, WEBP or GIF image."
                } else {
                    "That photo is larger than 2 MB. Choose a smaller image."
                }));
                let _ = status.class_list().add_1("is-error");
                submit.set_disabled(true);
                return;
            }
            let Ok(url) = web_sys::Url::create_object_url_with_blob(&file) else { return };
            let _ = preview_img.set_attribute("src", &url);
            preview_name.set_text_content(Some(&file.name()));
            status.set_text_content(Some("Preview ready. Nothing is saved until you click Upload photo."));
            let _ = status.class_list().remove_1("is-error");
            let _ = preview.remove_attribute("hidden");
            submit.set_disabled(false);
        }) as Box<dyn FnMut(web_sys::Event)>);
        let _ = document.add_event_listener_with_callback("change", cb.as_ref().unchecked_ref());
        cb.forget();
    }

    // --- Upload photo opens the file picker when no photo is chosen ---
    {
        let cb = Closure::wrap(Box::new(move |event: web_sys::Event| {
            let Some(target) = event.target() else { return };
            let Ok(el) = target.dyn_into::<web_sys::Element>() else { return };
            if !el
                .matches("form.avatar-upload button[type='submit']")
                .unwrap_or(false)
            {
                return;
            }
            let Some(input) = web_sys::window()
                .and_then(|w| w.document())
                .and_then(|d| d.get_element_by_id("avatarPhotoInput"))
                .and_then(|el| el.dyn_into::<web_sys::HtmlInputElement>().ok())
            else {
                return;
            };
            if input.files().map(|files| files.length() > 0).unwrap_or(false) {
                return;
            }
            event.prevent_default();
            if let Some(window) = web_sys::window() {
                let _ = window.focus();
            }
            input.click();
        }) as Box<dyn FnMut(web_sys::Event)>);
        let _ = document.add_event_listener_with_callback("click", cb.as_ref().unchecked_ref());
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
            // Course lesson links now load as full SSR pages. The legacy in-place
            // swap (course-lesson-nav.js) is disabled on hydrated dialogs because it
            // replaced the Leptos tree and left every button dead. If this click fell
            // through, the Leptos router would render a client stub with no data.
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

            if let Ok(Some(dialog)) = el.closest("dialog.avatar-picker") {
                // A click on the backdrop lands on the dialog itself.
                if let Ok(dialog_el) = dialog.dyn_into::<web_sys::HtmlDialogElement>() {
                    if dialog_el.is_same_node(Some(&el)) {
                        dialog_el.close();
                        return;
                    }
                }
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
    let (course_slug_param, lesson_slug_param, stage_param) = parse_course_route(&rest_param);
    let project_param = query.with(|p| p.get("project"));
    let resume_flag = query.with(|p| p.get("resume").as_deref() == Some("1"));
    let pstate_raw = query.with(|p| p.get("pstate").unwrap_or_default());
    let complete_error_flag = query.with(|p| p.get("complete_error").as_deref() == Some("1"));
    // Admin-only draft preview: ?preview=1 shows unpublished lessons in the
    // real course UI. The flag is checked against the admin RPC on the server,
    // so a non-admin visitor keeps the published catalogue.
    let preview_flag = query.with(|p| p.get("preview").as_deref() == Some("1"));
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
                let preview = preview_flag && sb_is_admin(&user).await;
                let detail = match &course {
                    Some(c) => Some(
                        load_course_detail_with(&user.token, &user.sub, &c.id, preview).await,
                    ),
                    None => None,
                };
                LessonSource { catalogue, course, detail }
            }
        },
    );
    let lesson_slug_for_dialog_outer = lesson_slug_param.clone();
    let stage_slug_for_page = stage_param.clone();
    let pstate_for_dialog_outer = pstate_raw.clone();
    let q_cmp = q.clone();
    let level_cmp = level.clone();
    let language_cmp = language.clone();
    let sort_cmp = sort.clone();
    let is_lesson_route = lesson_slug_param.is_some();
    let is_course_route = course_slug_param.is_some() || stage_param.is_some();
    let course_slug_for_guided = course_slug_param.clone();
    let course_slug_for_fallback = course_slug_param.clone();
    let lesson_slug_for_fallback = lesson_slug_param.clone();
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
        <Stylesheet href="/edunexa-learning-ui.css" />
        <Stylesheet href="/learn-v2.css" />
        <Suspense fallback=move || {
            if is_lesson_route
                && guided_slides::guided_lesson_for_route(
                    course_slug_for_fallback.as_deref(),
                    lesson_slug_for_fallback.as_deref(),
                )
                .is_some()
            {
                // The guided lesson shell never flashes the dashboard chrome.
                view! { <section class="lesson-slides lesson-slides--loading"><p class="lesson-slides-loading" role="status">"Loading lesson..."</p></section> }.into_any()
            } else {
                view! {
                    <div class="dash-layout">
                        <Sidebar active="courses" />
                        <div class="main">
                            <Topbar title="Courses" subtitle="Explore & manage your learning journey " search_action="/courses" search_value=q.clone() />
                            <main class="content">
                                {if is_lesson_route {
                                    view! { <section class="explore"><p class="course-learning-loading" role="status">"Loading lesson..."</p></section> }.into_any()
                                } else if is_course_route {
                                    view! { <section class="explore"><p class="course-learning-loading" role="status">"Loading course..."</p></section> }.into_any()
                                } else {
                                    view! {
                                        <section class="explore" id="courses">
                                            <h2 class="heading-sm">"Explore Courses"</h2>
                                            <p class="body-sm">"Build skills that prepare you for tomorrow."</p>
                                            <p class="empty-state" id="courseLoading" role="status">"Loading published courses..."</p>
                                        </section>
                                    }.into_any()
                                }}
                            </main>
                        </div>
                    </div>
                }.into_any()
            }
        }>
                        {move || {
                            data.get().map(|src| {
                                // Guided Python lessons render as a standalone
                                // slide experience, never inside the dashboard
                                // dialog with its sidebar and topbar. Stage pages
                                // keep priority over ?resume=1.
                                if guided_lesson_owns_route(
                                    stage_slug_for_page.as_deref(),
                                    project_param.as_deref(),
                                ) {
                                if let (Some(course), Some(detail)) =
                                    (src.course.as_ref(), src.detail.as_ref())
                                {
                                    if let Some((module, lesson_row, guided)) =
                                        guided_slides::guided_lesson_for_selection(
                                            course,
                                            detail,
                                            lesson_slug_for_dialog_outer.as_deref(),
                                            resume_flag,
                                        )
                                    {
                                        return guided_slides::build_guided_lesson_page(
                                            course, detail, module, lesson_row, guided,
                                        );
                                    }
                                }
                                if guided_slides::guided_lesson_for_route(
                                    course_slug_for_guided.as_deref(),
                                    lesson_slug_for_dialog_outer.as_deref(),
                                )
                                .is_some()
                                {
                                    let back = course_slug_for_guided
                                        .as_deref()
                                        .map(|slug| format!("/courses/{slug}"))
                                        .unwrap_or_else(|| "/courses".to_string());
                                    return guided_slides::guided_lesson_unavailable_page(&back);
                                }
                                }
                                let d = &src.catalogue;
                                // The Python course's learning home and stage pages
                                // are the V2 experience; other courses keep the
                                // existing overview and stage pages.
                                let v2_home_view = if lesson_slug_for_dialog_outer.is_none()
                                    && project_param.is_none()
                                    && !resume_flag
                                {
                                    src.course
                                        .as_ref()
                                        .filter(|course| {
                                            course_slug_of(course) == PYTHON_GUIDED_COURSE_SLUG
                                        })
                                        .and_then(|_| {
                                            learn_v2::build_course_home(
                                                &src,
                                                stage_slug_for_page.as_deref(),
                                            )
                                        })
                                } else {
                                    None
                                };
                                let stage_page_view = stage_slug_for_page
                                    .as_deref()
                                    .and_then(|sp| build_stage_lessons_view(&src, sp));
                                let overview_page_view = if stage_page_view.is_none()
                                    && lesson_slug_for_dialog_outer.is_none()
                                    && project_param.is_none()
                                    && !resume_flag
                                {
                                    build_course_overview_view(&src)
                                } else {
                                    None
                                };
                                // The Python V2 course home is a full-page
                                // experience with its own header; it never
                                // renders inside the dashboard shell.
                                if let Some(page) = v2_home_view {
                                    return page;
                                }
                                let page_view = stage_page_view.or(overview_page_view);
                                let dialog_view = if page_view.is_some() {
                                    None
                                } else {
                                    build_dialog_for(
                                        &src,
                                        lesson_slug_for_dialog_outer.clone(),
                                        resume_flag,
                                        project_param.clone(),
                                        &pstate_for_dialog_outer,
                                        complete_error_flag,
                                    )
                                };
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
                                let catalogue_view = view! {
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
                                                course_card(course, enrolled, progress, d.learner_counts.get(&course.id).copied()).into_any()
                                            }).collect::<Vec<_>>()}
                                        </div>
                                        {if filtered.is_empty() {
                                            view! { <p class="empty-state" id="courseEmpty">"No courses match your filters."</p> }.into_any()
                                        } else {
                                            view! { <p class="empty-state" id="courseEmpty" hidden=true>"No courses match your filters."</p> }.into_any()
                                        }}
                                    </section>
                                    {dialog_view}
                                };
                                let inner: AnyView = match page_view {
                                    Some(page) => page,
                                    None => catalogue_view.into_any(),
                                };
                                view! {
                                    <div class="dash-layout">
                                        <Sidebar active="courses" />
                                        <div class="main">
                                            <Topbar title="Courses" subtitle="Explore & manage your learning journey " search_action="/courses" search_value=q.clone() />
                                            <main class="content">{inner}</main>
                                        </div>
                                    </div>
                                }.into_any()
                            })
                        }}
        </Suspense>
        <p class="toast" data-glass="panel" id="toast" role="status" aria-live="polite"></p>
                
        
    }
}

fn guided_lesson_owns_route(stage: Option<&str>, project: Option<&str>) -> bool {
    stage.is_none() && project.is_none()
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
        <header class="site-head" id="top" data-site-head=true>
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

fn comp_tabs(tab: &str, q: &str, counts: Option<(usize, usize, usize, usize)>) -> AnyView {
    let (all, live, upcoming, past) = counts.unwrap_or((0, 0, 0, 0));
    let items: [(&str, String); 4] = [
        ("all", if counts.is_some() { format!("All ({})", all) } else { "All".to_string() }),
        ("live", if counts.is_some() { format!("Live ({})", live) } else { "Live".to_string() }),
        ("upcoming", if counts.is_some() { format!("Upcoming ({})", upcoming) } else { "Upcoming".to_string() }),
        ("past", if counts.is_some() { format!("Past ({})", past) } else { "Past".to_string() }),
    ];
    view! {
                                <div class="seg-tabs" id="compTabs" role="group" aria-label="Filter competitions">
                                <span class="seg-thumb" aria-hidden="true"></span>
            {items.iter().map(|(f, label)| {
                let href = if q.is_empty() {
                    format!("/competitions?tab={}", f)
                } else {
                    format!("/competitions?tab={}&q={}", f, pct_encode(q))
                };
                view! {
                    <a
                        class=if tab == *f { "seg-tab active" } else { "seg-tab" }
                        href=href
                        aria-pressed=if tab == *f { "true" } else { "false" }
                    >
                        {label.clone()}
                    </a>
                }.into_any()
            }).collect::<Vec<_>>()}
        </div>
    }.into_any()
}

#[component]
fn CompetitionsPage() -> impl IntoView {
    let query = leptos_router::hooks::use_query_map();
    let tab = query.with(|p| p.get("tab").unwrap_or_else(|| "all".to_string()));
    let q = query.with(|p| p.get("q").unwrap_or_default());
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
    let notice_for_view = notice.clone();
    let tab_fb = tab.clone();
    let q_fb = q.clone();
    view! {
        <Title text="Competitions - EduNexa" />
        <Stylesheet href="/assets/raycast/tokens.css" />
        <Stylesheet href="/assets/raycast/base.css" />
        <Stylesheet href="/assets/raycast/app-shell.css" />
        <Stylesheet href="/assets/raycast/app-ui.css" />
        <Stylesheet href="/assets/raycast/glass.css" />
        <Stylesheet href="/assets/edunexa-glass-island.css" />
        <Stylesheet href="/assets/raycast/page-competitions.css" />
        <script src="/assets/competitions-countdown.js" defer=true></script>
        <script src="/assets/competitions-tabs.js" defer=true></script>
        <div class="dash-layout">
            <Sidebar active="competitions" />
            <div class="main">
                <Topbar title="Competitions" subtitle="Compete, climb the ranks and win rewards " search_action="/competitions" search_value=q.clone() />
                <main class="content">
                    <Suspense fallback=move || view! {
                        {comp_tabs(&tab_fb, &q_fb, None)}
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
                                match data_opt {
                                    None => view! {
                                        {comp_tabs(&tab, &q, None)}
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
                                        let now = (js_sys::Date::now() / 1000.0) as i64;
                                        let query_lower = q.trim().to_lowercase();
                                        let visible: Vec<&CompetitionRow> = d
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
                                        let counts = (
                                            d.competitions.len(),
                                            d.competitions.iter().filter(|c| c.status == "live").count(),
                                            d.competitions.iter().filter(|c| c.status == "upcoming").count(),
                                            d.competitions.iter().filter(|c| c.status == "completed").count(),
                                        );
                                        let featured: Option<&CompetitionRow> = visible
                                            .iter()
                                            .find(|c| c.status == "live")
                                            .copied()
                                            .or_else(|| visible.first().copied());
                                        let board: Vec<&LeaderboardRow> = d
                                            .leaderboard
                                            .iter()
                                            .filter(|r| r.rank <= 10 || r.is_you)
                                            .collect();
                                        let own = d.leaderboard.iter().find(|r| r.is_you);
                                        view! {
                                            {comp_tabs(&tab, &q, Some(counts))}
                                            {{
                                                let rank_text = match own.map(|r| r.rank).or_else(|| d.own_rank.filter(|v| *v > 0.0).map(|v| v as i64)) {
                                                    Some(rank) => format!("#{}", rank),
                                                    None => "Unranked".to_string(),
                                                };
                                                let streak_text = match d.streak_days.filter(|v| *v > 0.0) {
                                                    Some(days) => format!("{} days", days as i64),
                                                    None => "0 days".to_string(),
                                                };
                                                let points_text = match own.map(|r| r.total_points).or_else(|| d.own_points) {
                                                    Some(points) => format!("{} pts", indian_grouped(points.round() as i64)),
                                                    None => "0 pts".to_string(),
                                                };
                                                view! {
                                                    <div class="comp-stats">
                                                        <div class="comp-stat">
                                                            <span class="comp-stat-label">"Global rank"</span>
                                                            <span class="comp-stat-value">{rank_text}</span>
                                                        </div>
                                                        <div class="comp-stat">
                                                            <span class="comp-stat-label">"Active streak"</span>
                                                            <span class="comp-stat-value">{streak_text}</span>
                                                        </div>
                                                        <div class="comp-stat">
                                                            <span class="comp-stat-label">"Total points"</span>
                                                            <span class="comp-stat-value">{points_text}</span>
                                                        </div>
                                                    </div>
                                                }.into_any()
                                            }}
                                            <h2 class="sr-only">"Competitions"</h2>
                                            {match featured {
                                                Some(comp) => competition_featured_card(comp, d.attempts.iter().find(|a| a.competition_id == comp.id), now),
                                                None => view! { <span></span> }.into_any(),
                                            }}
                                            <div class="comp-grid" id="compGrid">
                                                {visible.iter()
                                                    .filter(|c| featured.map(|f| f.id != c.id).unwrap_or(true))
                                                    .map(|comp| competition_card(comp, d.attempts.iter().find(|a| a.competition_id == comp.id), now))
                                                    .collect::<Vec<_>>()}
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
                                                                    <td>
                                                                        <span class="board-student">
                                                                            {avatar_view(&row.avatar_choice(), row.full_name.as_deref().unwrap_or("Student"), "avatar avatar-sm", None)}
                                                                            <span class="lb-name">{row.full_name.clone().unwrap_or_else(|| "Student".to_string())}</span>
                                                                        </span>
                                                                    </td>
                                                                    <td>{format!("{} pts", indian_grouped(row.total_points.round() as i64))}</td>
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

fn comp_status_pill(status: &str) -> AnyView {
    let (class, label) = match status {
        "live" => ("status status-live", "Live"),
        "completed" => ("badge comp-done", "Completed"),
        "cancelled" => ("badge comp-done", "Cancelled"),
        _ => ("status status-done", "Upcoming"),
    };
    view! { <span class=class>{label}</span> }.into_any()
}

fn comp_prize_text(comp: &CompetitionRow) -> String {
    if comp.prize_inr > 0 {
        format!("PRIZE ₹{}", indian_grouped(comp.prize_inr))
    } else {
        format!("{} PTS", indian_grouped(comp.points_available))
    }
}

fn comp_epoch(value: &str) -> i64 {
    #[cfg(feature = "ssr")]
    {
        return epoch_of(value);
    }
    #[allow(unreachable_code)]
    {
        #[cfg(not(feature = "ssr"))]
        {
            let ms = js_sys::Date::parse(value);
            if ms.is_nan() {
                return i64::MIN;
            }
            return (ms / 1000.0) as i64;
        }
        i64::MIN
    }
}

fn comp_duration_text(comp: &CompetitionRow) -> Option<String> {
    let start = comp_epoch(&comp.start_at);
    let end = comp_epoch(comp.end_at.as_deref().unwrap_or(""));
    if start == i64::MIN || end == i64::MIN || end <= start {
        return None;
    }
    let mins = (end - start) / 60;
    if mins >= 60 && mins % 60 == 0 {
        Some(format!("{}h", mins / 60))
    } else {
        Some(format!("{} mins", mins))
    }
}

fn comp_date_text(value: &str) -> String {
    // Deterministic on server and client: slice-based, no chrono/JS.
    // competitions-countdown.js re-renders .comp-local-time spans in the
    // viewer's local time after window load (post-hydration).
    if value.len() < 16 || !value.is_ascii() {
        return "Date not available".to_string();
    }
    let month = match &value[5..7] {
        "01" => "Jan", "02" => "Feb", "03" => "Mar", "04" => "Apr",
        "05" => "May", "06" => "Jun", "07" => "Jul", "08" => "Aug",
        "09" => "Sep", "10" => "Oct", "11" => "Nov", "12" => "Dec",
        _ => "?",
    };
    let day: u32 = value[8..10].parse().unwrap_or(0);
    format!("{} {} {}, {}:{}", day, month, &value[0..4], &value[11..13], &value[14..16])
}

fn comp_countdown_text(end_at: &str, _now: i64) -> String {
    comp_date_text(end_at)
}

fn comp_starts_view(comp: &CompetitionRow, now: i64) -> AnyView {
    let start = comp_epoch(&comp.start_at);
    let prefix = if start != i64::MIN && now > 0 && start > now {
        let days = (start - now + 86399) / 86400;
        if days >= 1 {
            format!("Starts in {} day{} • ", days, if days == 1 { "" } else { "s" })
        } else {
            "Starts ".to_string()
        }
    } else {
        "Starts ".to_string()
    };
    view! { <span>{prefix}<span class="comp-local-time" data-local-time=comp.start_at.clone()>{comp_date_text(&comp.start_at)}</span></span> }.into_any()
}

fn comp_ended_view(comp: &CompetitionRow) -> AnyView {
    let end = comp.end_at.clone().unwrap_or_default();
    view! { <span>"Ended "<span class="comp-local-time" data-local-time=end.clone()>{comp_date_text(&end)}</span></span> }.into_any()
}

fn competition_action(comp: &CompetitionRow, attempt: Option<&AttemptRow>, now: i64, featured: bool) -> AnyView {
    let is_live = comp.status == "live"
        && comp_epoch(&comp.start_at) <= now
        && comp.end_at.as_deref().map(|e| comp_epoch(e) > now).unwrap_or(false);
    let registration_open = comp.status == "upcoming"
        && comp
            .registration_deadline
            .as_deref()
            .map(|d| comp_epoch(d) >= now)
            .unwrap_or(false)
        && comp_epoch(&comp.start_at) > now;
    if attempt.is_some() {
        view! { <a class="btn btn-outline btn-sm" href=format!("/competitions/{}/result", comp.id)>"View result"</a> }.into_any()
    } else if is_live && comp.is_registered {
        let label = if featured { "Enter Exam Room" } else { "Join Exam" };
        view! { <a class="btn btn-primary btn-sm" href=format!("/competitions/{}/exam", comp.id)>{label}</a> }.into_any()
    } else if comp.status == "upcoming" && comp.is_registered {
        view! { <button class="btn btn-outline btn-sm" type="button" disabled=true>"Registered"</button> }.into_any()
    } else if registration_open {
        let label = if comp.entry_fee_inr > 0 {
            format!("Register • ₹{}", indian_grouped(comp.entry_fee_inr))
        } else {
            "Register".to_string()
        };
        view! {
            <form method="post" action="/competitions/register" style="display:contents">
                <input type="hidden" name="competition_id" value=comp.id.clone() />
                <button class="btn btn-primary btn-sm" type="submit">{label}</button>
            </form>
        }.into_any()
    } else {
        view! { <button class="btn btn-outline btn-sm" type="button" disabled=true>"Unavailable"</button> }.into_any()
    }
}

fn competition_featured_card(comp: &CompetitionRow, attempt: Option<&AttemptRow>, now: i64) -> AnyView {
    let end_at = comp.end_at.clone().unwrap_or_default();
    let time_text = comp_countdown_text(&end_at, now);
    view! {
        <article class="comp-featured" data-competition-id=comp.id.clone() data-status=comp.status.clone() data-points=format!("{}", comp.points_available) data-participants=format!("{}", comp.registered_count) data-title=comp.title.clone()>
            <div class="comp-featured-main">
                <div class="comp-top">
                    {comp_status_pill(&comp.status)}
                    <span class="comp-prize">{comp_prize_text(comp)}</span>
                </div>
                <h3 class="comp-title comp-featured-title">{comp.title.clone()}</h3>
                <p class="comp-meta">{comp.description.clone().unwrap_or_else(|| "Competition details will be announced soon.".to_string())}</p>
                <p class="comp-time">
                    {if comp.status == "live" {
                        view! { <span>"ENDS IN  "<span class="countdown comp-countdown" data-end=end_at.clone()>{time_text.clone()}</span></span> }.into_any()
                    } else {
                        comp_starts_view(comp, now)
                    }}
                    <span>{format!("• {} registered", indian_grouped(comp.registered_count))}</span>
                </p>
                <div class="comp-featured-actions">
                    {competition_action(comp, attempt, now, true)}
                </div>
            </div>
            {match &comp.image_url {
                Some(url) if !url.is_empty() => view! { <img class="comp-featured-img" src=url.clone() alt="" /> }.into_any(),
                _ => view! { <span></span> }.into_any(),
            }}
        </article>
    }.into_any()
}

fn competition_card(comp: &CompetitionRow, attempt: Option<&AttemptRow>, now: i64) -> AnyView {
    let end_at = comp.end_at.clone().unwrap_or_default();
    let time_text = comp_countdown_text(&end_at, now);
    let meta_line = match comp_duration_text(comp) {
        Some(duration) => format!("{} • {} registered", duration, indian_grouped(comp.registered_count)),
        None => format!("{} registered", indian_grouped(comp.registered_count)),
    };
    let fee_text = if comp.entry_fee_inr > 0 {
        format!("Fee: ₹{}", indian_grouped(comp.entry_fee_inr))
    } else if comp.status == "completed" {
        "Completed".to_string()
    } else {
        "Entry: Free".to_string()
    };
    view! {
        <article class="comp-card" data-competition-id=comp.id.clone() data-status=comp.status.clone() data-points=format!("{}", comp.points_available) data-participants=format!("{}", comp.registered_count) data-title=comp.title.clone()>
            <div class="comp-card-body">
                {match &comp.image_url {
                    Some(url) if !url.is_empty() => view! { <img class="comp-thumb" src=url.clone() alt="" /> }.into_any(),
                    _ => view! { <span></span> }.into_any(),
                }}
                <div class="comp-card-main">
                    <div class="comp-top">
                        {comp_status_pill(&comp.status)}
                        <span class="comp-prize">{comp_prize_text(comp)}</span>
                    </div>
                    <h3 class="comp-title">{comp.title.clone()}</h3>
                    <p class="comp-meta">{comp.description.clone().unwrap_or_else(|| "Competition details will be announced soon.".to_string())}</p>
                    <p class="comp-meta">{meta_line}</p>
                    <p class="comp-time">
                        {if comp.status == "live" {
                            view! { <span>"ENDS IN  "<span class="countdown comp-countdown" data-end=end_at.clone()>{time_text.clone()}</span></span> }.into_any()
                        } else if comp.status == "upcoming" {
                            comp_starts_view(comp, now)
                        } else {
                            comp_ended_view(comp)
                        }}
                    </p>
                    {if comp.status == "upcoming" {
                        view! { <p class="comp-time">"Registration closes "<span class="comp-local-time" data-local-time=comp.registration_deadline.clone().unwrap_or_default()>{comp_date_text(comp.registration_deadline.as_deref().unwrap_or(""))}</span></p> }.into_any()
                    } else {
                        view! { <span></span> }.into_any()
                    }}
                </div>
            </div>
            <div class="comp-foot">
                <span class="caption">{fee_text}</span>
                {competition_action(comp, attempt, now, false)}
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
    let avatar_saved = query.with(|p| p.get("avatar_saved").as_deref() == Some("1"));
    let err_avatar = query.with(|p| p.get("err_avatar").as_deref() == Some("1"));
    let v_name = query.with(|p| p.get("name").unwrap_or_default());
    let v_mobile = query.with(|p| p.get("mobile").unwrap_or_default());
    let v_college = query.with(|p| p.get("college").unwrap_or_default());
    let v_degree = query.with(|p| p.get("degree").unwrap_or_default());
    let toast_text = err_auth.clone().unwrap_or_else(|| {
        if err_avatar {
            "Could not update your profile picture.".to_string()
        } else if avatar_saved {
            "Profile picture updated.".to_string()
        } else if saved_flag {
            "Profile updated.".to_string()
        } else {
            String::new()
        }
    });
    let toast_show = err_auth.is_some() || saved_flag || err_avatar || avatar_saved;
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
                            // Error redirects preserve every submitted value; echo
                            // all of them, or untouched fields revert to DB values.
                            let has_form_err = err_name || err_mobile || err_college || err_degree || err_auth.is_some();
                            let form_name = if has_form_err { v_name.clone() } else { profile.full_name.clone().unwrap_or_default() };
                            let form_mobile = if has_form_err { v_mobile.clone() } else { profile.mobile.clone().unwrap_or_default() };
                            let form_college = if has_form_err { v_college.clone() } else { profile.college.clone().unwrap_or_default() };
                            let form_degree = if has_form_err { v_degree.clone() } else { profile.degree.clone().unwrap_or_default() };
                            let profile_avatar = AvatarChoice {
                                avatar_id: profile.avatar_id.clone(),
                                avatar_image_path: profile.avatar_image_path.clone(),
                            };
                            view! {
                                <section class="profile-head card-lite">
                                    <button
                                        type="button"
                                        class="avatar-btn"
                                        id="profileAvatarBtn"
                                        aria-label="Change profile picture"
                                        aria-haspopup="dialog"
                                        on:click=move |_| open_avatar_picker()
                                    >
                                        {avatar_view(&profile_avatar, &name, "avatar avatar-xl", Some("profileAvatar"))}
                                    </button>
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
                                <dialog id="avatarPickerDialog" class="avatar-picker" aria-labelledby="avatarPickerTitle">
                                    <div class="dlg">
                                        <h3 id="avatarPickerTitle">"Choose your profile picture"</h3>
                                        <p class="caption">"Pick one of the six Studio avatars, or upload a photo from your device."</p>
                                        <div class="avatar-picker-grid">
                                            {crate::inkfolk_studio::AVATAR_PRESETS.iter().map(|preset| {
                                                let svg = crate::inkfolk_studio::studio_svg_for_preset(preset.id).unwrap_or_default();
                                                let current = profile_avatar.avatar_id.as_deref() == Some(preset.id);
                                                view! {
                                                    <form method="post" action="/profile/avatar">
                                                        <input type="hidden" name="avatar_id" value=preset.id />
                                                        <button
                                                            type="submit"
                                                            class=if current { "avatar-tile current" } else { "avatar-tile" }
                                                            aria-pressed=if current { "true" } else { "false" }
                                                            aria-label=format!("Use the {} avatar", preset.label)
                                                        >
                                                            <span class="avatar avatar-xl" inner_html=svg />
                                                            <span class="avatar-tile-name">{preset.label}</span>
                                                        </button>
                                                    </form>
                                                }
                                            }).collect::<Vec<_>>()}
                                        </div>
                                        <form class="avatar-upload" method="post" action="/profile/avatar/upload" enctype="multipart/form-data">
                                            <div class="avatar-upload-row">
                                                <label class="btn btn-outline" for="avatarPhotoInput">"Upload from device"</label>
                                                <input id="avatarPhotoInput" type="file" name="photo" accept="image/png,image/jpeg,image/webp,image/gif" required=true />
                                                <button class="btn btn-primary" type="submit">"Upload photo"</button>
                                            </div>
                                            <p class="caption avatar-upload-status" id="avatarUploadStatus" role="status">"PNG, JPG, WEBP or GIF, up to 2 MB. Pick a file to preview it before saving."</p>
                                            <div class="avatar-upload-preview" id="avatarUploadPreview" hidden>
                                                <span class="avatar avatar-xl avatar-preview"><img id="avatarUploadPreviewImg" alt="Selected photo preview" /></span>
                                                <div class="avatar-upload-preview-text">
                                                    <strong id="avatarUploadPreviewName"></strong>
                                                    <p class="caption">"Preview only — click Upload photo to save this picture."</p>
                                                </div>
                                            </div>
                                        </form>
                                        {profile_avatar.avatar_image_path.as_deref().map(|_| view! { <p class="caption">"Your uploaded photo is your current picture."</p> })}
                                        <div class="actions">
                                            <button class="btn btn-outline" type="button" data-close-dialog>"Close"</button>
                                        </div>
                                    </div>
                                </dialog>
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
fn NotFoundPage() -> impl IntoView {
    view! {
        <Title text="Page not found - EduNexa" />
        <Stylesheet href="/assets/fonts/inter-var.woff2" />
        <Stylesheet href="/assets/fonts/geist-mono-var.woff2" />
        <Stylesheet href="/assets/raycast/tokens.css" />
        <Stylesheet href="/assets/raycast/base.css" />
        <Stylesheet href="/assets/raycast/app-shell.css" />
        <Stylesheet href="/assets/raycast/app-ui.css" />
        <Stylesheet href="/assets/raycast/auth.css" />
        <Stylesheet href="/assets/raycast/glass.css" />
        <Stylesheet href="/assets/edunexa-glass-island.css" />
        <Stylesheet href="/assets/dashboard-courses.css" />
        <div class="page">
            <main class="card auth-card" data-glass="panel" aria-label="Page not found">
                <div class="brand">
                    <img class="brand-mark" src="/assets/logos/logo-obj-white.svg" alt="" width="31" height="22" />
                    <img class="brand-word" src="/assets/logos/whitetext-transparentbg.svg" alt="EduNexa" width="93" height="18" />
                </div>
                <h1 class="auth-title">"Page not found"</h1>
                <p class="auth-sub">"The page you are looking for does not exist or may have moved."</p>
                <p>
                    <a class="btn btn-primary btn-sm" href="/">"Go to home"</a>
                    " "
                    <a class="btn btn-outline btn-sm" href="/courses">"Browse courses"</a>
                    " "
                    <a class="btn btn-outline btn-sm" href="/login">"Log in"</a>
                </p>
            </main>
        </div>
    }
}

#[component]
fn TermsPage() -> impl IntoView {
    view! {
        <Title text="Terms and Conditions - EduNexa" />
        <Stylesheet href="/assets/fonts/inter-var.woff2" />
        <Stylesheet href="/assets/fonts/geist-mono-var.woff2" />
        <Stylesheet href="/assets/raycast/tokens.css" />
        <Stylesheet href="/assets/raycast/base.css" />
        <Stylesheet href="/assets/raycast/app-shell.css" />
        <Stylesheet href="/assets/raycast/app-ui.css" />
        <Stylesheet href="/assets/raycast/auth.css" />
        <Stylesheet href="/assets/raycast/glass.css" />
        <Stylesheet href="/assets/edunexa-glass-island.css" />
        <Stylesheet href="/assets/dashboard-courses.css" />
        <div class="page">
            <main class="card auth-card" data-glass="panel" aria-label="Terms and Conditions">
                <div class="brand">
                    <img class="brand-mark" src="/assets/logos/logo-obj-white.svg" alt="" width="31" height="22" />
                    <img class="brand-word" src="/assets/logos/whitetext-transparentbg.svg" alt="EduNexa" width="93" height="18" />
                </div>
                <h1 class="auth-title">"Terms and Conditions"</h1>
                <p class="auth-sub">"Last updated: December 2026"</p>
                <div class="lesson-markdown" style="text-align:left;">
                    <h2>"1. Your account"</h2>
                    <p>"Provide accurate registration details: your name, college email address, mobile number, college and degree. Keep your password confidential — activity under your account is treated as yours. Contact support promptly if you suspect unauthorised use of your account."</p>
                    <h2>"2. Learning content and the coding workspace"</h2>
                    <p>"Course materials are provided for your personal learning. The Python workspace runs a restricted, beginner-safe subset of Python on the server: imports and unsafe operations are blocked, code length and runtime are limited, and programs cannot access the network, files or other students' data. Do not attempt to misuse or disrupt the workspace or the platform."</p>
                    <h2>"3. Competitions"</h2>
                    <p>"Register for competitions from your student dashboard and submit answers within the rules shown for each competition. Attempts are scored on the server; results shown on the leaderboard come from those recorded attempts."</p>
                    <h2>"4. Acceptable use"</h2>
                    <p>"Do not use EduNexa to harm other users, impersonate others, probe or bypass access controls, or interfere with the service. Accounts found misusing the platform may be suspended."</p>
                    <h2>"5. Changes to these terms"</h2>
                    <p>"We may update these terms as the platform evolves. The version published on this page applies from its last-updated date; continuing to use EduNexa after an update means you accept the current terms."</p>
                    <p>"See also our Privacy Policy for how account and learning data are handled."</p>
                    <p><a class="btn btn-outline btn-sm" href="/">"Back to home"</a></p>
                </div>
            </main>
        </div>
    }
}

#[component]
fn PrivacyPage() -> impl IntoView {
    view! {
        <Title text="Privacy Policy - EduNexa" />
        <Stylesheet href="/assets/fonts/inter-var.woff2" />
        <Stylesheet href="/assets/fonts/geist-mono-var.woff2" />
        <Stylesheet href="/assets/raycast/tokens.css" />
        <Stylesheet href="/assets/raycast/base.css" />
        <Stylesheet href="/assets/raycast/app-shell.css" />
        <Stylesheet href="/assets/raycast/app-ui.css" />
        <Stylesheet href="/assets/raycast/auth.css" />
        <Stylesheet href="/assets/raycast/glass.css" />
        <Stylesheet href="/assets/edunexa-glass-island.css" />
        <Stylesheet href="/assets/dashboard-courses.css" />
        <div class="page">
            <main class="card auth-card" data-glass="panel" aria-label="Privacy Policy">
                <div class="brand">
                    <img class="brand-mark" src="/assets/logos/logo-obj-white.svg" alt="" width="31" height="22" />
                    <img class="brand-word" src="/assets/logos/whitetext-transparentbg.svg" alt="EduNexa" width="93" height="18" />
                </div>
                <h1 class="auth-title">"Privacy Policy"</h1>
                <p class="auth-sub">"Last updated: December 2026"</p>
                <div class="lesson-markdown" style="text-align:left;">
                    <h2>"1. What we collect"</h2>
                    <p>"At registration: your name, email address, mobile number, college and degree. During learning: course enrolments, lesson completion, practice and project checkpoints, competition registrations and submitted answers. Authentication is handled by Supabase, which stores your account credentials and sends verification and password-reset emails."</p>
                    <h2>"2. How your data is used"</h2>
                    <p>"Your data is used to operate your account, show your progress, run code you submit, score competition attempts, and keep the platform secure. Project drafts and playground code are stored only in your browser on your device and are not synced to our servers."</p>
                    <h2>"3. Cookies and browser storage"</h2>
                    <p>"We use a session cookie (sb-...-auth-token, SameSite=Lax) to keep you signed in, preference cookies for settings such as theme, and browser local storage for in-progress lesson and project work on this device. Clearing site data in your browser removes the local copies."</p>
                    <h2>"4. Sharing"</h2>
                    <p>"We do not sell your personal data. Data is processed by our infrastructure providers (including Supabase for authentication and the database) solely to run EduNexa. Leaderboard features show competition results associated with participant accounts."</p>
                    <h2>"5. Your choices"</h2>
                    <p>"You can update your profile details from your profile page at any time. To request deletion of your account data, contact EduNexa support. Security-related emails (verification and password reset) are sent only when you register or request them."</p>
                    <p><a class="btn btn-outline btn-sm" href="/">"Back to home"</a></p>
                </div>
            </main>
        </div>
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
                            <a href="/terms">
                                {"Terms and Conditions"}
                            </a>
                            {" and "}
                            <a href="/privacy">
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
fn AdminCompetitionsPage() -> impl IntoView {
    let query = leptos_router::hooks::use_query_map();
    let notice = query.with(|p| p.get("notice").unwrap_or_default());
    let access = Resource::new(
        || (),
        move |()| async move {
            match ssr_session_user() {
                Some(user) => sb_is_admin(&user).await,
                None => false,
            }
        },
    );
    let notice_for_view = notice.clone();
    view! {
        <Title text="Competition administration - EduNexa" />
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
                    <a class="side-link" href="/admin/courses">"Course administration"</a>
                    <a class="side-link active" href="/admin/competitions" aria-current="page">"Competition administration"</a>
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
                        <h1 class="heading-md">"Launch a competition"</h1>
                        <p class="body-sm page-sub">"Set the dates, points and optional prize in rupees, and upload the card image."</p>
                    </div>
                </header>
                <main class="content">
                    <Suspense fallback=|| view! {
                        <p class="empty-state" role="status">"Verifying administrator access..."</p>
                    }>
                        {move || access.get().map(|is_admin| {
                            if is_admin {
                                view! {
                                    <section class="panel admin-panel">
                                        <form method="post" action="/admin/competitions/create" enctype="multipart/form-data">
                                            <label class="admin-field">
                                                <span class="caption">"Title"</span>
                                                <span class="control"><input type="text" name="title" required=true placeholder="Weekly Tech & Logic Sprint" /></span>
                                            </label>
                                            <label class="admin-field">
                                                <span class="caption">"Description"</span>
                                                <span class="control"><textarea name="description" rows="3" placeholder="What students compete on and win."></textarea></span>
                                            </label>
                                            <label class="admin-field">
                                                <span class="caption">"Starts at"</span>
                                                <span class="control"><input type="datetime-local" name="start_at" required=true /></span>
                                            </label>
                                            <label class="admin-field">
                                                <span class="caption">"Ends at"</span>
                                                <span class="control"><input type="datetime-local" name="end_at" required=true /></span>
                                            </label>
                                            <label class="admin-field">
                                                <span class="caption">"Registration closes"</span>
                                                <span class="control"><input type="datetime-local" name="registration_deadline" required=true /></span>
                                            </label>
                                            <label class="admin-field">
                                                <span class="caption">"Points available"</span>
                                                <span class="control"><input type="number" name="points_available" min="0" step="1" inputmode="numeric" value="0" required=true /></span>
                                            </label>
                                            <label class="admin-field">
                                                <span class="caption">"Prize (₹, optional)"</span>
                                                <span class="control"><input type="number" name="prize_inr" min="0" step="1" inputmode="numeric" value="0" /></span>
                                            </label>
                                            <label class="admin-field">
                                                <span class="caption">"Entry fee (₹, 0 means Free)"</span>
                                                <span class="control"><input type="number" name="entry_fee_inr" min="0" step="1" inputmode="numeric" value="0" /></span>
                                            </label>
                                            <label class="admin-field">
                                                <span class="caption">"Upload image"</span>
                                                <span class="control"><input type="file" name="image" accept="image/png,image/jpeg,image/webp" /></span>
                                            </label>
                                            <div class="admin-editor-actions">
                                                <button class="btn btn-primary btn-sm" type="submit">"Launch competition"</button>
                                            </div>
                                        </form>
                                    </section>
                                }.into_any()
                            } else {
                                view! {
                                    <div class="admin-error" role="alert">
                                        <p>"This signed-in account does not have administrator access."</p>
                                        <a class="btn btn-outline btn-sm" href="/dashboard">"Return to dashboard"</a>
                                    </div>
                                }.into_any()
                            }
                        })}
                    </Suspense>
                </main>
            </div>
        </div>
        <p class=format!("toast{}", if notice_for_view.is_empty() { "" } else { " show" }) data-glass="panel" id="toast" role="status" aria-live="polite">{notice_for_view.clone()}</p>
    }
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
                Some(user) => load_admin_content(&user.token, &cid).await,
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
                    <a class="side-link" href="/admin/competitions">"Competition administration"</a>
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

#[cfg(test)]
mod dashboard_tests {
    use super::*;

    #[test]
    fn dashboard_parse_ymd_roundtrips_real_dates() {
        assert_eq!(parse_ymd("1970-01-01"), Some(0));
        assert_eq!(ymd_from_day_number(0), (1970, 1, 1));
        for value in ["2024-02-29", "2023-03-01", "2026-12-20", "1969-12-31"] {
            let day = parse_ymd(value).unwrap();
            let (year, month, dom) = ymd_from_day_number(day);
            assert_eq!(format!("{year:04}-{month:02}-{dom:02}"), value);
            assert_eq!(format_iso_day(day), value);
        }
        assert_eq!(format_iso_day(parse_ymd("2026-12-20").unwrap()), "2026-12-20");
    }

    #[test]
    fn dashboard_parse_ymd_rejects_impossible_dates() {
        for value in [
            "2025-02-29",
            "2026-02-30",
            "2026-13-01",
            "2026-00-10",
            "2026-1-1",
            "",
            "abcd-ef-gh",
        ] {
            assert_eq!(parse_ymd(value), None, "expected None for {value:?}");
        }
        assert!(parse_ymd(" 2024-02-29 ").is_some());
    }

    #[test]
    fn dashboard_weekday_and_month_names() {
        assert_eq!(weekday_name(parse_ymd("1970-01-01").unwrap()), "Thursday");
        assert_eq!(weekday_name(parse_ymd("2026-12-20").unwrap()), "Sunday");
        assert_eq!(month_name(12), "December");
        assert_eq!(month_name(1), "January");
    }

    #[test]
    fn dashboard_formats_day_and_ranges() {
        let day = parse_ymd("2026-12-20").unwrap();
        assert_eq!(format_day_month(day), "20 Dec");
        assert_eq!(format_day_month_year(day), "20 Dec 2026");
        assert_eq!(format_day_range(day, day), "20 Dec 2026");
        assert_eq!(
            format_day_range(parse_ymd("2026-12-14").unwrap(), day),
            "14–20 Dec 2026"
        );
        assert_eq!(
            format_day_range(parse_ymd("2026-11-28").unwrap(), parse_ymd("2026-12-03").unwrap()),
            "28 Nov – 3 Dec 2026"
        );
        assert_eq!(
            format_day_range(parse_ymd("2025-12-28").unwrap(), parse_ymd("2026-01-03").unwrap()),
            "28 Dec 2025 – 3 Jan 2026"
        );
    }

    #[test]
    fn dashboard_ist_epoch_parses_offsets_and_rejects_garbage() {
        assert_eq!(ist_epoch("1970-01-01T00:00:00+00:00"), Some(0));
        assert_eq!(ist_epoch("1970-01-01T00:00:00Z"), Some(0));
        let utc = ist_epoch("2026-12-20T00:00:00Z");
        assert_eq!(ist_epoch("2026-12-20T05:30:00+05:30"), utc);
        assert_eq!(ist_epoch("2026-12-20T05:30:00+0530"), utc);
        assert_eq!(
            ist_epoch("2026-12-20T10:00:00.123456+00:00"),
            ist_epoch("2026-12-20T10:00:00+00:00")
        );
        assert_eq!(ist_epoch("2026-12-20T10:00"), ist_epoch("2026-12-20T10:00:00Z"));
        assert_eq!(ist_epoch("2026-12-20 10:00:00Z"), ist_epoch("2026-12-20T10:00:00Z"));
        for value in [
            "nope",
            "2026-12-20T25:00:00Z",
            "2026-02-30T10:00:00Z",
            "2026-12-20T10:60:00Z",
        ] {
            assert_eq!(ist_epoch(value), None, "expected None for {value:?}");
        }
    }

    #[test]
    fn dashboard_ist_day_and_time_text() {
        assert_eq!(
            ist_day_of("2026-12-20T18:29:59+00:00"),
            parse_ymd("2026-12-20")
        );
        assert_eq!(
            ist_day_of("2026-12-20T18:30:00+00:00"),
            parse_ymd("2026-12-21")
        );
        assert_eq!(
            ist_datetime_text("2026-12-20T10:00:00+00:00"),
            "20 Dec 2026, 3:30 pm IST"
        );
        assert_eq!(
            ist_datetime_text("2026-12-19T18:30:00+00:00"),
            "20 Dec 2026, 12:00 am IST"
        );
        assert_eq!(
            ist_datetime_text("2026-12-20T06:30:00+00:00"),
            "20 Dec 2026, 12:00 pm IST"
        );
        assert_eq!(ist_datetime_text("invalid"), "Date not available");
    }

    #[test]
    fn dashboard_ist_hour_and_greeting() {
        assert_eq!(ist_hour_from_epoch(0), 5);
        assert_eq!(ist_day_from_epoch(0), 0);
        assert_eq!(ist_day_from_epoch(-19_801), -1);
        assert_eq!(ist_day_from_epoch(-19_800), 0);
        assert_eq!(ist_day_from_epoch(-106_200), -1);
        assert_eq!(ist_day_from_epoch(-106_201), -2);
        for hour in [0, 11] {
            assert_eq!(greeting_for_hour(hour), "morning");
        }
        for hour in [12, 16] {
            assert_eq!(greeting_for_hour(hour), "afternoon");
        }
        for hour in [17, 23] {
            assert_eq!(greeting_for_hour(hour), "evening");
        }
    }

    #[test]
    fn dashboard_current_ist_day_is_sane() {
        assert!(current_ist_day() > parse_ymd("2020-01-01").unwrap());
    }
}
