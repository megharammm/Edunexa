// Generates the LIVE variant of the Python Module 1 content import:
// updates the ten existing lessons in place by sort_order (preserving lesson IDs,
// publication state and student progress) instead of inserting new rows.
// Run: node scripts/build-live-module1-sql.mjs  ->  supabase/content/python_beginner_module_1_live.sql
// Apply by running the generated file in Supabase Dashboard > SQL Editor.
import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PYTHON_MODULE_ONE_LESSONS, lessonToMarkdown } from "../frontend/static/assets/python-curriculum/index.mjs";

const COURSE_ID = "f7b751ab-1b73-4db8-bcf2-8fa16812de07";
const MODULE_ID = "07389392-88ec-432f-bfc9-e5fad30fe91b";
const MODULE_TITLE = "Introduction to Python and Programming";
const MODULE_DESCRIPTION = "Explain programming and Python, identify common uses, install Python and VS Code, run .py files, use print(), write comments, and recognise basic syntax and indentation rules.";

function sqlText(value) {
  return String(value).replaceAll("'", "''");
}

function dollarQuoted(lesson) {
  const tag = "$edunexa_lesson_" + String(lesson.sortOrder).padStart(2, "0") + "$";
  const content = lessonToMarkdown(lesson).replace(/\r\n?/g, "\n").trim();
  if (content.includes(tag)) throw new Error("Lesson " + lesson.sortOrder + " contains its own dollar-quote tag.");
  if (/complete sample solution/i.test(content)) throw new Error("Lesson " + lesson.sortOrder + " still contains a complete sample solution.");
  return tag + "\n" + content + "\n" + tag;
}

const updates = PYTHON_MODULE_ONE_LESSONS.map((lesson) =>
  "UPDATE public.lessons\nSET title = '" + sqlText(lesson.title) + "',\n    content = " + dollarQuoted(lesson) + "\nWHERE module_id = '" + MODULE_ID + "'::uuid\n  AND sort_order = " + lesson.sortOrder + ";"
).join("\n\n");

const titleChecks = PYTHON_MODULE_ONE_LESSONS.map((lesson) =>
  "  IF (SELECT title FROM public.lessons WHERE module_id = '" + MODULE_ID + "'::uuid AND sort_order = " + lesson.sortOrder + ") IS DISTINCT FROM '" + sqlText(lesson.title) + "' THEN\n    RAISE EXCEPTION 'Lesson " + lesson.sortOrder + " title mismatch after update';\n  END IF;"
).join("\n");

const sql = "-- Python Beginner Module 1 LIVE content update (generated).\n" +
  "-- Source: frontend/static/assets/python-curriculum/ via scripts/build-live-module1-sql.mjs\n" +
  "-- Updates the ten existing lessons in place by sort_order: lesson IDs, publication\n" +
  "-- state and student progress are preserved. No schema/auth/RLS changes.\n" +
  "-- Run this file in Supabase Dashboard > SQL Editor (idempotent).\n" +
  "BEGIN;\n\n" +
  "DO $preflight$\nBEGIN\n" +
  "  IF NOT EXISTS (SELECT 1 FROM public.courses WHERE id = '" + COURSE_ID + "'::uuid AND slug = 'python-programming-basic') THEN\n" +
  "    RAISE EXCEPTION 'Expected existing course python-programming-basic (" + COURSE_ID + ")';\n  END IF;\n" +
  "  IF NOT EXISTS (SELECT 1 FROM public.course_modules WHERE id = '" + MODULE_ID + "'::uuid AND course_id = '" + COURSE_ID + "'::uuid AND sort_order = 1) THEN\n" +
  "    RAISE EXCEPTION 'Expected Module 1 row (" + MODULE_ID + ") under the Python Beginner course';\n  END IF;\n" +
  "  IF (SELECT count(*) FROM public.lessons WHERE module_id = '" + MODULE_ID + "'::uuid) <> 10 THEN\n" +
  "    RAISE EXCEPTION 'Expected exactly 10 existing lessons in Module 1; found %', (SELECT count(*) FROM public.lessons WHERE module_id = '" + MODULE_ID + "'::uuid);\n  END IF;\n" +
  "END;\n$preflight$;\n\n" +
  "UPDATE public.course_modules\nSET title = '" + sqlText(MODULE_TITLE) + "',\n    description = '" + sqlText(MODULE_DESCRIPTION) + "'\nWHERE id = '" + MODULE_ID + "'::uuid\n  AND course_id = '" + COURSE_ID + "'::uuid;\n\n" +
  updates + "\n\n" +
  "DO $verify$\nBEGIN\n" +
  "  IF (SELECT count(*) FROM public.lessons WHERE module_id = '" + MODULE_ID + "'::uuid) <> 10 THEN\n" +
  "    RAISE EXCEPTION 'Expected exactly 10 Module 1 lessons after update';\n  END IF;\n" +
  "  IF EXISTS (SELECT 1 FROM public.lessons WHERE module_id = '" + MODULE_ID + "'::uuid AND length(content) < 1500) THEN\n" +
  "    RAISE EXCEPTION 'A Module 1 lesson is missing its full teaching content';\n  END IF;\n" +
  "  IF NOT EXISTS (SELECT 1 FROM public.lessons WHERE module_id = '" + MODULE_ID + "'::uuid AND sort_order = 10 AND content LIKE '%# Final Project -- Personal Introduction Generator%') THEN\n" +
  "    RAISE EXCEPTION 'Lesson 10 is missing the separate final-project marker';\n  END IF;\n" +
  "  IF EXISTS (SELECT 1 FROM public.lessons WHERE module_id = '" + MODULE_ID + "'::uuid AND sort_order = 10 AND content LIKE '%Complete sample%solution%') THEN\n" +
  "    RAISE EXCEPTION 'Lesson 10 must not contain a complete project solution';\n  END IF;\n" +
  titleChecks + "\n" +
  "END;\n$verify$;\n\nCOMMIT;\n";

const here = dirname(fileURLToPath(import.meta.url));
const outPath = resolve(here, "../supabase/content/python_beginner_module_1_live.sql");
writeFileSync(outPath, sql);
console.log("Wrote " + outPath + " (" + sql.length + " chars)");
