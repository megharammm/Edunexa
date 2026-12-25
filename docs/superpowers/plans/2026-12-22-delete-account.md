# Permanent Account Deletion Implementation Plan
**Goal / approved spec:** Slide, display the full signed-in email, require exact entry and explicit confirmation, delete immediately and sign out.
**Architecture:** Settings posts to Axum. Supabase authenticates the JWT and performs one conditional delete.
**Stack:** Leptos, glass island, Rust, PostgreSQL.
## Constraints and review focus
Reject whitespace, case differences, changed account, replay and cross-site posts. Never modify shared content.
### Task 1: Account deletion
- [x] Exercise supabase/tests/delete_my_account.sql against disposable auth fixtures.
- [x] Add delete_my_account(expected_id uuid, confirmation text) returning boolean and call from src/main.rs; clear cookies only on true.
- [x] Connect src/app.rs and glass-island/src/island.tsx; verify cancel, mismatch and submit.
- [x] Run SSR tests, SSR and hydrate checks and cargo leptos build --release.
