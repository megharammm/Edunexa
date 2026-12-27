// C Advanced - Module 1, Lesson 4: const Correctness
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "const Correctness",
  minutes: 25,
  objectives: [
    "Read const-qualified pointer declarations right to left.",
    "Write APIs that promise not to modify their inputs.",
    "Explain why const parameters widen what callers may pass.",
    "Diagnose a const violation from its compiler error."
  ],
  prerequisites: [
    "C Advanced Module 1 Lesson 3: pointers to pointers.",
    "C Intermediate: pointers as references."
  ],
  steps: [
    read("hook", "const is a promise the compiler enforces", `
\`const\` marks a value as read-only - and because the compiler enforces it, the marking becomes documentation that cannot rot:

\`\`\`c
const int limit = 10;
limit = 20;              /* compile error */

int value = 5;
const int *p = &value;   /* pointer to const int */
*p = 6;                  /* compile error: *p is read-only */
value = 6;               /* fine: value itself is not const */
\`\`\`

The third line is the key insight: \`const int *p\` restricts access **through the pointer**, not the target. The same object can be writable through its own name and read-only through a const pointer - const is a property of the access path, not of the memory.
`),
    read("read", "Reading pointers right to left", `
The three pointer-const shapes read cleanly right to left:

\`\`\`c
const int *p;        /* p: pointer to const int      - *p read-only, p movable */
int *const p;        /* p: const pointer to int      - *p writable, p fixed    */
const int *const p;  /* const pointer to const int   - nothing movable          */
\`\`\`

Cheat sheet: **const left of the type protects the pointee; const right of the * protects the pointer.** The first form is the workhorse of APIs: a function that receives \`const char *\` promises "I will read your string, not edit it":

\`\`\`c
size_t my_strlen(const char *s) {
    size_t n = 0;
    while (s[n] != '\0') {
        n++;
    }
    return n;
}
\`\`\`

The standard library is written this way - \`strlen\`, \`strcmp\`, \`strstr\` all take const pointers - and your APIs should too.
`),
    read("api", "Why const parameters widen your callers", `
A \`const T *\` parameter accepts more arguments than a plain \`T *\`:

\`\`\`c
void print_all(const char **names, int count);

char *mutable_names[] = {"Ada", "Linus"};
const char *frozen_names[] = {"Ada", "Linus"};

print_all(mutable_names, 2);   /* fine: adding const is safe   */
print_all(frozen_names, 2);    /* fine: no promise broken      */
\`\`\`

Taking a non-const pointer and *adding* const is always safe (narrowing access); the reverse - removing const - is the compile error in today's debug step. So const parameters are not bureaucracy: they let callers with read-only data (string literals, const arrays, shared config) use your function at all.

The discipline: **parameters you only read take const; parameters you write take plain pointers.** The signature then documents the data flow - reviewers can see which arguments change without reading the body.
`),
    code("guided-count", "A const-correct search", {
      prompt: "Complete count_vowel so it counts vowels in a read-only string. The signature is given - do not change it. The program prints 5.",
      instructions: [
        "Keep the const char * parameter exactly as declared.",
        "Walk with an index until s[i] == '\\0'.",
        "Count a, e, i, o, u (lowercase is enough here)."
      ],
      starterCode: `#include <stdio.h>

int count_vowel(const char *s) {
    /* Count a, e, i, o, u in the read-only string. */
}

int main(void) {
    printf("%d\\n", count_vowel("education"));
    return 0;
}`,
      expectedOutput: "5",
      expectedBehaviour: "education contains e, u, a, i, o - five vowels. Wait - count them: e-u-a-i-o is 5.",
      hints: [
        "for (int i = 0; s[i] != '\\0'; i++)",
        "switch (s[i]) { case 'a': case 'e': ... count++; }",
        "Never assign through s - it is const."
      ],
      solution: {
        code: `#include <stdio.h>

int count_vowel(const char *s) {
    int count = 0;
    for (int i = 0; s[i] != '\\0'; i++) {
        switch (s[i]) {
            case 'a': case 'e': case 'i': case 'o': case 'u':
                count++;
                break;
            default:
                break;
        }
    }
    return count;
}

int main(void) {
    printf("%d\\n", count_vowel("education"));
    return 0;
}`,
        explanation: "education has five vowels (e, u, a, i, o), so the program prints 5. The const in the signature is the promise that the caller's string is untouched."
      },
      support: {
        simpler: "const char * = I read, I never write.",
        example: `int length(const char *s) {
    int n = 0;
    while (s[n]) n++;
    return n;
}`,
        steps: "1. Loop to the terminator.\n2. Count the vowel cases.\n3. Run: 5."
      },
      check: {
        exactOutput: "5",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /const\s+char\s*\*\s*\w+\s*\)/, message: "Keep the const char * parameter." },
          { pattern: /'a'/, message: "Test the vowel characters." }
        ],
        sourceForbids: [],
        failure: "The vowels in education number 5 - print 5."
      },
      explanation: "The const parameter is what lets a string literal - unmodifiable memory - flow into the function safely."
    }),
    code("independent-const-array", "Read-only table, writable counter", {
      prompt: "The function total_days sums a const array of month lengths. Complete it: sum all 12 values through the const pointer and print 365.",
      instructions: [
        "Keep const int *days in the signature.",
        "Sum days[0] through days[11].",
        "Return the total; main prints it."
      ],
      starterCode: `#include <stdio.h>

int total_days(const int *days, int count) {
    /* Sum the read-only array. */
}

int main(void) {
    const int months[12] = {31,28,31,30,31,30,31,31,30,31,30,31};
    printf("%d\\n", total_days(months, 12));
    return 0;
}`,
      expectedOutput: "365",
      expectedBehaviour: "The const array is summed without modification: 365.",
      hints: [
        "for (int i = 0; i < count; i++) total += days[i];",
        "Reading through a const pointer is exactly what it is for.",
        "Return total."
      ],
      solution: {
        code: `#include <stdio.h>

int total_days(const int *days, int count) {
    int total = 0;
    for (int i = 0; i < count; i++) {
        total += days[i];
    }
    return total;
}

int main(void) {
    const int months[12] = {31,28,31,30,31,30,31,31,30,31,30,31};
    printf("%d\\n", total_days(months, 12));
    return 0;
}`,
        explanation: "A const array flows into a const pointer parameter: access narrowed, promise kept, sum computed."
      },
      support: {
        simpler: "const pointer, read access, plain loop.",
        example: `int sum(const int *v, int n) {
    int s = 0;
    for (int i = 0; i < n; i++) s += v[i];
    return s;
}`,
        steps: "1. Loop and accumulate days[i].\n2. Return the total.\n3. Run: 365."
      },
      check: {
        exactOutput: "365",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /const\s+int\s*\*\s*\w+\s*,/, message: "Keep the const int * parameter." },
          { pattern: /return\s+total/, message: "Return the accumulated total." }
        ],
        sourceForbids: [],
        failure: "Twelve months summed: 365."
      },
      explanation: "Const data + const parameter = the normal case for read-only work; nothing is copied."
    }),
    debug("debug-const-drop", "The promise that got broken", {
      prompt: "This program refuses to compile: passing 'const char *' to parameter of type 'char *' discards qualifiers. The function promised less const than the caller needs. Fix the signature.",
      instructions: [
        "Read the error: discards qualifiers - const would be dropped.",
        "first_word only reads the string; it can promise const.",
        "Change char *s to const char *s."
      ],
      starterCode: `#include <stdio.h>

void shout(char *s) {
    printf("%s!\\n", s);
}

int main(void) {
    const char *greeting = "hello";
    shout(greeting);
    return 0;
}`,
      expectedOutput: "hello!",
      expectedBehaviour: "A read-only string flows into a read-only parameter and prints with an exclamation.",
      hints: [
        "greeting is const; shout demands a writable pointer.",
        "shout never writes through s - the stricter promise costs nothing.",
        "const char *s accepts both const and plain strings."
      ],
      solution: {
        code: `#include <stdio.h>

void shout(const char *s) {
    printf("%s!\\n", s);
}

int main(void) {
    const char *greeting = "hello";
    shout(greeting);
    return 0;
}`,
        explanation: "Adding const to the parameter widens the function: it now accepts const data, plain data, and literals - while promising the same read-only behaviour it always had."
      },
      support: {
        simpler: "Read-only parameters take const: the promise widens what callers may pass.",
        example: `void show(const int *v) { printf("%d\\n", *v); }`,
        steps: "1. Change char *s to const char *s.\n2. Rebuild: no error.\n3. Run: hello!."
      },
      check: {
        exactOutput: "hello!",
        sourceRequires: [
          { pattern: /void\s+shout\s*\(\s*const\s+char\s*\*/, message: "The parameter must be const char *." }
        ],
        sourceForbids: [],
        failure: "The const string must flow in unmodified: hello!."
      },
      explanation: "Discards qualifiers is the compiler defending the caller's promise; the fix is to promise the same."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Writing \`int *const\` where \`const int *\` was meant - one protects the pointer, the other the data.
- Taking \`char *\` in read-only APIs - const callers cannot pass their data in.
- Casting away const (\`(char *)p\`) to force a write - undefined behaviour when the target is truly read-only.
- Forgetting that const applies to the access path: the same object can be writable elsewhere.

**Summary**

- const left of the type protects the pointee; right of the \* protects the pointer.
- Read-only parameters take \`const T *\` - it documents intent and widens callers.
- Adding const is safe; removing it is the compiler's error.
- String literals are const: functions that read them take \`const char *\`.
`),
    choice("review", "Lesson review", {
      prompt: "What does const int *const p; promise?",
      options: [
        { value: "both", label: "The pointer is fixed AND the pointee is read-only through it", feedback: "Correct - the left const protects the int, the right const pins the pointer." },
        { value: "pointee", label: "Only the pointed-to int is read-only", feedback: "That is const int *p; the second const also fixes the pointer itself." },
        { value: "pointer", label: "Only the pointer cannot be reseated", feedback: "That is int *const p; the data is writable in that form." },
        { value: "neither", label: "Neither - double const cancels out", feedback: "Const never cancels; both qualifiers apply." }
      ],
      correct: "both",
      explanation: "Read right to left: const pointer to const int - nothing moves, nothing writes."
    })
  ],
  commonMistakes: [
    { mistake: "Non-const parameters for read-only work", fix: "Take const T *; it widens callers and documents intent." },
    { mistake: "Casting const away to write", fix: "Never write through a cast-away const - it is undefined behaviour." },
    { mistake: "Mixing up the two const positions", fix: "Left of type protects the pointee; right of * pins the pointer." }
  ],
  summary: [
    "const is a compiler-enforced access promise.",
    "const T * for read-only parameters; T * for outputs.",
    "Pointee-const vs pointer-const: position decides.",
    "Adding const widens; removing it is an error."
  ]
};