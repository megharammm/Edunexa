// Generates supabase/content/python_beginner_modules_2_3.sql:
// upserts the Module 2 (Conditions and Loops) and Module 3 (Functions and
// Collections) lessons by (course slug, module sort_order, lesson sort_order),
// preserving existing lesson IDs, publication state and student progress.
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

const EXPECTED = [
  {
    moduleSort: 2,
    lessons: PYTHON_MODULE_TWO_LESSONS,
    titles: [
      "Conditions and Truth Values",
      "Decisions with if, elif and else",
      "Loops and Repeated Work",
      "While Loops, break and continue",
      "Module 2 Assessment and Project",
    ],
    marker: "# Module 2 Project -- Study Session Tracker",
  },
  {
    moduleSort: 3,
    lessons: PYTHON_MODULE_THREE_LESSONS,
    titles: [
      "Functions and Return Values",
      "Parameters, Defaults and Scope",
      "Lists and Dictionaries",
      "Iterating Collections and Accumulating Results",
      "Module 3 Assessment and Final Project",
    ],
    marker: "# Final Project -- Study Progress Tracker",
  },
];

for (const { moduleSort, lessons, titles } of EXPECTED) {
  if (lessons.length !== 5) {
    throw new Error(`Expected 5 Module ${moduleSort} lessons, found ${lessons.length}.`);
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

function insertBlock({ moduleSort, lessons, titles }) {
  const rows = lessons
    .map((lesson) => `    ('${sqlText(titles[lesson.sortOrder - 1])}', ${dollarQuoted(moduleSort, lesson)}, ${lesson.sortOrder})`)
    .join(",\n");
  return `INSERT INTO public.lessons (module_id, title, content, sort_order, is_published)
SELECT m.id, v.title, v.content, v.sort_order, false
FROM public.course_modules m
JOIN public.courses c ON c.id = m.course_id AND c.slug = '${COURSE_SLUG}'
CROSS JOIN (VALUES
${rows}
) AS v(title, content, sort_order)
WHERE m.sort_order = ${moduleSort}
ON CONFLICT (module_id, sort_order) DO UPDATE
SET title = EXCLUDED.title,
    content = EXCLUDED.content;`;
}

const titleChecks = EXPECTED.flatMap(({ moduleSort, lessons, titles }) =>
  lessons.map((lesson) =>
    `  IF (SELECT l.title FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id AND c.slug = '${COURSE_SLUG}' WHERE m.sort_order = ${moduleSort} AND l.sort_order = ${lesson.sortOrder}) IS DISTINCT FROM '${sqlText(titles[lesson.sortOrder - 1])}' THEN\n    RAISE EXCEPTION 'Module ${moduleSort} lesson ${lesson.sortOrder} title mismatch after upsert';\n  END IF;`
  )
).join("\n");

const markerChecks = EXPECTED.map(({ moduleSort, marker }) =>
  `  IF NOT EXISTS (SELECT 1 FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id AND c.slug = '${COURSE_SLUG}' WHERE m.sort_order = ${moduleSort} AND l.sort_order = 5 AND l.content LIKE '%${marker}%') THEN\n    RAISE EXCEPTION 'Module ${moduleSort} lesson 5 is missing its project marker';\n  END IF;`
).join("\n");

const sql = `-- Python Beginner Modules 2 and 3 content import (generated).
-- Source: frontend/static/assets/python-curriculum/ via scripts/build-python-modules-2-3-sql.mjs
-- Upserts lessons by (module_id, sort_order): existing lesson IDs, publication
-- state and student progress are preserved. New rows start unpublished.
-- No schema, auth, RLS, enrollment, or progress-table changes.
-- Run this file in Supabase Dashboard > SQL Editor (idempotent).
BEGIN;

DO $preflight$
DECLARE
  v_course_count integer;
  v_module_count integer;
  v_unexpected integer;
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

  SELECT count(*) INTO v_unexpected
  FROM public.lessons l
  JOIN public.course_modules m ON m.id = l.module_id
  JOIN public.courses c ON c.id = m.course_id
  WHERE c.slug = '${COURSE_SLUG}'
    AND m.sort_order IN (2, 3)
    AND l.sort_order NOT BETWEEN 1 AND 5;

  IF v_unexpected > 0 THEN
    RAISE EXCEPTION 'Unexpected lesson occupies a Module 2/3 order outside 1-5; refusing to overwrite';
  END IF;
END;
$preflight$;

${EXPECTED.map(insertBlock).join("\n\n")}

DO $verify$
BEGIN
  IF (SELECT count(*) FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id WHERE c.slug = '${COURSE_SLUG}' AND m.sort_order = 2) <> 5 THEN
    RAISE EXCEPTION 'Expected exactly 5 Module 2 lessons after upsert';
  END IF;

  IF (SELECT count(*) FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id WHERE c.slug = '${COURSE_SLUG}' AND m.sort_order = 3) <> 5 THEN
    RAISE EXCEPTION 'Expected exactly 5 Module 3 lessons after upsert';
  END IF;

  IF EXISTS (SELECT 1 FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id WHERE c.slug = '${COURSE_SLUG}' AND m.sort_order IN (2, 3) AND length(l.content) < 1500) THEN
    RAISE EXCEPTION 'A Module 2/3 lesson is missing its full teaching content';
  END IF;

${markerChecks}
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