//! Pure derivation of competition achievements (Phase 3A, competitions).
//!
//! Achievements are derived at read time from the student's existing
//! `competition_attempts` rows. Nothing is persisted, there are no RPCs or
//! migrations, and this module never reads a clock, the network or a
//! database: callers pass attempt snapshots in and summaries come out.
//!
//! Rules (Phase 3 feasibility report):
//! - **First Steps**: at least one completed attempt.
//! - **Consistent Competitor**: attempts in at least five distinct
//!   competitions (duplicate attempts in one competition count once).
//! - **Perfect Score**: `correct_answers == total_questions` with
//!   `total_questions > 0` on a single attempt.
//! - **Champion** (Phase 3B): finishing rank 1 in a completed competition.
//! - **Top Performer** (Phase 3B): finishing rank 2-3 in a completed
//!   competition. Champion and Top Performer never both apply to one
//!   finish. Ranks come from the get_my_competition_ranks RPC (raw-score
//!   RANK() over attempts, completed competitions only); they carry no
//!   earned date in v1, so none is invented.
//!
//! Earned dates are the real `submitted_at` of the attempt that earned the
//! achievement: the first submission, the submission that introduced the
//! fifth distinct competition (chronologically), and the earliest
//! perfect-score submission respectively.
//!
//! Timestamps: `submitted_at` arrives as a plain string (the current
//! `AttemptRow` type has no `Option`, so a missing value is an empty
//! string). An empty or unparseable timestamp still proves the attempt
//! happened, so it counts toward earning, but no date is invented for it:
//! `earned_at` stays `None`. For ordering only, attempts without a valid
//! timestamp sort after every validly timestamped attempt; ties break by
//! competition id, then input order, so derivation is deterministic.
//!
//! Attempts with an empty (or whitespace-only) competition id are malformed
//! snapshots and are ignored entirely: they cannot be attributed to any
//! competition, so they must not inflate distinct counts or earn awards.

use std::collections::HashSet;

/// Distinct competitions required for **Consistent Competitor**.
pub const CONSISTENT_COMPETITOR_TARGET: i64 = 5;

/// One existing `competition_attempts` row, reduced to the fields the
/// derivation needs. `submitted_at` is the raw stored string.
#[derive(Clone, Debug, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
pub struct AttemptSnapshot {
    pub competition_id: String,
    pub correct_answers: i64,
    pub total_questions: i64,
    pub submitted_at: String,
}

impl AttemptSnapshot {
    pub fn new(
        competition_id: impl Into<String>,
        correct_answers: i64,
        total_questions: i64,
        submitted_at: impl Into<String>,
    ) -> Self {
        Self {
            competition_id: competition_id.into(),
            correct_answers,
            total_questions,
            submitted_at: submitted_at.into(),
        }
    }
}

/// One caller's finishing rank in one effectively completed competition,
/// as returned by the get_my_competition_ranks RPC (raw-score RANK()).
/// Phase 3B only; ranks are never derivable from the caller's own attempts.
#[derive(Clone, Debug, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
pub struct RankSnapshot {
    pub competition_id: String,
    pub rank: i64,
    pub total_attempts: i64,
}

impl RankSnapshot {
    pub fn new(competition_id: impl Into<String>, rank: i64, total_attempts: i64) -> Self {
        Self {
            competition_id: competition_id.into(),
            rank,
            total_attempts,
        }
    }
}

/// The Phase 3A achievements plus the Phase 3B rank achievements.
/// No others are invented. Champion and Top Performer are mutually
/// exclusive per competition by construction: rank 1 earns Champion,
/// ranks 2-3 earn Top Performer, never both for the same finish.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, serde::Serialize, serde::Deserialize)]
pub enum AchievementKind {
    FirstSteps,
    ConsistentCompetitor,
    PerfectScore,
    Champion,
    TopPerformer,
}

impl AchievementKind {
    pub const ALL: [AchievementKind; 5] = [
        AchievementKind::FirstSteps,
        AchievementKind::ConsistentCompetitor,
        AchievementKind::PerfectScore,
        AchievementKind::Champion,
        AchievementKind::TopPerformer,
    ];

    pub fn key(self) -> &'static str {
        match self {
            AchievementKind::FirstSteps => "first_steps",
            AchievementKind::ConsistentCompetitor => "consistent_competitor",
            AchievementKind::PerfectScore => "perfect_score",
            AchievementKind::Champion => "champion",
            AchievementKind::TopPerformer => "top_performer",
        }
    }

    pub fn title(self) -> &'static str {
        match self {
            AchievementKind::FirstSteps => "First Steps",
            AchievementKind::ConsistentCompetitor => "Consistent Competitor",
            AchievementKind::PerfectScore => "Perfect Score",
            AchievementKind::Champion => "Champion",
            AchievementKind::TopPerformer => "Top Performer",
        }
    }

    /// The requirement, in the words shown to students.
    pub fn description(self) -> &'static str {
        match self {
            AchievementKind::FirstSteps => "Complete at least one competition attempt.",
            AchievementKind::ConsistentCompetitor => {
                "Attempt at least five different competitions."
            }
            AchievementKind::PerfectScore => "Answer every question correctly in one competition.",
            AchievementKind::Champion => "Finish first in a completed competition.",
            AchievementKind::TopPerformer => "Finish second or third in a completed competition.",
        }
    }
}

/// The rank achievement a finishing rank earns, if any. Rank 1 is
/// Champion only; ranks 2-3 are Top Performer only.
pub fn rank_kind_for(rank: i64) -> Option<AchievementKind> {
    match rank {
        1 => Some(AchievementKind::Champion),
        2 | 3 => Some(AchievementKind::TopPerformer),
        _ => None,
    }
}

/// One achievement's truthful state: earned (with the real earning
/// timestamp and competition when known) or locked (with the real,
/// capped progress where a numeric progress exists at all).
#[derive(Clone, Debug, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
pub struct AchievementSummary {
    pub kind: AchievementKind,
    pub earned: bool,
    /// Raw `submitted_at` of the earning attempt. `None` while locked, or
    /// when the earning attempt's timestamp was missing/invalid (never
    /// fabricated).
    pub earned_at: Option<String>,
    /// Competition whose submission earned this achievement.
    pub earning_competition_id: Option<String>,
    /// Attempts made so far, capped at the target. `None` for Perfect
    /// Score, which has no meaningful numeric progress.
    pub progress_current: Option<i64>,
    pub progress_target: Option<i64>,
    /// Best qualifying finishing rank (Phase 3B rank achievements only).
    pub rank: Option<i64>,
}

impl AchievementSummary {
    fn locked(kind: AchievementKind, current: Option<i64>, target: Option<i64>) -> Self {
        Self {
            kind,
            earned: false,
            earned_at: None,
            earning_competition_id: None,
            progress_current: current,
            progress_target: target,
            rank: None,
        }
    }

    /// Earned by a finishing rank. Phase 3B carries no earned date in
    /// v1 (the ranks RPC returns none), so `earned_at` stays `None`
    /// and the UI shows the final rank instead of inventing a date.
    fn earned_rank(kind: AchievementKind, snapshot: &RankSnapshot) -> Self {
        Self {
            kind,
            earned: true,
            earned_at: None,
            earning_competition_id: Some(snapshot.competition_id.clone()),
            progress_current: None,
            progress_target: None,
            rank: Some(snapshot.rank),
        }
    }

    fn earned(
        kind: AchievementKind,
        attempt: &AttemptSnapshot,
        current: Option<i64>,
        target: Option<i64>,
    ) -> Self {
        Self {
            kind,
            earned: true,
            earned_at: valid_timestamp(&attempt.submitted_at).map(|_| attempt.submitted_at.clone()),
            earning_competition_id: Some(attempt.competition_id.clone()),
            progress_current: current,
            progress_target: target,
            rank: None,
        }
    }
}

/// The full derived state for one student.
#[derive(Clone, Debug, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
pub struct DerivedAchievements {
    /// One summary per achievement, in `AchievementKind::ALL` order.
    pub summaries: [AchievementSummary; 5],
    /// Attempts with a usable competition id that took part in derivation.
    pub total_attempts: usize,
    /// Distinct competitions attempted (uncapped).
    pub distinct_competitions: usize,
    /// Valid finishing-rank snapshots (Phase 3B), in input order.
    pub competition_ranks: Vec<RankSnapshot>,
}

impl DerivedAchievements {
    pub fn get(&self, kind: AchievementKind) -> &AchievementSummary {
        &self.summaries[match kind {
            AchievementKind::FirstSteps => 0,
            AchievementKind::ConsistentCompetitor => 1,
            AchievementKind::PerfectScore => 2,
            AchievementKind::Champion => 3,
            AchievementKind::TopPerformer => 4,
        }]
    }

    /// The caller's finishing rank in one competition, if the ranks RPC
    /// returned one for it.
    pub fn rank_for_competition(&self, competition_id: &str) -> Option<i64> {
        self.competition_ranks
            .iter()
            .find(|snapshot| snapshot.competition_id == competition_id)
            .map(|snapshot| snapshot.rank)
    }

    /// Achievements genuinely earned *by* this competition's submission
    /// (the attempt that earned them belongs to `competition_id`), as
    /// opposed to achievements earned elsewhere. Used for per-competition
    /// indicators on history cards and the detail panel.
    pub fn earned_by_competition(&self, competition_id: &str) -> Vec<AchievementSummary> {
        self.summaries
            .iter()
            .filter(|summary| {
                if !summary.earned {
                    return false;
                }
                match summary.kind {
                    // Rank achievements attach to every competition whose
                    // finish qualifies (ties included), not only the
                    // first/best one recorded in the summary. By
                    // construction a competition yields at most one of
                    // Champion / Top Performer.
                    AchievementKind::Champion | AchievementKind::TopPerformer => {
                        self.competition_ranks.iter().any(|snapshot| {
                            snapshot.competition_id == competition_id
                                && rank_kind_for(snapshot.rank) == Some(summary.kind)
                        })
                    }
                    _ => summary.earning_competition_id.as_deref() == Some(competition_id),
                }
            })
            .cloned()
            .collect()
    }
}

/// A single attempt is a perfect score only with a positive question
/// count that was answered entirely correctly. The `total > 0` guard
/// keeps a 0-of-0 attempt from qualifying.
pub fn is_perfect_score(correct_answers: i64, total_questions: i64) -> bool {
    total_questions > 0 && correct_answers == total_questions
}

/// Derives the Phase 3A achievements from existing attempt snapshots.
/// Rank achievements stay locked (no rank inputs).
/// Pure and deterministic: same input, same output, no clock or I/O.
pub fn derive_achievements(attempts: &[AttemptSnapshot]) -> DerivedAchievements {
    derive_achievements_with_ranks(attempts, &[])
}

/// Derives all achievements from attempt snapshots plus the caller's
/// own finishing ranks from the get_my_competition_ranks RPC.
/// Snapshots with an empty competition id or a rank below 1 are
/// malformed and ignored.
pub fn derive_achievements_with_ranks(
    attempts: &[AttemptSnapshot],
    ranks: &[RankSnapshot],
) -> DerivedAchievements {
    #[derive(Clone, Copy)]
    struct Indexed<'a> {
        attempt: &'a AttemptSnapshot,
        // (invalid_rank, epoch_seconds, fractional_nanos, input_index)
        sort_key: (u8, i64, u32, usize),
    }

    let mut ordered: Vec<Indexed<'_>> = attempts
        .iter()
        .enumerate()
        .filter(|(_, attempt)| !attempt.competition_id.trim().is_empty())
        .map(|(index, attempt)| {
            let sort_key = match parse_rfc3339_epoch(&attempt.submitted_at) {
                Some((seconds, nanos)) => (0u8, seconds, nanos, index),
                None => (1u8, 0, 0, index),
            };
            Indexed { attempt, sort_key }
        })
        .collect();
    ordered.sort_by(|a, b| {
        a.sort_key
            .0
            .cmp(&b.sort_key.0)
            .then_with(|| a.sort_key.1.cmp(&b.sort_key.1))
            .then_with(|| a.sort_key.2.cmp(&b.sort_key.2))
            .then_with(|| a.attempt.competition_id.cmp(&b.attempt.competition_id))
            .then_with(|| a.sort_key.3.cmp(&b.sort_key.3))
    });

    let total_attempts = ordered.len();
    let distinct = ordered
        .iter()
        .map(|entry| entry.attempt.competition_id.as_str())
        .collect::<HashSet<_>>()
        .len();

    // First Steps: the chronologically first completed attempt.
    let first_steps = match ordered.first() {
        Some(first) => {
            AchievementSummary::earned(AchievementKind::FirstSteps, first.attempt, Some(1), Some(1))
        }
        None => AchievementSummary::locked(AchievementKind::FirstSteps, Some(0), Some(1)),
    };

    // Consistent Competitor: the submission that introduced the fifth
    // distinct competition, in chronological order. Retakes of an
    // already-seen competition never advance the count.
    let mut seen: HashSet<&str> = HashSet::new();
    let mut fifth: Option<&AttemptSnapshot> = None;
    for entry in &ordered {
        if seen.insert(entry.attempt.competition_id.as_str())
            && seen.len() == CONSISTENT_COMPETITOR_TARGET as usize
        {
            fifth = Some(entry.attempt);
            break;
        }
    }
    let distinct_capped = distinct.min(CONSISTENT_COMPETITOR_TARGET as usize) as i64;
    let consistent = match fifth {
        Some(attempt) => AchievementSummary::earned(
            AchievementKind::ConsistentCompetitor,
            attempt,
            Some(CONSISTENT_COMPETITOR_TARGET),
            Some(CONSISTENT_COMPETITOR_TARGET),
        ),
        None => AchievementSummary::locked(
            AchievementKind::ConsistentCompetitor,
            Some(distinct_capped),
            Some(CONSISTENT_COMPETITOR_TARGET),
        ),
    };

    // Perfect Score: the earliest qualifying perfect submission.
    let perfect = ordered
        .iter()
        .map(|entry| entry.attempt)
        .find(|attempt| is_perfect_score(attempt.correct_answers, attempt.total_questions));
    let perfect_score = match perfect {
        Some(attempt) => {
            AchievementSummary::earned(AchievementKind::PerfectScore, attempt, None, None)
        }
        None => AchievementSummary::locked(AchievementKind::PerfectScore, None, None),
    };

    // Phase 3B rank achievements: best qualifying finish wins the
    // summary (and its rank); attribution to other qualifying
    // competitions happens in earned_by_competition via the stored
    // snapshots. No earned date exists for ranks in v1.
    let valid_ranks: Vec<RankSnapshot> = ranks
        .iter()
        .filter(|snapshot| !snapshot.competition_id.trim().is_empty() && snapshot.rank >= 1)
        .cloned()
        .collect();
    let best_rank_for = |kind: AchievementKind| {
        valid_ranks
            .iter()
            .filter(|snapshot| rank_kind_for(snapshot.rank) == Some(kind))
            .min_by_key(|snapshot| snapshot.rank)
    };
    let champion = match best_rank_for(AchievementKind::Champion) {
        Some(snapshot) => AchievementSummary::earned_rank(AchievementKind::Champion, snapshot),
        None => AchievementSummary::locked(AchievementKind::Champion, None, None),
    };
    let top_performer = match best_rank_for(AchievementKind::TopPerformer) {
        Some(snapshot) => AchievementSummary::earned_rank(AchievementKind::TopPerformer, snapshot),
        None => AchievementSummary::locked(AchievementKind::TopPerformer, None, None),
    };

    DerivedAchievements {
        summaries: [
            first_steps,
            consistent,
            perfect_score,
            champion,
            top_performer,
        ],
        total_attempts,
        distinct_competitions: distinct,
        competition_ranks: valid_ranks,
    }
}

fn valid_timestamp(value: &str) -> Option<(i64, u32)> {
    parse_rfc3339_epoch(value)
}

/// Parses an RFC 3339 timestamp to `(epoch_seconds, fractional_nanos)`
/// without any date library, so the same ordering works in the SSR and
/// wasm builds. Accepts `Z`/`z` or a numeric offset (`+HH:MM`,
/// `+HHMM`, `+HH`, optionally with offset seconds) and an optional
/// fractional part. Anything malformed or out of range returns `None`.
fn parse_rfc3339_epoch(value: &str) -> Option<(i64, u32)> {
    let bytes = value.trim().as_bytes();
    if bytes.len() < 19 {
        return None;
    }
    let digit = |at: usize| -> Option<i64> {
        let byte = *bytes.get(at)?;
        if byte.is_ascii_digit() {
            Some((byte - b'0') as i64)
        } else {
            None
        }
    };
    let two = |at: usize| -> Option<i64> { Some(digit(at)? * 10 + digit(at + 1)?) };
    if bytes.get(4) != Some(&b'-') || bytes.get(7) != Some(&b'-') {
        return None;
    }
    let year = digit(0)? * 1000 + digit(1)? * 100 + digit(2)? * 10 + digit(3)?;
    let month = two(5)?;
    let day = two(8)?;
    let separator = *bytes.get(10)?;
    if separator != b'T' && separator != b't' && separator != b' ' {
        return None;
    }
    let hour = two(11)?;
    if bytes.get(13) != Some(&b':') {
        return None;
    }
    let minute = two(14)?;
    if bytes.get(16) != Some(&b':') {
        return None;
    }
    let second = two(17)?;
    if !(1..=12).contains(&month)
        || day < 1
        || day > days_in_month(year, month)
        || hour > 23
        || minute > 59
        || second > 60
    {
        return None;
    }

    let mut pos = 19;
    let mut nanos: u32 = 0;
    if bytes.get(pos) == Some(&b'.') {
        pos += 1;
        let mut scaled: u64 = 0;
        let mut digits = 0usize;
        while let Some(byte) = bytes.get(pos) {
            if !byte.is_ascii_digit() {
                break;
            }
            if digits < 9 {
                scaled = scaled * 10 + (byte - b'0') as u64;
            }
            digits += 1;
            pos += 1;
        }
        if digits == 0 {
            return None;
        }
        for _ in digits.min(9)..9 {
            scaled *= 10;
        }
        nanos = scaled as u32;
    }

    let offset_seconds: i64 = match bytes.get(pos) {
        Some(b'Z') | Some(b'z') => {
            pos += 1;
            0
        }
        Some(b'+') | Some(b'-') => {
            let sign: i64 = if bytes[pos] == b'-' { -1 } else { 1 };
            pos += 1;
            let offset_hour = two(pos)?;
            pos += 2;
            let mut offset_minute: i64 = 0;
            let mut offset_second: i64 = 0;
            if bytes.get(pos) == Some(&b':') {
                pos += 1;
                offset_minute = two(pos)?;
                pos += 2;
                if bytes.get(pos) == Some(&b':') {
                    pos += 1;
                    offset_second = two(pos)?;
                    pos += 2;
                }
            } else if bytes.get(pos).is_some_and(|byte| byte.is_ascii_digit()) {
                offset_minute = two(pos)?;
                pos += 2;
            }
            if offset_hour > 23 || offset_minute > 59 || offset_second > 60 {
                return None;
            }
            sign * (offset_hour * 3600 + offset_minute * 60 + offset_second)
        }
        _ => return None,
    };
    if pos != bytes.len() {
        return None;
    }

    let days = days_from_civil(year, month, day);
    let seconds = days * 86_400 + hour * 3600 + minute * 60 + second - offset_seconds;
    Some((seconds, nanos))
}

fn days_in_month(year: i64, month: i64) -> i64 {
    match month {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        2 => {
            if (year % 4 == 0 && year % 100 != 0) || year % 400 == 0 {
                29
            } else {
                28
            }
        }
        _ => 0,
    }
}

/// Days since 1970-01-01 for a proleptic Gregorian date
/// (Howard Hinnant's days_from_civil).
fn days_from_civil(year: i64, month: i64, day: i64) -> i64 {
    let y = if month <= 2 { year - 1 } else { year };
    let era = if y >= 0 { y } else { y - 399 } / 400;
    let yoe = y - era * 400;
    let mp = (month + 9) % 12;
    let doy = (153 * mp + 2) / 5 + day - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    era * 146_097 + doe - 719_468
}

#[cfg(test)]
mod tests {
    use super::*;

    fn att(competition_id: &str, correct: i64, total: i64, submitted_at: &str) -> AttemptSnapshot {
        AttemptSnapshot::new(competition_id, correct, total, submitted_at)
    }

    #[test]
    fn no_attempts_everything_locked_with_zero_progress() {
        let derived = derive_achievements(&[]);
        assert_eq!(derived.total_attempts, 0);
        assert_eq!(derived.distinct_competitions, 0);
        let first = derived.get(AchievementKind::FirstSteps);
        assert!(!first.earned);
        assert_eq!(first.progress_current, Some(0));
        assert_eq!(first.progress_target, Some(1));
        assert_eq!(first.earned_at, None);
        let consistent = derived.get(AchievementKind::ConsistentCompetitor);
        assert!(!consistent.earned);
        assert_eq!(consistent.progress_current, Some(0));
        assert_eq!(consistent.progress_target, Some(5));
        let perfect = derived.get(AchievementKind::PerfectScore);
        assert!(!perfect.earned);
        assert_eq!(perfect.progress_current, None);
        assert_eq!(perfect.progress_target, None);
    }

    #[test]
    fn first_attempt_earns_first_steps_on_its_submission_date() {
        let derived = derive_achievements(&[att("c1", 3, 10, "2026-12-01T09:00:00+00:00")]);
        let first = derived.get(AchievementKind::FirstSteps);
        assert!(first.earned);
        assert_eq!(first.progress_current, Some(1));
        assert_eq!(first.progress_target, Some(1));
        assert_eq!(
            first.earned_at.as_deref(),
            Some("2026-12-01T09:00:00+00:00")
        );
        assert_eq!(first.earning_competition_id.as_deref(), Some("c1"));
        let consistent = derived.get(AchievementKind::ConsistentCompetitor);
        assert!(!consistent.earned);
        assert_eq!(consistent.progress_current, Some(1));
        assert_eq!(consistent.progress_target, Some(5));
        assert!(!derived.get(AchievementKind::PerfectScore).earned);
    }

    #[test]
    fn four_distinct_competitions_locked_five_earns_consistent_competitor() {
        let four = derive_achievements(&[
            att("c1", 1, 5, "2026-12-01T09:00:00+00:00"),
            att("c2", 1, 5, "2026-12-02T09:00:00+00:00"),
            att("c3", 1, 5, "2026-12-03T09:00:00+00:00"),
            att("c4", 1, 5, "2026-12-04T09:00:00+00:00"),
        ]);
        let consistent = four.get(AchievementKind::ConsistentCompetitor);
        assert!(!consistent.earned);
        assert_eq!(consistent.progress_current, Some(4));
        assert_eq!(consistent.progress_target, Some(5));
        assert_eq!(consistent.earned_at, None);

        let five = derive_achievements(&[
            att("c1", 1, 5, "2026-12-01T09:00:00+00:00"),
            att("c2", 1, 5, "2026-12-02T09:00:00+00:00"),
            att("c3", 1, 5, "2026-12-03T09:00:00+00:00"),
            att("c4", 1, 5, "2026-12-04T09:00:00+00:00"),
            att("c5", 1, 5, "2026-12-05T09:00:00+00:00"),
        ]);
        let consistent = five.get(AchievementKind::ConsistentCompetitor);
        assert!(consistent.earned);
        assert_eq!(consistent.progress_current, Some(5));
        assert_eq!(
            consistent.earned_at.as_deref(),
            Some("2026-12-05T09:00:00+00:00")
        );
        assert_eq!(consistent.earning_competition_id.as_deref(), Some("c5"));
        assert_eq!(five.distinct_competitions, 5);
    }

    #[test]
    fn duplicate_competition_ids_count_once_toward_distinct() {
        let derived = derive_achievements(&[
            att("c1", 1, 5, "2026-12-01T09:00:00+00:00"),
            att("c1", 2, 5, "2026-12-02T09:00:00+00:00"),
            att("c1", 3, 5, "2026-12-03T09:00:00+00:00"),
            att("c2", 1, 5, "2026-12-04T09:00:00+00:00"),
            att("c3", 1, 5, "2026-12-05T09:00:00+00:00"),
            att("c4", 1, 5, "2026-12-06T09:00:00+00:00"),
        ]);
        assert_eq!(derived.total_attempts, 6);
        assert_eq!(derived.distinct_competitions, 4);
        let consistent = derived.get(AchievementKind::ConsistentCompetitor);
        assert!(!consistent.earned);
        assert_eq!(consistent.progress_current, Some(4));
    }

    #[test]
    fn perfect_score_requires_every_answer_correct() {
        assert!(is_perfect_score(10, 10));
        assert!(!is_perfect_score(9, 10));
        assert!(!is_perfect_score(0, 10));
        let derived = derive_achievements(&[att("c1", 5, 5, "2026-12-01T09:00:00+00:00")]);
        let perfect = derived.get(AchievementKind::PerfectScore);
        assert!(perfect.earned);
        assert_eq!(
            perfect.earned_at.as_deref(),
            Some("2026-12-01T09:00:00+00:00")
        );
        assert_eq!(perfect.earning_competition_id.as_deref(), Some("c1"));
        assert_eq!(perfect.progress_current, None);
        assert_eq!(perfect.progress_target, None);
    }

    #[test]
    fn zero_question_attempt_never_earns_perfect_score() {
        assert!(!is_perfect_score(0, 0));
        assert!(!is_perfect_score(-1, -1));
        let derived = derive_achievements(&[att("c1", 0, 0, "2026-12-01T09:00:00+00:00")]);
        assert!(derived.get(AchievementKind::FirstSteps).earned);
        assert!(!derived.get(AchievementKind::PerfectScore).earned);
    }

    #[test]
    fn multiple_perfect_scores_earn_on_the_earliest_submission() {
        let derived = derive_achievements(&[
            att("c2", 5, 5, "2026-12-10T09:00:00+00:00"),
            att("c1", 5, 5, "2026-12-01T09:00:00+00:00"),
            att("c3", 1, 5, "2026-12-05T09:00:00+00:00"),
        ]);
        let perfect = derived.get(AchievementKind::PerfectScore);
        assert!(perfect.earned);
        assert_eq!(
            perfect.earned_at.as_deref(),
            Some("2026-12-01T09:00:00+00:00")
        );
        assert_eq!(perfect.earning_competition_id.as_deref(), Some("c1"));
    }

    #[test]
    fn consistent_competitor_earns_on_fifth_distinct_submission_chronologically() {
        let derived = derive_achievements(&[
            att("c5", 1, 5, "2026-12-07T09:00:00+00:00"),
            att("c1", 1, 5, "2026-12-03T09:00:00+00:00"),
            att("c3", 1, 5, "2026-12-02T09:00:00+00:00"),
            att("c1", 1, 5, "2026-12-01T09:00:00+00:00"),
            att("c2", 1, 5, "2026-12-04T09:00:00+00:00"),
            att("c4", 1, 5, "2026-12-06T09:00:00+00:00"),
        ]);
        let consistent = derived.get(AchievementKind::ConsistentCompetitor);
        assert!(consistent.earned);
        // Distinct order is c1 (Dec 1), c3 (Dec 2), c2 (Dec 4), c4 (Dec 6),
        // then c5 (Dec 7) as the fifth; the Dec 3 c1 retake advances nothing.
        assert_eq!(
            consistent.earned_at.as_deref(),
            Some("2026-12-07T09:00:00+00:00")
        );
        assert_eq!(consistent.earning_competition_id.as_deref(), Some("c5"));
        let first = derived.get(AchievementKind::FirstSteps);
        assert_eq!(
            first.earned_at.as_deref(),
            Some("2026-12-01T09:00:00+00:00")
        );
        assert_eq!(first.earning_competition_id.as_deref(), Some("c1"));
    }

    #[test]
    fn chronological_order_uses_the_instant_not_the_wall_clock_string() {
        assert_eq!(
            parse_rfc3339_epoch("2026-01-01T05:30:00+05:30"),
            parse_rfc3339_epoch("2026-01-01T00:00:00Z")
        );
        let derived = derive_achievements(&[
            att("c1", 1, 5, "2025-12-28T00:00:00Z"),
            att("c2", 1, 5, "2025-12-29T00:00:00Z"),
            att("c3", 1, 5, "2025-12-30T00:00:00Z"),
            att("c4", 1, 5, "2026-01-01T06:00:00Z"),
            att("c5", 1, 5, "2026-01-01T10:00:00+05:00"),
        ]);
        let consistent = derived.get(AchievementKind::ConsistentCompetitor);
        // By instant, c5 (05:00Z) is the fourth distinct competition and
        // c4 (06:00Z) the fifth. Naive wall-clock string sorting would
        // have credited c5 instead.
        assert_eq!(consistent.earning_competition_id.as_deref(), Some("c4"));
        assert_eq!(
            consistent.earned_at.as_deref(),
            Some("2026-01-01T06:00:00Z")
        );
    }

    #[test]
    fn fractional_seconds_break_same_second_ties() {
        let derived = derive_achievements(&[
            att("c1", 5, 5, "2026-12-01T09:00:00.500+00:00"),
            att("c2", 5, 5, "2026-12-01T09:00:00.250+00:00"),
        ]);
        let perfect = derived.get(AchievementKind::PerfectScore);
        assert_eq!(perfect.earning_competition_id.as_deref(), Some("c2"));
    }

    #[test]
    fn missing_or_invalid_timestamps_earn_without_inventing_a_date() {
        for submitted_at in ["", "not-a-date", "2026-13-01T09:00:00Z", "2026-12-01"] {
            let derived = derive_achievements(&[att("c1", 5, 5, submitted_at)]);
            let first = derived.get(AchievementKind::FirstSteps);
            assert!(
                first.earned,
                "timestamp {submitted_at:?} should still earn First Steps"
            );
            assert_eq!(first.earned_at, None);
            let perfect = derived.get(AchievementKind::PerfectScore);
            assert!(
                perfect.earned,
                "timestamp {submitted_at:?} should still earn Perfect Score"
            );
            assert_eq!(perfect.earned_at, None);
        }
    }

    #[test]
    fn undated_attempts_sort_after_dated_ones_for_earned_dates() {
        let derived = derive_achievements(&[
            att("c1", 1, 5, ""),
            att("c2", 1, 5, "2026-12-01T09:00:00+00:00"),
        ]);
        let first = derived.get(AchievementKind::FirstSteps);
        assert!(first.earned);
        assert_eq!(
            first.earned_at.as_deref(),
            Some("2026-12-01T09:00:00+00:00")
        );
        assert_eq!(first.earning_competition_id.as_deref(), Some("c2"));
    }

    #[test]
    fn attempts_without_a_competition_id_are_ignored() {
        let derived = derive_achievements(&[
            att("", 5, 5, "2026-12-01T09:00:00+00:00"),
            att("  ", 5, 5, "2026-12-02T09:00:00+00:00"),
        ]);
        assert_eq!(derived.total_attempts, 0);
        assert_eq!(derived.distinct_competitions, 0);
        for summary in &derived.summaries {
            assert!(!summary.earned);
        }
    }

    #[test]
    fn earned_by_competition_attributes_only_the_earning_submission() {
        let derived = derive_achievements(&[
            att("c1", 1, 5, "2026-12-01T09:00:00+00:00"),
            att("c2", 5, 5, "2026-12-02T09:00:00+00:00"),
            att("c3", 1, 5, "2026-12-03T09:00:00+00:00"),
            att("c4", 1, 5, "2026-12-04T09:00:00+00:00"),
            att("c5", 1, 5, "2026-12-05T09:00:00+00:00"),
            att("c6", 5, 5, "2026-12-06T09:00:00+00:00"),
        ]);
        let kinds = |competition_id: &str| {
            derived
                .earned_by_competition(competition_id)
                .iter()
                .map(|summary| summary.kind)
                .collect::<Vec<_>>()
        };
        assert_eq!(kinds("c1"), vec![AchievementKind::FirstSteps]);
        assert_eq!(kinds("c2"), vec![AchievementKind::PerfectScore]);
        assert!(kinds("c3").is_empty());
        assert!(kinds("c4").is_empty());
        assert_eq!(kinds("c5"), vec![AchievementKind::ConsistentCompetitor]);
        assert!(kinds("c6").is_empty());
        assert!(kinds("unknown").is_empty());
    }

    #[test]
    fn progress_is_capped_at_the_target() {
        let derived = derive_achievements(&[
            att("c1", 1, 5, "2026-12-01T09:00:00+00:00"),
            att("c2", 1, 5, "2026-12-02T09:00:00+00:00"),
            att("c3", 1, 5, "2026-12-03T09:00:00+00:00"),
            att("c4", 1, 5, "2026-12-04T09:00:00+00:00"),
            att("c5", 1, 5, "2026-12-05T09:00:00+00:00"),
            att("c6", 1, 5, "2026-12-06T09:00:00+00:00"),
            att("c7", 1, 5, "2026-12-07T09:00:00+00:00"),
        ]);
        assert_eq!(derived.distinct_competitions, 7);
        let consistent = derived.get(AchievementKind::ConsistentCompetitor);
        assert!(consistent.earned);
        assert_eq!(consistent.progress_current, Some(5));
        assert_eq!(consistent.progress_target, Some(5));
    }

    #[test]
    fn timestamp_parser_rejects_garbage_and_accepts_supabase_shapes() {
        for valid in [
            "2026-12-01T09:00:00+00:00",
            "2026-12-01T09:00:00Z",
            "2026-12-01T09:00:00.123456+00:00",
            "2026-12-01T14:30:00+05:30",
            "2024-02-29T23:59:59-05:00",
        ] {
            assert!(parse_rfc3339_epoch(valid).is_some(), "{valid} should parse");
        }
        for invalid in [
            "",
            "2026-12-01",
            "2026-02-30T09:00:00Z",
            "2026-12-01T25:00:00Z",
            "2026-12-01T09:00:00",
            "2026-12-01T09:00:00+99:00",
            "garbage",
        ] {
            assert!(
                parse_rfc3339_epoch(invalid).is_none(),
                "{invalid} should not parse"
            );
        }
        assert!(parse_rfc3339_epoch("2026-02-29T00:00:00Z").is_none());
    }

    fn rank(competition_id: &str, rank: i64, total_attempts: i64) -> RankSnapshot {
        RankSnapshot::new(competition_id, rank, total_attempts)
    }

    #[test]
    fn rank_one_earns_champion_only_with_final_rank() {
        let derived = derive_achievements_with_ranks(&[], &[rank("c1", 1, 12)]);
        let champion = derived.get(AchievementKind::Champion);
        assert!(champion.earned);
        assert_eq!(champion.rank, Some(1));
        assert_eq!(champion.earned_at, None);
        assert_eq!(champion.earning_competition_id.as_deref(), Some("c1"));
        assert_eq!(champion.progress_current, None);
        // Rank 1 is not also a Top Performer finish.
        assert!(!derived.get(AchievementKind::TopPerformer).earned);
        assert_eq!(rank_kind_for(1), Some(AchievementKind::Champion));
    }

    #[test]
    fn ranks_two_and_three_earn_top_performer_only() {
        for finishing in [2, 3] {
            let derived = derive_achievements_with_ranks(&[], &[rank("c1", finishing, 9)]);
            let top = derived.get(AchievementKind::TopPerformer);
            assert!(top.earned, "rank {finishing} should earn Top Performer");
            assert_eq!(top.rank, Some(finishing));
            assert!(!derived.get(AchievementKind::Champion).earned);
        }
        assert_eq!(rank_kind_for(2), Some(AchievementKind::TopPerformer));
        assert_eq!(rank_kind_for(3), Some(AchievementKind::TopPerformer));
    }

    #[test]
    fn rank_four_or_worse_earns_nothing() {
        let derived = derive_achievements_with_ranks(&[], &[rank("c1", 4, 20)]);
        assert!(!derived.get(AchievementKind::Champion).earned);
        assert!(!derived.get(AchievementKind::TopPerformer).earned);
        assert_eq!(rank_kind_for(4), None);
        assert_eq!(rank_kind_for(0), None);
    }

    #[test]
    fn no_rank_inputs_leave_rank_achievements_locked() {
        // Legacy entry point (attempts only) and empty ranks alike.
        for derived in [
            derive_achievements(&[att("c1", 5, 5, "2026-12-01T09:00:00+00:00")]),
            derive_achievements_with_ranks(&[], &[]),
        ] {
            assert!(!derived.get(AchievementKind::Champion).earned);
            assert!(!derived.get(AchievementKind::TopPerformer).earned);
            assert!(derived.competition_ranks.is_empty());
        }
    }

    #[test]
    fn malformed_rank_snapshots_are_ignored() {
        let derived = derive_achievements_with_ranks(
            &[],
            &[
                rank("", 1, 3),
                rank("  ", 2, 3),
                rank("c1", 0, 3),
                rank("c2", -1, 3),
            ],
        );
        assert!(derived.competition_ranks.is_empty());
        assert!(!derived.get(AchievementKind::Champion).earned);
        assert!(!derived.get(AchievementKind::TopPerformer).earned);
    }

    #[test]
    fn tied_first_place_attributed_to_both_competitions() {
        // RANK() ties: the caller finished rank 1 in two competitions.
        // Both must show Champion; neither may also show Top Performer.
        let derived = derive_achievements_with_ranks(
            &[],
            &[rank("c1", 1, 10), rank("c2", 1, 8), rank("c3", 3, 8)],
        );
        let kinds = |competition_id: &str| {
            derived
                .earned_by_competition(competition_id)
                .iter()
                .map(|summary| summary.kind)
                .collect::<Vec<_>>()
        };
        assert_eq!(kinds("c1"), vec![AchievementKind::Champion]);
        assert_eq!(kinds("c2"), vec![AchievementKind::Champion]);
        assert_eq!(kinds("c3"), vec![AchievementKind::TopPerformer]);
        assert!(kinds("unknown").is_empty());
        assert_eq!(derived.rank_for_competition("c2"), Some(1));
        assert_eq!(derived.rank_for_competition("c3"), Some(3));
        assert_eq!(derived.rank_for_competition("nope"), None);
    }

    #[test]
    fn best_top_performer_finish_wins_the_summary_rank() {
        let derived = derive_achievements_with_ranks(&[], &[rank("c1", 3, 10), rank("c2", 2, 10)]);
        let top = derived.get(AchievementKind::TopPerformer);
        assert!(top.earned);
        assert_eq!(top.rank, Some(2));
        assert_eq!(top.earning_competition_id.as_deref(), Some("c2"));
    }
}
