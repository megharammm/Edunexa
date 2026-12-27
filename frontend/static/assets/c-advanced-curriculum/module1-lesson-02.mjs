// C Advanced - Module 1, Lesson 2: Integer Representation and Limits
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Integer Representation and Limits",
  minutes: 25,
  objectives: [
    "Explain two's complement representation.",
    "Read signed ranges from limits.h.",
    "Describe why signed overflow is undefined but unsigned wraps.",
    "Predict the result of signed/unsigned comparison conversions."
  ],
  prerequisites: [
    "C Advanced Module 1 Lesson 1: bitwise operations and masks."
  ],
  steps: [
    read("hook", "The same bits, read two ways", `
An \`int\` holding -1 and a \`0xFFFFFFFF\` bit pattern are the same bits. Signedness is an *interpretation* the type applies, and C's signed integers use **two's complement**: the top bit carries a negative weight:

\`\`\`text
 4-bit two's complement:  0111 = 7   1000 = -8
 1111 = -1:  flip the bits (0000), add 1 -> 0001 -> value is -1
\`\`\`

Two's complement won because one adder circuit handles signed and unsigned addition, and zero has a single representation. The price: the range is asymmetric - a 32-bit int runs from -2147483648 to 2147483647, one further down than up.
`),
    read("limits", "The ranges, and where to read them", `
\`<limits.h>\` publishes every range so you never hard-code them:

\`\`\`c
#include <limits.h>

INT_MIN   /* -2147483648  */
INT_MAX   /*  2147483647  */
UINT_MAX  /*  4294967295  */
\`\`\`

The critical asymmetry is in overflow rules. **Unsigned overflow wraps** - it is defined behaviour, a plain modular arithmetic you can rely on:

\`\`\`c
unsigned int u = 0u;
u - 1u        /* defined: UINT_MAX */
\`\`\`

**Signed overflow is undefined behaviour.** The compiler may assume it never happens and optimise accordingly: \`INT_MAX + 1\` might crash, might wrap, might silently corrupt a nearby calculation - and all of those are legal. The professional rule: check *before* the operation (compare against \`INT_MAX - b\`), never after; use a wider type; or use unsigned where wrap is intended.
`),
    read("mixed", "When signed meets unsigned", `
Mixing signed and unsigned in one expression applies the **usual arithmetic conversions**: the signed operand is converted to the unsigned type. That reinterprets negative values as huge positives:

\`\`\`c
-1 < 1u        /* FALSE: -1 converts to UINT_MAX */
\`\`\`

This bites in real code: \`if (len - 2 < size)\` is false *forever* when \`len\` is 1 and both are unsigned, because \`len - 2\` wraps to a giant number. The habits that keep you safe:

- Make sizes, lengths and counts unsigned from the start - and never subtract past zero.
- Compare like with like; cast explicitly at the boundary if you must.
- Treat any mixed-sign comparison as a code-review flag: the compiler warns (\`-Wsign-compare\`, part of \`-Wextra\`) precisely because it is that common.
`),
    code("guided-limits", "Read the machine's ranges", {
      prompt: "Print INT_MIN and INT_MAX, one per line, using limits.h. Do not hard-code the numbers.",
      instructions: [
        "Include limits.h.",
        "Print INT_MIN with %d, then INT_MAX with %d.",
        "The values come from the header, not from you."
      ],
      starterCode: `#include <stdio.h>
/* 1) Include limits.h here. */

int main(void) {
    /* 2) Print INT_MIN, then INT_MAX, one per line. */
    return 0;
}`,
      expectedOutput: "-2147483648\n2147483647",
      expectedBehaviour: "The program prints the two ends of the 32-bit signed int range.",
      hints: [
        "The include is <limits.h>.",
        "printf(\"%d\\n\", INT_MIN);",
        "Same shape for INT_MAX."
      ],
      solution: {
        code: `#include <stdio.h>
#include <limits.h>

int main(void) {
    printf("%d\\n", INT_MIN);
    printf("%d\\n", INT_MAX);
    return 0;
}`,
        explanation: "limits.h describes the exact ranges of this implementation - the portability answer to magic numbers."
      },
      support: {
        simpler: "The header is the machine telling you its own limits.",
        example: `printf("%u\\n", UINT_MAX);   /* 4294967295 */`,
        steps: "1. Add #include <limits.h>.\n2. Print both constants.\n3. Run: -2147483648 then 2147483647."
      },
      check: {
        exactOutput: "-2147483648\n2147483647",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /#include\s*<limits\.h>/, message: "Include limits.h." },
          { pattern: /INT_MIN/, message: "Print INT_MIN from the header." },
          { pattern: /INT_MAX/, message: "Print INT_MAX from the header." }
        ],
        sourceForbids: [],
        failure: "The exact 32-bit range, read from limits.h: -2147483648 then 2147483647."
      },
      explanation: "Named limits keep the code true on every platform and document intent better than bare numbers."
    }),
    code("independent-wrap", "Wrapping is a promise for unsigned", {
      prompt: "Start an unsigned int at 0, subtract one, and print the result with %u. Then print UINT_MAX on the next line. Both lines must come from the wrap, not from typed constants.",
      instructions: [
        "Declare unsigned int u = 0u;",
        "Print u - 1u with %u.",
        "Print UINT_MAX from limits.h with %u."
      ],
      starterCode: `#include <stdio.h>
#include <limits.h>

int main(void) {
    /* 1) u = 0.
       2) Print u - 1u.
       3) Print UINT_MAX. */
    return 0;
}`,
      expectedOutput: "4294967295\n4294967295",
      expectedBehaviour: "Both lines show 4294967295: the wrap lands exactly on UINT_MAX.",
      hints: [
        "unsigned arithmetic is modular: 0 - 1 wraps to the top.",
        "1u keeps the whole expression unsigned.",
        "limits.h provides UINT_MAX."
      ],
      solution: {
        code: `#include <stdio.h>
#include <limits.h>

int main(void) {
    unsigned int u = 0u;
    printf("%u\\n", u - 1u);
    printf("%u\\n", UINT_MAX);
    return 0;
}`,
        explanation: "Unsigned wrap is defined, predictable modular arithmetic - the same value on every conforming platform."
      },
      support: {
        simpler: "Unsigned counts modulo 2^32: below zero means back to the top.",
        example: `unsigned char c = 0;
c - 1        /* 255, same rule */`,
        steps: "1. Declare u = 0u.\n2. Print u - 1u with %u.\n3. Print UINT_MAX.\n4. Both lines are 4294967295."
      },
      check: {
        exactOutput: "4294967295\n4294967295",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /unsigned\s+int\s+u\s*=\s*0u\s*;/, message: "Declare unsigned int u = 0u;." },
          { pattern: /u\s*-\s*1u/, message: "Subtract with an unsigned literal: u - 1u." },
          { pattern: /UINT_MAX/, message: "Print UINT_MAX from limits.h." }
        ],
        sourceForbids: [],
        failure: "The wrap and the named constant must agree: 4294967295 twice."
      },
      explanation: "Relying on unsigned wrap is legitimate; relying on signed overflow never is - that is the whole lesson."
    }),
    debug("debug-signed-compare", "The comparison that lies", {
      prompt: "This program should print safe path, but it prints surprising path. The condition involves one unsigned conversion. Make the comparison honest.",
      instructions: [
        "Read the condition: one operand is unsigned.",
        "Ask what -1 becomes when converted to unsigned.",
        "Remove the unsigned cast - or make both sides signed - and change nothing else."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    if (-1 < (unsigned)1) {
        printf("safe path\\n");
    } else {
        printf("surprising path\\n");
    }
    return 0;
}`,
      expectedOutput: "safe path",
      expectedBehaviour: "The condition compares two signed values and takes the true branch.",
      hints: [
        "(unsigned)1 makes the right side unsigned, so -1 converts too.",
        "-1 as unsigned is 4294967295 - larger than 1.",
        "Drop the cast so both operands stay int."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    if (-1 < 1) {
        printf("safe path\\n");
    } else {
        printf("surprising path\\n");
    }
    return 0;
}`,
        explanation: "With the cast removed, both operands are int and the comparison reads naturally. The bug was never the arithmetic - it was the silent conversion."
      },
      support: {
        simpler: "Comparing different signedness converts the signed side to unsigned - negatives become huge.",
        example: `unsigned len = 3;
if (len > 0) { }       /* fine: unsigned vs unsigned literal 0 promoted safely */`,
        steps: "1. Find (unsigned)1.\n2. Delete the cast.\n3. Run: safe path."
      },
      check: {
        exactOutput: "safe path",
        sourceRequires: [
          { pattern: /-1\s*<\s*1/, message: "Compare signed with signed: -1 < 1." }
        ],
        sourceForbids: [
          { pattern: /\(\s*unsigned\s*\)/, message: "Remove the (unsigned) cast that forces the surprising conversion." }
        ],
        failure: "The signed comparison must win: safe path."
      },
      explanation: "Every mixed-sign comparison is a conversion site; the surprising branch is the usual arithmetic conversions at work."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Checking for signed overflow after it happened - the check itself is undefined behaviour; test *before* the operation.
- Comparing signed and unsigned values - the signed side converts, and negatives become enormous.
- Assuming int can hold a count of anything (\`sizeof\` results are unsigned).
- Hard-coding ranges like 2147483647 instead of reading INT_MAX from limits.h.

**Summary**

- Signed integers are two's complement; ranges are asymmetric (INT_MIN..INT_MAX).
- Unsigned wrap is defined modular arithmetic; signed overflow is undefined behaviour.
- Mixed-sign expressions convert the signed operand to the unsigned type.
- limits.h is the machine's own data sheet - read it, never guess it.
`),
    choice("review", "Lesson review", {
      prompt: "Why is unsigned wrap reliable while signed overflow is not?",
      options: [
        { value: "defined", label: "Unsigned arithmetic is defined as modular, so the result is fixed; signed overflow is undefined behaviour", feedback: "Correct - the standard pins down unsigned results and leaves signed overflow to the compiler." },
        { value: "hardware", label: "Unsigned math is simpler at the hardware level", feedback: "Hardware handles both alike; the difference is a language guarantee, not circuits." },
        { value: "size", label: "Unsigned types are always smaller", feedback: "They are the same size; only the interpretation of the top bit differs." },
        { value: "warning", label: "Unsigned overflow triggers a compiler warning", feedback: "It usually does not - it is legal, defined behaviour." }
      ],
      correct: "defined",
      explanation: "The C standard defines unsigned arithmetic modulo 2^N and explicitly leaves signed overflow undefined."
    })
  ],
  commonMistakes: [
    { mistake: "Testing for signed overflow after the fact", fix: "Compare against INT_MAX/INT_MIN before the operation, or use a wider type." },
    { mistake: "Mixed signed/unsigned comparisons", fix: "Keep both sides the same signedness; treat -Wsign-compare warnings as real." },
    { mistake: "Magic range numbers in source", fix: "Use limits.h constants." }
  ],
  summary: [
    "Two's complement gives one adder and an asymmetric range.",
    "limits.h publishes every range.",
    "Unsigned wraps by definition; signed overflow is undefined.",
    "Mixed signedness silently converts - and negatives grow huge."
  ]
};