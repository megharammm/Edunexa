# Dashboard Raycast-reference redesign — 2026-12-20

## Goal
Replace only the `<main class="content">` body of `/dashboard` (`DashboardPage` in `frontend/leptos-app/src/app.rs`) with a Raycast-style cockpit using live `SnapshotData` for the signed-in student: greeting + real IST date chip, **Activity** (competition points per IST day over a working range selector + previous-period comparison + hairline "By course" list), **Progress** (overall completion %, up to 3 SVG rings, In Progress / Lessons Completed / Upcoming Competitions counts), **Course** (most-progressed enrolled course with real tags, description, learner count, progress bar, Continue Learning CTA), and full-width **Schedule** (up to 3 upcoming competitions filtered by a working range/date selector). Keep EduNexa's existing `<Title>`, stylesheets, `Sidebar`, `Topbar`, shell markup, toast and `Resource` loader unchanged.

## Architecture
- All logic is in `frontend/leptos-app/src/app.rs` next to `DashboardPage` (`~1110–1520`). Pure integer date/range/aggregation helpers are compiled identically for SSR and hydrate (no `chrono`, no `js_sys` except `now_epoch_secs`, no new deps).
- Data flow: `use_query_map()` reads `range`/`from`/`to` (activity) and `srange`/`sfrom`/`sto` (schedule) → pure resolvers validate and fall back with a visible notice → pure aggregators derive real values from `SnapshotData` → SSR SVG/markup rendered identically on hydrate.
- Range forms are native `GET /dashboard` forms; selects auto-submit through the existing `#filterDifficulty,#filterLanguage,#sortBy` listener in `install_client_effects` (extend selector with `#activityRange,#scheduleRange`). Custom dates use native `<input type="date">` + Apply submit. Hidden fields preserve the other card's query state.
- Presentation CSS lives only in `frontend/static/assets/raycast/page-overview.css` (loaded last by `DashboardPage`), using `tokens.css` variables only. No other page loads or references these classes.

## Tech Stack
Rust 2021, Leptos 0.8 (SSR + hydrate, features mutually exclusive), Axum 0.8. Build with `cargo leptos build --release` only for final binary. No JS/TS, no new crates, no DB migrations.

## Spec (authority)
`DESIGN.md` (dark-only `#040506`, Ink cards, hairline borders, 16px radius, Mist primary/Iron label, Ash secondary, achromatic except coral allowed only for live/destructive, mono only for real technical metadata, no outer card shadows, no nested card panels — use hairlines, 36px app controls, 8px-grid spacing, one h1 from Topbar). Layout reference: Raycast-style dashboard (greeting row; top row = Activity tall/wide left, Progress middle, Course right; Schedule full-width below). Approved decisions:
- Greeting: `Good {morning|afternoon|evening}, {real name}` + real IST date chip (large day number, weekday, Month Year).
- Activity: headline total points in selected range; range select 7d / 30d / Custom dates (default 7d); day buckets are IST calendar days from real `SnapshotData.attempts` (`points_awarded`, `submitted_at`); compares against previous equal-length period; two-series SVG chart (selected range solid Mist + tinted area, previous period dashed Ash/Smoke) with native `<title>` tooltips; empty state when no submissions in range. "By course" = up to 5 enrolled courses behind a top hairline, each with a small decorative language tile, real title, "X of Y lessons", and real %.
- Progress: overall lesson completion % across enrolled courses (`—` when none enrolled with honest caption), up to 3 SVG progress rings for top-ranked courses with % and short course title, counts strip In Progress (= enrolled courses with % < 100) / Lessons Completed (= sum of completed lessons) / Upcoming (= competitions with status `"upcoming"`). All real, no fake numbers.
- Course: most-progressed enrolled course (percent desc, then completed desc, enrollment order tie-break): real title, real language + level badges, real description (clamped), real learner count from `catalogue.learner_counts` (show `—` if entry missing), real progress bar + %, and `Continue Learning →` link to `/courses/<slug>?resume=1`. Honest empty state when no enrollments.
- Schedule: range select All upcoming / Next 7 days / Next 30 days / Custom dates (default all), real upcoming competitions (`status == "upcoming"`) whose start date falls in the window, sorted by start ascending, up to 3, shown as hairline-divided columns (no nested card panels): status label, real points, title, real start date-time IST, optional registration deadline, prize badge only when `prize_inr > 0`, fee badge ("Free entry" when 0 else price), Registered marker when `is_registered`. Honest empty state when none in window. No "…" menus, no "?" bubble, no reference sidebar/topbar, no stock photos/avatars, no multicolour accents.
- Query params: activity `range=7d|30d|custom`, `from=YYYY-MM-DD`, `to=YYYY-MM-DD`; schedule `srange=all|7d|30d|custom`, `sfrom=YYYY-MM-DD`, `sto=YYYY-MM-DD`. Invalid custom range falls back to the card default and shows a visible `role="status"` notice; never a 400/500.

## Global Constraints
- Work only in this worktree on branch `feature/dashboard-raycast`. Allowed files: `frontend/leptos-app/src/app.rs`, `frontend/static/assets/raycast/page-overview.css`. Do not touch any other file (no new JS, CSS, deps, migrations, curriculum, supabase, tools/rea, tools/archive). Never run git add on unrelated files; never push.
- Course/lesson content and Supabase rows are READ-ONLY. Never edit curriculum files or migrations.
- `ssr` and `hydrate` features are mutually exclusive; NEVER `--all-features`. Never use `chrono` in code compiled without `ssr`; all dashboard date/range logic must be pure integer math (except `now_epoch_secs` which cfg-gates `SystemTime` under `ssr` and `js_sys::Date::now()` under `not(ssr)`).
- Real data only from `SnapshotData` / `CatalogueData`; no fabricated metrics, counts, avatars, ratings, prizes, hours. Empty states must be honest. Every control must work (no dead selects/buttons/links).
- DESIGN.md tokens only in CSS (`var(--...)` from tokens.css); no raw hex colors, no coral in charts/stats/links/buttons, no coral except if showing a real live status (none required here), no nested panel backgrounds (hairline dividers inside cards), no outer drop shadows on cards, focus-visible stays Mist (shared styles).
- Keep EduNexa's `Sidebar`, `Topbar`, `dash-layout`, `main`, `content` shell and `Resource` loader; replace only `<main class="content">` content (and dashboard-only helpers). Do not modify other pages or shared helpers used elsewhere (`progress_percent`, `course_slug_of`, `indian_grouped`, `format_price_inr`, `dash_lang_name`, `fmt_date_med`, `fmt_datetime_med`, `epoch_of`, `greeting_part`, `ist_date_text` stay as-is unless a task explicitly removes a dashboard-only helper).
- TDD for pure logic: write failing tests first, run them to see fail, then implement until green. Test command: `cargo test --manifest-path frontend/leptos-app/Cargo.toml --lib --features ssr dashboard_`. Type-check SSR: `cargo check --manifest-path frontend/leptos-app/Cargo.toml --features ssr`. Hydrate check: `cargo check --manifest-path frontend/leptos-app/Cargo.toml --lib --no-default-features --features hydrate --target wasm32-unknown-unknown`. Final binary only via `cargo leptos build --release` (controller runs).
- Commit each task's own changes on `feature/dashboard-raycast` with a clear message; do not push. If blocked or a requirement is unclear, stop and report NEEDS_CONTEXT/BLOCKED instead of guessing.
- Rust file is ~20k lines: locate the dashboard block with `rg -n` and use targeted edits; never rewrite the whole file. Windows shell: use `rg`, no `head`/`tail`.

---

## Task 1: Pure IST date/time and range helpers + tests

**Files:** `frontend/leptos-app/src/app.rs` (insert helpers immediately before `dash_lang_name` (~line 1110) or next to existing date helpers; add tests in a new `#[cfg(test)] mod dashboard_tests` at the end of the file). No other file.

**What:** Add pure integer helpers (compiled in both ssr and hydrate; only `now_epoch_secs` is cfg-gated) with exact signatures:

```rust
const IST_OFFSET_SECS: i64 = 19_800;
fn day_is_leap(year: i64) -> bool
fn days_in_month(year: i64, month: i64) -> i64
fn civil_day_number(year: i64, month: i64, day: i64) -> i64 // days since 1970-01-01, Hinnant algorithm
fn ymd_from_day_number(day: i64) -> (i64, i64, i64)
fn parse_ymd(value: &str) -> Option<i64> // strict YYYY-MM-DD, validates real calendar date; trims whitespace
fn format_iso_day(day: i64) -> String // "YYYY-MM-DD"
fn weekday_name(day: i64) -> &'static str // day 0 = 1970-01-01 = Thursday; 2026-12-20 = Sunday
fn month_name(month: i64) -> &'static str // 1..=12 -> January..December
fn format_day_month(day: i64) -> String // "20 Dec"
fn format_day_month_year(day: i64) -> String // "20 Dec 2026"
fn format_day_range(start: i64, end: i64) -> String
fn ist_epoch(value: &str) -> Option<i64> // RFC3339-ish UTC/offset parsing, no chrono
fn ist_day_from_epoch(epoch_secs: i64) -> i64 // (epoch + 19800).div_euclid(86400)
fn ist_hour_from_epoch(epoch_secs: i64) -> i64 // 0..23 IST hour
fn ist_day_of(value: &str) -> Option<i64>
fn ist_datetime_text(value: &str) -> String // "20 Dec 2026, 3:30 pm IST"; fallback "Date not available"
fn greeting_for_hour(hour: i64) -> &'static str // 0..12 morning, 12..17 afternoon, else evening
fn now_epoch_secs() -> i64 // ssr: SystemTime; not(ssr): (js_sys::Date::now() / 1000.0) as i64
fn current_ist_day() -> i64 // ist_day_from_epoch(now_epoch_secs())
```

**Exact behavior:**
- `format_day_range`: same day → `format_day_month_year`; same year and month → `"{d1}–{d2} {Mon} {year}"` (e.g. `14–20 Dec 2026`); same year different month → `"{d1} {Mon1} – {d2} {Mon2} {year}"` (e.g. `28 Nov – 3 Dec 2026`); different years → `"{d1} {Mon1} {y1} – {d2} {Mon2} {y2}"` (e.g. `28 Dec 2025 – 3 Jan 2026`).
- `ist_epoch`: requires at least `YYYY-MM-DDTHH:MM` (T or space at index 10), validates month 1–12, real day for month/leap year, hour 0–23, minute 0–59, optional `:SS` (0–59) and optional fractional `.digits`, optional timezone `Z`/`z`/`+HH:MM`/`-HH:MM`/`+HHMM`/`-HHMM` (missing suffix = UTC). Returns UTC epoch seconds = `civil_day_number(y,m,d)*86400 + h*3600 + mi*60 + s - offset_secs`. Invalid input → `None`.
- `ist_datetime_text`: convert epoch to IST (+19800), 12-hour clock with lowercase `am`/`pm`, no leading zero on hour (`3:30 pm`, `12:05 am`, `12:00 pm`), format `"{day} {Mon} {year}, {h}:{mm} {ampm} IST"`. Invalid → `"Date not available"`.
- `now_epoch_secs` branches: `#[cfg(feature = "ssr")]` uses `SystemTime::now().duration_since(UNIX_EPOCH)`; `#[cfg(not(feature = "ssr"))]` uses `js_sys::Date::now()`. Do not call `chrono`.

**TDD tests** in `#[cfg(test)] mod dashboard_tests` (names prefixed `dashboard_` so the filter catches them), constructing day numbers via `parse_ymd`:
1. `dashboard_parse_ymd_roundtrips_real_dates`: `parse_ymd("1970-01-01") == Some(0)`; `ymd_from_day_number(0) == (1970,1,1)`; roundtrip `2024-02-29`, `2023-03-01`, `2026-12-20`, `1969-12-31`; `format_iso_day(parse_ymd("2026-12-20").unwrap()) == "2026-12-20"`.
2. `dashboard_parse_ymd_rejects_impossible_dates`: `"2025-02-29"`, `"2026-02-30"`, `"2026-13-01"`, `"2026-00-10"`, `"2026-1-1"`, `""`, `"abcd-ef-gh"` all `None`; `" 2024-02-29 "` accepted.
3. `dashboard_weekday_and_month_names`: `weekday_name(parse_ymd("1970-01-01").unwrap()) == "Thursday"`; `weekday_name(parse_ymd("2026-12-20").unwrap()) == "Sunday"`; `month_name(12) == "December"`, `month_name(1) == "January"`.
4. `dashboard_formats_day_and_ranges`: day/month/year formats and all four `format_day_range` shapes with the exact strings above.
5. `dashboard_ist_epoch_parses_offsets_and_rejects_garbage`: `ist_epoch("1970-01-01T00:00:00+00:00") == Some(0)`; `"...Z" == Some(0)`; `ist_epoch("2026-12-20T05:30:00+05:30") == ist_epoch("2026-12-20T00:00:00Z")`; fractional `"2026-12-20T10:00:00.123456+00:00"` equals whole-second value; no-suffix treated as UTC; `"nope"`, `"2026-12-20T25:00:00Z"`, `"2026-02-30T10:00:00Z"`, `"2026-12-20T10:60:00Z"` are `None`.
6. `dashboard_ist_day_and_time_text`: `ist_day_of("2026-12-20T18:29:59+00:00") == parse_ymd("2026-12-20")`; `ist_day_of("2026-12-20T18:30:00+00:00") == parse_ymd("2026-12-21")`; `ist_datetime_text("2026-12-20T10:00:00+00:00") == "20 Dec 2026, 3:30 pm IST"`; `ist_datetime_text("2026-12-19T18:30:00+00:00") == "20 Dec 2026, 12:00 am IST"`; `ist_datetime_text("2026-12-20T06:30:00+00:00") == "20 Dec 2026, 12:00 pm IST"`; invalid → `"Date not available"`.
7. `dashboard_ist_hour_and_greeting`: `ist_hour_from_epoch(0) == 5` (05:30 IST); `ist_day_from_epoch(0) == 0`; `ist_day_from_epoch(-19801) == -1` (just before IST midnight) and `ist_day_from_epoch(-19800) == 0` (exactly IST midnight 1970-01-01); `ist_day_from_epoch(-106200) == -1` and `ist_day_from_epoch(-106201) == -2`; `greeting_for_hour` boundaries 0/11 morning, 12/16 afternoon, 17/23 evening.
8. `dashboard_current_ist_day_is_sane`: `current_ist_day() > parse_ymd("2020-01-01").unwrap()` (compile/run check both branches compile per feature; host test runs ssr branch).

**Steps:** (1) add tests first + minimal stub helpers returning wrong values → run test filter, see failure; (2) implement helpers; (3) `cargo test --manifest-path frontend/leptos-app/Cargo.toml --lib --features ssr dashboard_` all pass; (4) `cargo check --manifest-path frontend/leptos-app/Cargo.toml --features ssr` exit 0; (5) `git diff --check`; (6) commit `feat(dashboard): add pure IST date and range formatting helpers`.

---

## Task 2: Activity, schedule, and course aggregation helpers + tests

**Files:** `frontend/leptos-app/src/app.rs` only (same helper area + extend `dashboard_tests`).

**What:** Add pure helpers with these exact signatures:

```rust
const ACTIVITY_RANGE_DEFAULT: &str = "7d";
const MAX_CUSTOM_RANGE_DAYS: i64 = 366;
const RANGE_UNBOUNDED_MIN: i64 = i64::MIN / 4;
const RANGE_UNBOUNDED_MAX: i64 = i64::MAX / 4;
const RING_CIRCUMFERENCE: f64 = 213.63; // 2πr, r = 34

#[derive(Clone, Debug, PartialEq, Eq)]
struct DayRange { start: i64, end: i64, preset: &'static str, notice: Option<&'static str> }
impl DayRange { fn len(&self) -> i64 { self.end - self.start + 1 } }

fn resolve_activity_range(range: &str, from: &str, to: &str, today: i64) -> DayRange
fn resolve_schedule_range(srange: &str, sfrom: &str, sto: &str, today: i64) -> DayRange
fn previous_period(range: &DayRange) -> DayRange

#[derive(Clone, Debug, PartialEq)]
struct ActivityPoint { day: i64, points: f64, attempts: usize }
#[derive(Clone, Debug, PartialEq)]
struct ActivitySummary {
    points: Vec<ActivityPoint>,     // every day of selected range oldest→newest
    previous: Vec<ActivityPoint>,   // every day of previous equal-length period oldest→newest
    total_points: f64,
    total_attempts: usize,
    previous_points: f64,
    previous_attempts: usize,
    active_days: usize,             // selected-range days with >= 1 submission
    max_points: f64,                // max daily points across both series (0.0 if none)
}
fn summarize_activity(attempts: &[AttemptRow], range: &DayRange) -> ActivitySummary

fn chart_tick_indices(count: usize, max_labels: usize) -> Vec<usize>
fn ring_dash_offset(percent: usize) -> f64

fn enrolled_course_rows(snap: &SnapshotData) -> Vec<(&Course, (usize, usize))>
fn ranked_course_rows(snap: &SnapshotData) -> Vec<(&Course, (usize, usize))>
fn overall_completion(rows: &[(&Course, (usize, usize))]) -> (usize, usize, usize) // (percent, done, total)
fn in_progress_count(rows: &[(&Course, (usize, usize))]) -> usize
fn completed_lessons_count(rows: &[(&Course, (usize, usize))]) -> usize
fn upcoming_count(competitions: &[CompetitionRow]) -> usize
fn upcoming_in_range<'a>(competitions: &'a [CompetitionRow], range: &DayRange) -> Vec<&'a CompetitionRow>
fn dash_lang_tint(language: Option<&str>) -> &'static str // "python"→"media-python-sm", "java"→"media-java-sm", c/c++/cpp→"media-c-sm", else ""
```

**Exact behavior:**
- `resolve_activity_range`: trim preset: `"30d"` → [today-29, today]; `"custom"` → parse `from`/`to`; valid iff both parse, `from <= to`, and `to - from + 1 <= 366` → `DayRange { start: from, end: to, preset: "custom", notice: None }`; invalid custom → fallback `[today-6, today]` with `preset: "7d"` and `notice: Some("Choose a valid date range (start on or before end, up to 366 days). Showing the last 7 days.")`; anything else → `[today-6, today]`, `preset: "7d"`, no notice.
- `resolve_schedule_range`: `"7d"` → [today, today+6]; `"30d"` → [today, today+29]; `"custom"` → same date validation (future allowed) → `preset: "custom"`; invalid custom → all-upcoming fallback `[RANGE_UNBOUNDED_MIN, RANGE_UNBOUNDED_MAX]`, `preset: "all"`, `notice: Some("Choose a valid date range (start on or before end, up to 366 days). Showing all upcoming competitions.")`; anything else/`"all"` → unbounded bounds, `preset: "all"`, no notice.
- `previous_period`: `DayRange { start: range.start - range.len(), end: range.start - 1, preset: "previous", notice: None }`.
- `summarize_activity`: allocate `points` for every day `range.start..=range.end` and `previous` for `previous_period(range).start..=end` (index = day - start). For each attempt: skip if `!points_awarded.is_finite()`; get `ist_day_of(&submitted_at)`, skip `None`; if in current range add points + increment that bucket's attempts and current totals; else if in previous range add to that bucket and previous totals; ignore attempts outside both. `active_days` = current buckets with attempts > 0. `max_points` = max bucket points across both vectors (fold from 0.0). Attempts array may be in any order; timestamps use IST day boundaries.
- `chart_tick_indices`: count==0 or max_labels==0 → empty; count <= max_labels → `0..count`; max_labels == 1 → `vec![count-1]`; else pick `max_labels` evenly spaced including 0 and count-1 (`i*(count-1)/(max_labels-1)`), dedup preserving order.
- `ring_dash_offset`: `RING_CIRCUMFERENCE * (1.0 - percent.min(100) as f64 / 100.0)`.
- `enrolled_course_rows`: iterate `catalogue.enrollments` in given order; dedupe by `course_id` (first wins); find course in `catalogue.courses` (skip if absent); progress = `catalogue.progress.get(&course_id).copied().unwrap_or((0, 0))`.
- `ranked_course_rows`: `enrolled_course_rows` sorted descending by `progress_percent(progress)`, then descending by completed count, stable so enrollment order breaks ties.
- `overall_completion`: sum done and total across rows; percent = `progress_percent((sum_done, sum_total))`; returns `(percent, sum_done, sum_total)`; empty → `(0, 0, 0)`.
- `in_progress_count`: count rows with `progress_percent(progress) < 100`. `completed_lessons_count`: sum of completed lessons.
- `upcoming_count`: count competitions with `status == "upcoming"` (regardless of date validity/range).
- `upcoming_in_range`: keep `status == "upcoming"` with `ist_day_of(&start_at)` inside `[range.start, range.end]`; sort by `ist_epoch(&start_at).unwrap_or(i64::MAX)` ascending (stable). Unparseable start dates are skipped.
- `dash_lang_tint`: case-insensitive trim match; used to pick tile wash class. `dash_lang_name` stays as-is for labels.

**TDD tests** in `dashboard_tests` (construct `AttemptRow` / `CompetitionRow` / `SnapshotData` with `..Default::default()`; `today = parse_ymd("2026-12-20").unwrap()`):
1. `dashboard_resolve_activity_range_presets_and_fallback`: default `("", "", "")` → start `parse_ymd("2026-12-14")`, end `parse_ymd("2026-12-20")`, preset `"7d"`, notice none; `"30d"` → start `2026-11-21`; unknown `"bogus"` → 7d silent; custom `("custom","2026-12-01","2026-12-10")` → exactly those dates, preset custom, no notice; custom 366 days valid (`2025-12-20`..`2026-12-20`? compute: 2026-12-20 minus 365 = 2025-12-20; inclusive span 366) accepted; 367 days rejected → fallback 7d + notice containing `"valid date range"`; `from > to`, bad dates → fallback 7d + notice.
2. `dashboard_resolve_schedule_range_presets_and_fallback`: `""` and `"all"` → preset `"all"`, start `RANGE_UNBOUNDED_MIN`, end `RANGE_UNBOUNDED_MAX`, notice none; `"7d"` → today..2026-12-26; `"30d"` → today..2027-01-18; custom `2026-12-25..2027-01-05` accepted; invalid custom → preset all + notice containing `"valid date range"`.
3. `dashboard_previous_period_is_equal_length`: 7-day range 14..20 → 7..13; single-day 20..20 → 19..19; 30-day range → 30 days ending the day before start.
4. `dashboard_summarize_activity_buckets_ist_days`: range 7d (14..20 Dec); attempts: two on `2026-12-20T10:00:00+00:00` (4.0 and 6.0 pts), one on `2026-12-15T05:00:00+00:00` (5.5 pts), one `2026-12-19T18:30:00+00:00` (2.0 pts → IST Dec 20), one previous-period `2026-12-13T10:00:00+00:00` (3.0 pts), one future `2026-12-21T10:00:00+00:00` (9.0 pts, ignored), one `"not-a-date"` (ignored). Assert: points.len()==7, daily buckets match (day 20: 12.0 pts / 3 attempts; day 15: 5.5 / 1), total_points 17.5, total_attempts 4, previous_points 3.0, previous_attempts 1, previous.len()==7 with index 6 (day 13) = 3.0/1, active_days 2, max_points 12.0.
5. `dashboard_summarize_activity_empty_and_non_finite`: empty attempts → totals 0, all buckets 0, active_days 0, max_points 0, len correct; `points_awarded = f64::NAN` attempt ignored.
6. `dashboard_chart_ticks_and_ring_offsets`: `chart_tick_indices(7, 7) == [0..6]`; `(30, 7)` len 7, starts 0, ends 29, strictly increasing; `(1, 7) == vec![0]`; `(366, 7)` len 7 ends 365; `(5, 0)` empty; `(5, 1) == vec![4]`. Ring offset 0 → 213.63, 50 → ~106.815, 100 → 0.0, 150 → 0.0 (epsilon 1e-6).
7. `dashboard_course_ranking_overall_and_counts`: build SnapshotData with courses `A` (title "Alpha", slug "alpha"), `B` ("Beta"), `C` ("Gamma"), `D` ("Delta"), enrollments order [A, C, B, D, A duplicate], progress map A (0,4), C (1,2), B (3,4), D absent (missing progress → (0,0)); assert `enrolled_course_rows` len 4 in [A,C,B,D] order and D gets (0,0); `ranked_course_rows` order [B(75), C(50), A(0), D(0)] (stable sort keeps enrollment order [A, C, B, D] for the 0% tie); `overall_completion` == (40, 4, 10) (done 3+1+0+0=4, total 4+2+4+0=10); a separate assertion with rows B(4,4), C(2,2) → (100, 6, 6); `in_progress_count` == 4 for the [B 75, C 50, A 0, D 0] rows (add a 100% row to verify exclusion); `completed_lessons_count` == 4.
8. `dashboard_upcoming_in_range_filters_sorts_and_counts`: competitions: U1 upcoming `2026-12-25T10:00:00+00:00`, U2 upcoming `2026-12-21T10:00:00+00:00`, U3 upcoming `2026-12-27T10:00:00+00:00` (outside 7d window ending 26 Dec), L live `2026-12-22T...`, X completed, C cancelled, Bad upcoming with `"garbage"` date. 7d range from today=2026-12-20: `upcoming_in_range` returns [U2, U1] (sorted ascending, U3/live/completed/cancelled/bad excluded); all-range returns [U2, U1, U3]; `upcoming_count` counts all status=="upcoming" (includes U3, excludes bad only if status not upcoming — set Bad status "upcoming" too and expect 4 since count ignores date validity). `dash_lang_tint(Some("Python")) == "media-python-sm"`, `Some("C++") == "media-c-sm"`, `Some("Rust") == ""`, `None == ""`.

**Steps:** tests first → fail; implement; `cargo test --manifest-path frontend/leptos-app/Cargo.toml --lib --features ssr dashboard_` all pass; `cargo check --manifest-path frontend/leptos-app/Cargo.toml --features ssr` exit 0; `git diff --check`; commit `feat(dashboard): add activity, schedule and course aggregation helpers`.

---

## Task 3: Client auto-submit + DashboardPage markup rewrite

**Files:** `frontend/leptos-app/src/app.rs` only (dashboard block ~1110–1520 and the select listener in `install_client_effects` ~17855).

**What:**
1. **Auto-submit listener:** in `install_client_effects` change the matches selector to `"#filterDifficulty,#filterLanguage,#sortBy,#activityRange,#scheduleRange"` (keep existing behavior; comment stays accurate).
2. **Dashboard helpers:** remove `dash_activity_chart` and `dash_media_class` (now unused; verify with `rg` first that only `DashboardPage`/old placeholder referenced them); keep `dash_lang_name`. Add private presentation helpers next to `DashboardPage`:
   - `fn dash_range_options(selected: &str) -> ...` not required — inline options in view are fine.
   - `fn dash_activity_chart(summary: &ActivitySummary, range: &DayRange) -> AnyView` — renders empty state or SVG + legend + axis:
     - Empty when `summary.total_attempts == 0`: `<div class="empty-state dash-chart-empty" id="activityEmpty">{format!("No competition submissions between {} and {}.", format_day_month_year(range.start), format_day_month_year(range.end))}</div>` (still show number 0 and compare text).
     - SVG: `viewBox="0 0 640 160"`, `preserveAspectRatio="xMidYMid meet"`, `class="dash-chart"`, `role="img"`, `aria-label=format!("Daily competition points from {} to {}. Total {} points from {} submissions.", format_day_month_year(range.start), format_day_month_year(range.end), indian_grouped(summary.total_points.round() as i64), summary.total_attempts)`. Plot: left/right pad 10, baseline y=128, top y=18; x(i) = if n>1 { 10.0 + i as f64 * 620.0 / (n-1) as f64 } else { 320.0 }; y(p) = 128.0 - (p / max) * 110.0 where `max = summary.max_points.max(1.0)`. Draw: baseline `<line class="dash-chart-base" x1="10" y1="128" x2="630" y2="128" />`; current area `<polygon class="dash-chart-area" points="x0,128 ... xi,yi ... xlast,128" />`; previous series `<polyline class="dash-chart-line-prev" points=prev_points />` (dashed); current `<polyline class="dash-chart-line" points=cur_points />` (draw after prev so on top); per-day current dots `<circle class="dash-chart-dot" cx cy r="2.6"><title>{format!("{}: {} pts from {} submissions", format_day_month_year(day), indian_grouped(points.round() as i64), attempts)}</title></circle>` for every day in range (r=2.0 if n>31); previous dots optionally omit (keep chart readable) — if drawn use `class="dash-chart-dot-prev" r="1.6"` with title "Previous period: ...". Format coordinates with `{:.1}`.
     - Axis labels: `chart_tick_indices(summary.points.len(), 7)` → `<div class="dash-chart-axis" aria-hidden="true">` containing `<span class="dash-chart-tick" style=format!("left: {:.2}%;", (x_idx + pad)/640.0*100.0)>` with `format_day_month(day)` for each tick. (x in viewBox → percentage: `x / 640.0 * 100.0`, computed from the same x(i) formula.)
     - Legend `<ul class="dash-chart-legend">` with two items: swatch span `dash-legend-line` + "Selected range", swatch `dash-legend-line-prev` + previous label (`"Previous day"` when `range.len() == 1`, else `format!("Previous {} days", range.len())`) (render whenever chart rendered).
   - `fn dash_progress_ring(percent: usize, label: &str) -> AnyView` — `<div class="dash-ring-item">`: `<div class="dash-ring" role="img" aria-label=format!("{label}: {percent}% complete")>` containing SVG `viewBox="0 0 84 84" aria-hidden="true"`, track circle `class="dash-ring-track" cx="42" cy="42" r="34"`, and when `percent > 0` a `class="dash-ring-fill" cx="42" cy="42" r="34" stroke-dasharray=format!("{RING_CIRCUMFERENCE:.2}") stroke-dashoffset=format!("{:.2}", ring_dash_offset(percent)) transform="rotate(-90 42 42)"`; overlay `<span class="dash-ring-value">{format!("{percent}%")}</span>`; below `<span class="dash-ring-label">{label.to_string()}</span>`. Percent clamped `min(100)` for offset.
   - `fn dash_placeholder(caption: &'static str, status: bool) -> AnyView` — new skeleton: greeting empty p is rendered by caller; placeholder renders `<div class="dash-grid" id="dashboardGridLoading">` with four `<section class="panel dash-card ...">` panels: Activity (`h2 "Activity"`), Progress (`h2 "Progress"`), Course (`h2 "Course"`), Schedule (`class="panel dash-card dash-schedule"`, `h2 "Schedule"`), each with `<p class="caption" role=status_role>{caption}</p>` where `let status_role = status.then_some("status");` (same as the current placeholder; attribute omitted when false). No duplicate IDs in fallback.
   - Optional small helpers for repeated range `<select>` or hidden inputs are fine, but keep markup readable.
3. **Query reading:** at top of `DashboardPage`:
   ```rust
   let query = leptos_router::hooks::use_query_map();
   let (raw_range, raw_from, raw_to, raw_srange, raw_sfrom, raw_sto) = query.with(|p| (
       p.get("range").unwrap_or_default(),
       p.get("from").unwrap_or_default(),
       p.get("to").unwrap_or_default(),
       p.get("srange").unwrap_or_default(),
       p.get("sfrom").unwrap_or_default(),
       p.get("sto").unwrap_or_default(),
   ));
   ```
   Keep `Resource::new(|| (), ...)` and `load_snapshot` unchanged.
4. **View (inside `<main class="content">`):**
   - `<Title>`, all existing `<Stylesheet>` links, `dash-layout`, `Sidebar active="dashboard"`, `main` wrapper, `Topbar title="Dashboard" subtitle="Welcome back " search_action="/search" search_value=String::new()`, toast stay **byte-identical**.
   - `<Suspense fallback=...>`: fallback = `<div class="dash-overview"><p class="overview-greeting" id="greeting"></p>{dash_placeholder("Loading your dashboard...", true)}</div>`.
   - `data.get()` `None` (no session) → greeting empty p + `<div class="dash-overview">...{dash_placeholder("This information is temporarily unavailable.", false)}</div>` (wrap placeholder in `dash-overview` or inside; ensure fallback and real share class names).
   - `Some(snap)`:
     - Derive real values with the pure helpers: `now = now_epoch_secs()`, `today = ist_day_from_epoch(now)`, display name same as before (`profile.full_name` → jwt display name → "Student"), `greeting_text = format!("Good {}, {}", greeting_for_hour(ist_hour_from_epoch(now)), name)`, `activity_range = resolve_activity_range(&raw_range, &raw_from, &raw_to, today)`, `schedule_range = resolve_schedule_range(&raw_srange, &raw_sfrom, &raw_sto, today)`, `activity = summarize_activity(&snap.attempts, &activity_range)`, `courses = ranked_course_rows(&snap)`, `overall = overall_completion(&courses)`, `in_progress = in_progress_count(&courses)`, `lessons_done = completed_lessons_count(&courses)`, `upcoming_total = upcoming_count(&snap.competitions)`, `schedule_items = upcoming_in_range(&snap.competitions, &schedule_range)` (iterate and `.take(3)` in view), `featured = courses.first().copied()`.
     - Use `clone()`d Strings in attributes; format points with `indian_grouped(value.round() as i64)`; prices with `format_price_inr`; course slugs with `course_slug_of`; language name with `dash_lang_name`.
   - **Greeting row** (above grid): `<div class="dash-greeting">` with `<p class="overview-greeting" id="greeting">{greeting_text}</p>` and real IST date chip:
     ```html
     <div class="dash-date-chip" role="group" aria-label=format!("Today, {} {}", weekday_name(today), format_day_month_year(today))>
       <span class="dash-date-day">{format!("{:02}", ymd_from_day_number(today).2)}</span>
       <span class="dash-date-meta">
         <span class="dash-date-weekday">{weekday_name(today)}</span>
         <span class="dash-date-month">{month_name(m)} {year}</span>
       </span>
     </div>
     ```
   - **Activity card** `<section class="panel dash-card dash-activity" id="activityCard" aria-labelledby="dashActivityTitle">`:
     - One `<form class="dash-range-form" method="get" action="/dashboard">`:
       - Cross-preserve schedule params: if `!raw_srange.is_empty()` hidden `srange`; same `sfrom`, `sto`.
       - When `activity_range.preset == "custom"`: `<div class="dash-custom-dates">` with two `<div class="field dash-date-field"><label for="activityFrom">"From"</label><div class="control"><input id="activityFrom" name="from" type="date" value=format_iso_day(activity_range.start) /></div></div>`, same `activityTo`/`name="to"` value `format_iso_day(activity_range.end)`, and `<button class="btn btn-solid btn-sm" type="submit">"Apply"</button>`. Else render hidden inputs `<input type="hidden" name="from" value=format_iso_day(activity_range.start) />` and `name="to"` with `activity_range.end` (so choosing Custom in the select submits the current range as seed).
       - Head: `<div class="panel-head dash-card-head"><h2 id="dashActivityTitle">"Activity"</h2><div class="dash-range-control"><label class="sr-only" for="activityRange">"Activity date range"</label><select class="select dash-range-select" id="activityRange" name="range">` options: `value="7d" selected=activity_range.preset == "7d"` "Last 7 days"; `value="30d"` "Last 30 days"; `value="custom"` "Custom dates". Close tags properly.
     - If `activity_range.notice`: `<p class="dash-range-notice" role="status">{notice}</p>`.
     - Stat row: `<div class="dash-stat-row">` → `<div class="dash-stat-main"><p class="dash-stat-value" id="activityTotal">{indian_grouped(activity.total_points.round() as i64)}</p><p class="stat-label">"Points earned"</p></div>` and `<p class="dash-stat-side caption">"{} points from {} submission(s) between {} and {}; previous {} days: {} points from {} submission(s)." with formatted values; use singular/plural correctly ("1 submission" vs "2 submissions").` Include selected range text via `format_day_range(activity_range.start, activity_range.end)`; label clarity: e.g. `"3 submissions in 14–20 Dec 2026 (previous 7 days: 12 points from 2 submissions)"`.
     - Chart: `{dash_activity_chart(&activity, &activity_range)}`.
     - By course section: `<div class="dash-by-course">` `<h3 class="dash-subhead">"By course"</h3>`; if `courses.is_empty()` → `<p class="caption">"Enroll in a course to see your progress by course. " <a class="panel-link" href="/courses">"Browse courses →"</a></p>`; else `<ul class="dash-course-list">` with `courses.iter().take(5)`, each `<li class="dash-course-row">`: `<span class=format!("dash-lang-tile {}", dash_lang_tint(course.programming_language.as_deref())) aria-hidden="true">{first 2 chars of dash_lang_name(...) uppercased}</span>` + `<span class="dash-course-meta"><span class="dash-course-name">{title}</span><span class="caption">{format!("{} of {} lessons", done, total)}</span></span>` + `<span class="dash-course-pct">{format!("{percent}%")}</span>`. Title fallback "Untitled course" if empty.
   - **Progress card** `<section class="panel dash-card dash-progress" id="progressCard" aria-labelledby="dashProgressTitle">`:
     - Head `<div class="panel-head dash-card-head"><h2 id="dashProgressTitle">"Progress"</h2></div>`.
     - If `courses.is_empty()`: `<div class="dash-stat-row">` value `"—"` + `<p class="stat-label">"Overall completion"</p>` and `<p class="caption dash-stat-side">"No enrolled courses yet."</p>`; rings area `<p class="caption dash-progress-empty">"Enroll in a course to see your progress rings."</p>`. Else stat row: value `{format!("{}%", overall.0)}`, label "Overall completion", side caption `format!("{} of {} lessons completed", overall.1, overall.2)`; rings `<div class="dash-rings">` with `courses.iter().take(3)` → `dash_progress_ring(progress_percent(*progress), &title)` (title fallback "Untitled course").
     - Counts strip always: `<div class="dash-counts">` three `<div class="dash-count"><span class="dash-count-value">{n}</span><span class="stat-label">{label}</span></div>`: (`in_progress`, "In Progress"), (`lessons_done`, "Lessons Completed"), (`upcoming_total`, "Upcoming").
   - **Course card** `<section class="panel dash-card dash-course" id="courseCard" aria-labelledby="dashCourseTitle">`:
     - Head `<div class="panel-head dash-card-head"><h2 id="dashCourseTitle">"Course"</h2></div>`.
     - If `featured` None → `<p class="empty-state">"You have no enrolled courses yet. " <a class="panel-link" href="/courses">"Browse courses →"</a></p>`.
     - Some `(course, progress)`: `<div class="dash-featured">`:
       - `<h3 class="dash-featured-title">{title}</h3>`
       - `<div class="dash-tags">`: language badge `<span class="badge">{dash_lang_name(...)}</span>`; level badge when level non-empty `<span class="badge">{level}</span>`; if both empty/language "Other" still render language badge? Render language badge only when `course.programming_language` trimmed non-empty, level badge only when non-empty; if neither, omit `.dash-tags`.
       - Description when non-empty: `<p class="dash-featured-desc">{description}</p>`.
       - Facts strip `<div class="dash-facts">` two `.dash-fact` columns: (1) `<span class="stat-label">"Learners"</span>` + `<span class="dash-fact-value">{learner_counts.get(&course.id).map(|n| indian_grouped(*n)).unwrap_or_else(|| "—".to_string())}</span>` (no fabricated avatars); (2) `<span class="stat-label">"Progress"</span>` + `<div class="dash-fact-progress"><div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow=format!("{}", percent.min(100)) aria-label=format!("{title} progress")><span class="progress-bar" style=format!("width: {percent}%;")></span></div><span class="dash-fact-pct">{format!("{percent}%")}</span></div>`.
     - CTA `<a class="btn btn-solid dash-featured-cta" href=format!("/courses/{}?resume=1", course_slug_of(course)) aria-label=format!("Continue learning {title}")>"Continue Learning →"</a>` rendered only when Some.
   - **Schedule card** `<section class="panel dash-card dash-schedule" id="scheduleCard" aria-labelledby="dashScheduleTitle">`:
     - `<form class="dash-range-form" method="get" action="/dashboard">`: cross-preserve activity params (hidden `range`, `from`, `to` only when corresponding raw query string non-empty). Custom dates: if `schedule_range.preset == "custom"` → `.dash-custom-dates` with `scheduleFrom` (`name="sfrom"`, value `format_iso_day(schedule_range.start)`), `scheduleTo` (`name="sto"`, value `format_iso_day(schedule_range.end)`), Apply button (same field/control markup as activity, labels "From"/"To"). Else hidden `sfrom`/`sto` seeds from the current resolved range: `7d` → `format_iso_day(schedule_range.start)` / `format_iso_day(schedule_range.end)` (today..today+6), `30d` → start/end (today..today+29), `all` (and invalid-custom fallback, which has preset `all`) → `format_iso_day(today)` / `format_iso_day(today + 29)`. Head: `<div class="panel-head dash-card-head"><h2 id="dashScheduleTitle">"Schedule"</h2><div class="dash-range-control"><label class="sr-only" for="scheduleRange">"Schedule date range"</label><select class="select dash-range-select" id="scheduleRange" name="srange">` options: `all` "All upcoming", `7d` "Next 7 days", `30d` "Next 30 days", `custom` "Custom dates", selected on `schedule_range.preset`.
     - If notice: `<p class="dash-range-notice" role="status">{notice}</p>`. If preset != "all": `<p class="caption">"Start dates: {}" with format_day_range(schedule_range.start, schedule_range.end)</p>`.
     - Items: if `schedule_items` empty (after filtering) → `<div class="empty-state dash-schedule-empty" id="scheduleEmpty">"No upcoming competitions in this date range."</div>` (for preset all: "There are no upcoming competitions right now." — choose based on preset == "all"). Else `<div class="dash-schedule-grid">` with `schedule_items.iter().take(3).map(|comp| ...)`: `<article class="dash-event">`:
       - Top row `<div class="dash-event-top"><span class="status status-done-soft">"Upcoming"</span><span class="dash-event-points">{format!("{} pts", indian_grouped(comp.points_available))}</span></div>`.
       - `<h3>{comp.title}</h3>`.
       - `<p class="dash-event-when">{format!("Starts {}", ist_datetime_text(&comp.start_at))}</p>`; if `registration_deadline` is Some non-empty trimmed: `<p class="caption">"Registration closes " {ist_datetime_text(deadline)}</p>`.
       - Tags `<div class="dash-event-tags">`: if `comp.prize_inr > 0` → `<span class="badge">"{format_price_inr(comp.prize_inr as f64)} prize"</span>`; fee → if `comp.entry_fee_inr > 0` `<span class="badge">"{format_price_inr(comp.entry_fee_inr as f64)} entry"</span>` else `<span class="badge">"Free entry"</span>`; if `comp.is_registered` → `<span class="status status-done">"Registered"</span>`.
       - No "View" buttons required; no dead controls.

**Verification:** `cargo test --manifest-path frontend/leptos-app/Cargo.toml --lib --features ssr dashboard_` pass; `cargo check --manifest-path frontend/leptos-app/Cargo.toml --features ssr` exit 0 (no new warnings in touched code); `cargo check --manifest-path frontend/leptos-app/Cargo.toml --lib --no-default-features --features hydrate --target wasm32-unknown-unknown` exit 0 (proves no chrono/js_sys misuse in wasm); `git diff --check`; commit `feat(dashboard): rebuild dashboard page with live activity, progress, course and schedule cards`.

---

## Task 4: Rewrite page-overview.css for the new dashboard

**Files:** `frontend/static/assets/raycast/page-overview.css` only.

**What:** Replace the entire file with tokens-only CSS for the new markup from Task 3 (all old dashboard selectors removed; confirm none are used elsewhere with `rg` before deleting). Keep `.overview-greeting` (white, `var(--text-20)`, weight 400, line-height 1.3, margin 0). Required classes (exact names as emitted by Task 3):
- Layout: `.dash-overview` (grid gap `var(--space-20)`, min-width 0), `.dash-greeting` (flex, wrap, center, space-between, gap 16), `.dash-grid` (grid, columns `minmax(0,1.25fr) minmax(0,1fr) minmax(0,1fr)`, gap `var(--space-16)`, align-items stretch), `.dash-card` (flex column, gap `var(--space-16)`, min-width 0), `.dash-card-head` (margin-bottom 0), `.dash-schedule` (grid-column 1 / -1).
- Date chip: `.dash-date-chip` (inline-flex center gap 10, padding 6px 12px, border `1px solid var(--line-soft)`, radius `var(--radius-12)`, background `var(--wash-1)`), `.dash-date-day` (white, `var(--text-24)`, weight 500, line-height 1, tabular-nums), `.dash-date-meta` (grid gap 1px), `.dash-date-weekday` (Ash, 12px/500), `.dash-date-month` (Ash, Geo Mono? use `var(--font-geistmono)`, 10px, uppercase, letter-spacing .06em).
- Range forms: `.dash-range-form` (grid, gap `var(--space-12)`), `.dash-range-control` (display flex, justify-content flex-end, min-width 0), `.dash-range-select` (width auto, min-width 136px), `.dash-range-notice` (margin 0, Ash, `var(--text-11)`, line-height 1.4), `.dash-custom-dates` (flex, wrap, align-items flex-end, gap 8px), `.dash-date-field` (flex 1 1 132px, min-width 0), `.dash-custom-dates .btn` (min-height 36px), `.dash-custom-dates .control input` (color-scheme dark).
- Activity: `.dash-stat-row` (flex, align-items center, flex-wrap wrap, gap `var(--space-16)`), `.dash-stat-main` (grid, gap 4px), `.dash-stat-value` (white, `var(--text-24)`, weight 400, line-height 1.05, tabular-nums), `.dash-stat-side` (flex 1 1 160px, min-width 0, margin 0, padding-left `var(--space-16)`, border-left `1px solid var(--line-soft)`), `.dash-by-course` (border-top `1px solid var(--line-soft)`, padding-top `var(--space-16)`, display grid, gap `var(--space-8)`, margin-top auto), `.dash-subhead` (margin 0, Mist, `var(--text-12)`, weight 500), `.dash-course-list` (list-style none, margin 0, padding 0, display grid), `.dash-course-row` (flex, center, gap `var(--space-12)`, padding `var(--space-10)` 0, border-top `1px solid var(--line-soft)`, min-width 0), `.dash-course-row:first-child` (border-top 0, padding-top 2px), `.dash-course-row:last-child` (padding-bottom 0), `.dash-course-meta` (flex 1, min-width 0, display grid, gap 2px), `.dash-course-name` (white, `var(--text-13)`, weight 500, line-height 1.3, ellipsis), `.dash-course-pct` (flex none, Mist, mono, `var(--text-10)`, tabular-nums).
- Language tile: `.dash-lang-tile` (flex none, grid place-items center, 36px circle, border `1px solid var(--line-soft)`, background Obsidian, color Mist, mono 10px, letter-spacing .04em) + tint variants `.dash-lang-tile.media-python-sm` (radial cobalt-edge → deep-space), `.dash-lang-tile.media-java-sm` (radial ember-hush → Ink), `.dash-lang-tile.media-c-sm` (radial wash-4 → Obsidian) — same allowed media washes as the retired helper.
- Chart: `.dash-chart` (display block, width 100%, height auto), `.dash-chart-base` (stroke `var(--line-soft)`, stroke-width 1), `.dash-chart-area` (fill rgba(230,230,230,.08)), `.dash-chart-line` (fill none, stroke `var(--color-mist)`, stroke-width 2, round joins/caps), `.dash-chart-line-prev` (fill none, stroke `var(--color-smoke)`, stroke-width 1.5, stroke-dasharray 4 4, round joins), `.dash-chart-dot` (fill `var(--color-pure-white)`, stroke `var(--color-ink)`, stroke-width 1), `.dash-chart-dot-prev` (fill `var(--color-ash)`), `.dash-chart-axis` (position relative, height 16px, margin-top 2px), `.dash-chart-tick` (position absolute, top 0, transform translateX(-50%), Ash, mono 10px, white-space nowrap; `:first-child` translateX(0); `:last-child` translateX(-100%)), `.dash-chart-legend` (list-style none, margin 0, padding 0, flex wrap, gap `var(--space-16)`, Ash, 11px), `.dash-legend-line` / `.dash-legend-line-prev` (inline-block 14px×2px swatches; solid Mist vs dashed/Smoke), `.dash-chart-empty` (padding `var(--space-20)`).
- Progress: `.dash-rings` (grid, 3 equal columns, gap `var(--space-8)`), `.dash-ring-item` (grid, justify-items center, gap `var(--space-6)`, min-width 0), `.dash-ring` (position relative, display grid, place-items center, width clamp(56px, 100%, 84px), aspect-ratio 1), `.dash-ring svg` (width/height 100%, display block), `.dash-ring-track` (fill none, stroke Graphite, stroke-width 7), `.dash-ring-fill` (fill none, stroke Mist, stroke-width 7, stroke-linecap round), `.dash-ring-value` (absolute, white, 12px/500, tabular-nums), `.dash-ring-label` (max-width 100%, ellipsis, Ash, 11px, center), `.dash-progress-empty` (margin 0), `.dash-counts` (grid 3 equal columns, border-top `1px solid var(--line-soft)`, padding-top `var(--space-16)`, margin-top auto), `.dash-count` (grid gap 4px, padding-left `var(--space-12)`, border-left `1px solid var(--line-soft)`, min-width 0), `.dash-count:first-child` (padding-left 0, border-left 0), `.dash-count-value` (Mist, `var(--text-18)`, weight 500, line-height 1.2, tabular-nums), `.dash-count .stat-label` (white-space normal, line-height 1.3).
- Course: `.dash-featured` (grid, gap `var(--space-12)`, align-content start, flex 1), `.dash-featured-title` (margin 0, white, `var(--text-16)`, weight 500, line-height 1.25), `.dash-tags` (flex wrap gap 6px), `.dash-tags .badge` (neutral: background `var(--wash-2)`, color Mist? DESIGN badges Graphite fill white; keep shared `.badge` and only `justify-self`/spacing if needed), `.dash-featured-desc` (margin 0, Ash, `var(--text-12)`, line-height 1.5, 3-line clamp), `.dash-facts` (grid, columns `minmax(0,1fr) minmax(0,1.2fr)`, gap `var(--space-16)`, padding `var(--space-12)` 0, border-top + border-bottom `1px solid var(--line-soft)`), `.dash-fact` (grid gap 6px, min-width 0), `.dash-fact-value` (white, `var(--text-13)`, weight 500, tabular-nums), `.dash-fact-progress` (flex, center, gap 8px), `.dash-fact-progress .progress` (flex 1, min-width 0), `.dash-fact-pct` (flex none, Mist, mono, `var(--text-10)`, tabular-nums), `.dash-featured-cta` (width 100%, text-decoration none, margin-top auto).
- Schedule: `.dash-schedule-grid` (flex, gap 0, align-items stretch), `.dash-event` (flex 1 1 0, min-width 0, display grid, gap `var(--space-6)`, align-content start, padding 0 `var(--space-16)`, border-left `1px solid var(--line-soft)`), `.dash-event:first-child` (padding-left 0, border-left 0), `.dash-event:last-child` (padding-right 0), `.dash-event-top` (flex, center, space-between, wrap, gap 8px), `.dash-event-points` (Mist, mono, `var(--text-10)`, letter-spacing .04em, nowrap), `.dash-event h3` (margin 0, white, `var(--text-13)`, weight 500, line-height 1.35), `.dash-event-when` (margin 0, Ash, `var(--text-11)`, line-height 1.45), `.dash-event .caption` (margin 0), `.dash-event-tags` (flex wrap gap 6px, margin-top 4px), `.dash-schedule-empty` (width 100%).
- Responsive:
  - `@media (max-width: 860px)`: `.dash-grid` 2 equal columns; `.dash-activity` grid-column 1 / -1.
  - `@media (max-width: 720px)`: `.dash-grid` 1 column; `.dash-activity` grid-column auto; `.dash-schedule-grid` flex-direction column, gap `var(--space-12)`; `.dash-event` flex none, padding `var(--space-12)` 0 0, border-left 0, border-top `1px solid var(--line-soft)`; `.dash-event:first-child` padding-top 0, border-top 0; `.dash-event:last-child` padding-right 0.
  - `@media (max-width: 480px)`: `.dash-greeting` align-items flex-start; `.dash-stat-row` flex-direction column, align-items flex-start; `.dash-stat-side` padding-left 0, border-left 0, padding-top `var(--space-8)`, border-top `1px solid var(--line-soft)`, flex-basis auto; `.dash-facts` 1 column, gap `var(--space-12)`; `.dash-rings` gap `var(--space-4)`; `.dash-custom-dates` flex-direction column, align-items stretch; `.dash-custom-dates .btn` width 100%; `.dash-range-select` min-width 0, max-width 152px; `.dash-date-chip` padding 4px 10px.
- Rules: every color/space/radius/font from tokens.css `var(--...)`; the only raw color values allowed are the translucent `rgba(230,230,230,.08)` chart area fill (mirrors retired CSS) and existing token vars; no coral, no box-shadows on cards, no nested backgrounds inside cards, add short header comment updated for the new dashboard.
- No animations beyond shared transitions; respect shared focus styles (don't remove outlines).

**Verification:** `git diff --check` clean; `rg -n '#[0-9a-fA-F]{3,8}' frontend/static/assets/raycast/page-overview.css` returns nothing; every class emitted by Task 3 has a rule (spot-check with `rg 'class="' app.rs` around DashboardPage); `cargo check --manifest-path frontend/leptos-app/Cargo.toml --features ssr` exit 0 (no code change expected). Commit `style(dashboard): restyle dashboard cards for the new overview layout`.

---

## Controller verification (not a subagent task)
1. Review each task diff via fresh task reviewer before moving on; ledger in `.superpowers/sdd/`.
2. After all tasks: final whole-branch review; then stop any running `edunexa.exe` on :3000, run `cargo leptos build --release` in worktree `frontend/leptos-app`, launch the worktree release binary with `LEPTOS_OUTPUT_NAME=edunexa`, `LEPTOS_SITE_ADDR=127.0.0.1:3000`, working directory worktree `frontend/leptos-app`.
3. Live verify signed-in `/dashboard` at 1440/1120/960/640/420: no horizontal overflow, cards render real user data, range selects change URL query and displayed numbers, Custom dates + Apply works and invalid custom range shows notice, schedule filter works, links point to `/courses/<slug>?resume=1`, hydration has 0 console errors. Verify SSR output without cookie still redirects (307) as before.
4. Report to user; do not push or open PR without asking.
