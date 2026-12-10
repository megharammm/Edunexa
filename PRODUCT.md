# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Indian college students building tech careers: beginners choosing a first language, students preparing for placements, and competitive programmers looking for real contests. They use the site on laptops and phones, often around classes, with limited time and a need to know what to do next.

## Product Purpose

EduNexa is a learning platform that combines structured programming tracks, live coding competitions and mentorship so a student can move from fundamentals to placement-ready proof. Success is a student who finishes a track, tests themselves in the arena, and leaves with skills and evidence that matter to employers.

## Positioning

One student ecosystem instead of scattered tutorials: guided tracks, an all-India competition arena, and mentorship in a single product built specifically for Indian college students.

## Operating Context

- The public home page is static HTML served by `frontend/server.mjs` on `127.0.0.1:3000`.
- Signed-in student pages (`/dashboard`, `/overview`, `/competitions`, `/profile`, `/settings`) use Supabase auth; the home page does not.
- The Leptos 0.8 app in `frontend/leptos-app` is the intended migration target but is still the starter scaffold.
- Work in this task is UI/UX on the home page only. Backend, auth, Supabase configuration and database schema are out of scope.

## Capabilities and Constraints

- Home page routes that must keep working: `/login`, `/register`, `/dashboard`, `/competitions`, and in-page anchors for courses, arena and about.
- Design reference supplied by the user: a Raycast-style dark system (see `DESIGN.md`).
- No fabricated metrics, testimonials, prizes or student counts. The existing page contains demo numbers that are not backed by data; the redesign must not present them as real.
- Static assets live under `frontend/static/assets`; the server only serves `pages/` and `assets/`.
- The repo's design rules require checking 1440 / 1120 / 960 / 640 / 420 widths.

## Brand Commitments

- Name: EduNexa. Tagline: "Learn Beyond Limits."
- Logo files are fixed: never recolor, reshape, stretch or edit them. On dark surfaces use the white-on-black lockup (`whitetext-blackbg.svg`) at a single uniform height (see `docs/design/logo-usage.md`).
- Voice: direct, encouraging, student-to-student; no hype that the product cannot prove.

## Evidence on Hand

- Existing home-page copy and route map in `frontend/static/pages/edu-home.html`.
- Existing logo SVGs in `frontend/static/assets/logos/` (copies of `Logo/`).
- Design notes in `docs/design/` (monday.com era) and the user's Raycast reference in this conversation.
- No verified enrolment, rating, prize-pool, campus or competitor numbers exist in the repo. Treat all such figures as absent.

## Product Principles

1. **Show the next step.** Every surface makes the next action obvious.
2. **Practice is the product.** Courses and competitions are two halves of the same skill.
3. **Only real data.** Hide a metric rather than invent one.
4. **Student scale.** The design must stay readable and fast on a campus laptop or phone.
5. **Proof, not promises.** Prefer concrete capabilities over marketing claims.

## Accessibility & Inclusion

Keyboard-operable navigation and controls, visible focus states, WCAG AA text contrast, reduced-motion support, and a layout that works from 1440px down to 420px.