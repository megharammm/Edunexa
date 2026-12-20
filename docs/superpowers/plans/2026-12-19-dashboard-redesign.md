# Dashboard redesign (Stringly reference) - 2026-12-19

**Goal:** Restyle only the Dashboard page content to the reference layout: greeting, main column with Continue Learning and Recommended for You card grids, right rail with Personal Progress, Upcoming competitions and Leaderboard.

**Constraints (Global):**
- Only `DashboardPage` + dashboard-only helpers in `frontend/leptos-app/src/app.rs` and `frontend/static/assets/raycast/page-overview.css`.
- Follow `DESIGN.md` (dark-only, Ink cards, hairline borders, 16px radius, Mist primary, achromatic except allowed coral, mono only for metadata, 8px grid, 13-15px app type).
- Real data only from `SnapshotData`; never invent metrics, ratings or counts.
- Keep the app shell (sidebar/topbar) unchanged.
- No new JS, no new dependencies, no dead controls, no emoji.
- No commits or pushes.

**Task 1: Implement the dashboard layout and cards**
- Rewrite the DashboardPage content area into a two-column grid (`.dash-dash` style class) with the five panels above.
- Continue Learning: up to 3 enrolled courses, 16:9 media well, lessons badge, title, level caption, progress bar + %, Continue link with ?resume=1.
- Recommended for You: up to 3 non-enrolled catalogue courses, media well, level badge, title, 2-line description, View course link.
- Personal Progress: avatar + name + rank pill, skill bars aggregated per language, practice trend chart, streak pill and last submission caption.
- Upcoming competitions and Leaderboard: reuse existing rows and empty states.
- CSS in page-overview.css following DESIGN.md tokens.
- `git diff --check` clean.

**Task 2: Verify (controller)**
- `cargo leptos build --release` exit 0, restart server.
- Live check at 1440/1120/960/640/420: no horizontal overflow, grid collapses to one column, all panels render with real data.
- Impeccable detector over the changed files.
