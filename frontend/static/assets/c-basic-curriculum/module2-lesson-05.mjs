// C Basic - Module 2, Lesson 5: Reading Input Safely
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// execution of C steps stays gated on the approved C runner. Content is C17.
// Checked exercises simulate the exact bytes fgets would store, so every
// expected output is deterministic; the reads teach the real fgets call.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "Reading Input Safely",
  minutes: 35,
  objectives: [
    "Read a line with fgets(buffer, size, stdin) and check its NULL return.",
    "Remove the trailing newline fgets stores, using strcspn.",
    "Validate the stripped line (non-empty, minimum length) before trusting it.",
    "Explain why gets and unbounded scanf %s are unsafe for text input."
  ],
  prerequisites: [
    "Module 2 Lesson 2 (Strings): char buffers, '\\0', <string.h> and strlen.",
    "Module 2 Lesson 1 (Arrays): buffer size includes the terminator byte."
  ],
  steps: [
    read("hook", "fgets reads a whole line, bounded", `
The safe way to read text in C is \`fgets\`. It fills a char buffer with one line of typed input, **bounded by the buffer size you pass**:

\`\`\`c
char buffer[32];
if (fgets(buffer, (int)sizeof(buffer), stdin) == NULL) {
    return 1;   /* EOF or read error: nothing usable was read */
}
\`\`\`

- The three arguments are the destination buffer, the size in bytes, and the input stream (\`stdin\` for the keyboard).
- Because the size counts the terminator, \`fgets\` stores at most **size - 1** characters per call, and a successful call always ends the stored text with '\\0'.
- The newline from pressing Enter **is stored** when there is room: typing \`Asha\` then Enter stores the six bytes \`A\`, \`s\`, \`h\`, \`a\`, \`\\n\`, \`'\\0'\`.
- \`sizeof(buffer)\` is a \`size_t\` while \`fgets\` takes an \`int\` size; the \`(int)\` cast is the clean habit for course-sized buffers.

The checked exercises in this lesson fill the buffer with a simulated line holding exactly the bytes \`fgets\` would return. Replace those fill lines with the call above in an interactive program; the processing code is identical.
`),
    read("pattern", "Strip the newline, then validate", `
A stored newline changes what the text means: \`strlen("Asha\\n")\` is 5, and printing the buffer with \`"Name: %s\\n"\` adds a second newline, leaving a blank line. Remove it before validating or printing, with one standard assignment:

\`\`\`c
buffer[strcspn(buffer, "\\n")] = '\\0';
\`\`\`

\`strcspn\` returns the index of the first newline in the buffer, so this overwrites that newline with '\\0' and the string ends there. (For input that may carry Windows line endings, \`strcspn(buffer, "\\r\\n")\` strips at whichever of the two comes first.)

Only then validate the actual text:

\`\`\`c
if (buffer[0] == '\\0') {
    printf("Error: empty input\\n");
} else {
    printf("Name: %s\\n", buffer);
}
\`\`\`

Pressing Enter on an empty line stores just \`\\n\`, which strip-plus-check correctly turns into a rejected empty entry, not a name called "newline". Length rules work the same way: \`strlen(buffer) < 3\` after stripping is a real character count.

One more \`fgets\` behaviour to respect: a line longer than the buffer is returned in **chunks**. The first chunk has no newline and the rest stays in the stream, so the next \`fgets\` reads the remainder as if it were a new line. A missing newline (when not at EOF) is your warning that the line did not fit.
`),
    read("apply", "Why gets is banned and scanf %s is a trap", `
Older C code reads strings two dangerous ways. Both are refused in this course:

| Input call | What goes wrong |
|---|---|
| \`gets(buffer)\` | No size argument at all: any line longer than the buffer overwrites memory past its end. Removed from C in the C11 standard for this reason. |
| \`scanf("%s", buffer)\` | Also unbounded unless a width is written, and even \`scanf("%19s", buffer)\` stops at the first space, so \`Mary Ann\` reads only \`Mary\` and leaves \` Ann\` to poison the next read. |
| Mixing \`scanf\` numbers with lines | A numeric \`scanf\` leaves the Enter newline in the stream, so the next \`fgets\` immediately returns an empty line. |

The course rule for all text input, including numbers typed by a user:

1. Read the whole line with \`fgets\` into a sized buffer and check for \`NULL\`.
2. Strip the trailing newline with \`strcspn\`.
3. Validate length and content; reject empty or implausible lines with a clear error.
4. Only then parse numbers out of the validated string (for example with \`strtol\`, which reports where parsing stopped).

Reading a line first turns input from a memory-safety gamble into ordinary, checkable string data.
`),
    code("guided-name", "Guided practice: strip and validate a name", {
      prompt: "The simulated line in the starter is exactly what fgets would store for the input Asha plus Enter. Strip the newline, reject an empty result, and otherwise print Name: Asha.",
      instructions: [
        "Remove the newline with buffer[strcspn(buffer, \"\\n\")] = '\\0';",
        "If buffer[0] == '\\0', print Error: empty input; otherwise print Name: and the buffer.",
        "Keep the simulated fill lines: in an interactive program fgets would fill buffer the same way."
      ],
      starterCode: `#include <stdio.h>
#include <string.h>

int main(void) {
    char buffer[32];
    const char simulatedLine[] = "Asha\\n";

    strncpy(buffer, simulatedLine, sizeof(buffer) - 1);
    buffer[sizeof(buffer) - 1] = '\\0';

    /* TODO: strip the newline, then print the error or the name. */

    return 0;
}`,
      expectedOutput: "Name: Asha",
      expectedBehaviour: "The program prints the single line Name: Asha, with no trailing blank line.",
      hints: [
        "The strip line is buffer[strcspn(buffer, \"\\n\")] = '\\0';",
        "After stripping, an empty line is exactly buffer[0] == '\\0'.",
        "Print with \"Name: %s\\n\" only in the non-empty branch."
      ],
      solution: {
        code: `#include <stdio.h>
#include <string.h>

int main(void) {
    char buffer[32];
    const char simulatedLine[] = "Asha\\n";

    strncpy(buffer, simulatedLine, sizeof(buffer) - 1);
    buffer[sizeof(buffer) - 1] = '\\0';

    buffer[strcspn(buffer, "\\n")] = '\\0';

    if (buffer[0] == '\\0') {
        printf("Error: empty input\\n");
    } else {
        printf("Name: %s\\n", buffer);
    }

    return 0;
}`,
        explanation: "strcspn finds the stored newline at index 4 and overwrites it with '\\0', so the buffer becomes the four-letter string Asha. The empty check passes and the name prints with no extra blank line."
      },
      support: {
        simpler: "fgets keeps the Enter key as a '\\n' character. Overwriting that character with '\\0' ends the string right before it.",
        example: "Buffer holds A s h a \\n \\0. Strip at index 4 -> A s h a \\0. Now it is a clean 4-letter string.",
        steps: "1. buffer[strcspn(buffer, \"\\n\")] = '\\0';\n2. if (buffer[0] == '\\0') print the error.\n3. else print Name: %s with buffer.\n4. Run: Name: Asha."
      },
      check: {
        exactOutput: "Name: Asha",
        sourceRequires: [
          { pattern: /buffer\[strcspn\s*\(\s*buffer\s*,\s*"\\n"\s*\)\]\s*=\s*'\\0'/, message: "Strip the newline: buffer[strcspn(buffer, \"\\n\")] = '\\0';" },
          { pattern: /buffer\[0\]\s*==\s*'\\0'/, message: "Reject the empty case by testing buffer[0] == '\\0'." },
          { pattern: /strncpy\s*\(\s*buffer\s*,\s*simulatedLine\s*,\s*sizeof\s*\(\s*buffer\s*\)\s*-\s*1\s*\)/, message: "Keep the bounded simulated fill of the buffer." }
        ],
        sourceForbids: [
          { pattern: /\bgets\s*\(/, message: "Never use gets: it has no size limit." },
          { pattern: /\bscanf\s*\(/, message: "Do not read this line with scanf; the buffer already holds the fgets result." },
          { pattern: /TODO/, message: "Remove the TODO comment." }
        ],
        failure: "The output should be exactly Name: Asha on one line, with no blank line after it."
      },
      explanation: "Reading a line gives text plus a newline; stripping that newline and checking for emptiness turns raw input into a validated name."
    }),
    code("independent-short", "Independent practice: reject a too-short name", {
      prompt: "The simulated line holds Al plus Enter, as fgets would store it. Strip the newline, then print Error: name too short when fewer than 3 characters remain, otherwise print Name: followed by the buffer.",
      instructions: [
        "Strip the trailing newline with strcspn first.",
        "Test strlen(buffer) < 3 for the rejection branch.",
        "Print exactly one of the two possible lines."
      ],
      starterCode: `#include <stdio.h>
#include <string.h>

int main(void) {
    char buffer[32];
    const char simulatedLine[] = "Al\\n";

    strncpy(buffer, simulatedLine, sizeof(buffer) - 1);
    buffer[sizeof(buffer) - 1] = '\\0';

    /* TODO: strip the newline and enforce a minimum length of 3. */

    return 0;
}`,
      expectedOutput: "Error: name too short",
      expectedBehaviour: "The program prints the single line Error: name too short, because Al has only 2 characters.",
      hints: [
        "Validation must happen after stripping, or the newline inflates the count to 3.",
        "The test is strlen(buffer) < 3.",
        "Al strips to length 2, which fails the minimum-length rule."
      ],
      solution: {
        code: `#include <stdio.h>
#include <string.h>

int main(void) {
    char buffer[32];
    const char simulatedLine[] = "Al\\n";

    strncpy(buffer, simulatedLine, sizeof(buffer) - 1);
    buffer[sizeof(buffer) - 1] = '\\0';

    buffer[strcspn(buffer, "\\n")] = '\\0';

    if (strlen(buffer) < 3) {
        printf("Error: name too short\\n");
    } else {
        printf("Name: %s\\n", buffer);
    }

    return 0;
}`,
        explanation: "After stripping, buffer is Al with strlen 2. The length test rejects it, so the error branch prints. Without stripping first, strlen would be 3 including the newline and the bad name would slip through."
      },
      support: {
        simpler: "Strip first, measure second. The newline is typing debris, not part of the name, so it must not count toward the length.",
        steps: "1. Strip with strcspn.\n2. if (strlen(buffer) < 3) print the error.\n3. else print Name: %s.\n4. Run: Error: name too short."
      },
      check: {
        exactOutput: "Error: name too short",
        sourceRequires: [
          { pattern: /buffer\[strcspn\s*\(\s*buffer\s*,\s*"\\n"\s*\)\]\s*=\s*'\\0'/, message: "Strip the newline before validating: buffer[strcspn(buffer, \"\\n\")] = '\\0';" },
          { pattern: /strlen\s*\(\s*buffer\s*\)\s*<\s*3/, message: "Enforce the minimum length with strlen(buffer) < 3." }
        ],
        sourceForbids: [
          { pattern: /\bgets\s*\(/, message: "Never use gets: it has no size limit." },
          { pattern: /\bscanf\s*\(/, message: "Do not use scanf for this line input." },
          { pattern: /TODO/, message: "Remove the TODO comment." }
        ],
        failure: "The output should be exactly Error: name too short."
      },
      explanation: "Order matters: strip the fgets newline first, then the length check measures the real text and correctly rejects a two-character name."
    }),
    debug("debug-newline", "Debug: the name prints with a blank line after it", {
      prompt: "This program should print exactly Name: Kabir on one line, but it prints that line followed by a blank line. The buffer already holds the fgets line Kabir plus Enter - fix the printing, not the fill.",
      instructions: [
        "Compare the actual output with the expected single line.",
        "Ask what extra character the buffer still contains.",
        "Remove that character before printing, changing only the processing lines."
      ],
      starterCode: `#include <stdio.h>
#include <string.h>

int main(void) {
    char buffer[32];
    const char simulatedLine[] = "Kabir\\n";

    strncpy(buffer, simulatedLine, sizeof(buffer) - 1);
    buffer[sizeof(buffer) - 1] = '\\0';

    printf("Name: %s\\n", buffer);

    return 0;
}`,
      expectedOutput: "Name: Kabir",
      expectedBehaviour: "The program prints the single line Name: Kabir and nothing else.",
      hints: [
        "The buffer still ends with the '\\n' that fgets stored for the Enter key.",
        "printf adds its own \\n, so the name's newline makes a second, blank line.",
        "Overwrite the stored newline with '\\0' using strcspn before printing."
      ],
      solution: {
        code: `#include <stdio.h>
#include <string.h>

int main(void) {
    char buffer[32];
    const char simulatedLine[] = "Kabir\\n";

    strncpy(buffer, simulatedLine, sizeof(buffer) - 1);
    buffer[sizeof(buffer) - 1] = '\\0';

    buffer[strcspn(buffer, "\\n")] = '\\0';
    printf("Name: %s\\n", buffer);

    return 0;
}`,
        explanation: "The simulated fgets line stores Kabir followed by a newline. Stripping that newline with strcspn ends the string at Kabir, so printf's own newline finishes the only output line."
      },
      support: {
        simpler: "Two newlines were printed: one stored in the buffer by fgets, one added by printf. Remove the stored one first.",
        steps: "1. Notice the blank line after the name.\n2. Add buffer[strcspn(buffer, \"\\n\")] = '\\0'; before printf.\n3. Run: Name: Kabir on one line only."
      },
      check: {
        exactOutput: "Name: Kabir",
        sourceRequires: [
          { pattern: /buffer\[strcspn\s*\(\s*buffer\s*,\s*"\\n"\s*\)\]\s*=\s*'\\0'/, message: "Strip the stored newline before printing: buffer[strcspn(buffer, \"\\n\")] = '\\0';" }
        ],
        sourceForbids: [
          { pattern: /\bgets\s*\(/, message: "Never use gets: it has no size limit." },
          { pattern: /\bscanf\s*\(/, message: "Do not switch this code to scanf; fix the newline handling." }
        ],
        failure: "The output should be exactly Name: Kabir on a single line, with no blank line after it."
      },
      explanation: "fgets stores the Enter newline by design. Stripping it with strcspn is the mandatory step between reading a line and using it as text."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Forgetting that \`fgets\` stores the trailing \`\\n\`; printing then adds a second newline and lengths count the newline as a character.
- Validating before stripping, so an empty line or a two-letter name measures one character too long.
- Reading text with \`gets\` (no size limit, removed from C11) or unbounded \`scanf("%s")\`, overflowing the buffer.
- Assuming \`scanf("%19s")\` is fully safe: it still stops at spaces and leaves the rest of the line in the stream.
- Ignoring the \`NULL\` return of \`fgets\` on EOF or error.

**Summary**

- \`fgets(buffer, size, stdin)\` stores at most size - 1 bytes plus '\\0', newline included, or returns \`NULL\`.
- Strip with \`buffer[strcspn(buffer, "\\n")] = '\\0';\`, then validate the real text.
- Text input is always: read line, strip, validate, then parse - never \`gets\`, never bare \`scanf\` for strings.
`),
    choice("review", "Lesson review", {
      prompt: "The user types Sam and presses Enter. fgets(buffer, 32, stdin) succeeds. What is stored in buffer?",
      options: [
        { value: "withNL", label: "'S', 'a', 'm', '\\n' (the Enter newline), then '\\0'", feedback: "Correct. fgets stores the newline it reads (when there is room), then the terminator." },
        { value: "noNL", label: "'S', 'a', 'm', then '\\0' - fgets discards the newline", feedback: "Stripping the newline is your job after fgets; the function itself keeps it." },
        { value: "padded", label: "'Sam' padded with spaces to all 32 bytes", feedback: "fgets writes the characters it read plus '\\0'; it does not pad the rest of the buffer." },
        { value: "full", label: "32 characters with no terminator", feedback: "The size argument reserves room for '\\0', and a successful read is always terminated." }
      ],
      correct: "withNL",
      explanation: "fgets copies the line including its newline (size permitting) and appends '\\0'. Removing that newline with strcspn is the programmer's next step."
    })
  ],
  commonMistakes: [
    { mistake: "Using the buffer before removing the newline fgets stored", fix: "Always run buffer[strcspn(buffer, \"\\n\")] = '\\0'; between fgets and any validation or printing." },
    { mistake: "Reading text with gets or scanf(\"%s\") without a width", fix: "Use fgets into a sized buffer, check for NULL, strip, and validate - no unbounded string reads." },
    { mistake: "Measuring length before stripping the newline", fix: "Strip first; otherwise Enter alone measures as length 1 and short names pass length checks." },
    { mistake: "Ignoring a too-long line split across fgets calls", fix: "Treat a chunk with no newline (before EOF) as a truncated line and handle the remainder deliberately." }
  ],
  summary: [
    "fgets(buffer, size, stdin) stores at most size - 1 chars plus '\\0', Enter newline included, or returns NULL.",
    "Strip with strcspn, then validate non-empty and minimum length before use.",
    "gets is removed from C and bare scanf %s overflows - lines are read with fgets only."
  ]
};