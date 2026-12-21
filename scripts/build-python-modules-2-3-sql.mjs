// Generates supabase/content/python_beginner_modules_2_3.sql:
// upserts the Module 2 (Conditions and Loops) and Module 3 (Functions and
// Collections) lessons by (course slug, module sort_order, lesson sort_order),
// preserving existing lesson IDs, publication state and student progress.
// Module 3 now has eight lessons: the existing assessment row is moved from
// position 5 to position 8 (same row id) and three new lessons are inserted at
// positions 5-7 with fixed ids so re-imports stay stable.
// Run: node scripts/build-python-modules-2-3-sql.mjs
// Apply by running the generated file in Supabase Dashboard > SQL Editor.
import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  PYTHON_MODULE_TWO_LESSONS,
  PYTHON_MODULE_THREE_LESSONS,
  lessonToMarkdown,
} from "../frontend/static/assets/python-curriculum/index.mjs";

const COURSE_SLUG = "python-programming-basic";

// Stable ids for the three lessons that did not exist before. Existing rows keep
// their database ids because the upsert never writes the id column.
const MODULE_THREE_NEW_IDS = {
  5: "a3d10000-0000-4000-8000-000000000005",
  6: "a3d10000-0000-4000-8000-000000000006",
  7: "a3d10000-0000-4000-8000-000000000007",
};

const MODULE_TWO_TITLES = [
  "Conditions and Truth Values",
  "Decisions with if, elif and else",
  "Loops and Repeated Work",
  "While Loops, break and continue",
  "Module 2 Assessment and Project",
];

const MODULE_THREE_TITLES = [
  "Functions and Return Values",
  "Parameters, Defaults and Scope",
  "Lists and Dictionaries",
  "Iterating Collections and Accumulating Results",
  "Strings and Text Processing",
  "Nested Data and Safe Lookups",
  "Debugging Functions and Collections",
  "Assessment and Study Progress Tracker",
];

function checkLessons(moduleSort, lessons, titles) {
  const expected = moduleSort === 2 ? 5 : 8;
  if (lessons.length !== expected) {
    throw new Error(`Expected ${expected} Module ${moduleSort} lessons, found ${lessons.length}.`);
  }
  lessons.forEach((lesson, index) => {
    if (lesson.moduleSortOrder !== moduleSort || lesson.sortOrder !== index + 1) {
      throw new Error(`Module ${moduleSort} lesson ${index + 1} has moduleSortOrder ${lesson.moduleSortOrder} and sortOrder ${lesson.sortOrder}.`);
    }
    if (lesson.title !== titles[index]) {
      throw new Error(`Module ${moduleSort} lesson ${index + 1} title is ${lesson.title}; expected ${titles[index]}.`);
    }
  });
}

checkLessons(2, PYTHON_MODULE_TWO_LESSONS, MODULE_TWO_TITLES);
checkLessons(3, PYTHON_MODULE_THREE_LESSONS, MODULE_THREE_TITLES);

function sqlText(value) {
  return String(value).replaceAll("'", "''");
}

function dollarQuoted(moduleSort, lesson) {
  const tag = `$edunexa_m${moduleSort}_l${String(lesson.sortOrder).padStart(2, "0")}$`;
  const content = lessonToMarkdown(lesson).replace(/\r\n?/g, "\n").trim();
  if (content.includes(tag)) {
    throw new Error(`Module ${moduleSort} lesson ${lesson.sortOrder} contains its own dollar-quote tag.`);
  }
  if (/complete sample solution/i.test(content)) {
    throw new Error(`Module ${moduleSort} lesson ${lesson.sortOrder} still contains a complete sample solution.`);
  }
  return `${tag}\n${content}\n${tag}`;
}

function insertBlock(moduleSort, lessons, titles, positions, withIds = false) {
  const rows = positions
    .map((position) => {
      const id = withIds ? `'${MODULE_THREE_NEW_IDS[position]}'::uuid, ` : "";
      return `    (${id}'${sqlText(titles[position - 1])}', ${dollarQuoted(moduleSort, lessons[position - 1])}, ${position})`;
    })
    .join(",\n");
  const columns = withIds
    ? "id, module_id, title, content, sort_order, is_published"
    : "module_id, title, content, sort_order, is_published";
  const values = withIds
    ? "v.id, m.id, v.title, v.content, v.sort_order, false"
    : "m.id, v.title, v.content, v.sort_order, false";
  const alias = withIds ? "v(id, title, content, sort_order)" : "v(title, content, sort_order)";
  return `INSERT INTO public.lessons (${columns})
SELECT ${values}
FROM public.course_modules m
JOIN public.courses c ON c.id = m.course_id AND c.slug = '${COURSE_SLUG}'
CROSS JOIN (VALUES
${rows}
) AS ${alias}
WHERE m.sort_order = ${moduleSort}
ON CONFLICT (module_id, sort_order) DO UPDATE
SET title = EXCLUDED.title,
    content = EXCLUDED.content;`;
}

const titleChecks = [
  ...MODULE_TWO_TITLES.map((title, index) => [2, index + 1, title]),
  ...MODULE_THREE_TITLES.map((title, index) => [3, index + 1, title]),
]
  .map(([moduleSort, sortOrder, title]) =>
    `  IF (SELECT l.title FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id AND c.slug = '${COURSE_SLUG}' WHERE m.sort_order = ${moduleSort} AND l.sort_order = ${sortOrder}) IS DISTINCT FROM '${sqlText(title)}' THEN
    RAISE EXCEPTION 'Module ${moduleSort} lesson ${sortOrder} title mismatch after upsert';
  END IF;`
  )
  .join("\n");

const sql = `-- Python Beginner Modules 2 and 3 content import (generated).
-- Source: frontend/static/assets/python-curriculum/ via scripts/build-python-modules-2-3-sql.mjs
-- Upserts lessons by (module_id, sort_order): existing lesson IDs, publication
-- state and student progress are preserved. Module 3 grows from 5 to 8 lessons:
-- the assessment row moves from position 5 to 8 (same id) and three new rows
-- receive fixed ids. New rows start unpublished.
-- No schema, auth, RLS, enrollment, or progress-table changes.
-- Run this file in Supabase Dashboard > SQL Editor (idempotent).
BEGIN;

DO $preflight$
DECLARE
  v_course_count integer;
  v_module_count integer;
  v_m2 integer;
  v_m3 integer;
BEGIN
  SELECT count(*) INTO v_course_count
  FROM public.courses c
  WHERE c.slug = '${COURSE_SLUG}';

  IF v_course_count <> 1 THEN
    RAISE EXCEPTION 'Expected exactly one course with slug ${COURSE_SLUG}; found %', v_course_count;
  END IF;

  SELECT count(*) INTO v_module_count
  FROM public.course_modules m
  JOIN public.courses c ON c.id = m.course_id
  WHERE c.slug = '${COURSE_SLUG}'
    AND m.sort_order IN (2, 3);

  IF v_module_count <> 2 THEN
    RAISE EXCEPTION 'Expected Module 2 and Module 3 rows for ${COURSE_SLUG}; found % module(s)', v_module_count;
  END IF;

  SELECT count(*) INTO v_m2
  FROM public.lessons l
  JOIN public.course_modules m ON m.id = l.module_id
  JOIN public.courses c ON c.id = m.course_id
  WHERE c.slug = '${COURSE_SLUG}' AND m.sort_order = 2;

  IF v_m2 <> 5 THEN
    RAISE EXCEPTION 'Expected exactly 5 Module 2 lessons before import; found %', v_m2;
  END IF;

  SELECT count(*) INTO v_m3
  FROM public.lessons l
  JOIN public.course_modules m ON m.id = l.module_id
  JOIN public.courses c ON c.id = m.course_id
  WHERE c.slug = '${COURSE_SLUG}' AND m.sort_order = 3;

  IF v_m3 NOT IN (5, 8) THEN
    RAISE EXCEPTION 'Expected 5 or 8 Module 3 lessons before import; found %', v_m3;
  END IF;
END;
$preflight$;

-- Move the existing Module 3 assessment row from position 5 to position 8 so
-- its id and every student progress association survive the restructure.
DO $move$
DECLARE
  v_count integer;
  v_old_id uuid;
  v_old_title text;
BEGIN
  SELECT count(*) INTO v_count
  FROM public.lessons l
  JOIN public.course_modules m ON m.id = l.module_id
  JOIN public.courses c ON c.id = m.course_id
  WHERE c.slug = '${COURSE_SLUG}' AND m.sort_order = 3;

  IF v_count = 5 THEN
    SELECT l.id, l.title INTO v_old_id, v_old_title
    FROM public.lessons l
    JOIN public.course_modules m ON m.id = l.module_id
    JOIN public.courses c ON c.id = m.course_id
    WHERE c.slug = '${COURSE_SLUG}' AND m.sort_order = 3 AND l.sort_order = 5;

    IF v_old_title IS DISTINCT FROM 'Module 3 Assessment and Final Project' THEN
      RAISE EXCEPTION 'Refusing to move Module 3 lesson 5: unexpected title %', v_old_title;
    END IF;

    IF EXISTS (
      SELECT 1 FROM public.lessons l
      JOIN public.course_modules m ON m.id = l.module_id
      JOIN public.courses c ON c.id = m.course_id
      WHERE c.slug = '${COURSE_SLUG}' AND m.sort_order = 3 AND l.sort_order = 8
    ) THEN
      RAISE EXCEPTION 'Module 3 lesson 8 already exists; refusing to overwrite it';
    END IF;

    UPDATE public.lessons SET sort_order = 8 WHERE id = v_old_id;
  END IF;
END;
$move$;

${insertBlock(2, PYTHON_MODULE_TWO_LESSONS, MODULE_TWO_TITLES, [1, 2, 3, 4, 5])}

${insertBlock(3, PYTHON_MODULE_THREE_LESSONS, MODULE_THREE_TITLES, [1, 2, 3, 4, 8])}

${insertBlock(3, PYTHON_MODULE_THREE_LESSONS, MODULE_THREE_TITLES, [5, 6, 7], true)}

DO $verify$
BEGIN
  IF (SELECT count(*) FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id WHERE c.slug = '${COURSE_SLUG}' AND m.sort_order = 2) <> 5 THEN
    RAISE EXCEPTION 'Expected exactly 5 Module 2 lessons after upsert';
  END IF;

  IF (SELECT count(*) FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id WHERE c.slug = '${COURSE_SLUG}' AND m.sort_order = 3) <> 8 THEN
    RAISE EXCEPTION 'Expected exactly 8 Module 3 lessons after upsert';
  END IF;

  IF EXISTS (SELECT 1 FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id WHERE c.slug = '${COURSE_SLUG}' AND m.sort_order IN (2, 3) AND length(l.content) < 1500) THEN
    RAISE EXCEPTION 'A Module 2/3 lesson is missing its full teaching content';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id WHERE c.slug = '${COURSE_SLUG}' AND m.sort_order = 2 AND l.sort_order = 5 AND l.content LIKE '%# Module 2 Project -- Study Session Tracker%') THEN
    RAISE EXCEPTION 'Module 2 lesson 5 is missing its project marker';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id WHERE c.slug = '${COURSE_SLUG}' AND m.sort_order = 3 AND l.sort_order = 8 AND l.content LIKE '%# Final Project -- Study Progress Tracker%') THEN
    RAISE EXCEPTION 'Module 3 lesson 8 is missing its project marker';
  END IF;

  IF (SELECT l.id FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id WHERE c.slug = '${COURSE_SLUG}' AND m.sort_order = 3 AND l.sort_order = 8) IN ('a3d10000-0000-4000-8000-000000000005'::uuid, 'a3d10000-0000-4000-8000-000000000006'::uuid, 'a3d10000-0000-4000-8000-000000000007'::uuid) THEN
    RAISE EXCEPTION 'Module 3 lesson 8 kept a new-lesson id; the original assessment row was not preserved';
  END IF;

${titleChecks}
END;
$verify$;

COMMIT;
`;

const here = dirname(fileURLToPath(import.meta.url));
const outPath = resolve(here, "../supabase/content/python_beginner_modules_2_3.sql");
writeFileSync(outPath, sql, "utf8");
console.log(`Wrote ${outPath}`);
console.log(`Characters: ${sql.length}`);
