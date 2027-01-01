# Python Concepts Challenge Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Verify five independent test attempts.

**Architecture:** Separate student sessions from grading. Block production writes.

**Tech Stack:** EduNexa staging or approved offline simulation.

**Spec:** ../specs/2026-12-28-python-competition-design.md

## Global Constraints

No production writes, course edits, secret disclosure, commits or pushes.

## Review Focus

Production fallback, shared sessions, lost selections, skipped answers, duplicate attempts.

---

### Task 1: Prepare

- [ ] Verify backend isolation before registration. Stop on production fallback.
- [ ] Check 20 original four-option questions across Python basics, control flow, functions, collections, exceptions and classes. Verify one correct option each and 100 total marks.

### Task 2: Run

- [ ] Assign beginner, average, intermediate, advanced and partial attempts to five agents with separate identities and no key.
- [ ] Check free entry, timer, navigation, saved selections and repeat submission protection.
- [ ] Recompute five points per correct answer and zero per blank or error. Compare rankings and report any untested features.
