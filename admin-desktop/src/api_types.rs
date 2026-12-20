//! Serde row types and pure validation helpers shared by the admin screens.
//!
//! Row types mirror the Supabase RPC result shapes (see the migrations); optional and numeric
//! columns tolerate being absent so a newer/older server never breaks a screen.

use chrono::{DateTime, FixedOffset, NaiveDateTime};
use serde::Deserialize;
use serde_json::Value;

/// IST is UTC+05:30 all year (no daylight saving).
const IST_OFFSET_SECS: i32 = 5 * 3600 + 30 * 60;

fn ist_offset() -> FixedOffset {
    FixedOffset::east_opt(IST_OFFSET_SECS).expect("IST offset is a valid fixed offset")
}

/// Parses a local IST `YYYY-MM-DDTHH:MM` (or `...:SS`) form value.
fn parse_ist(local: &str) -> Result<DateTime<FixedOffset>, String> {
    let text = local.trim();
    let naive = NaiveDateTime::parse_from_str(text, "%Y-%m-%dT%H:%M")
        .or_else(|_| NaiveDateTime::parse_from_str(text, "%Y-%m-%dT%H:%M:%S"))
        .map_err(|_| format!("Enter the date and time as YYYY-MM-DDTHH:MM (got {text:?})."))?;
    naive
        .and_local_timezone(ist_offset())
        .single()
        .ok_or_else(|| "That IST date and time is ambiguous.".to_string())
}

/// Converts a local IST `YYYY-MM-DDTHH:MM` form value to the RFC 3339 timestamp Supabase
/// `timestamptz` parameters expect: `"2026-12-20T10:00"` → `"2026-12-20T10:00:00+05:30"`.
pub fn ist_rfc3339(local: &str) -> Result<String, String> {
    parse_ist(local).map(|dt| dt.to_rfc3339())
}

/// Formats an RFC 3339 timestamp in IST for display ("20 Dec 2026, 10:00 IST"); unparseable
/// input is returned unchanged so rows never show a blank cell.
pub fn fmt_ist(iso: &str) -> String {
    match DateTime::parse_from_rfc3339(iso.trim()) {
        Ok(dt) => dt
            .with_timezone(&ist_offset())
            .format("%d %b %Y, %H:%M IST")
            .to_string(),
        Err(_) => iso.to_string(),
    }
}

/// Formats an RFC 3339 timestamp as the local IST `YYYY-MM-DDTHH:MM` the forms edit;
/// unparseable input is returned unchanged.
pub fn local_ist_input(iso: &str) -> String {
    match DateTime::parse_from_rfc3339(iso.trim()) {
        Ok(dt) => dt
            .with_timezone(&ist_offset())
            .format("%Y-%m-%dT%H:%M")
            .to_string(),
        Err(_) => iso.to_string(),
    }
}

/// Compact IST time for dense tables ("19 Dec, 16:10"); unparseable input is returned
/// unchanged so a cell is never blank.
pub fn fmt_ist_short(iso: &str) -> String {
    match DateTime::parse_from_rfc3339(iso.trim()) {
        Ok(dt) => dt
            .with_timezone(&ist_offset())
            .format("%d %b, %H:%M")
            .to_string(),
        Err(_) => iso.to_string(),
    }
}

/// One row from `admin_list_competitions()`; dates are RFC 3339 strings.
#[derive(Debug, Clone, Default, Deserialize)]
pub struct AdminCompetition {
    pub id: String,
    pub title: String,
    #[serde(default)]
    pub description: Option<String>,
    #[serde(default)]
    pub start_at: Option<String>,
    #[serde(default)]
    pub end_at: Option<String>,
    #[serde(default)]
    pub registration_deadline: Option<String>,
    /// Effective status: `live`, `upcoming`, `completed` or `cancelled`.
    #[serde(default)]
    pub status: String,
    #[serde(default)]
    pub points_available: i64,
    #[serde(default)]
    pub prize_inr: i64,
    #[serde(default)]
    pub entry_fee_inr: i64,
    #[serde(default)]
    pub image_url: Option<String>,
    #[serde(default)]
    pub registered_count: i64,
    #[serde(default)]
    pub attempt_count: i64,
    #[serde(default)]
    pub question_count: i64,
}

/// One exam option. `value` is what scoring compares against `correct_answer`; `label` is what
/// the student reads.
#[derive(Debug, Clone, Default, PartialEq)]
pub struct QuestionOption {
    pub label: String,
    pub value: String,
}

/// Reads `competition_questions.options` (jsonb): plain strings become label == value; objects
/// use `value|id` for the value and `label|text|value|id` for the label. Empty or non-string
/// entries are skipped.
pub fn parse_options(options: &Value) -> Vec<QuestionOption> {
    let Some(items) = options.as_array() else {
        return Vec::new();
    };
    items
        .iter()
        .filter_map(|item| match item {
            Value::String(text) => Some(QuestionOption {
                label: text.clone(),
                value: text.clone(),
            }),
            Value::Object(map) => {
                let field = |keys: &[&str]| {
                    keys.iter()
                        .find_map(|key| map.get(*key).and_then(Value::as_str))
                };
                let value = field(&["value", "id"])?;
                let label = field(&["label", "text"]).unwrap_or(value);
                Some(QuestionOption {
                    label: label.to_string(),
                    value: value.to_string(),
                })
            }
            _ => None,
        })
        .filter(|option| !option.value.trim().is_empty())
        .collect()
}

/// Writes options back to the jsonb shape the web form uses: plain strings when the label equals
/// the value, else `{"value": ..., "label": ...}`. Legacy object options keep their values.
pub fn options_to_json(options: &[QuestionOption]) -> Value {
    Value::Array(
        options
            .iter()
            .map(|option| {
                if option.label == option.value {
                    Value::String(option.value.clone())
                } else {
                    serde_json::json!({ "value": option.value, "label": option.label })
                }
            })
            .collect(),
    )
}

/// One row from `admin_list_competition_questions()`.
#[derive(Debug, Clone, Default, Deserialize)]
pub struct AdminQuestion {
    pub id: String,
    pub question_text: String,
    #[serde(default)]
    pub options: Value,
    #[serde(default)]
    pub correct_answer: String,
    #[serde(default)]
    pub points: i64,
    #[serde(default)]
    pub sort_order: i64,
}

/// The launch/edit competition form. Dates are local IST `YYYY-MM-DDTHH:MM` strings.
#[derive(Debug, Clone, Default, PartialEq)]
pub struct CompetitionInput {
    pub title: String,
    pub description: String,
    pub start_at: String,
    pub end_at: String,
    pub registration_deadline: String,
    pub points_available: i64,
    pub prize_inr: i64,
    pub entry_fee_inr: i64,
    pub image_url: String,
}

/// The add/edit exam question form.
#[derive(Debug, Clone, Default, PartialEq)]
pub struct QuestionInput {
    pub question_text: String,
    pub options: Vec<QuestionOption>,
    pub correct_value: String,
    pub points: i64,
}

/// Validates the competition form with the same rules as `admin_create_competition`
/// (deadline == start is allowed; end must be after start; amounts cannot be negative).
pub fn validate_competition_input(input: &CompetitionInput) -> Result<(), String> {
    if input.title.trim().is_empty() {
        return Err("Title is required.".into());
    }
    let start = parse_ist(&input.start_at)
        .map_err(|_| "Start must be a valid date and time (YYYY-MM-DDTHH:MM).".to_string())?;
    let end = parse_ist(&input.end_at)
        .map_err(|_| "End must be a valid date and time (YYYY-MM-DDTHH:MM).".to_string())?;
    let deadline = parse_ist(&input.registration_deadline).map_err(|_| {
        "Registration deadline must be a valid date and time (YYYY-MM-DDTHH:MM).".to_string()
    })?;
    if end <= start {
        return Err("End must be after the start.".into());
    }
    if deadline > start {
        return Err("Registration deadline must be on or before the start.".into());
    }
    if input.points_available < 0 || input.prize_inr < 0 || input.entry_fee_inr < 0 {
        return Err("Points and rupee amounts cannot be negative.".into());
    }
    Ok(())
}

/// Lowercase ASCII slug with single dashes, matching the web form: non-alphanumerics become
/// separators; an input with no usable characters falls back to `"competition"`.
pub fn slugify(input: &str) -> String {
    let mut slug = String::with_capacity(input.len());
    for ch in input.chars() {
        if ch.is_ascii_alphanumeric() {
            slug.push(ch.to_ascii_lowercase());
        } else if !slug.is_empty() && !slug.ends_with('-') {
            slug.push('-');
        }
    }
    let slug = slug.trim_matches('-');
    if slug.is_empty() {
        "competition".to_string()
    } else {
        slug.to_string()
    }
}

/// Validates the exam question form: non-empty text, at least two distinct non-empty option
/// values, the correct value among them, and non-negative points.
pub fn validate_question_input(input: &QuestionInput) -> Result<(), String> {
    if input.question_text.trim().is_empty() {
        return Err("Question text is required.".into());
    }
    if input.options.len() < 2 {
        return Err("Add at least two options.".into());
    }
    let mut seen = std::collections::HashSet::new();
    for option in &input.options {
        let value = option.value.trim();
        if value.is_empty() {
            return Err("Every option needs a value.".into());
        }
        if !seen.insert(value) {
            return Err("Option values must be unique.".into());
        }
    }
    if !input
        .options
        .iter()
        .any(|option| option.value == input.correct_value)
    {
        return Err("Choose which option is correct.".into());
    }
    if input.points < 0 {
        return Err("Points cannot be negative.".into());
    }
    Ok(())
}

/// Validates an announcement with the server limits: trimmed title 1..=120 characters, trimmed
/// body 1..=2000 characters.
pub fn validate_announcement(title: &str, body: &str) -> Result<(), String> {
    let title_len = title.trim().chars().count();
    let body_len = body.trim().chars().count();
    if title_len == 0 {
        return Err("Title is required.".into());
    }
    if title_len > 120 {
        return Err("Title must be 120 characters or fewer.".into());
    }
    if body_len == 0 {
        return Err("Message is required.".into());
    }
    if body_len > 2000 {
        return Err("Message must be 2000 characters or fewer.".into());
    }
    Ok(())
}

/// One row from `admin_list_competition_entries()`; attempt fields are `None` until the student
/// submits.
#[derive(Debug, Clone, Default, Deserialize)]
pub struct CompetitionEntry {
    pub full_name: String,
    pub email: String,
    /// Registration status (`registered`, `cancelled`, ...).
    pub registration_status: String,
    pub registered_at: String,
    #[serde(default)]
    pub submitted_at: Option<String>,
    #[serde(default)]
    pub score: Option<i64>,
    #[serde(default)]
    pub correct_answers: Option<i64>,
    #[serde(default)]
    pub total_questions: Option<i64>,
    #[serde(default)]
    pub points_awarded: Option<i64>,
}

/// One row from `admin_list_students()` (read-only).
#[derive(Debug, Clone, Default, Deserialize)]
pub struct StudentRow {
    pub full_name: String,
    pub email: String,
    #[serde(default)]
    pub joined_at: Option<String>,
    #[serde(default)]
    pub enrollment_count: i64,
    #[serde(default)]
    pub attempt_count: i64,
    #[serde(default)]
    pub total_points: i64,
}

/// One row from `admin_list_announcements()`.
#[derive(Debug, Clone, Default, Deserialize)]
pub struct AdminAnnouncement {
    pub id: String,
    pub title: String,
    pub body: String,
    #[serde(default)]
    pub is_active: bool,
    #[serde(default)]
    pub created_at: String,
}

/// The single row from `admin_overview()`; every count is real.
#[derive(Debug, Clone, Default, Deserialize)]
pub struct Overview {
    #[serde(default)]
    pub students: i64,
    #[serde(default)]
    pub courses: i64,
    #[serde(default)]
    pub published_courses: i64,
    #[serde(default)]
    pub live_competitions: i64,
    #[serde(default)]
    pub upcoming_competitions: i64,
    #[serde(default)]
    pub registrations: i64,
    #[serde(default)]
    pub attempts: i64,
}

/// One row from `admin_list_courses()`.
#[derive(Debug, Clone, Default, Deserialize)]
pub struct AdminCourse {
    pub id: String,
    pub title: String,
    pub programming_language: String,
    pub level: String,
    #[serde(default)]
    pub price_inr: Option<i64>,
    #[serde(default)]
    pub price_approved: bool,
    #[serde(default)]
    pub is_published: bool,
    #[serde(default)]
    pub module_count: i64,
    #[serde(default)]
    pub lesson_count: i64,
}

/// One row from `admin_get_course_content()`: a module, and a lesson when it has one.
#[derive(Debug, Clone, Default, Deserialize)]
pub struct ContentRow {
    pub module_id: String,
    pub module_title: String,
    pub module_description: String,
    pub module_sort_order: i64,
    #[serde(default)]
    pub lesson_id: Option<String>,
    #[serde(default)]
    pub lesson_title: Option<String>,
    #[serde(default)]
    pub lesson_content: Option<String>,
    #[serde(default)]
    pub lesson_sort_order: Option<i64>,
    #[serde(default)]
    pub lesson_is_published: Option<bool>,
}

#[cfg(test)]
mod tests {
    use super::*;

    fn input() -> CompetitionInput {
        CompetitionInput {
            title: "Weekly Sprint".into(),
            description: String::new(),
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
    fn validate_competition_input_accepts_edge_deadline_equal_to_start() {
        let mut form = input();
        form.registration_deadline = form.start_at.clone();
        assert_eq!(validate_competition_input(&form), Ok(()));
        assert_eq!(
            ist_rfc3339("2026-12-20T10:00").as_deref(),
            Ok("2026-12-20T10:00:00+05:30")
        );
    }

    #[test]
    fn validate_competition_input_rejects_bad_windows_and_amounts() {
        let mut form = input();
        form.end_at = form.start_at.clone();
        assert!(
            validate_competition_input(&form).is_err(),
            "end equal to start"
        );

        let mut form = input();
        form.end_at = "2026-12-20T09:00".into();
        assert!(
            validate_competition_input(&form).is_err(),
            "end before start"
        );

        let mut form = input();
        form.registration_deadline = "2026-12-20T11:00".into();
        assert!(
            validate_competition_input(&form).is_err(),
            "deadline after start"
        );

        let mut form = input();
        form.start_at = "not a date".into();
        assert!(validate_competition_input(&form).is_err(), "invalid date");

        let mut form = input();
        form.title = "   ".into();
        assert!(validate_competition_input(&form).is_err(), "blank title");

        let mut form = input();
        form.points_available = -1;
        assert!(
            validate_competition_input(&form).is_err(),
            "negative points"
        );

        let mut form = input();
        form.prize_inr = -1;
        assert!(validate_competition_input(&form).is_err(), "negative prize");

        let mut form = input();
        form.entry_fee_inr = -1;
        assert!(validate_competition_input(&form).is_err(), "negative fee");
    }

    #[test]
    fn options_round_trip_preserves_object_values() {
        let raw = serde_json::json!([{ "value": "a", "label": "Alpha" }, "Beta"]);
        let parsed = parse_options(&raw);
        assert_eq!(
            parsed,
            vec![
                QuestionOption {
                    label: "Alpha".into(),
                    value: "a".into()
                },
                QuestionOption {
                    label: "Beta".into(),
                    value: "Beta".into()
                },
            ]
        );
        assert_eq!(options_to_json(&parsed), raw);
    }

    #[test]
    fn validate_question_input_rejects_short_duplicate_or_wrong_correct() {
        let valid = QuestionInput {
            question_text: "2 + 2?".into(),
            options: vec![
                QuestionOption {
                    label: "4".into(),
                    value: "4".into(),
                },
                QuestionOption {
                    label: "5".into(),
                    value: "5".into(),
                },
            ],
            correct_value: "4".into(),
            points: 10,
        };
        assert_eq!(validate_question_input(&valid), Ok(()));

        let mut one = valid.clone();
        one.options.truncate(1);
        assert!(validate_question_input(&one).is_err(), "one option");

        let mut duplicate = valid.clone();
        duplicate.options[1].value = "4".into();
        assert!(
            validate_question_input(&duplicate).is_err(),
            "duplicate values"
        );

        let mut wrong = valid.clone();
        wrong.correct_value = "9".into();
        assert!(
            validate_question_input(&wrong).is_err(),
            "correct not in options"
        );

        let mut negative = valid.clone();
        negative.points = -1;
        assert!(
            validate_question_input(&negative).is_err(),
            "negative points"
        );

        let mut blank = valid.clone();
        blank.question_text = "  ".into();
        assert!(validate_question_input(&blank).is_err(), "blank text");
    }

    #[test]
    fn validate_announcement_trims_and_enforces_lengths() {
        assert!(validate_announcement("", "body").is_err(), "empty title");
        assert!(validate_announcement("   ", "body").is_err(), "blank title");
        assert!(
            validate_announcement(&"t".repeat(121), "body").is_err(),
            "121-char title"
        );
        assert!(validate_announcement("title", "").is_err(), "empty body");
        assert!(
            validate_announcement("title", &"b".repeat(2001)).is_err(),
            "2001-char body"
        );
        assert_eq!(validate_announcement(&"t".repeat(120), "body"), Ok(()));
        assert_eq!(
            validate_announcement("  title  ", &"b".repeat(2000)),
            Ok(())
        );
    }

    #[test]
    fn slugify_matches_web_rules() {
        assert_eq!(
            slugify("Weekly Tech & Logic Sprint!"),
            "weekly-tech-logic-sprint"
        );
        assert_eq!(slugify("!!!"), "competition");
        assert_eq!(slugify("  Python  Basics  "), "python-basics");
        assert_eq!(slugify("c++ 101"), "c-101");
    }

    #[test]
    fn serde_defaults_tolerate_missing_columns() {
        let comp: AdminCompetition = serde_json::from_str(r#"{"id":"c1","title":"T"}"#).unwrap();
        assert_eq!(comp.id, "c1");
        assert_eq!(comp.points_available, 0);
        assert!(comp.start_at.is_none());
        assert!(comp.description.is_none());

        let overview: Overview = serde_json::from_str(r#"{"students":3}"#).unwrap();
        assert_eq!(overview.students, 3);
        assert_eq!(overview.attempts, 0);

        let course: AdminCourse = serde_json::from_str(
            r#"{"id":"x","title":"C","slug":"c","programming_language":"Python","level":"Beginner"}"#,
        )
        .unwrap();
        assert!(!course.is_published);
        assert!(course.price_inr.is_none());

        let row: ContentRow = serde_json::from_str(
            r#"{"module_id":"m1","module_title":"M","module_description":"","module_sort_order":1}"#,
        )
        .unwrap();
        assert!(row.lesson_id.is_none());

        let entry: CompetitionEntry = serde_json::from_str(
            r#"{"student_id":"s1","full_name":"A","email":"a@b.c","registration_status":"registered","registered_at":"2026-12-20T10:00:00+05:30"}"#,
        )
        .unwrap();
        assert!(entry.score.is_none());
        assert!(entry.points_awarded.is_none());
    }

    #[test]
    fn fmt_ist_short_is_compact_and_falls_back() {
        assert_eq!(fmt_ist_short("2026-12-19T10:40:00+00:00"), "19 Dec, 16:10");
        assert_eq!(fmt_ist_short("garbage"), "garbage");
    }

    #[test]
    fn local_ist_input_round_trips_form_values() {
        assert_eq!(
            local_ist_input("2026-12-20T10:00:00+05:30"),
            "2026-12-20T10:00"
        );
        assert_eq!(local_ist_input("2026-12-20T04:30:00Z"), "2026-12-20T10:00");
        assert_eq!(local_ist_input("garbage"), "garbage");
    }

    #[test]
    fn fmt_ist_formats_and_falls_back() {
        assert_eq!(
            fmt_ist("2026-12-20T10:00:00+05:30"),
            "20 Dec 2026, 10:00 IST"
        );
        assert_eq!(fmt_ist("2026-12-20T04:30:00Z"), "20 Dec 2026, 10:00 IST");
        assert_eq!(fmt_ist("garbage"), "garbage");
    }
}
