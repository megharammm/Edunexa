import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { PYTHON_MODULE_ONE_LESSONS, lessonToMarkdown } from "../frontend/static/assets/python-curriculum/index.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const outputPath = resolve(here, "../supabase/content/python_beginner_module_1.sql");

const COURSE_ID = "f7b751ab-1b73-4db8-bcf2-8fa16812de07";
const MODULE_ID = "07389392-88ec-432f-bfc9-e5fad30fe91b";
const LESSON_ONE_ID = "94ac78c9-e099-40fd-8f96-b866863c5669";
const LESSON_TWO_ID = "cf10e8f3-19d7-47a2-9096-7113cb327831";
const MODULE_TITLE = "Introduction to Python and Programming";
const MODULE_DESCRIPTION = "Explain programming and Python, identify common uses, install Python and VS Code, run .py files, use print(), write comments, and recognise basic syntax and indentation rules.";

const expectedTitles = [
  "What is Programming?",
  "Introduction to Python",
  "Real-World Applications of Python",
  "Understanding Programming Languages",
  "Installing Python",
  "Setting Up VS Code",
  "Writing Your First Python Program",
  "Understanding print()",
  "Comments in Python",
  "Python Syntax and Indentation"
];

if (PYTHON_MODULE_ONE_LESSONS.length !== 10) {
  throw new Error(`Expected 10 lessons, found ${PYTHON_MODULE_ONE_LESSONS.length}.`);
}

PYTHON_MODULE_ONE_LESSONS.forEach((lesson, index) => {
  if (lesson.sortOrder !== index + 1) {
    throw new Error(`Lesson ${index + 1} has sortOrder ${lesson.sortOrder}.`);
  }
  if (lesson.title !== expectedTitles[index]) {
    throw new Error(`Lesson ${index + 1} title is ${lesson.title}; expected ${expectedTitles[index]}.`);
  }
});

function sqlText(value) {
  return String(value).replaceAll("'", "''");
}

function dollarQuoted(lesson) {
  const tag = `$edunexa_lesson_${String(lesson.sortOrder).padStart(2, "0")}$`;
  const content = lessonToMarkdown(lesson).replace(/\r\n?/g, "\n").trim();
  if (content.includes(tag)) {
    throw new Error(`Lesson ${lesson.sortOrder} contains its own dollar-quote tag.`);
  }
  if (/complete sample solution/i.test(content)) {
    throw new Error(`Lesson ${lesson.sortOrder} still contains a complete sample solution.`);
  }
  return `${tag}\n${content}\n${tag}`;
}

const lessonContent = new Map(
  PYTHON_MODULE_ONE_LESSONS.map((lesson) => [lesson.sortOrder, dollarQuoted(lesson)])
);

const insertRows = PYTHON_MODULE_ONE_LESSONS.slice(2).map((lesson) => {
  return `  ('${MODULE_ID}'::uuid,\n   '${sqlText(lesson.title)}',\n   ${lessonContent.get(lesson.sortOrder)},\n   ${lesson.sortOrder}, false)`;
}).join(",\n");

const sql = `-- Python Beginner Module 1 content import.
-- GENERATED FILE: edit the curriculum in frontend/static/assets/python-curriculum/
-- and run scripts/build-python-module-sql.mjs instead of editing this file by hand.
-- Data-only; the transaction leaves the course and all ten lessons unpublished.
-- No schema, auth, RLS, enrollment, or progress-table changes.
-- Reuses the existing course/module and the two zero-progress lesson IDs.
BEGIN;

DO $preflight$
DECLARE
  v_course_published boolean;
  v_module_title text;
  v_lesson_count integer;
BEGIN
  SELECT c.is_published INTO v_course_published
  FROM public.courses c
  WHERE c.id = '${COURSE_ID}'::uuid
    AND c.slug = 'python-programming-basic';
  IF NOT FOUND OR v_course_published IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Expected existing unpublished Python Beginner course';
  END IF;

  SELECT m.title INTO v_module_title
  FROM public.course_modules m
  WHERE m.id = '${MODULE_ID}'::uuid
    AND m.course_id = '${COURSE_ID}'::uuid
    AND m.sort_order = 1;
  IF NOT FOUND OR v_module_title NOT IN ('Python Syntax and Values', 'Introduction to Python and Programming') THEN
    RAISE EXCEPTION 'Unexpected Module 1 identity or title';
  END IF;

  SELECT count(*) INTO v_lesson_count
  FROM public.lessons l
  WHERE l.module_id = '${MODULE_ID}'::uuid;
  IF v_lesson_count NOT IN (2, 10) THEN
    RAISE EXCEPTION 'Unexpected Module 1 lesson count: %', v_lesson_count;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.lessons l
    WHERE l.id = '${LESSON_ONE_ID}'::uuid
      AND l.module_id = '${MODULE_ID}'::uuid
      AND l.sort_order = 1
      AND l.title IN ('Run Python and Work with Names', 'Introduction to Programming', 'What is Programming?')
      AND NOT l.is_published
  ) OR NOT EXISTS (
    SELECT 1 FROM public.lessons l
    WHERE l.id = '${LESSON_TWO_ID}'::uuid
      AND l.module_id = '${MODULE_ID}'::uuid
      AND l.sort_order = 2
      AND l.title IN ('Built-in Types and Conversions', 'Introduction to Python', 'Introduction to Python')
      AND NOT l.is_published
  ) THEN
    RAISE EXCEPTION 'Existing Module 1 lesson rows do not match the approved preflight';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.lesson_progress lp
    WHERE lp.lesson_id IN (
      '${LESSON_ONE_ID}'::uuid,
      '${LESSON_TWO_ID}'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'Progress appeared after preflight; refusing to repurpose lesson IDs';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.lessons l
    WHERE l.module_id = '${MODULE_ID}'::uuid
      AND l.sort_order BETWEEN 3 AND 10
      AND l.title NOT IN (
        'Real-World Applications of Python',
        'Python vs Other Programming Languages',
        'Understanding Programming Languages',
        'Installing Python',
        'Setting Up VS Code for Python',
        'Setting Up VS Code',
        'Writing Your First Python Program',
        'Understanding the print() Function',
        'Understanding the \`print()\` Function',
        'Comments in Python',
        'Python Syntax and Indentation'
      )
  ) THEN
    RAISE EXCEPTION 'Unexpected non-curriculum lesson occupies Module 1 orders 3-10';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.lessons l
    WHERE l.module_id = '${MODULE_ID}'::uuid
      AND l.is_published
  ) THEN
    RAISE EXCEPTION 'Module 1 contains a published lesson; refusing to change publication state';
  END IF;
END;
$preflight$;

UPDATE public.course_modules
SET title = '${sqlText(MODULE_TITLE)}',
    description = '${sqlText(MODULE_DESCRIPTION)}'
WHERE id = '${MODULE_ID}'::uuid
  AND course_id = '${COURSE_ID}'::uuid;

UPDATE public.lessons
SET title = '${sqlText(PYTHON_MODULE_ONE_LESSONS[0].title)}',
    content = ${lessonContent.get(1)},
    sort_order = 1,
    is_published = false
WHERE id = '${LESSON_ONE_ID}'::uuid
  AND module_id = '${MODULE_ID}'::uuid;

UPDATE public.lessons
SET title = '${sqlText(PYTHON_MODULE_ONE_LESSONS[1].title)}',
    content = ${lessonContent.get(2)},
    sort_order = 2,
    is_published = false
WHERE id = '${LESSON_TWO_ID}'::uuid
  AND module_id = '${MODULE_ID}'::uuid;

INSERT INTO public.lessons (module_id, title, content, sort_order, is_published)
VALUES
${insertRows}
ON CONFLICT (module_id, sort_order) DO UPDATE
SET title = EXCLUDED.title,
    content = EXCLUDED.content,
    is_published = false;

DO $verify$
BEGIN
  IF (SELECT count(*) FROM public.lessons
      WHERE module_id = '${MODULE_ID}'::uuid) <> 10 THEN
    RAISE EXCEPTION 'Expected exactly 10 Module 1 curriculum lessons';
  END IF;

  IF EXISTS (SELECT 1 FROM public.lessons
      WHERE module_id = '${MODULE_ID}'::uuid
        AND (is_published OR sort_order NOT BETWEEN 1 AND 10)) THEN
    RAISE EXCEPTION 'Module 1 must stay unpublished with orders 1-10';
  END IF;

  IF (SELECT count(DISTINCT title) FROM public.lessons
      WHERE module_id = '${MODULE_ID}'::uuid) <> 10 THEN
    RAISE EXCEPTION 'Module 1 lesson titles must be unique';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.lessons
    WHERE module_id = '${MODULE_ID}'::uuid
      AND sort_order = 10
      AND content LIKE '%# Final Project -- Personal Introduction Generator%'
  ) THEN
    RAISE EXCEPTION 'Lesson 10 is missing the separate final-project marker';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.lessons
    WHERE module_id = '${MODULE_ID}'::uuid
      AND sort_order = 10
      AND content LIKE '%Complete sample%solution%'
  ) THEN
    RAISE EXCEPTION 'Lesson 10 must not contain a complete project solution';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.lessons
    WHERE module_id = '${MODULE_ID}'::uuid
      AND length(content) < 1500
  ) THEN
    RAISE EXCEPTION 'A Module 1 lesson is missing its full teaching content';
  END IF;
END;
$verify$;

COMMIT;
`;

writeFileSync(outputPath, sql, "utf8");
console.log(`Wrote ${outputPath}`);
console.log(`Lessons: ${PYTHON_MODULE_ONE_LESSONS.length}`);
console.log(`Characters: ${sql.length}`);