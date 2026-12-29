// C Intermediate - Module 1, Lesson 5: Strings in Depth
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "Strings in Depth",
  minutes: 25,
  objectives: [
    "Explain the '\\0' terminator that defines a C string.",
    "Use strlen, strcmp and the strncpy family safely.",
    "Build a string incrementally with bounds.",
    "Diagnose a missing-terminator bug from its symptom."
  ],
  prerequisites: [
    "C Intermediate Module 1 Lesson 4: arrays and pointer arithmetic."
  ],
  steps: [
    read("hook", "A string is a char array with a full stop", `
C has no string type - a string is a \`char\` array whose last character is \`'\\0'\` (the terminator, value 0). Everything about strings follows from that one convention:

\`\`\`c
char name[6] = {'H','e','l','l','o','\\0'};
char name2[] = "Hello";      /* same thing, size 6 - the "\\0" is added */
\`\`\`

\`"Hello"\` is six bytes: five characters plus the invisible terminator. Functions find the end by walking until \`'\\0'\` - which is why a string with no terminator runs off the end of memory reading whatever comes next.
`),
    read("funcs", "strlen, strcmp and the safe copy family", `
<string.h> supplies the vocabulary. Learn the safe forms first:

\`\`\`c
strlen(s)              /* length in characters - the \0 is not counted */
strcmp(a, b)           /* 0 if equal; <0 or >0 by first difference     */
strncmp(a, b, n)       /* same, but at most n characters              */
strncpy(dst, src, n)   /* copy up to n characters - see the trap below */
\`\`\`

\`strcmp\` returns **zero** on equality - so "equal" is \`strcmp(a, b) == 0\`, not \`a == b\` (which compares addresses). Two traps deserve respect:

1. \`strlen\` walks the whole string every call - never in a loop condition over a growing string.
2. **\`strncpy\` does not guarantee the terminator**: if \`src\` fills all \`n\` characters, \`dst\` is left unterminated. The robust pattern adds it yourself: \`strncpy(dst, src, n - 1); dst[n - 1] = '\\0';\`
`),
    read("build", "Building strings with bounds", `
Assembling a string piece by piece means tracking where the terminator lives:

\`\`\`c
char out[16];
size_t used = 0;

out[used++] = 'h';
out[used++] = 'i';
out[used] = '\\0';        /* terminate at the current end */

printf("%s\\n", out);      /* hi */
\`\`\`

The discipline: keep \`used\` as the length, always write inside \`sizeof out\`, always re-terminate after appending. \`snprintf\` is the professional shortcut - it formats, bounds, and terminates in one call:

\`\`\`c
snprintf(out, sizeof out, "%s has %d points", name, score);
\`\`\`

It never writes more than \`sizeof out\` bytes and always terminates - which is why today's guided steps accept either the manual pattern or \`snprintf\`.
`),
    code("guided-greet", "Build a greeting byte by byte", {
      prompt: "Build \"hey\" in out[] one character at a time, terminate it, and print it. The program prints hey.",
      instructions: [
        "Write 'h', 'e', 'y' at out[0..2] with the used counter pattern.",
        "Terminate: out[used] = '\\0';",
        "Print with %s."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    char out[16];
    size_t used = 0;
    /* 1) Add 'h', 'e', 'y' using the used counter.
       2) Terminate.
       3) Print. */
    return 0;
}`,
      expectedOutput: "hey",
      expectedBehaviour: "The buffer holds h, e, y, \\0 and prints as hey.",
      hints: [
        "out[used++] = 'h'; then 'e', then 'y'.",
        "After the three writes, used is 3 - terminate at out[3].",
        "printf(\"%s\\\\n\", out); stops at the terminator."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    char out[16];
    size_t used = 0;
    out[used++] = 'h';
    out[used++] = 'e';
    out[used++] = 'y';
    out[used] = '\\0';
    printf("%s\\n", out);
    return 0;
}`,
        explanation: "used tracks the length; the terminator lands exactly at the end of what was written. %s prints until it finds it."
      },
      support: {
        simpler: "Write characters, keep counting, put \\0 where the writing stopped.",
        example: `char buf[8];
size_t n = 0;
buf[n++] = 'o';
buf[n] = '\\0';   /* "o" */`,
        steps: "1. Three writes with used++.\n2. Terminate at out[used].\n3. Run: hey."
      },
      check: {
        exactOutput: "hey",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /'\\0'/, message: "Terminate the string with '\\0'." },
          { pattern: /'h'/, message: "Write the characters into the buffer." }
        ],
        sourceForbids: [],
        failure: "The buffer must spell hey with a terminator: hey."
      },
      explanation: "Manual building makes the terminator visible - the thing strcpy-style calls hide from you."
    }),
    code("independent-compare", "Equality the C way", {
      prompt: "Compare two strings with strcmp and print same when they are equal, different otherwise. The program prints same.",
      instructions: [
        "strcmp(a, b) == 0 means equal.",
        "Print same or different - exactly one line.",
        "Do not compare the pointers with ==."
      ],
      starterCode: `#include <stdio.h>
#include <string.h>

int main(void) {
    char a[] = "loop";
    char b[8];
    b[0]='l'; b[1]='o'; b[2]='o'; b[3]='p'; b[4]='\\0';
    /* Compare a and b by content and print same or different. */
    return 0;
}`,
      expectedOutput: "same",
      expectedBehaviour: "The contents are identical, so strcmp reports 0 and same prints.",
      hints: [
        "a == b compares addresses - two different buffers, never equal.",
        "if (strcmp(a, b) == 0) { printf(\"same\\\\n\"); }",
        "string.h provides strcmp."
      ],
      solution: {
        code: `#include <stdio.h>
#include <string.h>

int main(void) {
    char a[] = "loop";
    char b[8];
    b[0]='l'; b[1]='o'; b[2]='o'; b[3]='p'; b[4]='\\0';
    if (strcmp(a, b) == 0) {
        printf("same\\n");
    } else {
        printf("different\\n");
    }
    return 0;
}`,
        explanation: "Two buffers, same content: strcmp walks both and finds zero differences. Pointer == would have said different - addresses are not content."
      },
      support: {
        simpler: "strcmp returns 0 when contents match.",
        example: `if (strcmp(input, "quit") == 0) { /* quit command */ }`,
        steps: "1. Call strcmp(a, b).\n2. Print same on 0.\n3. Run: same."
      },
      check: {
        exactOutput: "same",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /strcmp\s*\(/, message: "Compare with strcmp." },
          { pattern: /==\s*0/, message: "Equality is strcmp(a, b) == 0." }
        ],
        sourceForbids: [
          { pattern: /if\s*\(\s*\w+\s*==\s*\w+\s*\)\s*\{\s*printf\s*\(\s*"same/, message: "a == b compares addresses; use strcmp(a, b) == 0." }
        ],
        failure: "Content equality must print same."
      },
      explanation: "The == vs strcmp confusion is the most common C string bug after missing terminators."
    }),
    debug("debug-terminator", "The string that never ended", {
      prompt: "This program should print go, but it prints go followed by garbage characters. The copy left the terminator out. Fix the copy - two lines.",
      instructions: [
        "Read the symptom: %s printed past the real content.",
        "strncpy with n = strlen(src) copies every character but NOT the terminator.",
        "Terminate dst yourself after the copy."
      ],
      starterCode: `#include <stdio.h>
#include <string.h>

int main(void) {
    const char *src = "go";
    char dst[8];
    strncpy(dst, src, strlen(src));
    printf("%s\\n", dst);
    return 0;
}`,
      expectedOutput: "go",
      expectedBehaviour: "dst holds g, o, \\0 and prints go with nothing after.",
      hints: [
        "strncpy copies exactly strlen(src) characters - the \\0 is character number three.",
        "dst[2] = '\\0'; finishes the string.",
        "The robust idiom: copy at most n-1, then force dst[n-1] = '\\0'."
      ],
      solution: {
        code: `#include <stdio.h>
#include <string.h>

int main(void) {
    const char *src = "go";
    char dst[8];
    strncpy(dst, src, sizeof(dst) - 1);
    dst[sizeof(dst) - 1] = '\\0';
    printf("%s\\n", dst);
    return 0;
}`,
        explanation: "strncpy copied g and o and stopped - exactly as asked. The terminator was never part of the deal, so one line adds it. Garbage output vanished."
      },
      support: {
        simpler: "strncpy does not promise the \\0 - you write it.",
        example: `strncpy(dst, src, sizeof dst - 1);
dst[sizeof dst - 1] = '\\0';`,
        steps: "1. Keep the strncpy.\n2. Add dst[strlen(src)] = '\\0';\n3. Run: go, no garbage."
      },
      check: {
        exactOutput: "go",
        sourceRequires: [
          { pattern: /'\\0'/, message: "Terminate dst after the copy." }
        ],
        sourceForbids: [],
        failure: "The output must be exactly go - the terminator must exist."
      },
      explanation: "The missing terminator is the classic strncpy trap; garbage after your text is its fingerprint."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Forgetting the \`'\\0'\` - the string runs into unrelated memory and %s prints garbage.
- Comparing strings with == - that compares addresses; use \`strcmp(a, b) == 0\`.
- Trusting \`strncpy\` to terminate - it does not when the source fills the count.
- Calling \`strlen\` in a loop condition over a string the loop extends.

**Summary**

- A C string is char data plus a terminator; the terminator defines the end.
- strlen measures; strcmp == 0 compares by content; the strncpy family needs your terminator.
- Build with a used counter or snprintf - both keep the terminator honest.
- Garbage after printed text usually means one thing: no \\0.
`),
    choice("review", "Lesson review", {
      prompt: "Why does printf(\"%s\", s) print garbage when the terminator is missing?",
      options: [
        { value: "walk", label: "%s keeps reading memory until it happens to find a 0 byte", feedback: "Correct - the terminator is the only stop signal; without it, printing continues into unrelated bytes." },
        { value: "type", label: "printf detects that s is not a real string", feedback: "printf cannot detect it - a char * is a char *; the terminator is the contract." },
        { value: "len", label: "printf uses the array's declared size", feedback: "Decay already erased the size by the time printf sees the pointer." },
        { value: "crash", label: "It crashes immediately instead", feedback: "It usually prints garbage first; a crash only if it walks into unmapped memory." }
      ],
      correct: "walk",
      explanation: "Every string function walks to '\\0'; a missing one means there is no stop."
    })
  ],
  commonMistakes: [
    { mistake: "Missing '\\0' after manual assembly", fix: "Terminate at the used counter, every time." },
    { mistake: "Pointer == used for content comparison", fix: "strcmp(a, b) == 0." },
    { mistake: "Assuming strncpy terminates", fix: "Copy at most n-1 and write dst[n-1] = '\\0' yourself." }
  ],
  summary: [
    "Strings end at the first '\\0'.",
    "strlen measures, strcmp == 0 equates.",
    "strncpy does not terminate - you do.",
    "Build with counters or snprintf; never past the buffer."
  ]
};