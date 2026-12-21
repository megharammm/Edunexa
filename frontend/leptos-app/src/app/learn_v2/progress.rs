//! V2 progress: its own storage namespace plus a one-way, idempotent
//! import from the legacy guided record.
//!
//! Progress is keyed by stable activity ids (lesson slug + authored scene id
//! or curriculum step id), never by a scene's array position. Old records
//! saved with `s<index>` keys and numeric `done` entries are migrated in
//! memory on load and written back in the stable form; nothing is lost.
//!
//! Legacy rows and localStorage entries are only ever read here - never
//! rewritten or removed - so reverting the branch restores the old
//! experience exactly, and old answers/drafts stay recoverable.

// Hydrate-only callers use these in the browser build; unit tests use them
// in every build.
#![cfg_attr(not(any(test, feature = "hydrate")), allow(dead_code))]

use std::collections::{BTreeMap, BTreeSet};

pub const V2_STORAGE_VERSION: u32 = 1;
pub const V2_STORAGE_PREFIX: &str = "edunexa:python-v2";
const MAX_DRAFT_CHARS: usize = 20_000;

#[derive(Clone, Debug, Default, PartialEq, serde::Serialize, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct V2Progress {
    pub version: u32,
    /// Scene the student is on (the current position in this lesson layout).
    pub scene: usize,
    /// Stable activity id of the current scene. Keeps the student's place
    /// if scenes are later reordered or inserted.
    #[serde(default)]
    pub scene_id: Option<String>,
    /// Stable activity ids whose gate (interaction or quiz) was satisfied.
    #[serde(default)]
    pub done: Vec<String>,
    /// Stable code activity ids the student has tried with Run or Check.
    /// Older records omit this field and remain readable.
    #[serde(default)]
    pub code_attempts: Vec<String>,
    /// Chosen option value per stable activity id.
    #[serde(default)]
    pub quiz: BTreeMap<String, String>,
    /// Whether the chosen quiz option was correct, per stable activity id.
    #[serde(default)]
    pub quiz_ok: BTreeMap<String, bool>,
    /// Draft source code per stable activity id, restored on refresh.
    #[serde(default)]
    pub drafts: BTreeMap<String, String>,
    /// Layout generation for one-time legacy index migrations. 0 is a record
    /// written before the coding scenes existed (or before stable ids).
    #[serde(default)]
    pub layout: u32,
    /// True once the completion POST succeeded (or the server said so).
    #[serde(default)]
    pub completed: bool,
    /// Set when this record was imported from the legacy guided state.
    #[serde(default)]
    pub migrated_from: String,
    /// Legacy answers/drafts kept verbatim for recovery. Never rendered in
    /// the normal learning flow.
    #[serde(default)]
    pub legacy_archive: Option<serde_json::Value>,
}

impl V2Progress {
    pub fn new() -> Self {
        Self {
            version: V2_STORAGE_VERSION,
            ..Self::default()
        }
    }

    pub fn is_done(&self, activity_id: &str) -> bool {
        self.done.iter().any(|id| id == activity_id)
    }

    pub fn mark_done(&mut self, activity_id: impl Into<String>) {
        let activity_id = activity_id.into();
        if !self.is_done(&activity_id) {
            self.done.push(activity_id);
        }
    }

    /// Rejects records from another storage version and drops keys that do
    /// not belong to the current lesson activities so a shorter lesson can
    /// never panic the player.
    pub fn sanitize(mut self, activities: &[String]) -> Option<Self> {
        if self.version == 0 {
            self.version = V2_STORAGE_VERSION;
        }
        if self.version != V2_STORAGE_VERSION || activities.is_empty() {
            return None;
        }
        let known: BTreeSet<&str> = activities.iter().map(String::as_str).collect();
        let scene_id = self
            .scene_id
            .as_deref()
            .filter(|id| known.contains(id))
            .map(str::to_string);
        let scene = match scene_id.as_deref() {
            Some(id) => activities
                .iter()
                .position(|activity| activity == id)
                .unwrap_or(0),
            None => self.scene.min(activities.len() - 1),
        };
        self.scene = scene;
        self.scene_id = Some(activities[scene].clone());
        let mut done: Vec<String> = self
            .done
            .into_iter()
            .filter(|id| known.contains(id.as_str()))
            .collect();
        done.sort();
        done.dedup();
        self.done = done;
        let mut code_attempts: Vec<String> = self
            .code_attempts
            .into_iter()
            .filter(|id| known.contains(id.as_str()))
            .collect();
        code_attempts.sort();
        code_attempts.dedup();
        self.code_attempts = code_attempts;
        self.quiz.retain(|key, _| known.contains(key.as_str()));
        self.quiz_ok.retain(|key, _| known.contains(key.as_str()));
        self.drafts.retain(|key, draft| {
            known.contains(key.as_str()) && draft.chars().count() <= MAX_DRAFT_CHARS
        });
        Some(self)
    }
}

/// Legacy parsed shape: accepts `done` as numbers (old index records) or
/// strings (stable ids) and migrates map keys from "s<index>" to stable ids.
#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
struct RawV2Progress {
    #[serde(default)]
    version: u32,
    #[serde(default)]
    scene: usize,
    #[serde(default)]
    scene_id: Option<String>,
    #[serde(default)]
    done: Vec<serde_json::Value>,
    #[serde(default)]
    code_attempts: Vec<String>,
    #[serde(default)]
    quiz: BTreeMap<String, String>,
    #[serde(default)]
    quiz_ok: BTreeMap<String, bool>,
    #[serde(default)]
    drafts: BTreeMap<String, String>,
    #[serde(default)]
    layout: u32,
    #[serde(default)]
    completed: bool,
    #[serde(default)]
    migrated_from: String,
    #[serde(default)]
    legacy_archive: Option<serde_json::Value>,
}

/// Parses an index in a legacy "s<index>" key.
pub fn legacy_scene_index(key: &str) -> Option<usize> {
    let digits = key.strip_prefix('s')?;
    if digits.is_empty() || !digits.chars().all(|c| c.is_ascii_digit()) {
        return None;
    }
    digits.parse().ok()
}

fn activity_alias_target<'a>(aliases: &'a [(String, String)], key: &str) -> Option<&'a str> {
    aliases
        .iter()
        .find(|(legacy, _)| legacy == key)
        .map(|(_, current)| current.as_str())
}

fn migrate_key_map<T>(
    raw: BTreeMap<String, T>,
    activities: &[String],
    shift_offset: usize,
    aliases: &[(String, String)],
) -> BTreeMap<String, T> {
    let known: BTreeSet<&str> = activities.iter().map(String::as_str).collect();
    let mut migrated = BTreeMap::new();
    let mut legacy = Vec::new();
    for (key, value) in raw {
        if let Some(index) = legacy_scene_index(&key) {
            if let Some(mapped) = activities.get(index.saturating_add(shift_offset)) {
                legacy.push((mapped.clone(), value));
            }
        } else if known.contains(key.as_str()) {
            migrated.insert(key, value);
        } else if let Some(target) = activity_alias_target(aliases, &key) {
            if known.contains(target) {
                legacy.push((target.to_string(), value));
            }
        }
    }
    // Stable ids saved by the current format always win over a legacy alias
    // for the same activity, so a newer draft or answer is never overwritten.
    for (key, value) in legacy {
        migrated.entry(key).or_insert(value);
    }
    migrated
}

/// Parses a saved V2 record against the lesson's stable activity list.
///
/// Compatibility rules:
/// - Old numeric `done` entries and `s<index>` map keys migrate to the
///   stable activity id at that position (after the one-time Lesson 1 layout
///   shift when `shift_legacy_layout` is true and `layout < 1`).
/// - Stable ids already in the record are kept, so re-parsing a migrated
///   record is idempotent and never shifts twice.
/// - Unknown or out-of-range entries are dropped, never allowed to panic.
pub fn parse_v2_progress(
    raw: &str,
    activities: &[String],
    shift_legacy_layout: bool,
) -> Option<V2Progress> {
    parse_v2_progress_with_aliases(raw, activities, shift_legacy_layout, &[])
}

/// Like [`parse_v2_progress`], but also maps legacy activity ids (for
/// example an embedded code scene's old scene id) onto their current stable
/// ids. New-format entries take precedence over aliased legacy entries.
pub fn parse_v2_progress_with_aliases(
    raw: &str,
    activities: &[String],
    shift_legacy_layout: bool,
    aliases: &[(String, String)],
) -> Option<V2Progress> {
    if activities.is_empty() {
        return None;
    }
    let mut parsed: RawV2Progress = serde_json::from_str(raw).ok()?;
    if parsed.version == 0 {
        parsed.version = V2_STORAGE_VERSION;
    }
    if parsed.version != V2_STORAGE_VERSION {
        return None;
    }

    let shift = shift_legacy_layout && parsed.layout < 1;
    let shift_offset = usize::from(shift);
    let output_layout = if shift { 1 } else { parsed.layout };

    let known: BTreeSet<&str> = activities.iter().map(String::as_str).collect();
    let mut done: Vec<String> = Vec::new();
    for value in parsed.done {
        let mapped = match value {
            serde_json::Value::Number(number) => number
                .as_u64()
                .and_then(|index| usize::try_from(index).ok())
                .map(|index| index.saturating_add(shift_offset))
                .and_then(|index| activities.get(index))
                .cloned(),
            serde_json::Value::String(id) => {
                if let Some(index) = legacy_scene_index(&id) {
                    activities
                        .get(index.saturating_add(shift_offset))
                        .cloned()
                } else if known.contains(id.as_str()) {
                    Some(id)
                } else {
                    activity_alias_target(aliases, &id)
                        .filter(|target| known.contains(target))
                        .map(str::to_string)
                }
            }
            _ => None,
        };
        if let Some(id) = mapped {
            if !done.contains(&id) {
                done.push(id);
            }
        }
    }
    done.sort();

    let mut code_attempts: Vec<String> = parsed
        .code_attempts
        .into_iter()
        .filter_map(|id| {
            if known.contains(id.as_str()) {
                Some(id)
            } else {
                activity_alias_target(aliases, &id)
                    .filter(|target| known.contains(target))
                    .map(str::to_string)
            }
        })
        .collect();
    code_attempts.sort();
    code_attempts.dedup();

    let saved_scene_id = parsed.scene_id.as_deref().and_then(|id| {
        if known.contains(id) {
            Some(id.to_string())
        } else {
            activity_alias_target(aliases, id)
                .filter(|target| known.contains(target))
                .map(str::to_string)
        }
    });
    let (scene, scene_id) = match saved_scene_id {
        Some(id) => {
            let position = activities
                .iter()
                .position(|activity| activity == &id)
                .unwrap_or(0);
            (position, id)
        }
        None => {
            let position = parsed
                .scene
                .saturating_add(shift_offset)
                .min(activities.len() - 1);
            (position, activities[position].clone())
        }
    };

    let quiz = migrate_key_map(parsed.quiz, activities, shift_offset, aliases);
    let quiz_ok = migrate_key_map(parsed.quiz_ok, activities, shift_offset, aliases);
    let mut drafts = migrate_key_map(parsed.drafts, activities, shift_offset, aliases);
    drafts.retain(|_, draft| draft.chars().count() <= MAX_DRAFT_CHARS);

    Some(V2Progress {
        version: V2_STORAGE_VERSION,
        scene,
        scene_id: Some(scene_id),
        done,
        code_attempts,
        quiz,
        quiz_ok,
        drafts,
        layout: output_layout,
        completed: parsed.completed,
        migrated_from: parsed.migrated_from,
        legacy_archive: parsed.legacy_archive,
    })
}

/// Student-scoped storage key. Returns `None` without a student: V2 never
/// falls back to an empty student id.
pub fn v2_storage_key(student_id: Option<&str>, lesson_id: &str) -> Option<String> {
    let student = student_id?.trim();
    if student.is_empty() || lesson_id.trim().is_empty() {
        return None;
    }
    Some(format!(
        "{V2_STORAGE_PREFIX}:v{V2_STORAGE_VERSION}:{student}:{lesson_id}"
    ))
}

pub fn v2_progress_to_json(progress: &V2Progress) -> Option<String> {
    serde_json::to_string(progress).ok()
}

pub fn v2_progress_to_value(progress: &V2Progress) -> Option<serde_json::Value> {
    serde_json::to_value(progress).ok()
}

/// Imports a legacy guided record into a V2 record.
///
/// The position is mapped proportionally from the legacy active step to the
/// V2 activity list; quiz answers are not guessed (they stay in the archive).
/// The full legacy JSON is kept in `legacy_archive`. Idempotent by
/// construction: callers only run it when no V2 record exists.
pub fn migrate_legacy_progress(
    raw_legacy: &str,
    legacy_step_ids: &[&str],
    activities: &[String],
    server_completed: bool,
) -> Option<V2Progress> {
    let legacy: serde_json::Value = serde_json::from_str(raw_legacy).ok()?;
    if !legacy.is_object() || activities.is_empty() {
        return None;
    }
    let active = legacy
        .get("activeStepId")
        .and_then(|value| value.as_str())
        .unwrap_or("");
    let step_index = legacy_step_ids
        .iter()
        .position(|id| *id == active)
        .unwrap_or_else(|| {
            legacy
                .get("completedStepIds")
                .and_then(|value| value.as_array())
                .map(|items| items.len())
                .unwrap_or(0)
        });
    let scene = if legacy_step_ids.is_empty() {
        0
    } else {
        (step_index * activities.len() / legacy_step_ids.len()).min(activities.len() - 1)
    };
    let done = if server_completed {
        activities.to_vec()
    } else {
        activities[..scene].to_vec()
    };
    Some(V2Progress {
        version: V2_STORAGE_VERSION,
        scene,
        scene_id: Some(activities[scene].clone()),
        done,
        completed: server_completed,
        layout: 1,
        migrated_from: "guided-v1".to_string(),
        legacy_archive: Some(legacy),
        ..V2Progress::new()
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn activities(prefix: &str, count: usize) -> Vec<String> {
        (0..count)
            .map(|index| format!("{prefix}:scene:s{index}"))
            .collect()
    }

    #[test]
    fn storage_key_requires_a_real_student() {
        assert_eq!(v2_storage_key(None, "lesson"), None);
        assert_eq!(v2_storage_key(Some("   "), "lesson"), None);
        assert_eq!(v2_storage_key(Some("student-1"), ""), None);
        let key = v2_storage_key(Some("student-1"), "lesson").expect("key");
        assert!(key.contains("student-1"));
        assert!(key.contains("python-v2"));
    }

    #[test]
    fn parse_clamps_legacy_indexes_and_rejects_other_versions() {
        let list = activities("lesson", 4);
        let raw = r#"{"version":1,"scene":99,"done":[0,5,2],"quiz":{},"quizOk":{}}"#;
        let parsed = parse_v2_progress(raw, &list, false).expect("parsed");
        assert_eq!(parsed.scene, 3);
        assert_eq!(parsed.scene_id.as_deref(), Some(list[3].as_str()));
        assert_eq!(parsed.done, vec![list[0].clone(), list[2].clone()]);

        let wrong_version = r#"{"version":9,"scene":0}"#;
        assert_eq!(parse_v2_progress(wrong_version, &list, false), None);
        assert_eq!(parse_v2_progress("not json", &list, false), None);
    }

    #[test]
    fn migration_keeps_the_legacy_archive_and_maps_position() {
        let list = activities("lesson", 4);
        let legacy = r#"{"version":1,"activeStepId":"c","activeSlideKey":"","completedStepIds":["a","b"],"answers":{"s1":"x"},"drafts":{"s2":"print(1)"}}"#;
        let migrated =
            migrate_legacy_progress(legacy, &["a", "b", "c", "d"], &list, false).expect("migrated");
        assert_eq!(migrated.migrated_from, "guided-v1");
        assert_eq!(migrated.scene, 2);
        assert_eq!(migrated.scene_id.as_deref(), Some(list[2].as_str()));
        assert_eq!(migrated.done, list[..2].to_vec());
        assert!(!migrated.completed);
        assert!(migrated.legacy_archive.is_some());
        let archive = migrated.legacy_archive.unwrap();
        assert_eq!(
            archive
                .get("drafts")
                .and_then(|d| d.get("s2"))
                .and_then(|v| v.as_str()),
            Some("print(1)")
        );
    }

    #[test]
    fn migration_marks_everything_done_when_lesson_was_completed() {
        let list = activities("lesson", 4);
        let legacy = r#"{"version":1,"activeStepId":"a","completedStepIds":[]}"#;
        let migrated =
            migrate_legacy_progress(legacy, &["a", "b"], &list, true).expect("migrated");
        assert!(migrated.completed);
        assert_eq!(migrated.done, list);
    }

    #[test]
    fn old_index_records_migrate_to_stable_activity_ids_once() {
        let list = activities("lesson", 4);
        let old = r#"{"version":1,"scene":3,"done":[0,1,2,3],"quiz":{"s3":"plan"},"quizOk":{"s3":true},"drafts":{"s3":"print(1)"},"completed":false,"migratedFrom":"","legacyArchive":null}"#;
        let parsed = parse_v2_progress(old, &list, false).expect("old record must parse");
        assert_eq!(parsed.scene, 3);
        assert_eq!(parsed.done, list);
        assert_eq!(parsed.quiz.get(&list[3]).map(String::as_str), Some("plan"));
        assert_eq!(parsed.quiz_ok.get(&list[3]), Some(&true));
        assert_eq!(
            parsed.drafts.get(&list[3]).map(String::as_str),
            Some("print(1)")
        );
        assert_eq!(parsed.layout, 0);

        // Saving and re-parsing the stable record is idempotent.
        let json = v2_progress_to_json(&parsed).expect("json");
        let reparsed = parse_v2_progress(&json, &list, false).expect("reparsed");
        assert_eq!(reparsed, parsed);
    }

    #[test]
    fn lesson_one_layout_shift_migrates_old_indexes_without_double_shifting() {
        let list = activities("lesson-one", 5);
        let old = r#"{"version":1,"scene":0,"done":[0],"quiz":{"s0":"answer"},"quizOk":{"s0":true},"drafts":{"s0":"print(1)"},"layout":0}"#;
        let shifted = parse_v2_progress(old, &list, true).expect("shifted");
        assert_eq!(shifted.scene, 1);
        assert_eq!(shifted.scene_id.as_deref(), Some(list[1].as_str()));
        assert_eq!(shifted.done, vec![list[1].clone()]);
        assert_eq!(shifted.quiz.get(&list[1]).map(String::as_str), Some("answer"));
        assert_eq!(shifted.quiz_ok.get(&list[1]), Some(&true));
        assert_eq!(shifted.drafts.get(&list[1]).map(String::as_str), Some("print(1)"));
        assert_eq!(shifted.layout, 1);

        let json = v2_progress_to_json(&shifted).expect("json");
        let again = parse_v2_progress(&json, &list, true).expect("again");
        assert_eq!(again, shifted);
    }

    #[test]
    fn stable_ids_survive_reordering_scenes() {
        let original = activities("lesson", 4);
        let old = r#"{"version":1,"scene":1,"done":[1],"quiz":{"s1":"a"},"quizOk":{"s1":true},"drafts":{"s1":"print(1)"},"layout":1}"#;
        let saved = parse_v2_progress(old, &original, false).expect("saved");
        let json = v2_progress_to_json(&saved).expect("json");

        let mut reordered = original.clone();
        reordered.reverse();
        let restored = parse_v2_progress(&json, &reordered, false).expect("restored");
        let moved = &original[1];
        assert_eq!(restored.scene_id.as_deref(), Some(moved.as_str()));
        assert_eq!(restored.scene, reordered.iter().position(|id| id == moved).unwrap());
        assert_eq!(restored.done, vec![moved.clone()]);
        assert_eq!(restored.quiz.get(moved).map(String::as_str), Some("a"));
        assert_eq!(restored.drafts.get(moved).map(String::as_str), Some("print(1)"));
    }

    #[test]
    fn drafts_are_kept_only_for_current_activities() {
        let mut record = V2Progress::new();
        record.drafts.insert("lesson:scene:s1".to_string(), "print(1)".to_string());
        record.drafts.insert("lesson:scene:gone".to_string(), "print(9)".to_string());
        record.drafts.insert("lesson:scene:s2".to_string(), "x".repeat(MAX_DRAFT_CHARS + 1));
        let list = activities("lesson", 3);
        let sanitized = record.sanitize(&list).expect("sanitized");
        assert!(sanitized.drafts.contains_key("lesson:scene:s1"));
        assert!(!sanitized.drafts.contains_key("lesson:scene:gone"));
        assert!(!sanitized.drafts.contains_key("lesson:scene:s2"));
    }

    #[test]
    fn code_attempts_round_trip_by_stable_id_and_old_records_still_load() {
        let list = vec![
            "lesson:scene:reading".to_string(),
            "lesson:step:guided-code".to_string(),
            "lesson:step:debug-code".to_string(),
        ];
        let raw = r#"{"version":1,"scene":2,"sceneId":"lesson:step:debug-code","done":["lesson:step:guided-code"],"codeAttempts":["lesson:step:debug-code","lesson:step:guided-code","lesson:step:debug-code","lesson:step:removed"],"drafts":{"lesson:step:debug-code":"print(\"saved draft\")"}}"#;
        let parsed = parse_v2_progress(raw, &list, false).expect("record with attempts");
        assert_eq!(
            parsed.code_attempts,
            vec![
                "lesson:step:debug-code".to_string(),
                "lesson:step:guided-code".to_string(),
            ]
        );
        assert_eq!(parsed.done, vec!["lesson:step:guided-code".to_string()]);
        assert_eq!(
            parsed
                .drafts
                .get("lesson:step:debug-code")
                .map(String::as_str),
            Some("print(\"saved draft\")")
        );
        let saved = v2_progress_to_json(&parsed).expect("serialized progress");
        assert_eq!(parse_v2_progress(&saved, &list, false), Some(parsed));

        let old = r#"{"version":1,"scene":1,"done":[1],"drafts":{"s1":"print(1)"}}"#;
        let parsed_old = parse_v2_progress(old, &list, false).expect("legacy record");
        assert!(parsed_old.code_attempts.is_empty());
        assert_eq!(parsed_old.done, vec![list[1].clone()]);
        assert_eq!(
            parsed_old.drafts.get(&list[1]).map(String::as_str),
            Some("print(1)")
        );
    }

    #[test]
    fn legacy_scene_aliases_restore_progress_and_newer_entries_win() {
        let list = vec![
            "lesson:step:guided".to_string(),
            "lesson:scene:reading".to_string(),
        ];
        let aliases = vec![(
            "lesson:scene:guided-code".to_string(),
            "lesson:step:guided".to_string(),
        )];
        let old = r#"{"version":1,"scene":0,"sceneId":"lesson:scene:guided-code","done":["lesson:scene:guided-code"],"codeAttempts":["lesson:scene:guided-code"],"drafts":{"lesson:scene:guided-code":"old draft"},"quiz":{"lesson:scene:guided-code":"old answer"}}"#;
        let parsed =
            parse_v2_progress_with_aliases(old, &list, false, &aliases).expect("aliased record");
        assert_eq!(parsed.scene_id.as_deref(), Some("lesson:step:guided"));
        assert_eq!(parsed.done, vec!["lesson:step:guided".to_string()]);
        assert_eq!(
            parsed.code_attempts,
            vec!["lesson:step:guided".to_string()]
        );
        assert_eq!(
            parsed.drafts.get("lesson:step:guided").map(String::as_str),
            Some("old draft")
        );
        assert_eq!(
            parsed.quiz.get("lesson:step:guided").map(String::as_str),
            Some("old answer")
        );

        // Without the alias the old scene key is unknown and dropped; the
        // alias is what makes the migration possible.
        let plain = parse_v2_progress(old, &list, false).expect("plain record");
        assert!(plain.done.is_empty());
        assert!(plain.drafts.is_empty());

        // A record written by the current format and an older one for the
        // same activity: the newer stable-id entries must win.
        let both = r#"{"version":1,"scene":1,"sceneId":"lesson:step:guided","done":["lesson:scene:guided-code","lesson:step:guided"],"codeAttempts":["lesson:scene:guided-code","lesson:step:guided"],"drafts":{"lesson:scene:guided-code":"old draft","lesson:step:guided":"new draft"},"quiz":{"lesson:scene:guided-code":"old answer","lesson:step:guided":"new answer"}}"#;
        let parsed =
            parse_v2_progress_with_aliases(both, &list, false, &aliases).expect("mixed record");
        assert_eq!(parsed.done, vec!["lesson:step:guided".to_string()]);
        assert_eq!(
            parsed.code_attempts,
            vec!["lesson:step:guided".to_string()]
        );
        assert_eq!(
            parsed.drafts.get("lesson:step:guided").map(String::as_str),
            Some("new draft")
        );
        assert_eq!(
            parsed.quiz.get("lesson:step:guided").map(String::as_str),
            Some("new answer")
        );
    }

    #[test]
    fn a_record_with_stable_ids_is_not_treated_as_an_index_record() {
        let list = activities("lesson", 2);
        // Even if layout is still 0, a record carrying stable ids keeps them.
        let stable = r#"{"version":1,"scene":0,"sceneId":"lesson:scene:s1","done":["lesson:scene:s1"],"layout":0}"#;
        let parsed = parse_v2_progress(stable, &list, true).expect("parsed");
        assert_eq!(parsed.scene, 1);
        assert_eq!(parsed.scene_id.as_deref(), Some("lesson:scene:s1"));
        assert_eq!(parsed.done, vec!["lesson:scene:s1".to_string()]);
    }
}
