# Minimal publishing dashboard — 2026-12-28

Goal: Admins can check what students can see, find a record by tag and prepare an exam without accidentally publishing it.

## Approaches
Use the website's /admin with Courses and Exams tabs. A combined feed saves a click but mixes different actions and statuses. Separate pages hide the other workflow. Web controls support keyboard and authorized browser use.

## Design
Open /admin on Exams with drafts first. Keep /admin/courses for the existing catalog. Show Create exam, search, status and Tags. If draft storage is unavailable, try the existing read-only exam list. Each row shows title, status, one tag plus an expandable count, and View. Course rows include lesson count. Keep price, approvals and module details inside View. Show published records first. Distinguish loading, no records, no matches and failed requests with Retry.

Offer reusable optional topic tags via searchable picker with inline creation. Keep tags admin-only. Status comes from database state. Never infer publication from tags.

Create exam opens details, questions and preview before a named publish confirmation. Preserve competition scheduling and validation; prevent incomplete exams going live. The owner creates courses through code, outside the admin page. Preserve price approvals. Agents may read course records only. No content edits, production writes or changes to student pages during development.

## Implementation and checks
Check deployed schema compatibility before applying migrations. Use existing admin authorization on every read and write. Validate tag length, normalize duplicates, preserve input on errors and avoid duplicate submissions. Use atomic publication with server checks. Verify access denial, errors, filtering, draft visibility, confirmation, keyboard and mobile layouts with isolated test data. Live inventory requires authenticated access.
