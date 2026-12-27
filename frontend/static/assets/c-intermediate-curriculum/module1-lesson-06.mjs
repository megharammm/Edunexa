// C Intermediate - Module 1, Lesson 6: Module 1 Assessment
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 6,
  title: "Module 1 Assessment",
  minutes: 30,
  objectives: [
    "Combine prototypes, pointers, arrays and strings in one program.",
    "Trace static state and pointer walks under time pressure.",
    "Apply the terminator and out-parameter habits deliberately.",
    "Diagnose a wrong-output program from its printed data."
  ],
  prerequisites: [
    "C Intermediate Module 1 Lessons 1-5: functions, scope, pointers, arrays and strings."
  ],
  steps: [
    read("brief", "What this assessment covers", `
Module 1 gave C its backbone: declarations before use, parameters by value, addresses as references, scope and static, arrays as pointers, strings as terminated bytes. This assessment composes them in one small program - the way real C code does.

The three habits being tested:

- **Prototype before call** - the compiler reads top to bottom; the contract comes first.
- **Out-parameters with status returns** - data through the pointer, yes/no through the return.
- **Terminators on purpose** - every built string ends at the used counter.
`),
    read("warmup", "Warm-up: predict before running", `
Before writing anything, predict each output:

\`\`\`c
printf("%d\\n", 7 / 2);          /* 3 - integer division */
printf("%td\\n", (data + 4) - data);   /* 4 - element gap, not bytes */
printf("%zu\\n", strlen("abc"));      /* 3 - the terminator is not counted */
\`\`\`

If any line surprises you, that lesson is where to go after the assessment. The exercises compose all three ideas.
`),
    read("setup", "How to work through the exercises", `
Each code step stands alone. For the first one, write the function, then the caller - and keep the prototype habit even though the definition lands above main: the discipline is the point, not the workaround.

The debug step shows wrong output, not an error. Read it as data: what printed, what should have printed, and which module-1 habit closes the gap.
`),
    code("guided-longest", "Find the longest string", {
      prompt: "Write longest(names, count) that returns the index of the longest string, or -1 when count is 0. The program prints 1.",
      instructions: [
        "Signature: int longest(char **names, int count).",
        "count <= 0 returns -1.",
        "Track the best index with strlen; return it."
      ],
      starterCode: `#include <stdio.h>
#include <string.h>

/* 1) Define longest: char ** plus count, returns the index. */

int main(void) {
    char *names[] = {"ada", "grace", "linus"};
    printf("%d\\n", longest(names, 3));
    return 0;
}`,
      expectedOutput: "1",
      expectedBehaviour: "grace (5 letters) beats ada (3) and linus (5)... check: grace and linus tie at 5. The first one wins: index 1.",
      hints: [
        "int best = 0; start with element 0, loop from 1.",
        "if (strlen(names[i]) > strlen(names[best])) { best = i; }",
        "Strict > keeps the FIRST longest on ties."
      ],
      solution: {
        code: `#include <stdio.h>
#include <string.h>

int longest(char **names, int count) {
    if (count <= 0) {
        return -1;
    }
    int best = 0;
    for (int i = 1; i < count; i++) {
        if (strlen(names[i]) > strlen(names[best])) {
            best = i;
        }
    }
    return best;
}

int main(void) {
    char *names[] = {"ada", "grace", "linus"};
    printf("%d\\n", longest(names, 3));
    return 0;
}`,
        explanation: "char ** indexing plus strlen measurement plus a tracked best index - the array, string and loop layers in one function. Ties keep the first winner."
      },
      support: {
        simpler: "Walk the pointer array; measure each string; remember the leader.",
        example: `int best = 0;
for (int i = 1; i < count; i++) { ... }`,
        steps: "1. Guard count <= 0.\n2. Track best with strlen comparisons.\n3. Run: 1."
      },
      check: {
        exactOutput: "1",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /int\s+longest\s*\(\s*char\s*\*\*\s*\w+\s*,\s*int\s+\w+\s*\)/, message: "Define longest(char **, int)." },
          { pattern: /strlen\s*\(/, message: "Measure with strlen." },
          { pattern: /return\s+-1\s*;/, message: "Return -1 for the empty case." }
        ],
        sourceForbids: [],
        failure: "The first longest string must win: index 1."
      },
      explanation: "Status (-1), indexing through char **, and content measurement: the module's three layers cooperating."
    }),
    code("independent-censor", "Build a masked string", {
      prompt: "Write mask(word, out) that copies word into out with every vowel replaced by '*', terminates it, and returns the length. The program prints 4 then h*ll*.",
      instructions: [
        "Signature: int mask(const char *word, char *out).",
        "Copy each character; vowels (a, e, i, o, u) become '*'.",
        "Terminate out at the used counter and return it."
      ],
      starterCode: `#include <stdio.h>

/* 1) Define mask: reads word, writes out, returns the length. */

int main(void) {
    char out[32];
    int length = mask("hello", out);
    printf("%d\\n", length);
    printf("%s\\n", out);
    return 0;
}`,
      expectedOutput: "5\nh*ll*",
      expectedBehaviour: "hello becomes h*ll*; the returned length is 5 and the string is terminated.",
      hints: [
        "for (int i = 0; word[i] != '\\0'; i++) { out[i] = is_vowel ? '*' : word[i]; }",
        "Track used as you go; after the loop, out[used] = '\\0';",
        "Return used - the count of copied characters."
      ],
      solution: {
        code: `#include <stdio.h>

static int is_vowel(char c) {
    return c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u';
}

int mask(const char *word, char *out) {
    int used = 0;
    for (int i = 0; word[i] != '\\0'; i++) {
        out[used++] = is_vowel(word[i]) ? '*' : word[i];
    }
    out[used] = '\\0';
    return used;
}

int main(void) {
    char out[32];
    int length = mask("hello", out);
    printf("%d\\n", length);
    printf("%s\\n", out);
    return 0;
}`,
        explanation: "Read-only input (const), writable output (pointer), a used counter and a deliberate terminator: the module's safety habits doing real work."
      },
      support: {
        simpler: "Copy, replace, count, terminate - in that order.",
        example: `out[used++] = (word[i] == 'a') ? '*' : word[i];`,
        steps: "1. Loop to the terminator of word.\n2. Write '*' for vowels, the char otherwise.\n3. Terminate and return used.\n4. Run: 5 then h*ll*."
      },
      check: {
        exactOutput: "5\nh*ll*",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /int\s+mask\s*\(\s*const\s+char\s*\*\s*\w+\s*,\s*char\s*\*\s*\w+\s*\)/, message: "mask takes const char * in and char * out." },
          { pattern: /'\\0'/, message: "Terminate out when done." },
          { pattern: /return\s+used/, message: "Return the written length." }
        ],
        sourceForbids: [],
        failure: "Length 5 and the masked text must both print."
      },
      explanation: "const in, mutable out, tracked length, forced terminator - four habits, one function."
    }),
    debug("debug-static-reset", "The counter that forgot", {
      prompt: "This program should print 1 then 2, but it prints 1 then 1: a line resets the persistent counter on every call. Remove it.",
      instructions: [
        "next_id keeps static state - but something undoes it each call.",
        "Find the assignment that runs every time after the one-time initialiser.",
        "Delete it; change nothing else."
      ],
      starterCode: `#include <stdio.h>

int next_id(void) {
    static int count = 0;
    count = 0;
    count = count + 1;
    return count;
}

int main(void) {
    printf("%d\\n", next_id());
    printf("%d\\n", next_id());
    return 0;
}`,
      expectedOutput: "1\n2",
      expectedBehaviour: "The static counter persists between calls: 1 then 2.",
      hints: [
        "static int count = 0; initialises once - that line is correct.",
        "count = 0; is an ordinary assignment - it runs EVERY call.",
        "Delete the plain assignment; keep the initialiser and the increment."
      ],
      solution: {
        code: `#include <stdio.h>

int next_id(void) {
    static int count = 0;
    count = count + 1;
    return count;
}

int main(void) {
    printf("%d\\n", next_id());
    printf("%d\\n", next_id());
    return 0;
}`,
        explanation: "Initialisation happens once; assignment happens always. The stray line was resetting the module-2-of-Intermediate state machine on every pass."
      },
      support: {
        simpler: "One-time initialiser vs every-call assignment.",
        example: `static int seen = 0;   /* once */
seen++;                /* every call */`,
        steps: "1. Find count = 0; below the static declaration.\n2. Delete it.\n3. Run: 1 then 2."
      },
      check: {
        exactOutput: "1\n2",
        sourceRequires: [
          { pattern: /static\s+int\s+count\s*=\s*0\s*;/, message: "Keep the one-time static initialiser." }
        ],
        sourceForbids: [
          { pattern: /^\s*count\s*=\s*0\s*;/m, message: "Remove the every-call reset - it wipes the static state." }
        ],
        failure: "The counter must survive between calls: 1 then 2."
      },
      explanation: "The scope/storage lesson as a bug: persistent state needs its one-time initialiser and nothing else."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Resetting static state with an assignment - initialisation is once, assignment is always.
- Forgetting the terminator after manual assembly - %s then reads past the data.
- Returning an index without guarding the empty case - callers cannot trust the result.
- Confusing element counts with byte counts in pointer arithmetic.

**Summary**

- Prototype, pointer, array, string and static habits compose into real functions.
- const for inputs, pointers for outputs, status in the return value.
- Terminators and boundary guards are written, not assumed.
- Wrong output is data - trace it to the habit that produced it.
`),
    choice("review", "Lesson review", {
      prompt: "mask must return the written length. Why return it instead of relying on strlen(out)?",
      options: [
        { value: "both", label: "They agree when the terminator is written - but returning used is the habit that guarantees it", feedback: "Correct - the function knows the truth; strlen re-derives it and fails silently if the terminator was missed." },
        { value: "speed", label: "strlen is too slow for short strings", feedback: "Performance is not the reason; correctness discipline is." },
        { value: "type", label: "strlen returns a different type", feedback: "Both can be int here; the difference is the source of truth." },
        { value: "const", label: "strlen cannot take a char *", feedback: "strlen takes const char * - out qualifies fine." }
      ],
      correct: "both",
      explanation: "The writer of the string owns the length; strlen is for strings you did not build."
    })
  ],
  commonMistakes: [
    { mistake: "Static state reset by assignment", fix: "Only the initialiser sets the start; remove every other write of the start value." },
    { mistake: "Missing terminator after building", fix: "Terminate at the used counter before returning." },
    { mistake: "Unguarded empty cases", fix: "Return a status (-1 / 0) the caller can check." }
  ],
  summary: [
    "Module 1: prototypes, scope, pointers, arrays, strings.",
    "Compose: const in, pointer out, status back.",
    "Terminators and guards are deliberate.",
    "The habits are the assessment."
  ]
};