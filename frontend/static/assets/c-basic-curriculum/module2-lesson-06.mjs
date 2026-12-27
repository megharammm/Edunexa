// C Basic - Module 2, Lesson 6: Module 2 Assessment
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// execution of C steps stays gated on the approved C runner. Content is C17.
// Checked exercises simulate the exact bytes fgets would store, so every
// expected output is deterministic; the reads teach the real fgets call.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 6,
  title: "Module 2 Assessment",
  minutes: 40,
  objectives: [
    "Integrate fgets-style line handling, newline stripping and validation with array storage.",
    "Sum and average array elements by walking a pointer to the one-past-the-end bound.",
    "Find the maximum element by dereferencing a walking pointer.",
    "Report a string's visible length with strlen, not sizeof, in mixed output."
  ],
  prerequisites: [
    "Module 2 Lessons 1-5: arrays, strings, pointers, pointers-and-arrays, safe input.",
    "Module 1: functions, loops, decisions and integer division."
  ],
  steps: [
    read("brief", "What this assessment integrates", `
Module 2 added four ideas, and real programs use them together. This assessment does the same, in one small program per exercise:

| Lesson | Skill used here |
|---|---|
| L1 Arrays | Fixed-size \`scores\` array, indexes 0 to size - 1 |
| L2 Strings | '\\0' terminator, \`strlen\`, bounded \`strncpy\` fill |
| L3 Pointers | \`&\` and \`*\` to read values through a pointer |
| L4 Pointers and Arrays | Decay, walking a pointer to \`scores + size\` without dereferencing it |
| L5 Safe Input | Line bytes as \`fgets\` would store them: strip the newline, then validate |

The checked exercises keep the L5 convention: the starter fills the buffer with the exact bytes \`fgets(buffer, (int)sizeof(buffer), stdin)\` would return for the typed line. In an interactive program you would replace those fill lines with that call, check for \`NULL\`, and keep every other line unchanged.

Graders look for exact labels and line order. No exercise prints a raw address, because addresses legitimately differ between runs.
`),
    read("warmup", "Warm-up: predict before you write", `
Predict each value first; these three predictions are the whole module in miniature:

\`\`\`c
char buffer[32] = "Nina";
printf("%zu\\n", strlen(buffer));   /* 4 : characters before '\\0'   */
printf("%zu\\n", sizeof(buffer));   /* 32 : bytes reserved           */

int scores[] = {70, 80, 90};
printf("%d\\n", *(scores + 2));     /* 90 : third element            */
printf("%d\\n", scores[2]);         /* 90 : the identical shorthand  */

int *end = scores + 3;
printf("%zu\\n", (size_t)(end - scores)); /* 3 : one-past-the-end, counted not read */
\`\`\`

If any line surprised you, that is the lesson to revisit after the assessment: L2 for the \`strlen\`/\`sizeof\` pair, L4 for decay and the end pointer. The exercises below combine all three lines in single programs.
`),
    read("setup", "Work outside-in: input, validate, compute, print", `
Build each assessment program in the same four layers, in this order:

1. **Input.** The buffer already holds a simulated \`fgets\` line (newline included). Strip it next: \`buffer[strcspn(buffer, "\\n")] = '\\0';\` before anything measures or prints the text.
2. **Validate.** An empty stripped line (\`buffer[0] == '\\0'\`) is rejected before the name is used. Validation after stripping is the L5 rule.
3. **Compute.** Declare the fixed-size array with its values, then walk it with a pointer bounded by \`p < scores + size\`, dereferencing \`*p\` only inside the array. Integer average is \`total / size\` - predict the truncation before running.
4. **Print.** Emit the required labels in the required order, one \`printf\` per line.

When output is wrong, read it as data: a blank line points at an unstripped newline, a length of \`32\` points at \`sizeof\` where \`strlen\` was meant, and a short total points at the loop bound or a double step.
`),
    code("guided-assessment", "Assessment: name, total and average", {
      prompt: "The starter buffer holds the simulated fgets line Asha plus Enter, and scores holds {80, 90, 70}. Strip the newline, reject an empty result, print Name: Asha, sum the scores by walking a pointer, then print Total: 240 and Average: 80 (integer division).",
      instructions: [
        "Strip the newline with strcspn; if the result is empty, print Error: empty input and return.",
        "Walk int *p from scores while p < scores + 3, adding *p to total.",
        "Print Total: total and Average: total / 3, in that order."
      ],
      starterCode: `#include <stdio.h>
#include <string.h>

int main(void) {
    char buffer[32];
    const char simulatedLine[] = "Asha\\n";
    int scores[] = {80, 90, 70};
    int total = 0;

    strncpy(buffer, simulatedLine, sizeof(buffer) - 1);
    buffer[sizeof(buffer) - 1] = '\\0';

    /* TODO: strip the newline, validate it, print the name, then sum through a pointer. */

    return 0;
}`,
      expectedOutput: "Name: Asha\nTotal: 240\nAverage: 80",
      expectedBehaviour: "The program prints Name: Asha, Total: 240 and Average: 80 on separate lines.",
      hints: [
        "Strip before printing, or the name line is followed by a blank line.",
        "Validate after stripping: an empty line has a length of zero.",
        "int *p = scores works by decay; scores + 3 is the end pointer, compared but never dereferenced.",
        "Average uses integer division total / 3 after the loop."
      ],
      solution: {
        code: `#include <stdio.h>
#include <string.h>

int main(void) {
    char buffer[32];
    const char simulatedLine[] = "Asha\\n";
    int scores[] = {80, 90, 70};
    int total = 0;

    strncpy(buffer, simulatedLine, sizeof(buffer) - 1);
    buffer[sizeof(buffer) - 1] = '\\0';

    buffer[strcspn(buffer, "\\n")] = '\\0';
    if (buffer[0] == '\\0') {
        printf("Error: empty input\\n");
        return 1;
    }
    printf("Name: %s\\n", buffer);

    for (int *p = scores; p < scores + 3; p++) {
        total += *p;
    }
    printf("Total: %d\\n", total);
    printf("Average: %d\\n", total / 3);

    return 0;
}`,
        explanation: "Stripping ends the name at Asha, and the empty check passes, so processing continues. The pointer walks 80, 90, 70 and stops at scores + 3, totalling 240; total / 3 in integer arithmetic is 80. Each layer (input, validate-by-strip, compute, print) stays in its own lines."
      },
      support: {
        simpler: "Do it in the lesson order: L5 strip the line, L2 print the string, L4 walk the array with a pointer.",
        example: "Strip -> buffer is Asha. Walk p: *p is 80, then 90, then 70. Total 240, average 80.",
        steps: "1. Strip with strcspn, validate buffer[0] is not the terminator, print Name: %s.\n2. for (int *p = scores; p < scores + 3; p++) total += *p;\n3. Print Total: and Average: total / 3.\n4. Run and compare all three lines."
      },
      check: {
        exactOutput: "Name: Asha\nTotal: 240\nAverage: 80",
        sourceRequires: [
          { pattern: /buffer\[strcspn\s*\(\s*buffer\s*,\s*"\\n"\s*\)\]\s*=\s*'\\0'/, message: "Strip the fgets newline before using the name." },
          { pattern: /buffer\[0\]\s*==\s*'\\0'/, message: "Reject an empty stripped line before printing or computing." },
          { pattern: /int\s*\*\s*p\s*=\s*scores/, message: "Walk the array with a pointer starting at scores (decay)." },
          { pattern: /p\s*<\s*scores\s*\+\s*3/, message: "Stop at the one-past-the-end pointer scores + 3." },
          { pattern: /total\s*\+=\s*\*p/, message: "Accumulate through the pointer: total += *p;" }
        ],
        sourceForbids: [
          { pattern: /\bgets\s*\(/, message: "Never use gets for line input." },
          { pattern: /\bscanf\s*\(/, message: "No scanf: the buffer already holds the simulated fgets line." },
          { pattern: /TODO/, message: "Remove the TODO comment." }
        ],
        failure: "The output should be Name: Asha, Total: 240, Average: 80, in that order."
      },
      explanation: "Safe input handling, a validated string, and a bounded pointer walk combine into one program with exact, ordered output."
    }),
    code("independent-assessment", "Assessment: name and highest score", {
      prompt: "The starter buffer holds the simulated fgets line Ravi plus Enter, and scores holds {75, 88, 82, 91}. Strip the newline, print Name: Ravi, then find the highest score by walking a pointer and print Highest: 91.",
      instructions: [
        "Strip the newline and print the name first.",
        "Start highest at scores[0], then walk p from scores + 1 while p < scores + 4.",
        "Replace highest whenever *p is larger, then print the Highest line."
      ],
      starterCode: `#include <stdio.h>
#include <string.h>

int main(void) {
    char buffer[32];
    const char simulatedLine[] = "Ravi\\n";
    int scores[] = {75, 88, 82, 91};
    int highest = scores[0];

    strncpy(buffer, simulatedLine, sizeof(buffer) - 1);
    buffer[sizeof(buffer) - 1] = '\\0';

    /* TODO: strip and print the name, then find the maximum through a pointer. */

    return 0;
}`,
      expectedOutput: "Name: Ravi\nHighest: 91",
      expectedBehaviour: "The program prints Name: Ravi then Highest: 91.",
      hints: [
        "highest already holds 75 from scores[0], so the walk starts at scores + 1.",
        "The comparison reads through the pointer: if (*p > highest).",
        "88 beats 75, then 91 beats 88; 82 in the middle does not. The final highest is 91."
      ],
      solution: {
        code: `#include <stdio.h>
#include <string.h>

int main(void) {
    char buffer[32];
    const char simulatedLine[] = "Ravi\\n";
    int scores[] = {75, 88, 82, 91};
    int highest = scores[0];

    strncpy(buffer, simulatedLine, sizeof(buffer) - 1);
    buffer[sizeof(buffer) - 1] = '\\0';

    buffer[strcspn(buffer, "\\n")] = '\\0';
    printf("Name: %s\\n", buffer);

    for (int *p = scores + 1; p < scores + 4; p++) {
        if (*p > highest) {
            highest = *p;
        }
    }
    printf("Highest: %d\\n", highest);

    return 0;
}`,
        explanation: "After stripping, buffer is Ravi. highest starts at 75 (scores[0]); the pointer walk visits 88, 82 and 91 in turn, and only the larger challengers replace it, leaving Highest: 91."
      },
      support: {
        simpler: "Champion-and-challengers, with the pointer as the challenger: highest starts on the first element and only loses to a larger *p.",
        steps: "1. Strip the newline, print Name: %s.\n2. for (int *p = scores + 1; p < scores + 4; p++).\n3. if (*p > highest) highest = *p;\n4. Print Highest: %d.\n5. Run and compare both lines."
      },
      check: {
        exactOutput: "Name: Ravi\nHighest: 91",
        sourceRequires: [
          { pattern: /buffer\[strcspn\s*\(\s*buffer\s*,\s*"\\n"\s*\)\]\s*=\s*'\\0'/, message: "Strip the fgets newline before printing the name." },
          { pattern: /p\s*<\s*scores\s*\+\s*4/, message: "Walk while p < scores + 4 (one-past-the-end bound)." },
          { pattern: /\*p\s*>\s*highest/, message: "Compare through the pointer: if (*p > highest)." },
          { pattern: /highest\s*=\s*scores\[0\]/, message: "Start the champion at scores[0]." }
        ],
        sourceForbids: [
          { pattern: /\bgets\s*\(/, message: "Never use gets for line input." },
          { pattern: /\bscanf\s*\(/, message: "No scanf: the buffer already holds the simulated fgets line." },
          { pattern: /TODO/, message: "Remove the TODO comment." }
        ],
        failure: "The output should be Name: Ravi then Highest: 91."
      },
      explanation: "The name comes from the stripped buffer; the maximum comes from dereferencing each challenger element during the bounded pointer walk."
    }),
    debug("debug-sizeof-length", "Debug: the length line reports the buffer size", {
      prompt: "This program should print Name: Nina, Length: 4 and Total: 240. It prints the name and total correctly, but Length: 32. Find and fix the one wrong expression; the input handling and the pointer walk are already correct.",
      instructions: [
        "Check which lines match the expected output and which do not.",
        "Ask what question the wrong expression actually answers: room, or visible text?",
        "Replace only that expression, then run again."
      ],
      starterCode: `#include <stdio.h>
#include <string.h>

int main(void) {
    char buffer[32];
    const char simulatedLine[] = "Nina\\n";
    int scores[] = {70, 80, 90};
    int total = 0;

    strncpy(buffer, simulatedLine, sizeof(buffer) - 1);
    buffer[sizeof(buffer) - 1] = '\\0';
    buffer[strcspn(buffer, "\\n")] = '\\0';

    for (int *p = scores; p < scores + 3; p++) {
        total += *p;
    }

    printf("Name: %s\\n", buffer);
    printf("Length: %zu\\n", sizeof(buffer));
    printf("Total: %d\\n", total);

    return 0;
}`,
      expectedOutput: "Name: Nina\nLength: 4\nTotal: 240",
      expectedBehaviour: "The program prints Name: Nina, Length: 4 and Total: 240.",
      hints: [
        "sizeof(buffer) is 32 by declaration, whatever text the buffer holds.",
        "The visible length of Nina is 4 characters before '\\0'.",
        "strlen(buffer) walks to the terminator and returns that visible count."
      ],
      solution: {
        code: `#include <stdio.h>
#include <string.h>

int main(void) {
    char buffer[32];
    const char simulatedLine[] = "Nina\\n";
    int scores[] = {70, 80, 90};
    int total = 0;

    strncpy(buffer, simulatedLine, sizeof(buffer) - 1);
    buffer[sizeof(buffer) - 1] = '\\0';
    buffer[strcspn(buffer, "\\n")] = '\\0';

    for (int *p = scores; p < scores + 3; p++) {
        total += *p;
    }

    printf("Name: %s\\n", buffer);
    printf("Length: %zu\\n", strlen(buffer));
    printf("Total: %d\\n", total);

    return 0;
}`,
        explanation: "sizeof(buffer) measures all 32 reserved bytes, including spare room and the terminator. strlen(buffer) counts the 4 characters before '\\0' in Nina, so Length: 4 is correct while the name and total were already right."
      },
      support: {
        simpler: "sizeof asks 'how much room did I reserve?' (32). strlen asks 'how much text is here?' (4). The Length line needs the second answer.",
        steps: "1. Notice only the Length line is wrong.\n2. Replace sizeof(buffer) with strlen(buffer) in that printf.\n3. Run: Length: 4, other lines unchanged."
      },
      check: {
        exactOutput: "Name: Nina\nLength: 4\nTotal: 240",
        sourceRequires: [
          { pattern: /strlen\s*\(\s*buffer\s*\)/, message: "Measure visible text with strlen(buffer), not sizeof(buffer)." },
          { pattern: /p\s*<\s*scores\s*\+\s*3/, message: "Keep the bounded pointer walk p < scores + 3." },
          { pattern: /buffer\[strcspn\s*\(\s*buffer\s*,\s*"\\n"\s*\)\]\s*=\s*'\\0'/, message: "Keep stripping the newline before using the name." }
        ],
        sourceForbids: [
          { pattern: /\bgets\s*\(/, message: "Never use gets for line input." },
          { pattern: /\bscanf\s*\(/, message: "No scanf anywhere in this program." }
        ],
        failure: "The output should be Name: Nina, Length: 4, Total: 240."
      },
      explanation: "In mixed programs each question needs its own tool: strlen for visible text, sizeof for reserved room, and a bounded pointer walk for the array total."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Printing or measuring the buffer before stripping the \`fgets\` newline, producing blank lines and lengths that count Enter.
- Reporting \`sizeof(buffer)\` (32 reserved bytes) as the text length instead of \`strlen(buffer)\`.
- Dereferencing the one-past-the-end pointer \`scores + size\` instead of only comparing against it.
- Letting the loop bound disagree with the array count, skipping the last score or stepping twice per element.
- Reaching for \`gets\` or \`scanf\` for the name line instead of the simulated/\`fgets\` buffer already provided.

**Summary**

- Module 2 in one program: bounded line in, newline stripped, name validated, array walked by pointer, exact lines out.
- \`arr[i]\` is \`*(arr + i)\`; decay starts a pointer at \`&arr[0]\` for free.
- \`strlen\` counts characters, \`sizeof\` counts reserved bytes - pick per question.
`),
    choice("review", "Lesson review", {
      prompt: "A program must use a name read from a line (buffer holds the fgets line, newline included). What is the correct first processing step before printing or measuring the name?",
      options: [
        { value: "stripvalidate", label: "Strip the newline with strcspn, then validate the result is non-empty", feedback: "Correct. Stripping makes the buffer the real text, and the empty check rejects a bare Enter." },
        { value: "strlenfirst", label: "Measure it with strlen first, because the newline does not affect length thinking", feedback: "The stored newline does inflate strlen by one, so lengths and minimum checks must come after stripping." },
        { value: "printdirect", label: "Print it directly with \"%s\\n\"; printf handles the stored newline", feedback: "printf adds its own newline, so the stored one produces a trailing blank line." },
        { value: "strcpyfirst", label: "Copy it with strcpy into a smaller name array before use", feedback: "strcpy is unbounded and does nothing about the stored newline; the strip and validate steps come first." }
      ],
      correct: "stripvalidate",
      explanation: "fgets keeps the Enter newline by design. Strip it with strcspn, validate what remains, and only then print, measure or store the name."
    })
  ],
  commonMistakes: [
    { mistake: "Using the name before stripping the fgets newline", fix: "Run buffer[strcspn(buffer, \"\\n\")] = '\\0'; immediately after the line is in the buffer." },
    { mistake: "Reporting sizeof(buffer) as the text length", fix: "Use strlen(buffer) for visible characters; reserve sizeof for buffer-capacity questions." },
    { mistake: "Dereferencing scores + size (one-past-the-end)", fix: "Compare p < scores + size; only dereference p while it points inside the array." },
    { mistake: "Bound or step mismatch silently dropping an element", fix: "One end pointer from the element count, and exactly one advance per trip." }
  ],
  summary: [
    "Integrate in layers: line in, strip and validate, pointer-walk the array, print exact lines.",
    "Decay starts int *p = scores at &scores[0]; stop at scores + size without dereferencing it.",
    "strlen counts visible characters; sizeof counts reserved bytes."
  ]
};