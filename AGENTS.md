# EduNexa agent guide

Read docs/senior_engineer.md before implementing: investigate first, then produce Goal / Blocking questions / Assumptions / Plan, and wait for approval on anything beyond a small fix.

## Stack
- UI: Rust + Leptos 0.8 (SSR + hydration) built with cargo-leptos, hosted inside Axum.
- Backend: Axum 0.8, SQLx 0.8, PostgreSQL 17, Cargo workspace.
- Design reference: frontend/static/pages/*.html (must stay pixel-identical during migration).

## Rules
- ssr and hydrate features are mutually exclusive; never run --all-features.
- Server-only crates (sqlx, axum, tokio, argon2) must never enter the wasm build.
- Ports: app 3000, live reload 3001, legacy static reference 3100, Postgres 5432.
- Verify visual parity at 1440/1120/960/640/420 before deleting a legacy page.
- Parallel subagents: one workstream = one path set; never edit another stream's files.
- Never commit tools/rea or tools/archive (gitignored).
