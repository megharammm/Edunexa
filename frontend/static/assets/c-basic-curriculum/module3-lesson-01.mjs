// C Basic - Module 3, Lesson 1: Structs
//
// Format mirrors the completed Module 2 lessons: execution of C steps stays
// gated on the approved C runner. Content is C17 and compiles clean under
// gcc -std=c17 -Wall -Wextra -Werror. Demo data is hardcoded; the reads
// teach the fgets validation pattern used by interactive versions.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Structs",
  minutes: 30,
  objectives: [
    "Define a struct type with typedef and declare variables of that type.",
    "Read and update members with the dot operator and positional initialisers.",
    "Store records of the same struct in an array and find the best record.",
    "Bind a bounded char name member safely instead of copying unbounded text."
  ],
  prerequisites: [
    "Module 2 Lessons 1-5: arrays, strings, pointers and safe fgets input.",
    "Module 1: functions, loops and decisions."
  ],
  steps: [
    read("hook", "One record, one name for its facts", `
Parallel arrays keep related facts in step only by discipline: \`ids[i]\`, \`names[i]\` and \`scores[i]\` must always describe the same student. A **struct** groups the fields of one record under one type:

\`\`\`c
typedef struct {
    int id;
    char grade;
} Student;

Student sara = {101, 'A'};
printf("%d %c\\n", sara.id, sara.grade);
\`\`\`

- \`typedef struct { ... } Student;\` defines a new type name, \`Student\`, with two members.
- \`sara.id\` and \`sara.grade\` use the **dot operator**: member access directly on an object.
- The initialiser \`{101, 'A'}\` fills members **in declaration order**: first \`id\`, then \`grade\`.
- Through a pointer the same job uses the **arrow**: \`Student *sp = &sara;\` then \`sp->grade\` (shorthand for \`(*sp).grade\`).

One variable now holds one whole record, so the three facts cannot drift apart.
`),
    read("pattern", "Updating members and arrays of structs", `
Assign to a member exactly as you would a plain variable, and initialise arrays of structs element by element:

\`\`\`c
typedef struct {
    int x;
    int y;
} Point;

Point p = {3, 4};
p.x += 2;                 /* p.x is now 5 */
printf("%d,%d\\n", p.x, p.y);

Student classList[2] = {{101, 'A'}, {102, 'B'}};
printf("%d\\n", classList[1].grade);   /* B */
\`\`\`

Designated initialisers name the member instead of relying on order - \`Student s = {.grade = 'A', .id = 101};\` - which makes order mix-ups visible at a glance. A function can take a struct by value (\`void print_point(Point p)\`) and read \`p.x\` inside; the callee works on its own copy.

Arrays of structs iterate like any array: indexes 0 to size - 1, and \`classList[i].id\` reaches the member on that record.
`),
    read("apply", "Choosing a struct and binding text safely", `
Use a struct when the fields belong together; use a plain array when one type alone is the whole story. For text inside a struct, fix a capacity and never copy without a bound:

\`\`\`c
typedef struct {
    int id;
    char name[16];
    int score;
} StudentRec;

StudentRec rec;
snprintf(rec.name, sizeof(rec.name), "%s", "Asha");
\`\`\`

In an interactive program the name would arrive as a line first: \`fgets(buffer, (int)sizeof(buffer), stdin)\`, check the result is not \`NULL\`, strip the newline with \`strcspn\`, reject an empty line, and only then \`snprintf\` it into the bounded member. The exercises hardcode already-validated names, but the member is still bounded at 16 bytes so no later change can overflow it.

A struct also fixes the record layout at compile time: every \`StudentRec\` carries an \`id\`, a \`name\` and a \`score\`, in that order, every time.
`),
    code("guided-point-move", "Guided practice: start point and moved point", {
      prompt: "Build q from p = {3, 4} by adding 2 to x and 3 to y. Print Start: 3,4 then Moved: 5,7.",
      instructions: [
        "Assign q.x from p.x + 2 and q.y from p.y + 3.",
        "Print the Start line from p, then the Moved line from q."
      ],
      starterCode: `#include <stdio.h>

typedef struct {
    int x;
    int y;
} Point;

int main(void) {
    Point p = {3, 4};
    Point q;

    /* TODO: set q from p (+2, +3) and print both points. */

    return 0;
}`,
      expectedOutput: "Start: 3,4\nMoved: 5,7",
      expectedBehaviour: "The program prints Start: 3,4 then Moved: 5,7.",
      hints: [
        "Each member is assigned separately: q.x = p.x + 2;",
        "The second assignment is q.y = p.y + 3;",
        "printf(\"Moved: %d,%d\\n\", q.x, q.y); prints the moved point."
      ],
      solution: {
        code: `#include <stdio.h>

typedef struct {
    int x;
    int y;
} Point;

int main(void) {
    Point p = {3, 4};
    Point q;

    q.x = p.x + 2;
    q.y = p.y + 3;

    printf("Start: %d,%d\\n", p.x, p.y);
    printf("Moved: %d,%d\\n", q.x, q.y);

    return 0;
}`,
        explanation: "q starts uninitialised, so both members are set explicitly from p: x becomes 3 + 2 = 5 and y becomes 4 + 3 = 7. The dot operator reads p and writes q member by member."
      },
      support: {
        simpler: "A struct variable is a bundle: p.x is one field, p.y is the other. Copy each field with its own adjustment.",
        example: `Point p = {3, 4};
q.x = 5 and q.y = 7 gives the point (5, 7).`,
        steps: "1. Write q.x = p.x + 2; and q.y = p.y + 3;\n2. Print Start from p.x, p.y.\n3. Print Moved from q.x, q.y.\n4. Run: Start: 3,4 then Moved: 5,7."
      },
      check: {
        exactOutput: "Start: 3,4\nMoved: 5,7",
        sourceRequires: [
          { pattern: /Point\s+p\s*=\s*\{3,\s*4\}/, message: "Keep p initialised as {3, 4}." },
          { pattern: /q\.x\s*=\s*p\.x\s*\+\s*2/, message: "Set q.x from p.x + 2." },
          { pattern: /q\.y\s*=\s*p\.y\s*\+\s*3/, message: "Set q.y from p.y + 3." },
          { pattern: /q\.x/, message: "Print the q members so the moved point is shown." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO comment." },
          { pattern: /\bscanf\s*\(/, message: "No scanf: the points are hardcoded demo data." }
        ],
        failure: "The output should be Start: 3,4 then Moved: 5,7."
      },
      explanation: "Member-by-member assignment with the dot operator builds the moved point without touching p."
    }),
    code("independent-top-student", "Independent practice: find the top student record", {
      prompt: "Loop over the three Student records {101, 72}, {102, 91}, {103, 84}, track the index of the highest score, then print Top: 102 91.",
      instructions: [
        "Start bestIndex at 0 and loop i from 1 to 2.",
        "Replace bestIndex whenever students[i].score beats the current best score.",
        "Print Top: followed by that record's id and score."
      ],
      starterCode: `#include <stdio.h>

typedef struct {
    int id;
    int score;
} Student;

int main(void) {
    Student students[] = {{101, 72}, {102, 91}, {103, 84}};
    int bestIndex = 0;

    /* TODO: visit indexes 1 and 2 and keep the highest score's index. */

    return 0;
}`,
      expectedOutput: "Top: 102 91",
      expectedBehaviour: "The program prints the single line Top: 102 91.",
      hints: [
        "Compare member to member: students[i].score > students[bestIndex].score.",
        "Inside the if, assign bestIndex = i; - track the index, not a copy.",
        "Print students[bestIndex].id and .score after the loop."
      ],
      solution: {
        code: `#include <stdio.h>

typedef struct {
    int id;
    int score;
} Student;

int main(void) {
    Student students[] = {{101, 72}, {102, 91}, {103, 84}};
    int bestIndex = 0;

    for (int i = 1; i < 3; i++) {
        if (students[i].score > students[bestIndex].score) {
            bestIndex = i;
        }
    }

    printf("Top: %d %d\\n", students[bestIndex].id, students[bestIndex].score);

    return 0;
}`,
        explanation: "bestIndex starts on record 0 (72). Record 1 scores 91 and replaces it; record 2 scores 84 and does not. The final print reads id and score off the same record, so the two values always belong together."
      },
      support: {
        simpler: "Champion index instead of champion values: remember where the best record lives, then read both fields from there.",
        steps: "1. for (int i = 1; i < 3; i++).\n2. if (students[i].score > students[bestIndex].score) bestIndex = i;\n3. Print Top: with students[bestIndex].id and .score.\n4. Run: Top: 102 91."
      },
      check: {
        exactOutput: "Top: 102 91",
        sourceRequires: [
          { pattern: /students\[i\]\.score\s*>\s*students\[bestIndex\]\.score/, message: "Compare the challenger record's score with the champion record's score." },
          { pattern: /bestIndex\s*=\s*i\s*;/, message: "Move bestIndex to the winning record." },
          { pattern: /students\[bestIndex\]\.id/, message: "Print the id through bestIndex so id and score come from one record." },
          { pattern: /for\s*\(/, message: "Use a loop over indexes 1 to 2." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO comment." }
        ],
        failure: "The output should be exactly Top: 102 91."
      },
      explanation: "Tracking an index into an array of structs keeps every field of the winning record together."
    }),
    debug("debug-swapped-fields", "Debug: the point prints its fields swapped", {
      prompt: "This program should print Point: 3,4 but it prints Point: 4,3. The struct definition and the printf are correct - fix the assignments, changing the values they store.",
      instructions: [
        "Read each assignment as a sentence: which field receives which number?",
        "The comment says x is 3 and y is 4; check both fields against it.",
        "Swap the stored values so each field gets its intended number."
      ],
      starterCode: `#include <stdio.h>

typedef struct {
    int x;
    int y;
} Point;

int main(void) {
    Point p;

    /* intended point: x is 3, y is 4 */
    p.y = 3;
    p.x = 4;

    printf("Point: %d,%d\\n", p.x, p.y);

    return 0;
}`,
      expectedOutput: "Point: 3,4",
      expectedBehaviour: "The program prints Point: 3,4.",
      hints: [
        "p.y = 3 puts 3 in y, but the intended y is 4.",
        "The first printf argument is p.x, so the wrong first number comes from p.x.",
        "Each field needs its own intended value: x gets 3, y gets 4."
      ],
      solution: {
        code: `#include <stdio.h>

typedef struct {
    int x;
    int y;
} Point;

int main(void) {
    Point p;

    /* intended point: x is 3, y is 4 */
    p.x = 3;
    p.y = 4;

    printf("Point: %d,%d\\n", p.x, p.y);

    return 0;
}`,
        explanation: "The bug was in the targets, not the order of lines: 3 was stored in y and 4 in x. Storing 3 in p.x and 4 in p.y makes the print show Point: 3,4."
      },
      support: {
        simpler: "Read p.y = 3 aloud: 'p's y becomes 3'. If y should be 4, that sentence is wrong even though 3 and 4 both appear in the code.",
        steps: "1. Match each assignment to the intended point (3, 4).\n2. Rewrite as p.x = 3; p.y = 4;\n3. Run: Point: 3,4."
      },
      check: {
        exactOutput: "Point: 3,4",
        sourceRequires: [
          { pattern: /p\.x\s*=\s*3\s*;/, message: "Store 3 in the x field." },
          { pattern: /p\.y\s*=\s*4\s*;/, message: "Store 4 in the y field." }
        ],
        sourceForbids: [
          { pattern: /p\.x\s*=\s*4\s*;/, message: "x must not receive 4." },
          { pattern: /p\.y\s*=\s*3\s*;/, message: "y must not receive 3." }
        ],
        failure: "The output should be Point: 3,4, with 3 in x and 4 in y."
      },
      explanation: "Field targets matter, not line order: each assignment must put the intended value into the intended member."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Keeping parallel arrays (\`ids[i]\`, \`scores[i]\`) and letting an index slip so fields describe different records.
- Writing \`sp.score\` for a pointer, or \`.x\` on a pointer instead of \`->x\`.
- Misreading initialiser order: \`{101, 'A'}\` fills members in declaration order, not the order you wish.
- Copying text into a \`char name[...]\` member without a bound and terminator discipline.

**Summary**

- \`typedef struct { ... } Student;\` groups typed fields into one record type.
- Dot for objects (\`p.x\`), arrow for pointers (\`sp->x\`); arrays of structs index then access (\`list[i].id\`).
- Initialisers follow declaration order; designated initialisers (\`.score = 90\`) name the field.
`),
    choice("review", "Lesson review", {
      prompt: "Given Student sara and Student *sp = &sara, which expression correctly reads sara's score through the pointer?",
      options: [
        { value: "arrow", label: "sp->score", feedback: "Correct. The arrow is dot access through a pointer; it is shorthand for (*sp).score." },
        { value: "dotptr", label: "sp.score", feedback: "sp is a pointer, not an object, so dot access does not apply; use the arrow." },
        { value: "arrowobj", label: "sara->score", feedback: "sara is the object itself, so it takes the dot: sara.score. The arrow is for pointers." },
        { value: "name", label: "sp->sara.score", feedback: "sp-> reaches a member of the pointed-to struct directly; there is no extra sara step." }
      ],
      correct: "arrow",
      explanation: "Objects use dot (sara.score) and pointers use arrow (sp->score), which is shorthand for (*sp).score."
    })
  ],
  commonMistakes: [
    { mistake: "Parallel arrays drifting out of sync so fields mix records", fix: "Group the fields in one struct and index the record once: students[i].score." },
    { mistake: "Using . on a pointer (sp.score) or -> on an object (sara->score)", fix: "Dot for objects, arrow for pointers: sp->score means (*sp).score." },
    { mistake: "Initialiser values landing in the wrong members", fix: "Positional initialisers follow declaration order; use designated initialisers to name each field." },
    { mistake: "Unbounded copy into a char name member", fix: "Fix the capacity and fill with snprintf(member, sizeof member, ...) after fgets validation." }
  ],
  summary: [
    "A struct groups one record's typed fields under a single typedef name.",
    "Access members with . on objects and -> on pointers; index arrays of structs first, then the member.",
    "Initialise in declaration order or with designated initialisers, and bound every text member."
  ]
};