# PR #41 Staging Student Smoke Test Report

## Final verdict
**BLOCKED — AUTHENTICATED TESTING NOT POSSIBLE TO COMPLETE FULLY**

A real non-admin staging student session was used for partial smoke testing (browser attached, staging confirmed). Core access/navigation checks passed for 8/9 courses; Python Intermediate lessons remain unpublished (0/37) and therefore not student-testable. Sign-out/sign-in persistence and full lesson-completion/Python Run-Check UI confirmation remain incomplete.

## Environment / scope
- Worktree: `D:\Edunexa-unified-v2-integration`, branch `feat/unified-v2-course-experience`, HEAD `1cbb0137278173775dfd0e78a6dc35b48d52a669`
- PR: #41 open, base `develop`, head SHA matches, not merged
- Staging only: `EDUNEXA_ENV=staging`, Supabase ref `xdamlrvffgywbxwhacsv` confirmed (no production). Local app `http://127.0.0.1:3003`.
- Student account: verified non-admin staging account used (identity not recorded; no credentials/tokens/cookies saved). Admin session was not used as student.

## Evidence (actual student session)

| Check | Result | Evidence |
|---|---|---|
| Student non-admin (/admin/courses denied) | PASS | Student navigating to `/admin/courses` saw "Access denied" / "This signed-in account does not have course administrator access" |
| Catalogue shows all 9 courses | PASS | All 9 cards visible; all enrolled via normal enroll endpoint; after reload all 9 showed Continue |
| Enrollment state persists after refresh | PASS | After reload all 9 remained enrolled (Continue shown) |
| Overview loads (Python Basic) | PASS | Title/overview loaded, Continue learning present, 0 of 7 completed |
| Overview loads (Python Intermediate) | PASS (overview) | Title/overview loaded; no Continue learning (0 published lessons) |
| Overview loads (Python Advanced) | PASS | Title/overview loaded, Continue learning, 0 of 39 completed |
| Overview loads (C Basic) | PASS | Title/overview loaded, Continue learning |
| Overview loads (C Intermediate) | PASS | Title/overview loaded, Continue learning |
| Overview loads (C Advanced) | PASS | Title/overview loaded, Continue learning |
| Overview loads (Java Basic) | PASS | Title/overview loaded, Continue learning |
| Overview loads (Java Intermediate) | PASS | Title/overview loaded, Continue learning |
| Overview loads (Java Advanced) | PASS | Title/overview loaded, Continue learning |
| Representative lesson loads (Python Basic) | PASS (after refresh) | First load showed transient "We couldn't load your account. Please refresh..." then refresh loaded V2 lesson "Type your first line of Python" |
| Representative lesson loads (Python Intermediate) | BLOCKED by publish state | "This lesson is not available right now..." (expected: 0/37 lessons published) |
| Representative lesson loads (Python Advanced) | PASS | V2 lesson loaded ("Decorators in Depth") |
| Representative lesson loads (C Basic) | PASS | V2 lesson loaded ("From Source to Running Program") |
| Representative lesson loads (C Intermediate) | PASS | V2 lesson loaded ("Functions and Prototypes") |
| Representative lesson loads (C Advanced) | PASS | V2 lesson loaded ("Bitwise Operations and Masks") |
| Representative lesson loads (Java Basic) | PASS | V2 lesson loaded ("Source to Screen: How Java Runs Your Code") |
| Representative lesson loads (Java Intermediate) | PASS | V2 lesson loaded ("Methods and Overloading") |
| Representative lesson loads (Java Advanced) | PASS | V2 lesson loaded ("Generics Fundamentals") |
| C/Java execution unavailable (server-side, student session) | PASS | POST guided-run as student: C Basic and Java Basic returned 200 `{"ok":false,"error":"unavailable",...,"feedback":"Code execution is not available for this course yet."}` |
| Python Run/Check (UI) | BLOCKED/PARTIAL | V2 editor/Run UI present on Python Basic lesson; automated fill+Run did not produce visible console result in this run (hydration/interaction timing). Server-side Python gate allows Python courses (code/tests). |
| Lesson completion (legitimate UI flow) | BLOCKED | Not completed end-to-end in automation; V2 scene progression not fully exercised |
| Progress persistence after refresh | PASS (partial) | Enrollment/progress overview state persisted after reload (Python Advanced remained 0 of 39 completed, Continue present) |
| Progress persistence after sign-out/sign-in | BLOCKED | Cannot log back in (no credentials) |
| Logout invalidates session | PASS | Logout redirected to `/login`; subsequent `/dashboard` redirected to `/login?redirect=/dashboard` |

## Python Intermediate publish state
- Admin read-only inspection: course Published/Free/6 modules/37 lesson rows; **0 published / 37 unpublished**. Final Project is present as last lesson (unpublished).
- No lessons published by this run. No SQL/manual flags. Existing enrollment/progress preserved.

## Automated regression (this session)
- `node --test frontend/tests/python-curriculum.test.mjs frontend/tests/python-guided.test.mjs frontend/tests/python-learning.test.mjs` — 56 pass / 0 fail
- `cargo check --features ssr` — pass
- `cargo test --lib --features ssr learn_v2` — 45 pass / 0 fail
- `cargo test --lib --features ssr guided` — 89 pass / 0 fail
- `cargo test --features ssr guided_endpoint` — 7 pass / 0 fail
- `cargo check --features hydrate --target wasm32-unknown-unknown` — pass
- `cargo leptos build --release` — pass
- `git diff --check` — pass

## Remaining owner actions
1. Sign back in as the non-admin student and confirm post-logout sign-in persistence (and complete a lesson end-to-end in UI).
2. Decide/publish Python Intermediate lessons (0/37 currently unpublished) via normal staging admin UI after validation; clarify Final Project publish intent.
3. Re-run Python Run/Check UI confirmation manually in V2 lesson (student session).
4. Review PR #41; do not merge without owner approval.

## Addendum (final student session — resumed after re-login)
- Staging app restarted with correct static assets (`EDUNEXA_ENV=staging`, `xdamlrvffgywbxwhacsv`); UI styling issue was caused by wrong `EDUNEXA_STATIC_DIR` in my earlier local start and was fixed.
- Same non-admin student session re-login confirmed: dashboard loaded, `/admin/courses` denied again ("Access denied"). Enrollment state persisted after re-login (all 9 courses still enrolled/Continue).
- Python Basic V2 lesson (Understanding Programming and Algorithms, Scene 1): Run code executed successfully in UI — console showed `Hello, Python!` and feedback "That is your first working Python program!" + "✓ Completed. You can edit and run it again any time." Continue became enabled. (Confirms Python Run/Check UI works.)
- Full lesson completion end-to-end (all scenes -> lesson marked complete -> course progress increment) was **not completed** in automation; course progress remained 0/7 after partial scene interaction.
- Python Intermediate lessons remain 0/37 published (admin read-only). No publish action taken.
- Session ended earlier by explicit logout test; post-logout invalidation confirmed. Sign-in persistence after fresh login confirmed.

## Addendum — Final student acceptance testing (PR #41, staging)
- Environment: worktree `D:\Edunexa-unified-v2-integration` (`feat/unified-v2-course-experience`, HEAD `1cbb013`), staging `http://127.0.0.1:3003` (Supabase ref `xdamlrvffgywbxwhacsv` confirmed via runtime config). Existing authenticated non-admin student session used; no credentials/tokens handled or recorded. No SQL/DB mutations, no publishing/content/code changes, no merge/push/deploy. Normal student progress writes + normal course enrollments only (see below).
- Screenshots captured during this pass: Intermediate lesson-complete screen; Intermediate overview at 2/36; Basic overview at 1/7; Advanced Scene 3 console error; catalogue (9 courses); C Basic execution-refusal console; Final Project workspace (7/7 steps, Run output ending "all checks passed").

### Before -> after progress (student account)
| Course | Before | After |
|---|---|---|
| Python Intermediate | 1 of 36 (M1 1/7) | **2 of 36** (M1 2/7) |
| Python Basic | 0 of 7 (M1 0/7) | **1 of 7** (M1 1/7) |
| Python Advanced | 0 of 39 | 0 of 39 (lesson incomplete — see bug B1; Scene 3 resume position persisted) |
| C Basic / Intermediate / Advanced | Not enrolled (0/0) | Enrolled via normal UI: 0/23, 0/21, 0/21 |
| Java Basic | Enrolled 0/22 | 0/22 (unchanged) |
| Java Intermediate / Advanced | Not enrolled (0/0) | Enrolled via normal UI: 0/21, 0/20 |

### Python Intermediate — PASS
- Overview: all **37 lesson links** present in order (36 lessons + Final Project), module counts M1 7 / M2 6 / M3 6 / M4 5 / M5 6 / M6 6 + Final Project.
- Representative Scene 1 loads verified for M2 (Classes and Objects), M3 (Reading and Writing Text Files), M4 (Import Mechanics), M5 (Searching), M6 (The Relational Model), plus Module 6 Assessment intro.
- **Full lesson completed: Flexible Signatures (M1 L2)** — all 8 scenes: Explain x2 (Back/Continue + scene-dot navigation verified), code Scenes 3-5 (Run + Check each), Quick check quiz (wrong answer showed explanation; correct showed feedback + explanation), Appendix expanded (common mistakes), Lesson review quiz correct. Completion screen: "Lesson complete! ... attempted 3 of 3 coding exercises and passed 3 of 3. You passed 2 of 2 knowledge checks." Finish lesson clicked -> saved.
  - Scene 3 average(*numbers): Run output `20.0` matches expected; Check: "Correct... \u2713 Completed".
  - Scene 4 merge kwargs: Run outputs both expected dicts; Check correct.
  - Scene 5 debug mutable default: Check on starter correctly failed with hint feedback ("Create the list only when nothing was passed"); after None-sentinel fix Run `['a'] ['b'] ['c']` and Check correct.
- Progress: 1/36 -> **2/36**, M1 1/7 -> 2/7, Continue now points to Lambdas and Functional Tools (1.3). Refresh + navigate away/return: progress retained (2/36).
- Final Project: `final-project?project=personal-finance-manager` opens Personal Finance Manager workspace; 7 cumulative steps listed/completed (pre-existing saved progress preserved), Previous-step navigation to Step 6 verified, Run Code on saved Step 7 code ends with `all checks passed`, fullscreen toggle enters/exits fullscreen. No steps were reset.

### Python Basic — PASS
- **Full lesson completed: Understanding Programming and Algorithms (M1 L1)** — resumed at Scene 2 from prior partial progress. Scene 2 turtle: both VAGUE and PRECISE required (Continue enables after both; precise draws the square). Scene 3 Play animation required. Scene 4 Translate required. Scene 5 code: start 6 -> Run `8`, Check correct; then start 10 -> Run `12` (completed state retained). Scene 6 quiz correct ("An ordered plan..."). Completion screen passed 2/2 coding + 1/1 checks; Finish saved. Progress 0/7 -> **1 of 7**, Continue -> Introduction to Python and Its Applications.

### Python Advanced — PARTIAL (bug B1, reproducible)
- Overview 0/39; representative lesson Decorators in Depth (M1 L1) Scene 1-2 navigation OK; Scene 3 code workspace present.
- **B1 (major): Scene 3 "Count calls as they happen" cannot be Run/Checked successfully.** Starter code itself uses `import functools` + `@functools.wraps` and function-attribute counter (`wrapper.calls`). Sandbox rejects both: (a) correct/starter code -> `PermissionError: ... not imports or unsafe operations outside the taught subset` on Run and Check; (b) no-import workaround -> `PermissionError: Attribute assignment is only supported on objects created from classes in this workspace, not 'function'` when setting `wrapper.__name__` (and the required `wrapper.calls` counter is the same operation). Expected output (call 1 / READY! / call 2 / GO!) is therefore unreachable in the current guided sandbox. Error feedback itself displays clearly (console error + guidance) — the defect is sandbox capability vs lesson requirement mismatch, not feedback rendering.
- Resume persistence: after navigating away and back, lesson resumed at Scene 3 (position persisted). Minor observation: after using Reset code (editor visibly restored to starter), navigating away/returning restored the pre-reset draft attempt instead of the starter — draft-save race/inconsistency, low impact.
- Recommendation: whitelist `functools` (and function-attribute assignment) for Advanced guided-run, or adapt the lesson to sandbox-supported constructs; then retest Scene 3. No content/code changes made in this QA pass.

### C / Java (6 courses) — PASS for access + refusal communication
- Catalogue: all 9 courses visible (Free). Java Basic was already enrolled; C Basic/Intermediate/Advanced + Java Intermediate/Advanced enrolled via normal "Enroll in this course" UI during this pass (percent/links appeared after enrollment), giving this student 9/9 enrollments.
- Overviews load with 4 modules each; representative Lesson 1.1 Scene 1 loads for all six (C Basic From Source to Running Program; C Intermediate Functions and Prototypes; C Advanced Bitwise Operations and Masks; Java Basic Source to Screen; Java Intermediate Methods and Overloading; Java Advanced Generics Fundamentals).
- Execution refusal (C Basic Scene 3 "Print the greeting", Java Basic Scene 3 "Print the greeting"): Run and Check both show console `unavailable` + **"Code execution is not available for this course yet."** — intentional behaviour communicated correctly; Continue remains disabled at code scenes (code-gated completion unavailable while execution is unavailable, by design).
- Module navigation on overviews (4 modules, lesson counts) verified via overview link counts: C-B 23, C-I 21, C-A 21, J-B 22, J-I 21, J-A 20.

### Technical checks
- Console (student tab, bounded retention): repeated **warnings** for preloaded-but-unused CSS (`page-competitions.css`, `page-profile.css`, `page-settings.css`, `page-overview.css`, `page-admin.css`) — minor/perf only. Retained errors: 2 historic entries (one 503, one ERR_CONNECTION_CLOSED) from the long-lived tab (server-restart era); **no >=400 responses in retained network requests** during this pass.
- Network: guided-run POSTs (C/Java refusal) 200; learning-state POSTs 200 (progress saves); no progress-saving errors observed. Completion verified functionally via overview increments (Intermediate 1->2, Basic 0->1) rather than endpoint inspection alone.
- Auth: student session valid throughout; admin pages remain server-enforced (see Phase 2). Minor: student header/sidebar shows a "Course administration" nav link (server still denies access) — cosmetic.
- No duplicate completion observed: each Finish click incremented progress exactly once; re-opening completed lessons shows completed state.
- Assets: CSS/JS/static assets loaded (no broken-asset errors in retained network); unexpected redirects: none beyond expected enroll->catalogue and sign-out->login flows.

### Sign-out / sign-back
- Sign out (Settings -> Sign out): PASS — lands on `/login`; subsequent `/dashboard` redirects to `/login?redirect=/dashboard`.
- **Manual sign-back + post-login persistence re-check: PENDING owner action.** Agent must not handle credentials. Owner: sign back in manually as the same non-admin student, then confirm Intermediate still 2/36 (Continue -> Lambdas) and Basic still 1/7. Refresh/away-return persistence already PASS pre-sign-out.

### Verdict
**PARTIAL — NOT YET READY FOR OWNER MERGE APPROVAL**
- Intermediate + Basic acceptance PASS (full lessons completed, Run/Check/quiz/feedback/progress all verified). C/Java access + refusal communication PASS as designed.
- Blockers to full PASS: (1) **B1 Advanced sandbox mismatch** makes at least Decorators in Depth Scene 3 impossible via Run/Check; (2) sign-back persistence check pending owner manual sign-in.
- Recommended owner actions: fix/whitelist Advanced sandbox capabilities (or adapt lesson) and retest; manually sign back in as student and confirm persisted progress; then final merge decision on PR #41. No merge/push/deploy performed.

### Addendum — Post-sign-out manual sign-back check (inconclusive: account changed)
- After owner manual sign-in, the student tab reached Dashboard successfully on staging (runtime ref `xdamlrvffgywbxwhacsv`).
- Progress observed for the **currently signed-in account**: Python Intermediate **0 of 36** (M1 0/7, Continue -> Functions Are Values 1.1), Python Basic **0 of 7** (Continue -> 1.1), Python Advanced 0/39, Final Project **0 of 7 steps** (Step 1, no completed steps).
- Comparison: completion tests were performed under a session showing Intermediate 2/36 + Final Project 7/7 and Basic 1/7 immediately before sign-out. The post-sign-in account identity differs from the completion-test session. The uniform reset (lessons + project steps) is consistent with a **different user account**, rather than proven server-side loss for the original account.
- Therefore sign-out/sign-in persistence for the completion-test account remains **UNVERIFIED**, not failed. Refresh/away-return persistence within the original session was PASS (2/36 and 1/7 retained).
- Required to close: sign out and manually sign back in with the **same** non-admin student account used for the completion tests (the session that showed Intermediate 2/36 / Basic 1/7), then re-check. Agent must not handle credentials.
- Verdict unchanged: **PARTIAL** (B1 Advanced sandbox mismatch + this pending same-account sign-back verification). No progress was deleted/reset by QA; no data mutations beyond normal student completions/enrollments on the test account.

### Addendum — Second post-sign-in check (still inconclusive)
- Re-checked after owner "continue": signed-in account is unchanged from the previous post-sign-in check (same display account; staging ref `xdamlrvffgywbxwhacsv` confirmed).
- Progress for current account remains: Intermediate **0/36** (Continue -> Functions Are Values), Basic **0/7**, Final Project **0/7 steps**.
- This still does not match the completion-test session (Intermediate 2/36, Basic 1/7, Final Project 7/7 before sign-out), so cross-account comparison cannot prove or disprove server persistence for the test account.
- No progress was deleted by QA. Verdict remains **PARTIAL** pending same-account sign-back (or owner confirmation that the currently signed-in account is the designated student account, in which case completions must be re-run under it).

### Addendum — Completions re-run under designated student account (owner-confirmed)
- Owner confirmed the currently signed-in account is the designated non-admin student account. The earlier completion-test session was a different account, so those completions (Intermediate 2/36, Basic 1/7 under that session) do not appear here.
- **Python Intermediate — Flexible Signatures re-completed under designated account:** Scenes 1-2 navigation; Scene 3 Run 20.0 + Check Correct; Scene 4 Run both expected dicts + Check Correct; Scene 5 debug Run/Check Correct (None sentinel); Scene 6 quiz Correct; Scene 7 appendix passed; Scene 8 quiz Correct; Finish lesson saved. Progress for designated account: **0/36 -> 1/36** (M1 1/7; completed lesson is 1.2 while 1.1 remains incomplete, so Continue correctly points to Functions Are Values 1.1).
- **Python Basic — Understanding Programming and Algorithms re-completed under designated account:** resumed Scene 2; both turtle options -> Continue; Scene 3 Play; Scene 4 Translate; Scene 5 Run 8 + Check Correct, then start=10 Run 12; Scene 6 quiz Correct; Finish saved. Progress: **0/7 -> 1/7** (M1 1/7, Continue -> Introduction to Python and Its Applications). Refresh retains 1/7.
- Browser tab/session interruption occurred during the Intermediate redo completion click (wait timeout, tab closed); on reopening the dashboard the completion/progress (1/36) and authenticated session were intact — no blind repeat was performed and no duplicate increment occurred.
- Final sign-out/sign-back check under this designated account: sign-out performed next (see following owner manual sign-in). Refresh/away-return persistence within session: PASS for both courses.
- Verdict remains **PARTIAL** pending (a) same-account manual sign-back confirmation and (b) Advanced bug B1.

### Addendum — Same-account sign-back persistence verified (designated student)
- Owner manually signed back in with the designated student account after the redo sign-out. Same display account as the redo session; staging ref `xdamlrvffgywbxwhacsv` confirmed.
- Post-login progress (designated account): Python Intermediate **1 of 36** (M1 1/7, Continue -> Functions Are Values 1.1 — correct because completed lesson was 1.2), Python Basic **1 of 7** (M1 1/7, Continue -> Introduction to Python and Its Applications 1.2), Python Advanced 0 of 39. Dashboard also shows Basic 1/7 / goal met.
- **Sign-out/sign-in persistence: PASS** for the designated account (completions survive sign-out + manual sign-in, in addition to refresh/away-return PASS earlier).
- Technical spot-check after sign-back: no >=400 responses in retained network requests; one historic retained console error (502) from the long-lived tab — not reproduced in retained requests. Screenshots captured (Basic overview 1/7, Advanced overview 0/39).
- Remaining blocker is solely **B1 (Python Advanced sandbox mismatch)**. Final verdict remains **PARTIAL — not ready for merge approval** until B1 is fixed (whitelist functools/function-attribute assignment for Advanced guided-run, or adapt the lesson) and Scene 3 retested. All other acceptance areas pass: Intermediate full lesson + all-module access + Final Project, Basic full lesson, C/Java access with intentional execution-refusal communication, progress increments/Continue destinations, refresh and sign-out/sign-in persistence (designated account).

### Addendum — B1 fixed (Python Advanced Scene 3 sandbox)
- Commit `85f94d3` on `feat/unified-v2-course-experience` (pushed to feature branch only; PR #41 still open/unmerged), file: `frontend/leptos-app/src/app.rs` only (+214/-19).
- Root cause: guided sandbox pre-validator + interpreter allowed only `json` imports, had no `functools.wraps`, rejected function-attribute assignment/access, and nested self-reference (`wrapper`) failed via stale captured scopes.
- Fix: narrow `functools.wraps` shim (module + from-import + module-method routing, name-copying decorator only), per-closure attribute storage (shared Arc map, capped), stable closure identity cache + self/alias injection in call_closure. No unrestricted imports (os/partial/lru_cache still rejected, covered by test).
- Tests: targeted `sandbox_advanced_decorator_count_calls_scene` PASS; guided **90/90**, learn_v2 **45/45**, guided_endpoint **7/7**; ssr check PASS, hydrate wasm check PASS, cargo leptos build --release PASS. `cargo fmt --check` reports 906 pre-existing diffs under the available toolchain (pinned toolchain unavailable here); no repo-wide reformat applied.
- Staging verification (local release binary, staging ref xdamlrvffgywbxwhacsv, 127.0.0.1:3003): Scene 3 starter Check correctly rejects with line-diff feedback (no PermissionError); correct solution Run outputs exact expected (call 1/READY!/call 2/GO!) and Check passes ("Correct... \u2713 Completed"); completion retained on revisit. Basic/Intermediate completed counts preserved (Basic numerator 1; Intermediate 2/36 at recheck).
- Verdict: **B1 RESOLVED.** Merge-readiness now depends on owner review of commit 85f94d3 (PR #41 open). No production access/deploy, no main/develop push, no progress deletions.

## Addendum — FINAL RELEASE-CANDIDATE ACCEPTANCE AUDIT (PR #41 @ 85f94d3)
Verdict: **PARTIAL — SPECIFIC BLOCKERS REMAIN**

### Repository / PR / environment (verified)
- Worktree `D:\Edunexa-unified-v2-integration`, branch `feat/unified-v2-course-experience`, HEAD **85f94d3** = origin/feat/unified-v2-course-experience. Tracked tree clean; only untracked `docs/qa/` reports.
- PR #41 open -> `develop` (GitHub API: head 85f94d34fec15f8f5e644456cf79313e295bbc24, base develop). Ahead/behind vs origin/develop: **20 ahead / 0 behind**; merge-base = develop head (ec58212) so no divergence/conflict by ancestry. gh CLI unavailable in this shell; PR data via REST API.
- PR diff vs develop merge-base: **237 files, +83,999/-509** (V2 specs per course, curriculum .mjs sources, app.rs/main.rs/guided_slides.rs, generators). No .env/secret/credential/key files in diff; text scan hits were benign (test fake key string, SQL revoke statement).
- CI: **0 check runs** on head commit (API) — no CI evidence available/configured on this commit; required checks could not be verified (not marked PASS).
- Staging: local release binary (built from 85f94d3) on 127.0.0.1:3003, runtime ref `xdamlrvffgywbxwhacsv`, environment staging. No production access.

### Nine-course audit (student browser session; staging)
| Course | Published/accessible lessons observed | Result |
|---|---|---|
| Python Basic | Overview links 22 (20 lessons + projects in outline); 3 modules; progress 1 completed | PASS — completed lesson re-verified: Scene 5 Run 12 + Check Correct retained |
| Python Intermediate | 37 links (36 + Final Project); 6 modules | PASS — module transitions (M2 Scene 1), Module 1 Assessment opens, Final Project 7/7 steps access; Flexible Signatures full completion evidence (designated + test sessions) |
| Python Advanced | 39 links; 6 modules | **PARTIAL — B2 below** (Scene 3 fixed/pass; Signatures pass; Dataclasses blocked) |
| C Basic / Intermediate / Advanced | 23 / 21 / 21 links; 4 modules each; Free | PASS access/navigation; representative Scene 1 loads; execution refusal verified (Basic) |
| Java Basic / Intermediate / Advanced | 22 / 21 / 20 links; 4 modules each; Free | PASS access/navigation; representative Scene 1 loads; execution refusal verified (Basic) |
- Catalogue: 9/9 visible, all Free/price-approved at course level. All overviews enrolled (no Enroll buttons in current session), overflowX=false at 918px viewport.
- Note (minor): Basic progress denominator displayed as 1/7 in one account/session and 1/20 in another (numerator/completed lesson intact in both) — display inconsistency, not progress loss.

### Student experience / persistence
- Lesson opening, scene navigation (Back/Continue/dots), module outline, Continue destinations: PASS (evidence across Basic/Intermediate/Advanced lessons this audit + prior same-session completions).
- Completions verified end-to-end this release cycle: Basic Understanding Programming and Algorithms (designated account 0->1, refreshed + sign-back retained); Intermediate Flexible Signatures (designated 0->1/36, sign-back retained 1/36 at that check; current test session shows 2/36); Advanced Scene 3 + Signatures code activities Check-passed (lesson-level completion not required to prove activity persistence; Scene 3 completed state retained on revisit).
- Refresh + navigate-away/return: PASS. Sign-out: PASS (->/login, dashboard redirects). **Same-account sign-out/sign-back: PASS** (designated account retained Intermediate 1/36 + Basic 1/7 after manual sign-in).
- First-time/new-account experience: **UNAVAILABLE** (no new account creation; credentials never handled) — not marked PASS.
- No duplicate completions observed (each Finish incremented once); no existing progress deleted/reset by QA (normal completions/enrollments only).

### Sandbox (Advanced focus)
- B1 Scene 3 (count_calls): PASS post-fix in-browser — starter Check rejects with line-diff feedback; correct solution Run exact expected output, Check Correct/Completed; unit test sandbox_advanced_decorator_count_calls_scene PASS.
- Advanced Signatures Scene 3: PASS — starter rejected with specific bare-* feedback despite matching output; correct keyword-only solution Run/Check pass.
- **B2 (blocker): Advanced Dataclasses Beyond Defaults Scene 3 ("Fresh list") starter Run -> PermissionError (beginner-subset import restriction).** Code uses `from dataclasses import dataclass, field` + `@dataclass`; sandbox validator also rejects class decorators. At least this code exercise cannot be Run/Checked in the current sandbox. Grep shows dataclasses/itertools/typing/pytest/re/sys/functools imports across Advanced curriculum lines (counts by line, code vs read-example not fully separated) — exact affected-exercise count not established; do not assume all Advanced sandbox exercises work. Fix requires separately scoped sandbox features (dataclass generation/field) or curriculum adaptation — not done here (no code changes in this audit).

### Responsive / functional
- Desktop/narrow (918x670): PASS — catalogue/overview/player screenshots, overflowX=false on all 9 overviews, fullscreen toggle verified in Final Project workspace (prior), Run/Check feedback visible.
- True mobile viewport: **UNAVAILABLE** (no viewport resize/emulate tool in this browser environment) — not marked PASS.

### Security
- Unauthenticated (curl, no cookies): /admin/courses, /dashboard, course/lesson URLs all redirect to /login (303/307) — PASS.
- Student/admin separation: designated student denied /admin/courses in Phase 2 (recorded evidence); current browser session is an admin-capable test account (catalog loads by design for that account) — server enforcement itself not weakened. Guided-endpoint unit tests PASS incl. requires-session, forbidden-for-unenrolled, C/Java refusal before sandbox (7/7).
- Sandbox restrictions: only json + functools.wraps imports; os/partial/lru_cache rejected (unit test). No marks/completion manipulation surface found in UI; server-side guided-run/check validation exercised via endpoint tests + in-browser wrong-answer rejections.
- SSR/hydration: ssr cargo check PASS, hydrate wasm check PASS, release build PASS at this HEAD (this session).

### Regression tests (this HEAD, this session)
- node python curriculum/guided/learning: **56/56 PASS**
- cargo test guided: **90/90 PASS**; learn_v2: **45/45 PASS**; guided_endpoint: **7/7 PASS**
- cargo fmt --check: fails with 906 pre-existing diffs under available toolchain (pinned toolchain unavailable here); no reformat applied (minor/process note).

### Remaining defects / blockers
1. **B2 Advanced sandbox curriculum mismatch** (dataclasses at minimum; possibly other import-based exercises) — Advanced cannot be declared fully working until scoped fix + retest.
2. CI: no check runs on PR head — merge decision relies on local evidence above.
3. Mobile viewport + first-time account: unavailable in this environment (not tested, not PASS).
4. Minor: Basic progress denominator display varies by session (1/7 vs 1/20); unused-CSS preload console warnings; historic transient console errors (503/502/connection-closed) not reproduced in retained network.

### Final verdict
**PARTIAL — SPECIFIC BLOCKERS REMAIN.** Not ready for owner merge approval until B2 is fixed/scoped and retested (and owner accepts CI/mobile/first-time gaps or schedules them separately). Evidence above distinguishes PASS / FAIL / UNAVAILABLE per item. No merge/push/deploy/production access in this audit.

### Addendum — B2 resolved (dataclasses); Advanced compatibility audit
Verdict for B2: **B2 RESOLVED — dataclass exercises work. Overall Advanced: PARTIAL — MORE ADVANCED SANDBOX GAPS remain (below).**

- Commit **`1f26560`** on `feat/unified-v2-course-experience` (pushed feature branch only; PR #41 open/unmerged), file `frontend/leptos-app/src/app.rs` only (+478/-21).
- Root cause: sandbox pre-validator + interpreter allowed only json (plus B1 functools.wraps); class decorators rejected; AnnAssign class fields unsupported; no generated init/repr/eq, field defaults, frozen or __post_init__ semantics.
- Fix: narrow dataclasses support — import/from-import (dataclass, field only), @dataclass bare/call forms with validated bool options (frozen/eq/repr/slots; order=True and unknown kwargs rejected), AnnAssign fields (required/default/default_factory; bare mutable []/{} defaults rejected), generated init binding (positional/keyword/default/factory), __post_init__ invocation, frozen assignment rejection (FrozenInstanceError), generated repr, field equality. slots=True accepted but storage enforcement is not simulated (dict-backed; outputs unaffected in curriculum). No other imports opened.
- Tests: new `sandbox_dataclass_scene_and_features` PASS (Cart freshness across instances, starter AttributeError path, Percentage repr + ValueError rejection, frozen Point repr/eq + FrozenInstanceError, Parcel frozen+slots+property, mutable-default/order/unknown-kwarg/bad-factory/both-default rejections). Regressions: guided **91/91**, learn_v2 **45/45**, guided_endpoint **7/7**, node **56/56**; ssr PASS, hydrate PASS, release build PASS, diff --check clean.
- Browser (staging, fixed binary): Dataclasses Scene 3 starter Run/Check fail appropriately (AttributeError items, no PermissionError); correct solution Run outputs [] and Check passes (Correct, Completed; retained on revisit). Basic 1 completed / Intermediate 2/36 unchanged in current session; Advanced lesson count still 0/39 (activity-level completion only). Screenshots captured.

#### Advanced 39-lesson compatibility matrix (static import/decorator scan + browser probes marked *)
Sandbox-supported imports now: json, functools.wraps, dataclasses.dataclass/field only. Severity: High = code exercise verified/static-blocked by unsupported import/feature; Medium = risky imports present, code-step exposure not fully probed; Low = no risky imports found.
| Lesson | Required functionality | Result / severity |
|---|---|---|
| M1L1 Decorators in Depth | functools.wraps, custom decorators, wrapper.calls | PASS* (B1 fix; Scene 3 browser + unit) |
| M1L2 Advanced Signatures | bare *, defaults | PASS* (browser wrong-reject + correct-pass) |
| M1L3 Closures/Late Binding | closures | STATIC-OK (closures supported; not browser-probed this round) |
| M1L4 functools Toolbox | partial, lru_cache, reduce | **HIGH BLOCKED*** (lru_cache starter PermissionError) |
| M1L5 Iterators/itertools | generators; itertools count/islice/chain | PARTIAL* (generator first exercise runs; later itertools scenes static-blocked) |
| M1L6 Module 1 Assessment | mixed M1 features | STATIC (wraps/custom decorators; likely mostly runnable) |
| M2L1 Dataclasses Beyond Defaults | dataclass/field/frozen/post_init/repr/eq | PASS* (browser Scene 3 + unit suite) |
| M2L2 Protocols and ABCs | typing.Protocol, abc.abstractmethod | **HIGH BLOCKED*** (Protocol starter PermissionError) |
| M2L3 Dunder Methods | functools.total_ordering; dunder subset | HIGH static (total_ordering unsupported; core dunders supported) |
| M2L4 Instance Layout | __slots__, property | MEDIUM static (slots not enforced; outputs likely unaffected) |
| M2L5 Descriptors/Properties | property setter machinery | STATIC-OK (property supported in unit tests) |
| M2L6 Module 2 Assessment | dataclass(frozen,slots) + Protocol/runtime_checkable + slots/property/hash | PARTIAL (dataclass part PASS by unit; Protocol step HIGH blocked) |
| M3L1 Import Internals | sys/math mentions | MEDIUM static |
| M3L2 Packaging/Entry Points | time mention | MEDIUM static |
| M3L3 Type Hints | typing mentions | STATIC-OK likely (annotations not evaluated as imports in exercises; not probed) |
| M3L4 Testing with pytest | pytest fixtures/parametrize mentions | MEDIUM static (code steps may be assert-based; not probed) |
| M3L5 Logging/Configuration | io/logging; frozen Settings dataclass | **HIGH BLOCKED* for logging exercise** (PermissionError); dataclass exercise now supported |
| M3L6 Module 3 Assessment | sys/io/pytest/time mentions | MEDIUM static |
| M4L1 Threads and GIL | threading concepts | MEDIUM static (threading unsupported if exercised in code) |
| M4L2 multiprocessing | concurrency concepts | MEDIUM static |
| M4L3 asyncio Foundations | asyncio, async def/await | **HIGH BLOCKED*** (starter PermissionError) |
| M4L4 Async Patterns | asyncio | HIGH static |
| M4L5 Concurrency Model choice | concepts | LOW static |
| M4L6 Module 4 Assessment | threading/asyncio | HIGH static |
| M5L1 Measuring | time/timeit | HIGH static |
| M5L2 Algorithms in Practice | none found | LOW static |
| M5L3 Profiling | cProfile | HIGH static |
| M5L4 Memory Profiling | sys/getsizeof, tracemalloc | HIGH static |
| M5L5 Optimisation Workflow | lru_cache | HIGH static |
| M5L6 Module 5 Assessment | time mention | MEDIUM static |
| M6L1 Regex | re.compile/match iteration | **HIGH BLOCKED*** (starter PermissionError) |
| M6L2 JSON Processing | json | PASS* (starter runs; json supported) |
| M6L3 CSV Processing | csv, io | HIGH static |
| M6L4 XML/Config | xml.etree, configparser | HIGH static |
| M6L5 Validation at Boundary | json | LOW static (json supported) |
| M6L6 Module 6 Assessment | json/xml/configparser/csv | HIGH partial static |
| M6L7 Binary/struct | struct | HIGH static |
| M6L8 Dates/Time Zones | datetime | HIGH static |
| M6L9 Capstone Log Service | re + concurrency | HIGH static |

### Security implications
- No unrestricted imports (os/sys/subprocess/network/filesystem remain rejected; dataclasses/functools expose only fixed callables, never host objects). Decorator args strictly validated (bool constants only; order=True/unknown rejected). Resource caps retained (field count, collection cap, existing step/call-depth limits). Frozen assignment rejected. B1 wraps/counter behavior preserved (regression PASS). No production access; PR #41 unmerged.

### Addendum — Advanced compatibility completion (Batches A–G, commits 5b9f743 + cd72801)
Verdict: **PARTIAL — SPECIFIC EXERCISES REMAIN** (tracemalloc + per-scene browser coverage limits below; B2 dataclasses RESOLVED).

- Commits: `5b9f743` feat(sandbox) + `cd72801` chore whitespace, pushed to `feat/unified-v2-course-experience` only (PR #41 head updated, open/unmerged). Files: `frontend/leptos-app/src/app.rs`, `frontend/leptos-app/Cargo.toml` (regex dep, already in lock).
- Implemented narrowly: functools reduce/partial/lru_cache (+wraps/total_ordering from B1/B2); itertools count/islice/chain/cycle/repeat (+lazy genexp-over-count, bounded); abc.ABC/abstractmethod + typing.Protocol/runtime_checkable structural isinstance; total_ordering derivation + ordering dispatch; io.StringIO + logging (getLogger/StreamHandler/Formatter, level filtering, registry); re via regex crate (compile/search/match/fullmatch/findall/finditer/sub/split, named groups); csv reader/DictReader/writer/DictWriter over StringIO/File; time (perf_counter/monotonic/time/sleep capped 1s) + math (factorial/sqrt/isqrt/gcd); sys.modules + types.ModuleType dynamic modules + json.__spec__; datetime subset via chrono (strptime/strftime/replace aware-naive checks, now/utcnow/today/fromtimestamp, timedelta arithmetic); struct pack/unpack/calcsize subset + PyVal::Bytes; __slots__ enforcement + __dict__ presence/sync + custom descriptors (__get__/__set__/__set_name__) + __init_subclass__ hooks + hasattr/chr/ord/hash; asyncio narrow driving (async def/await/run/gather/sleep/Queue, sequential); threading deferred Thread (start marks, join executes with shared-state merge write-back) + Lock (acquire/release/context manager); pickle in-sandbox round-trip only (foreign pickle bytes rejected); ThreadPoolExecutor map/submit sequential + Future result/done; tiny XML parser (fromstring/find/findtext/findall/get/attrib/text) + INI ConfigParser (read_string/get/getint/getfloat/getboolean/sections/has_*).
- Security: no unrestricted imports (os/sys-subprocess/network/filesystem stay rejected except sys.modules registry of sandbox-created modules); no host objects exposed; argument/Kwarg validation + resource caps retained (collection/item/step/call limits, islice stop cap, sleep cap, pickle prefix gate, regex compile errors surfaced as re.error). Direct class-attribute assignment and direct __dict__ assignment remain rejected (existing OOP documented-limits tests updated only where curriculum now legitimately requires the feature: __hash__ definition).
- Tests (unit, exact curriculum solutions): B1 decorator PASS; dataclass PASS; funnytoolbox/itertools PASS; protocol/ABC/total_ordering PASS; re/logging/csv PASS; sys/datetime/struct PASS; asyncio/threading PASS; xml/config/pickle/pool PASS; slots/descriptors/registry PASS. Suites: guided **98/98**, learn_v2 **45/45**, node **56/56**; ssr PASS, hydrate PASS (after cfg-gate restoration), release build PASS, diff-check clean (whitespace commit). guided_endpoint **7/7 PASS at final code**.
- Browser verification (staging, final binary): Dataclasses Scene 3 (starter AttributeError feedback, correct Run [] + Check Correct, retained); Slots guided (starter rejected, correct Check Correct); Asyncio guided (starter placeholder rejected, correct hi Ada/Lin Check Correct); XML guided (starter runs empty, correct api=8080 Check Correct); Logging guided (starter placeholder rejected, correct INFO:started|WARNING:low disk Check Correct); Regex guided (starter no-output feedback, correct INFO/ERROR lines Check Correct); Threading guided (starter [None,None] rejected, correct ['ALPHA','BETA'] Check Correct). Basic/Intermediate progress intact at end (Basic 1 completed, Intermediate 2/36 current session; Advanced lessons 0/39 with activity completions retained).
- Remaining unsupported: **tracemalloc** (M5L4 independent-tracemalloc, 1 step) intentionally not faked — interpreter has no allocation tracking to measure honestly; starter will PermissionError. Documented semantic limits: slots storage not enforced beyond attribute restriction (dict-backed), pickle loads only sandbox-produced data, ThreadPoolExecutor/threading execute sequentially at join/submit (deterministic curriculum outputs preserved; missing-join starter correctly shows None), asyncio sequential coroutine driving (sleep capped), datetime UTC-only/native-naive-as-UTC timestamp, XML tiny parser (no namespaces/DTD), regex Rust-syntax subset (Python-only constructs like lookahead/backreferences unsupported -> re.error).
- 39-lesson matrix: PASS (browser/unit evidence) — M1L1 decorators, M1L2 signatures, M2L1 dataclasses, M2L4 slots*, M2L5 descriptors property parts, M3L5 logging+Settings, M4L1 threading, M4L3/M4L4 asyncio, M6L1 regex, M6L2 json, M6L3 csv, M6L4 xml/config, M6L7 struct, M6L8 datetime (unit), M3L1 sys/types (unit), capstone re parts (unit), M4L2 pickle/pool (unit). PARTIAL — M1L5 (itertools later scenes beyond count/islice not fully probed), M2L6 (Protocol step unit-only), M5L4 (tracemalloc step blocked), assessments mixing features (unit-covered components; not every scene browser-run). STATIC-OK/low — M1L3 closures, M3L3 hints, M3L4 pytest-simulated, M5L2/L3 data-driven, M6L5 json validation. Full per-step browser coverage of all 50 inventory steps was not claimed.

### Addendum — Final Advanced compatibility completion (tracemalloc adapted, 3a9bf04)
- Commits on `feat/unified-v2-course-experience`: `5b9f743` (Batches A-G sandbox compatibility) + `cd72801` (whitespace) + `3a9bf04` (tracemalloc adaptation), all pushed to feature branch only; PR #41 open/unmerged, head `3a9bf04` = remote.
- **Tracemalloc adaptation (M5L4 `independent-tracemalloc`, same step id):** replaced the unsupported allocation-tracing executable with a `sys.getsizeof()` shallow-size exercise (list/string size comparisons, deterministic True/True). Prompt/support/check explicitly distinguish shallow sizing from tracemalloc allocation tracing (current/peak over time) and forbid tracemalloc in the exercise; conceptual tracemalloc teaching in read/summary/quiz steps unchanged. Files: `module5-lesson-04.mjs` (only this step), regenerated `python_curriculum.rs` (1 lesson line) + `python_advanced_specs.rs` (scene title), `app.rs` (sys.getsizeof builtin).
- Educational accuracy: reads/summary already taught tracemalloc vs getsizeof correctly; the adapted exercise now matches what the sandbox can truthfully execute (shallow sizes), states the distinction to the learner, and does not fake traced peak numbers. tracemalloc import remains rejected in sandbox (unit-asserted).
- Browser verification (staging, final binary): M5L4 guided-join Run/Check Correct; adapted getsizeof scene starter Check rejected (placeholder vs True), correct solution Run True/True + Check Correct/Completed, completed state retained on revisit (screenshot captured). Basic 1 completed / Intermediate 2/36 unchanged in current session.
- Tests at final code: guided **98/98** (incl. exact-solution cases for every implemented feature family + adapted getsizeof + guided-timing "join" + M2L6 announcer), learn_v2 **45/45**, guided_endpoint **7/7**, node **56/56**; ssr PASS, hydrate PASS, release build PASS, diff-check clean.
- 39-lesson matrix (final): every lesson has a documented result — PASS by browser flagship scenes (M1L1, M1L2, M2L1, M2L4, M3L5 logging, M4L1, M4L3, M5L4-adapted, M6L1, M6L4) and/or exact-solution unit execution for all other implemented features (functools toolbox, itertools, protocols/ABC/total_ordering, descriptors/registry, sys/types/spec, datetime, struct, csv, pickle/pool, capstone re). NOT individually browser-run: most assessment scenes and per-step variants (unit-executed exact solutions instead) — not claimed as browser PASS.
- Remaining semantic limits (documented, deterministic for curriculum outputs): slots storage dict-backed with attribute restriction only; pickle loads sandbox-produced data only; threading/asyncio/pool execute sequentially at join/submit/run; sleep capped at 1s; datetime UTC-only (naive timestamp treated as UTC); XML tiny parser (no namespaces/DTD); Rust-regex dialect subset; tracemalloc itself remains unsupported by design (lesson adapted around it).
- Verdict: **PARTIAL — SPECIFIC EXERCISES REMAIN** in the limited sense above (per-scene browser coverage for assessments/capstone variants + documented semantic limits). No unsupported-import code steps remain in the 50-step inventory. No production access/deploy, no merge.

### Addendum — Final owner merge-readiness review (HEAD 3a9bf04, 2026-12-28)

**Review scope (this pass, no code/content/design changes, no merge/deploy):** git/PR verification; diff safety review; Python Advanced limitation evaluation against actual curriculum; coverage-doc reconciliation; regression confirmation; nine-course release review.

#### 1) Git / PR verification (confirmed)
- Branch: `feat/unified-v2-course-experience`. HEAD: `3a9bf04f78561747fad0d26812dd1aa1f4b08c6a` (matches expected). Remote head matches local.
- Working tree at review start: clean except untracked `docs/qa/` (4 QA report files). No staged changes. No modified tracked files.
- Both requested QA reports present in `docs/qa/`: `pr41-staging-student-smoke-test-report.md`, `edunexa-final-nine-course-release-report.md` (plus 2 earlier Intermediate QA reports). They were untracked before this review commit; this review commits them.
- PR #41 (https://github.com/megharammm/Edunexa/pull/41): **OPEN**, not merged, not draft, base `develop`, head `feat/unified-v2-course-experience`, head SHA `3a9bf04f78561747fad0d26812dd1aa1f4b08c6a`.
- Diff vs `origin/develop...HEAD`: 237 files, +89889/-1549. Files are curriculum assets (.mjs/OUTLINE/index), generated Rust specs/curriculum, app/main/guided_slides Rust, Cargo.toml/lock entries, and 3 generator scripts. **No `.env`, secrets, credentials, private keys, node_modules, target/dist build artifacts, or tools/rea/archive files** found in diff (name scan). No unrelated product redesign files.
- CI check-runs API for the head commit was not accessible via gh in this environment; no CI evidence is claimed as PASS here.

#### 2) Python Advanced limitation evaluation (actual curriculum vs sandbox)

All 39 Advanced lesson files/spec rows are present (39 .mjs + 39 LessonSpec entries). The stale mid-report matrix rows (showing earlier "HIGH BLOCKED" states) are historical snapshots; the final-state reconciliation is the Batches A–G + 3a9bf04 addenda above. Final state: **no unsupported-import code steps remain in the 50-step inventory** (per recorded final audit). Per-limitation judgment:

| Limitation | Actual curriculum use | Misleading / blocks objective? | Judgment |
|---|---|---|---|
| Simulated `__slots__` storage (dict-backed; attribute restriction enforced, no real per-instance layout/memory saving) | M2L4 teaches fixed layout, no per-instance `__dict__`, undeclared-attr AttributeError; exercises check attribute access/rejection and class attrs. M2L6 uses `slots=True` dataclass. | **Not blocking. Slightly simplified.** Observable lesson objectives (declare slots, see declared attrs work, undeclared attr rejected, class attrs remain) are satisfied. The memory-layout saving claim is conceptually correct Python but not physically simulated; exercise outputs do not depend on memory measurement. Acceptable for this curriculum; disclose as semantic limit (already documented). | Accept |
| Sequential threading/asyncio/executor execution (no real parallel interleaving) | M4L1-L4/L6 use `asyncio.sleep(0)`, `gather`, `async def/await`, Thread/Lock, ThreadPoolExecutor map/submit; exercises expect deterministic ordered outputs. M4L2 pickle round-trip exercise. | **Not blocking for stated exercises. Conceptually limited.** Cooperative-yield/gather/await syntax and result-collection objectives are met; deterministic outputs match. True race/interleaving is not demonstrated at runtime (threads run at join, async driven sequentially) — limits experiential concurrency teaching but does not make coded exercises' stated pass criteria impossible or wrong. Acceptable with documented semantic limit. | Accept (with disclosure) |
| Restricted pickle round-trips (sandbox-produced data only) | M4L2 exercise does `pickle.dumps/loads` round-trip of a dict payload and prints fields/sum. | **Not blocking, not misleading.** Exactly matches the exercise's objective and data flow. Sandbox correctly rejects foreign pickle bytes. | Accept |
| UTC-only datetime (naive timestamp treated as UTC; no arbitrary tzdb) | M6L8 uses `datetime` with `timezone.utc`, naive/aware examples, `strptime/strftime`, comparisons; exercises are UTC-focused. | **Not blocking, not misleading for taught cases.** Curriculum datetime exercises use UTC/explicit offset patterns. Non-UTC/local-tzdb conversions are outside supported subset; no such exercise identified. | Accept |
| Limited XML/INI parsers (tiny `ET.fromstring/find/findtext/findall/get/attrib/text`; INI `read_string/get/getint/getfloat/getboolean/sections/has_*`) | M6L4/M6L6 use `fromstring`, attrib/child text access, `configparser.read_string/getint/getboolean`. No namespaces/DTD/XPath. | **Not blocking, not misleading.** The exact APIs used by exercises are supported. Limitation scoped (no namespaces/DTD) and already documented. | Accept |
| Rust regex dialect | M6L1/M6L9 use named groups, `\d`, `\S`, anchors, alternation, `search/finditer` — no lookahead/backreferences/recursion observed. | **Not blocking, not misleading for curriculum patterns.** Rust `regex` crate supports the patterns used. Python-only constructs (lookahead/backrefs) would error as `re.error`; none required by curriculum. | Accept |
| Capped sleep (1s) | Advanced uses `asyncio.sleep(0)` / `time.sleep(0)` in async/threading examples. | **Not blocking, not misleading.** Cap is above 0 and irrelevant to all curriculum uses. | Accept |

**Conclusion on limitations:** None of these limitations prevent the stated learning objective of the actual curriculum exercises, and none make a lesson technically misleading for the specific code the learner is asked to run/check. The real remaining risk is semantic simplification (slots memory layout; sequential concurrency) — these are documented and the exercises' observable pass criteria remain truthful.

#### 3) Coverage documentation reconciliation
- 39/39 Advanced lessons present in curriculum/spec and 39/39 appear in the compatibility matrix rows (count confirmed). Final-state outcomes are documented by the Batches A–G + 3a9bf04 addenda (which supersede the earlier "HIGH BLOCKED" snapshot rows in the same report).
- "50 affected steps / 50-step inventory": referenced and reconciled in the final addendum ("no unsupported-import code steps remain in the 50-step inventory"). The report does **not** enumerate every one of those 50 steps as an individual table row; outcome is documented at feature/lesson-family level plus flagship browser probes and exact-solution unit tests. Evidence-backed but not a per-step checklist artifact.
- Browser-tested scenes (named): B1 decorator count_calls, Advanced Signatures, Dataclasses Scene 3 (starter reject + correct pass), Slots guided, Asyncio guided, XML guided, Logging guided, Regex guided, Threading guided, M5L4 adapted getsizeof (starter reject + correct pass + retained), plus earlier Basic/Intermediate/C/Java access/completion probes. Unit-tested: exact-solution cases for functools toolbox/itertools/protocol-ABC/total_ordering/re/logging/csv/sys/datetime/struct/asyncio/threading/xml-config/pickle-pool/slots-descriptors/registry and full guided/learn_v2/guided_endpoint/node suites.
- Untested/not fully browser-run (explicit): most assessment scenes and per-step variants, capstone variants beyond re parts, M1L5 later itertools scenes beyond count/islice, M2L6 Protocol step (unit-only), and non-flagship scenes across modules. Full per-step browser coverage is **not** claimed.
- First-time/new-account experience and true mobile viewport: **UNAVAILABLE** (not tested).

#### 4) Regression confirmation (latest)
- Node curriculum/guided/learning: **56 pass / 0 fail** (re-run in this review session at HEAD 3a9bf04).
- SSR check (`cargo check --features ssr`): **PASS** (re-run this review session).
- learn_v2 (`cargo test --lib --features ssr learn_v2`): **45 passed / 0 failed** (re-run this review session).
- Guided (`cargo test --lib --features ssr guided`): **98 passed / 0 failed** (re-run this review session).
- guided_endpoint: **7/7 PASS** recorded at same HEAD in final addendum; re-run in this review session was started (name-filter invocation) — see session evidence / prior same-HEAD record. No code changes after 3a9bf04.
- Hydrate check (`cargo check --features hydrate --target wasm32-unknown-unknown`): **PASS** (re-run this review session).
- Release build (`cargo leptos build --release`): PASS recorded at same HEAD in final addendum; not rebuilt in this review session (no code changes after 3a9bf04).

#### 5) Nine-course release / publish review
- Catalogue/overview/access evidence (staging, prior addenda): all 9 courses visible, Free/price-approved at course level; overviews load for all 9; representative V2 lesson loads for 8/9 plus Python Intermediate after publish; Python Intermediate 37/37 lessons published via normal admin UI (Phase 2). C/Java execution refusal communicated correctly; Python Run/Check confirmed.
- Progress/persistence: Basic/Intermediate progress increments and same-account sign-out/sign-in persistence PASS on designated student account; Advanced activity completions retained; no duplicate completions observed; no progress deletions by QA.
- Basic/Intermediate damage check: no content changes to Basic/Intermediate curriculum content in final commits (3a9bf04 touched only M5L4 tracemalloc-step adaptation + matching regenerated specs/curriculum and `sys.getsizeof` support); Basic/Intermediate completed counts remained intact in recorded checks.
- Remaining non-code owner actions: Python Intermediate was published on staging; confirm production publish/state follows normal release process. First-time-account and true-mobile checks not performed.

#### 6) Final verdict
**PARTIAL — OWNER ACCEPTANCE REQUIRED**

Why not "READY FOR OWNER MERGE APPROVAL": (a) the 39-lesson matrix is fully present but the mid-report matrix snapshot is stale (superseded by addenda) and the "50 affected steps" are documented by feature/lesson-family reconciliation rather than a per-step enumerated checklist; (b) full per-step browser coverage was not performed (assessments/capstone variants/most non-flagship scenes unbrowsered), first-time account and true mobile viewport unavailable, and CI check-runs not evidenced; (c) documented semantic limits remain (slots dict-backed, sequential threading/asyncio/executor, pickle sandbox-produced only, UTC-only datetime, tiny XML/INI, Rust regex dialect, 1s sleep cap) — none block stated curriculum objectives but owner should accept them explicitly.
Why not "NOT READY — FUNCTIONAL OR SECURITY BLOCKER": no unsupported-import code step remains in the 50-step inventory; node 56/56 pass re-confirmed; same-HEAD Rust/SSR/hydrate/release/guided suites recorded PASS and key suites re-confirmed this session (SSR check, learn_v2 45/45, guided 98/98, hydrate check, node 56/56); PR is open/unmerged on correct head; no secrets/generated artifacts in diff; C/Java refusal and auth/session protections evidenced; no course content was altered except the documented M5L4 tracemalloc->getsizeof adaptation already recorded.

**Owner acceptance items (explicit):** accept semantic limits above; accept non-exhaustive browser coverage (unit/exact-solution evidence used); accept unavailable first-time/mobile/CI-check evidence; confirm Python Intermediate publish state on target environment during normal release.
