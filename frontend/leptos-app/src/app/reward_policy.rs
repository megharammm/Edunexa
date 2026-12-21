//! Reward policy foundation for Phase 2A.
//!
//! The policy categories stay deliberately separate:
//! - **Global XP** is the sum of ledger `xp_awarded` across all courses.
//! - **Course XP** is the same sum filtered by `course_id`.
//! - **Competition points** are the existing `competition_attempts.points_awarded`
//!   and are never added to learning XP.
//! - **Daily activity** will be a future read model over ledger timestamps; no
//!   streak or daily-goal threshold is defined here.
//! - **Achievements/badges** are future; no thresholds or awards are invented.
//!
//! Only server-verified events are represented by [`ServerVerifiedEvent`].
//! Client scene state, quiz clicks, visual completion flags, localStorage,
//! `learning_state` saves and client-side FirstRun comparisons have no event
//! variant and therefore cannot reach the ledger.
//!
//! The only implemented persistence path is the PostgreSQL AFTER INSERT trigger
//! on `lesson_progress` (first-time lesson completion). Guided/debug checks and
//! project validation are verified in Rust, but this server has no server-only
//! database write credential in Phase 2A. Their route is purposefully deferred
//! instead of adding an authenticated RPC that would trust client claims.

#![allow(dead_code)]

/// The five policy categories that must never be conflated.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum RewardCategory {
    GlobalXp,
    CourseXp,
    CompetitionPoints,
    DailyActivity,
    AchievementsBadges,
}

impl RewardCategory {
    pub const ALL: [RewardCategory; 5] = [
        RewardCategory::GlobalXp,
        RewardCategory::CourseXp,
        RewardCategory::CompetitionPoints,
        RewardCategory::DailyActivity,
        RewardCategory::AchievementsBadges,
    ];

    pub fn key(self) -> &'static str {
        match self {
            RewardCategory::GlobalXp => "global_xp",
            RewardCategory::CourseXp => "course_xp",
            RewardCategory::CompetitionPoints => "competition_points",
            RewardCategory::DailyActivity => "daily_activity",
            RewardCategory::AchievementsBadges => "achievements_badges",
        }
    }
}

/// Provisional first-time lesson-completion XP. Mirrored by the migration's
/// `learning_reward_policy` seed, which is flagged `is_provisional = true`.
/// This is not a finalized level, streak or badge curve.
pub const PROVISIONAL_LESSON_COMPLETION_XP: u32 = 10;

pub const LESSON_COMPLETED_EVENT: &str = "lesson_completed";
pub const GUIDED_CHECK_PASSED_EVENT: &str = "guided_check_passed";
pub const PROJECT_VALIDATED_EVENT: &str = "project_validated";

/// A candidate event that was verified by the server/database rather than
/// accepted from browser state. Failed checks stay in the enum so callers can
/// explicitly classify them as ineligible instead of treating every event as
/// an award.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ServerVerifiedEvent {
    /// First-time completion of a lesson, recorded by inserting the canonical
    /// `lesson_progress` row. The database trigger derives student, course,
    /// policy XP and idempotency key.
    FirstTimeLessonCompletion,
    /// Rust server validation of a guided code step.
    GuidedCodeCheck { passed: bool },
    /// Rust server validation of a guided debug step.
    GuidedDebugCheck { passed: bool },
    /// Rust server validation of project checkpoints / completion.
    ProjectValidation { passed: bool },
}

/// Where a verified event is allowed to go in Phase 2A.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum AwardRoute {
    /// Persisted atomically by the `lesson_progress` AFTER INSERT trigger.
    LessonCompletionTrigger,
    /// Passed validation, but no server-only database write path exists yet.
    /// Do not substitute a client-callable/authenticated write.
    DeferredNoSecureServerWritePath,
    /// Validation failed or the event is not eligible; never awards.
    NotEligible,
}

/// Classifies a server-verified event without accepting any client-provided
/// XP amount, reward type or student id.
pub fn award_route(event: ServerVerifiedEvent) -> AwardRoute {
    match event {
        ServerVerifiedEvent::FirstTimeLessonCompletion => AwardRoute::LessonCompletionTrigger,
        ServerVerifiedEvent::GuidedCodeCheck { passed }
        | ServerVerifiedEvent::GuidedDebugCheck { passed }
        | ServerVerifiedEvent::ProjectValidation { passed } => {
            if passed {
                AwardRoute::DeferredNoSecureServerWritePath
            } else {
                AwardRoute::NotEligible
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const LEDGER_MIGRATION: &str =
        include_str!("../../../../supabase/migrations/20261218130000_learning_reward_ledger.sql");

    #[test]
    fn policy_categories_remain_separate() {
        let keys: std::collections::BTreeSet<&str> =
            RewardCategory::ALL.iter().map(|category| category.key()).collect();
        assert_eq!(keys.len(), RewardCategory::ALL.len());
        assert!(keys.contains("competition_points"));
        assert!(keys.contains("daily_activity"));
        assert!(keys.contains("achievements_badges"));
    }

    #[test]
    fn only_passing_server_checks_are_candidates() {
        assert_eq!(
            award_route(ServerVerifiedEvent::FirstTimeLessonCompletion),
            AwardRoute::LessonCompletionTrigger
        );
        for event in [
            ServerVerifiedEvent::GuidedCodeCheck { passed: true },
            ServerVerifiedEvent::GuidedDebugCheck { passed: true },
            ServerVerifiedEvent::ProjectValidation { passed: true },
        ] {
            assert_eq!(
                award_route(event),
                AwardRoute::DeferredNoSecureServerWritePath
            );
        }
        for event in [
            ServerVerifiedEvent::GuidedCodeCheck { passed: false },
            ServerVerifiedEvent::GuidedDebugCheck { passed: false },
            ServerVerifiedEvent::ProjectValidation { passed: false },
        ] {
            assert_eq!(award_route(event), AwardRoute::NotEligible);
        }
    }

    #[test]
    fn provisional_lesson_policy_matches_migration_seed() {
        assert_eq!(PROVISIONAL_LESSON_COMPLETION_XP, 10);
        let normalized = LEDGER_MIGRATION
            .split_whitespace()
            .collect::<Vec<_>>()
            .join(" ");
        assert!(
            normalized.contains("'lesson_completed', 'lesson', 'learning_xp', 10, true,"),
            "migration seed must keep the provisional policy explicit"
        );
        assert!(normalized.contains("after insert on public.lesson_progress"));
        assert!(normalized.contains("on conflict (student_id, idempotency_key) do nothing"));
        assert_eq!(LESSON_COMPLETED_EVENT, "lesson_completed");
        assert_eq!(GUIDED_CHECK_PASSED_EVENT, "guided_check_passed");
        assert_eq!(PROJECT_VALIDATED_EVENT, "project_validated");
    }

    #[test]
    fn ledger_access_is_read_only_for_students() {
        let normalized = LEDGER_MIGRATION
            .split_whitespace()
            .collect::<Vec<_>>()
            .join(" ");
        assert!(normalized.contains(
            "revoke all on public.learning_reward_events from public, anon, authenticated, service_role;"
        ));
        assert!(normalized.contains(
            "and (metadata - array['award_policy', 'provisional', 'verified_by']) = '{}'::jsonb"
        ));
        assert!(!normalized.contains("'guided_check_passed', 'guided_step', 'learning_xp'"));
        assert!(normalized.contains(
            "grant select on public.learning_reward_events to authenticated;"
        ));
        assert!(normalized.contains(
            "no insert/update/delete policy"
        ) || normalized.contains("Students view their learning reward events"));
        assert!(!normalized.contains("grant insert on public.learning_reward_events to authenticated"));
        assert!(!normalized.contains("grant update on public.learning_reward_events"));
        assert!(!normalized.contains("grant delete on public.learning_reward_events"));
    }
}
