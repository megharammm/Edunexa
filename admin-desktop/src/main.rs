//! EduNexa Admin desktop app (Rune).

#![forbid(unsafe_code)]

mod api_types;
mod app;
mod auth;
mod config;
mod fixtures;
mod opencode;
mod screens;
mod supabase;
#[cfg(test)]
mod test_support;
mod theme;
mod ui;
mod upload;

fn main() {
    let settings = config::Config::load();
    rune::run(rune::AppSpec::<app::AppState> {
        min_size: Some((1024.0, 680.0)),
        setup: Some(app::setup),
        poll: Some(app::poll),
        scenes: &[
            ("sign_in", |s| fixtures::apply_scene(s, "sign_in")),
            ("sign_in_error", |s| {
                fixtures::apply_scene(s, "sign_in_error")
            }),
            ("sign_up", |s| fixtures::apply_scene(s, "sign_up")),
            ("settings", |s| fixtures::apply_scene(s, "settings")),
            ("shell_overview_fixture", |s| {
                fixtures::apply_scene(s, "shell_overview_fixture")
            }),
            ("overview", |s| fixtures::apply_scene(s, "overview")),
            ("overview_pending", |s| {
                fixtures::apply_scene(s, "overview_pending")
            }),
            ("competitions", |s| fixtures::apply_scene(s, "competitions")),
            ("competitions_launch", |s| {
                fixtures::apply_scene(s, "competitions_launch")
            }),
            ("competitions_edit", |s| {
                fixtures::apply_scene(s, "competitions_edit")
            }),
            ("competitions_cancelled", |s| {
                fixtures::apply_scene(s, "competitions_cancelled")
            }),
            ("questions", |s| fixtures::apply_scene(s, "questions")),
            ("question_edit", |s| {
                fixtures::apply_scene(s, "question_edit")
            }),
            ("questions_pending", |s| {
                fixtures::apply_scene(s, "questions_pending")
            }),
            ("entries", |s| fixtures::apply_scene(s, "entries")),
            ("entries_pending", |s| {
                fixtures::apply_scene(s, "entries_pending")
            }),
            ("announcements", |s| {
                fixtures::apply_scene(s, "announcements")
            }),
            ("announcements_compose", |s| {
                fixtures::apply_scene(s, "announcements_compose")
            }),
            ("announcements_pending", |s| {
                fixtures::apply_scene(s, "announcements_pending")
            }),
            ("students", |s| fixtures::apply_scene(s, "students")),
            ("courses", |s| fixtures::apply_scene(s, "courses")),
            ("courses_content", |s| {
                fixtures::apply_scene(s, "courses_content")
            }),
            ("opencode_sessions", |s| {
                fixtures::apply_scene(s, "opencode_sessions")
            }),
            ("opencode_chat", |s| {
                fixtures::apply_scene(s, "opencode_chat")
            }),
            ("opencode_offline", |s| {
                fixtures::apply_scene(s, "opencode_offline")
            }),
        ],
        ..rune::AppSpec::new(
            "EduNexa Admin",
            (settings.window_w, settings.window_h),
            app::AppState::production,
            app::view,
        )
    });
}
