// C Basic - Module 3, Lesson 4: Files
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Files",
  minutes: 25,
  objectives: [
    "Open a file with fopen in a chosen mode and always check the returned pointer.",
    "Write text with fprintf and read it back with fscanf or fgets.",
    "Distinguish text streams from binary streams written with fwrite and read with fread.",
    "Close every file on every path so buffers flush and handles return."
  ],
  prerequisites: [
    "C Basic Module 3 Lesson 1: Structs (the records files will carry).",
    "C Basic Module 2 Lesson 2: Strings (line reading needs a buffer)."
  ],
  steps: [
    read("hook", "A file is the program's long-term memory", `
Variables live only as long as the program runs. A **file** is where data survives between runs: the gradebook that remembers its students, the log that outlives the crash.

C talks to files through a \`FILE *\` pointer from \`fopen(name, mode)\`. The mode is one letter with an optional \`b\`: \`"w"\` writes (creating or truncating), \`"r"\` reads, \`"a"\` appends; \`"wb"\`/\`"rb"\` are the binary versions. \`fopen\` returns \`NULL\` when it fails - a missing file, a read-only folder - and **checking that pointer is rule one**:

\`\`\`c
FILE *out = fopen("scores.txt", "w");
if (out == NULL) {
    return 1;          /* the write is not going to happen */
}
\`\`\`

Every open pairs with one \`fclose\`, on every path. fclose flushes buffered writes - forgetting it can leave the file empty or short.
`),
    read("model", "Text streams and binary streams", `
Two families of I/O live on the same \`FILE *\`:

**Text**: \`fprintf\` writes formatted text; \`fgets\` reads a whole line into a buffer; \`fscanf\` reads formatted fields. Human-readable, editable, portable.

\`\`\`c
fprintf(out, "82 91 74\\n");
char line[64];
if (fgets(line, sizeof line, in) != NULL) { /* one line */ }
\`\`\`

**Binary**: \`fwrite\`/\`fread\` copy raw bytes - a whole struct or array in one call. Compact and fast, machine-shaped:

\`\`\`c
fwrite(values, sizeof values, 1, out);      /* one whole array */
if (fread(loaded, sizeof loaded, 1, in) == 1) { /* got it */ }
\`\`\`

Both reads report success the same way: by a return value you check. \`fgets\` returns the buffer or \`NULL\`; \`fscanf\` and \`fread\` return how many items they got - compare it with what you asked for.
`),
    read("apply", "The write-then-read round trip", `
The reliable pattern is a full **round trip**: write the file, close it, reopen it for reading, and only then trust the read. Closing between the two steps is what flushes the write from the buffer to the disk.

\`\`\`c
FILE *out = fopen("scores.txt", "w");
if (out == NULL) return 1;
fprintf(out, "82\\n91\\n74\\n");
fclose(out);                                /* flush + release */

FILE *in = fopen("scores.txt", "r");
if (in == NULL) return 1;
int a, b, c;
if (fscanf(in, "%d %d %d", &a, &b, &c) == 3) {
    printf("%d %d %d\\n", a, b, c);
}
fclose(in);
\`\`\`

Notice the three checks: the write open, the read open, and the scan itself. Files fail in more ways than memory - the disk fills, the path is wrong, the file is someone else's - so defensive checks are the majority of good file code. The exercises grade exactly that, and the debug step shows what an inverted check does: a program that "succeeds" by exiting immediately.
`),
    code("guided-round-trip", "Guided practice: write, close, read back", {
      prompt: "Complete the round trip: write 82, 91 and 74 on separate lines to scores.txt, close it, reopen for reading, scan the three values and print them as '82 91 74'. Remove the file at the end.",
      instructions: [
        "fopen scores.txt with mode w; check for NULL before writing.",
        "fprintf the three numbers with \\\\n between them, then fclose.",
        "Reopen with mode r, scan three ints (check the count), print them space-separated, fclose, remove."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    FILE *out = fopen("scores.txt", "w");
    if (out == NULL) {
        return 1;
    }
    /* TODO: write 82, 91, 74 on three lines, then close */

    FILE *in = fopen("scores.txt", "r");
    if (in == NULL) {
        return 1;
    }
    int a, b, c;
    /* TODO: scan the three values and print them as one line */
    fclose(in);
    remove("scores.txt");
    return 0;
}`,
      expectedOutput: "82 91 74",
      hints: [
        "fprintf(out, \"82\\\\n\"); - three calls or one, but the numbers need line separators.",
        "fscanf returns the number of fields it read; require 3.",
        "remove() takes the same filename string; it cleans the test file up."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    FILE *out = fopen("scores.txt", "w");
    if (out == NULL) {
        return 1;
    }
    fprintf(out, "82\\n91\\n74\\n");
    fclose(out);

    FILE *in = fopen("scores.txt", "r");
    if (in == NULL) {
        return 1;
    }
    int a, b, c;
    if (fscanf(in, "%d %d %d", &a, &b, &c) == 3) {
        printf("%d %d %d\\n", a, b, c);
    }
    fclose(in);
    remove("scores.txt");
    return 0;
}`,
        explanation: "The write is closed before the read opens, so the scan sees the complete file; checking both opens and the scan count makes the round trip honest."
      },
      support: {
        simpler: "Write the file first and check it with your editor before adding the read half.",
        example: "fprintf(out, \"82\\\\n91\\\\n74\\\\n\");",
        steps: "1. Write and close.\n2. Reopen, scan, check.\n3. Print, close, remove."
      },
      check: {
        exactOutput: "82 91 74",
        sourceRequires: [
          { pattern: /fprintf/, message: "Write the numbers with fprintf." },
          { pattern: /fscanf/, message: "Read them back with fscanf." },
          { pattern: /fclose/, message: "Close both opens." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stubs." }
        ],
        failure: "The program must print exactly: 82 91 74"
      },
      explanation: "A closed write followed by a checked read is the smallest trustworthy file round trip."
    }),
    code("independent-binary-io", "Independent practice: binary round trip", {
      prompt: "Write the array {7, 14, 21} to scores.bin in one fwrite call as binary data, read it back with fread into a second array, print the three values space-separated, then remove the file.",
      instructions: [
        "Mode wb for writing, rb for reading - binary data needs its own modes.",
        "fwrite(values, sizeof values, 1, out) writes the whole array at once.",
        "Check fread's return: 1 means the whole array arrived."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    int values[3] = {7, 14, 21};
    FILE *out = fopen("scores.bin", "wb");
    if (out == NULL) {
        return 1;
    }
    /* TODO: write the whole array with one fwrite, then close */

    int loaded[3] = {0};
    FILE *in = fopen("scores.bin", "rb");
    if (in == NULL) {
        return 1;
    }
    /* TODO: read the whole array with one fread, check the count, print it */
    fclose(in);
    remove("scores.bin");
    return 0;
}`,
      expectedOutput: "7 14 21",
      hints: [
        "fwrite/fread take (pointer, element size, element count, stream).",
        "One element of size sizeof values - the whole array as one item.",
        "fread returns the item count; compare with 1."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    int values[3] = {7, 14, 21};
    FILE *out = fopen("scores.bin", "wb");
    if (out == NULL) {
        return 1;
    }
    fwrite(values, sizeof values, 1, out);
    fclose(out);

    int loaded[3] = {0};
    FILE *in = fopen("scores.bin", "rb");
    if (in == NULL) {
        return 1;
    }
    if (fread(loaded, sizeof loaded, 1, in) == 1) {
        printf("%d %d %d\\n", loaded[0], loaded[1], loaded[2]);
    }
    fclose(in);
    remove("scores.bin");
    return 0;
}`,
        explanation: "Binary I/O moves the array's raw bytes in one call each way; the count check on fread proves the whole array arrived before printing."
      },
      support: {
        simpler: "Think of fwrite as 'send this many bytes from here'.",
        example: "fwrite(values, sizeof values, 1, out);",
        steps: "1. Write the array, close.\n2. Read it back, check the count.\n3. Print and remove."
      },
      check: {
        exactOutput: "7 14 21",
        sourceRequires: [
          { pattern: /fwrite/, message: "Write the array with fwrite." },
          { pattern: /fread/, message: "Read it back with fread." },
          { pattern: /"wb"/, message: "Open the write side in binary mode." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stubs." }
        ],
        failure: "The program must print exactly: 7 14 21"
      },
      explanation: "Binary files trade readability for compactness - and the checked count replaces 'trust me'."
    }),
    debug("debug-inverted-check", "Fix the check that rejects success", {
      prompt: "This program prints nothing at all. The write-side fopen check is inverted: it treats a healthy FILE pointer as a failure and returns early. Fix the comparison so the round trip runs and prints line-one then line-two.",
      instructions: [
        "Read the first if: out != NULL returns - that throws away a successful open.",
        "The failure test is out == NULL.",
        "Keep the read side as it is; only the inverted check is broken."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    FILE *out = fopen("notes.txt", "w");
    if (out != NULL) {          /* BUG: this rejects a successful open */
        return 1;
    }
    fprintf(out, "line-one\\nline-two\\n");
    fclose(out);

    FILE *in = fopen("notes.txt", "r");
    if (in == NULL) {
        return 1;
    }
    char first[32];
    char second[32];
    if (fgets(first, sizeof first, in) != NULL
            && fgets(second, sizeof second, in) != NULL) {
        printf("%s", first);
        printf("%s", second);
    }
    fclose(in);
    remove("notes.txt");
    return 0;
}`,
      expectedOutput: "line-one\nline-two",
      hints: [
        "A failed fopen yields NULL; success is a usable pointer.",
        "Swap the condition to out == NULL.",
        "The lines include their \\\\n, so printf %s keeps the layout."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    FILE *out = fopen("notes.txt", "w");
    if (out == NULL) {
        return 1;
    }
    fprintf(out, "line-one\\nline-two\\n");
    fclose(out);

    FILE *in = fopen("notes.txt", "r");
    if (in == NULL) {
        return 1;
    }
    char first[32];
    char second[32];
    if (fgets(first, sizeof first, in) != NULL
            && fgets(second, sizeof second, in) != NULL) {
        printf("%s", first);
        printf("%s", second);
    }
    fclose(in);
    remove("notes.txt");
    return 0;
}`,
        explanation: "With the check corrected, the write happens, the two fgets calls each capture one line with its newline, and the program prints both lines exactly as written."
      },
      support: {
        simpler: "Say it out loud: NULL means failure; anything else means go.",
        example: "if (out == NULL) { return 1; }",
        steps: "1. Fix the condition.\n2. Run.\n3. Expect line-one then line-two."
      },
      check: {
        exactOutput: "line-one\nline-two",
        sourceRequires: [
          { pattern: /out == NULL/, message: "The failure check must compare against NULL." }
        ],
        sourceForbids: [
          { pattern: /out != NULL/, message: "The inverted check is the bug - remove it." }
        ],
        failure: "The fixed program must print line-one then line-two."
      },
      explanation: "A check that rejects success fails silently - the worst failure mode, because the program looks finished."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Using a FILE pointer without checking it for NULL.
- Forgetting fclose between writing and reading - the buffer never flushes.
- Mixing text and binary modes, then wondering why the bytes look wrong.

**Summary**
- fopen(name, mode) returns NULL on failure; check before using.
- fprintf/fscanf for text, fwrite/fread for binary; both report success.
- Every open pairs with one close, on every path.
`),
    choice("review", "Lesson review", {
      prompt: "What must you do with the pointer fopen returns before writing?",
      options: [
        { value: "check-null", label: "Check it against NULL and handle the failure before using it.", feedback: "Correct - an unchecked NULL turns every later call into undefined behaviour." },
        { value: "use-first", label: "Write immediately; the file system will report errors at fclose.", feedback: "Errors surface at the call that fails - which is the write itself." },
        { value: "close-first", label: "Close it once to flush, then reopen for writing.", feedback: "Closing before writing just discards the handle." }
      ],
      correct: "check-null",
      explanation: "Rule one of file I/O: fopen can fail; the check is the difference between handling failure and undefined behaviour."
    })
  ],
  commonMistakes: [
    { mistake: "Calling fprintf on an unchecked FILE pointer.", fix: "Check for NULL first; it can be a failed open." },
    { mistake: "Reading a file that was written but never closed.", fix: "fclose the write before opening for read." }
  ],
  summary: [
    "fopen returns NULL on failure - always check.",
    "fprintf/fscanf for text; fwrite/fread for binary.",
    "Read functions report how much they got; compare before trusting.",
    "Every open pairs with exactly one fclose."
  ]
};