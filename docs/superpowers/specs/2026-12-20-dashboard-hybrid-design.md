# Hybrid student dashboard

Goal: help a student resume learning, see recent effort and choose a reachable next milestone. Keep the existing navigation, dark DESIGN.md tokens, competition filters and schedule. All syllabus, lesson text, practice, assessment and completion rules are read-only. No writes to learner records, rewards or schema.

## Approaches

Analytics alone leaves competition-free accounts looking inactive. A rewards-first layout needs a reward economy and distracts from the course. The selected hybrid puts resume and personal milestones first and keeps competition details available below.

## Experience

1. Under the greeting, give the featured course one prominent Continue Learning action using the existing resume URL. Show completed/total and a segmented track with quarter marks. Highlight the next quarter threshold rounded up to whole lessons, skip duplicate thresholds, and celebrate completion at 100%. Prefer an unfinished enrollment over a finished one. If all are finished offer course review; if none, Browse courses.
2. Beside it, show Today's goal: complete one lesson. A seven-day strip shows completion days ending today. A check replaces the open marker after a recorded completion. Show current and best runs of consecutive completion days only with reliable history; a run ending yesterday stays current until today ends. No countdowns or penalties.
3. Learning activity: a 12-week calendar (current IST week and 11 preceding weeks, Monday first). Hide future days. Use four neutral intensities for 0, 1, 2 and 3+ completions. Provide date/count details on focus, tap or hover and an accessible text summary. Compare the last seven IST dates with the preceding seven. Use actual completed lesson dates only; label the metric precisely.
4. Retain overall progress and course breakdown. Derive milestone badges from verified completions (first lesson, five lessons, first finished course); label upcoming thresholds. Show personal competition rank and gap to next higher score only if supported by complete ranking data. Keep activity date controls, prior period and schedule; compact empty states and preserve filter behavior.

## Data and checks

Read existing student-scoped lesson progress including completed_at. Verify permissions, pagination, timestamp semantics and correspondence with course progress before using history. Count distinct lessons, never infer dates from totals. If unavailable or incomplete, show verified totals and a brief history-unavailable message; suppress unsupported streaks, goals and comparisons. No invented examples in production.

Use thin separators, Mist progress accents, brief single-run track fills and checkmark transitions, no looping effects. Respect reduced motion. Stack in reading order on mobile. Keep keyboard access and visible focus. Test no enrollment, partial and complete courses, missing history, duplicate rows, IST midnight and week boundaries, populated/empty competitions, filters and five widths (1440/1120/960/640/420). Check SSR and hydrate separately, run library tests and build with cargo-leptos.
