// C Basic - Module 2, Lesson 2: Strings
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// execution of C steps stays gated on the approved C runner. Content is C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Strings",
  minutes: 30,
  objectives: [
    "Explain that a string in a char array ends with the terminator character '\\0'.",
    "Count characters by walking a char array until '\\0' (or by using strlen).",
    "Copy text safely with strncpy plus an explicit '\\0' assignment.",
    "Distinguish strlen (characters before '\\0') from sizeof (bytes reserved)."
  ],
  prerequisites: [
    "Module 2 Lesson 1 (Arrays): indexing and loops over a fixed size.",
    "Module 1: char type and printf format specifiers such as %s and %zu."
  ],
  steps: [
    read("hook", "A string is a char array plus a terminator", `
A C string is not a separate type. It is a **char array whose last useful character is followed by '\\0'**, the null character. When you write a string literal into an array, the compiler adds that terminator for you:

\`\`\`c
char name[] = "Asha";        /* stores A s h a '\\0' : 5 chars in all */
char word[6] = "Hello";      /* 5 letters + '\\0' = 6 chars, exactly fits */
printf("%s\\n", name);         /* prints Asha, then stops at '\\0' */
\`\`\`

- \`%s\` prints characters until it reaches '\\0'. It never prints the terminator itself.
- \`char word[5] = "Hello";\` leaves **no room** for '\\0', so \`%s\` would keep reading past the array. Always reserve one extra byte for the terminator.
- You can also build a string character by character: \`char word[] = {'H', 'i', '\\0'};\` is the two-letter string "Hi".

\`char name[] = "Asha";\` creates a writable copy you may modify. A bare literal such as \`"Asha"\` stored in a \`char *\` must never be modified - treat literals as read-only.
`),
    read("pattern", "Walk until '\\0', or ask strlen", `
Because the terminator marks the end, you can measure a string without knowing the array size. Walk the indexes until you meet '\\0':

\`\`\`c
int length = 0;
while (name[length] != '\\0') {
    length++;
}
printf("Length: %d\\n", length);
\`\`\`

The standard library usually does this walk for you. \`#include <string.h>\` declares \`strlen\`, which returns the character count **excluding** the terminator, as a \`size_t\` value (print it with \`%zu\`):

\`\`\`c
printf("Length: %zu\\n", strlen(name));
\`\`\`

The same header provides \`strcmp(a, b)\`, which compares two strings and returns 0 exactly when they are equal. Never compare strings with \`==\`: that compares their addresses, not their characters.
`),
    read("apply", "Safe copies, and size versus length", `
Copying is where strings become dangerous, because the destination may be shorter than the source.

- \`strcpy(dest, src)\` copies **everything**, with no size limit. If the source is longer than the destination array, it overwrites neighbouring memory. Do not use it on data whose length you have not proven fits, with room for '\\0' to spare.
- The bounded habit taught in this course is \`strncpy\` plus an explicit terminator:

\`\`\`c
char name[12];
strncpy(name, source, sizeof(name) - 1);
name[sizeof(name) - 1] = '\\0';
\`\`\`

\`strncpy\` stops after \`sizeof(name) - 1\` characters, so one byte always remains. Assigning '\\0' into that last byte guarantees the copy ends cleanly even when the source was truncated.

Finally, keep the two size questions separate. For \`char buffer[32] = "Asha";\`, \`sizeof(buffer)\` is **32** (all reserved bytes, spare room included) while \`strlen(buffer)\` is **4** (characters before '\\0'). \`sizeof\` answers "how much room?", \`strlen\` answers "how long is the text?".
`),
    code("guided-length", "Guided practice: count to the terminator", {
      prompt: "Complete the program so it prints the word Meera on the first line and Length: 5 on the second. Count by walking the array until the '\\0' character.",
      instructions: [
        "Print word with %s first.",
        "Increase length while word[length] is not '\\0'.",
        "Print Length: and length after the loop."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    char word[] = "Meera";
    int length = 0;

    /* TODO: print word, then count characters until '\\0'. */

    return 0;
}`,
      expectedOutput: "Meera\nLength: 5",
      expectedBehaviour: "The program prints Meera, then Length: 5.",
      hints: [
        "The loop test is word[length] != '\\0'.",
        "Each trip adds 1 to length and moves one character along.",
        "The loop stops on the terminator, which is not counted as a letter."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    char word[] = "Meera";
    int length = 0;

    printf("%s\\n", word);
    while (word[length] != '\\0') {
        length++;
    }
    printf("Length: %d\\n", length);

    return 0;
}`,
        explanation: "length walks indexes 0 to 4 over M, e, e, r, a and stops at word[5], the '\\0'. Five increments give Length: 5, and the terminator itself is never counted."
      },
      support: {
        simpler: "A string ends at '\\0'. Walking with an index and stopping there counts exactly the letters.",
        example: "For \"Hi\" the walk checks H (count 1), i (count 2), then '\\0' (stop). Length: 2.",
        steps: "1. Print word with %s.\n2. While word[length] != '\\0', do length++.\n3. Print Length: and length.\n4. Run: Meera then Length: 5."
      },
      check: {
        exactOutput: "Meera\nLength: 5",
        sourceRequires: [
          { pattern: /while\s*\(\s*word\[length\]\s*!=\s*'\\0'\s*\)/, message: "Walk until word[length] is the '\\0' terminator." },
          { pattern: /printf\s*\(\s*"%s\\n"/, message: "Print the word itself with %s." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO comment." }
        ],
        failure: "The output should be Meera on the first line and Length: 5 on the second."
      },
      explanation: "The terminator is the string's end marker; counting up to it (but not past it) gives the visible length."
    }),
    code("independent-greeting", "Independent practice: a bounded copy", {
      prompt: "Copy the text in source (\"Kiran\") into the char array name using strncpy, guarantee that name ends with '\\0', and print Hello, Kiran!.",
      instructions: [
        "Use strncpy with a limit of sizeof(name) - 1 characters.",
        "Assign '\\0' to name[sizeof(name) - 1] afterwards.",
        "Print the greeting with %s and include <string.h>."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    char name[12];
    const char source[] = "Kiran";

    /* TODO: copy source into name safely, then print the greeting. */

    return 0;
}`,
      expectedOutput: "Hello, Kiran!",
      expectedBehaviour: "The program prints the single line Hello, Kiran!.",
      hints: [
        "strncpy(name, source, sizeof(name) - 1) never writes past the limit.",
        "strncpy may leave no terminator when it truncates, so set the last byte yourself.",
        "The greeting format is \"Hello, %s!\\n\"."
      ],
      solution: {
        code: `#include <stdio.h>
#include <string.h>

int main(void) {
    char name[12];
    const char source[] = "Kiran";

    strncpy(name, source, sizeof(name) - 1);
    name[sizeof(name) - 1] = '\\0';
    printf("Hello, %s!\\n", name);

    return 0;
}`,
        explanation: "strncpy copies at most 11 characters into the 12-byte buffer, and the explicit assignment puts '\\0' in the last byte. %s therefore prints exactly Kiran and stops."
      },
      support: {
        simpler: "Copy with a limit one byte short of the buffer, then spend that saved byte on the terminator.",
        example: "Buffer of 12: copy at most 11 chars, then name[11] = '\\0'; guarantees a clean ending.",
        steps: "1. Add #include <string.h>.\n2. strncpy(name, source, sizeof(name) - 1);\n3. name[sizeof(name) - 1] = '\\0';\n4. Print Hello, %s! with name.\n5. Run: Hello, Kiran!"
      },
      check: {
        exactOutput: "Hello, Kiran!",
        sourceRequires: [
          { pattern: /#include\s*<string\.h>/, message: "Include <string.h> so strncpy is declared." },
          { pattern: /strncpy\s*\(\s*name\s*,\s*source\s*,\s*sizeof\s*\(\s*name\s*\)\s*-\s*1\s*\)/, message: "Copy with strncpy limited to sizeof(name) - 1." },
          { pattern: /name\[sizeof\s*\(\s*name\s*\)\s*-\s*1\]\s*=\s*'\\0'/, message: "Terminate explicitly: name[sizeof(name) - 1] = '\\0';" }
        ],
        sourceForbids: [
          { pattern: /strcpy\s*\(/, message: "Do not use the unbounded strcpy for this copy." },
          { pattern: /TODO/, message: "Remove the TODO comment." }
        ],
        failure: "The output should be exactly Hello, Kiran! with a safely terminated copy."
      },
      explanation: "Limiting the copy to size - 1 and terminating the final byte makes the destination a valid string whatever the source length."
    }),
    debug("debug-terminator", "Debug: the missing terminator", {
      prompt: "This program tries to build the word Code character by character and print it, but it prints garbage after Code (or crashes). Find the one missing assignment and fix it.",
      instructions: [
        "Ask what printf with %s does when it never meets '\\0'.",
        "Count which indexes of word have been given a value.",
        "Add the single missing assignment before the printf."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    char word[6];
    word[0] = 'C';
    word[1] = 'o';
    word[2] = 'd';
    word[3] = 'e';

    printf("%s\\n", word);

    return 0;
}`,
      expectedOutput: "Code",
      expectedBehaviour: "The program prints the single line Code and nothing else.",
      hints: [
        "%s stops only at '\\0', and word currently has no '\\0' in it.",
        "The letters occupy indexes 0 to 3, so the terminator belongs at index 4.",
        "Assign '\\0' to word[4] before printing."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    char word[6];
    word[0] = 'C';
    word[1] = 'o';
    word[2] = 'd';
    word[3] = 'e';
    word[4] = '\\0';

    printf("%s\\n", word);

    return 0;
}`,
        explanation: "word[4] = '\\0' terminates the string right after the last letter. printf with %s now stops there and prints exactly Code; without it, %s reads on into unrelated memory."
      },
      support: {
        simpler: "Every string needs a full stop. Letters alone are just characters in a buffer until '\\0' says where the text ends.",
        steps: "1. Notice %s hunts for '\\0' and none was stored.\n2. The last letter is at index 3.\n3. Add word[4] = '\\0'; before the printf.\n4. Run: Code, with nothing after it."
      },
      check: {
        exactOutput: "Code",
        sourceRequires: [
          { pattern: /word\[4\]\s*=\s*'\\0'/, message: "Terminate the string: word[4] = '\\0'; right after the last letter." }
        ],
        sourceForbids: [],
        failure: "The output should be exactly Code, with no garbage characters after it."
      },
      explanation: "A char array is a string only once a '\\0' marks its end; building one by hand means storing that terminator yourself."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Forgetting the '\\0' when building a string by hand; \`%s\` then reads into unrelated memory.
- Declaring \`char word[5]\` for a five-letter word, leaving no byte for '\\0'.
- Using \`strcpy\` into a buffer whose size was never checked against the source.
- Using \`sizeof(buffer)\` when the visible length was meant; \`sizeof\` counts reserved bytes, \`strlen\` counts characters.
- Comparing strings with \`==\`, which compares addresses; use \`strcmp\` from <string.h>.

**Summary**

- A string is a char array plus a '\\0' terminator; \`%s\` stops at that terminator.
- Walk until '\\0', or call \`strlen\` (printed with \`%zu\`).
- Copy with \`strncpy\` limited to size - 1, then terminate the last byte explicitly.
`),
    choice("review", "Lesson review", {
      prompt: "Which declaration correctly stores the string \"Hello\" with room for its terminator?",
      options: [
        { value: "six", label: "char word[6] = \"Hello\";", feedback: "Correct. Five letters plus '\\0' need six bytes." },
        { value: "five", label: "char word[5] = \"Hello\";", feedback: "Five bytes hold the five letters but leave no room for '\\0', so %s would read past the end." },
        { value: "four", label: "char word[4] = \"Hello\";", feedback: "Four bytes cannot hold five letters plus the terminator." },
        { value: "intarr", label: "int word[6] = \"Hello\";", feedback: "Text in a char array is char data; an int array cannot store the characters." }
      ],
      correct: "six",
      explanation: "The visible length is 5, but the stored length is 6: five letters plus the '\\0' terminator."
    })
  ],
  commonMistakes: [
    { mistake: "Building a char array by hand without storing '\\0'", fix: "Assign '\\0' immediately after the last character before printing with %s." },
    { mistake: "Using strcpy without proving the destination fits", fix: "Copy with strncpy limited to sizeof(dest) - 1, then set dest[sizeof(dest) - 1] = '\\0';" },
    { mistake: "Reserving exactly strlen bytes and no terminator byte", fix: "Reserve visible characters plus one byte for '\\0' (plus safety margin for input)." },
    { mistake: "Confusing sizeof(buffer) with strlen(buffer)", fix: "sizeof counts reserved bytes including spare room and '\\0'; strlen counts characters before '\\0'." }
  ],
  summary: [
    "A string is a char array ending in '\\0'; %s stops at the terminator.",
    "strlen walks to '\\0' for you and returns a size_t (print with %zu).",
    "strncpy to size - 1 plus an explicit '\\0' is the safe copy habit."
  ]
};