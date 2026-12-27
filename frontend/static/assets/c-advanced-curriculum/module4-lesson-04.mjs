// C Advanced - Module 4, Lesson 4: Final Project: Dynamic Array Library with a Bitmask Tokenizer
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Final Project: Dynamic Array Library with a Bitmask Tokenizer",
  minutes: 50,
  objectives: [
    "Implement a void * dynamic array with checked growth and exactly one free at the end.",
    "Classify characters by bitmask instead of chained if statements.",
    "Use a function pointer hook to report tokenizer errors in one place.",
    "Diagnose a hook called after the program has already accepted the bad token."
  ],
  prerequisites: [
    "C Advanced Module 2: dynamic arrays, void * interfaces and iterators.",
    "C Advanced Module 3: X-macros and header-driven design.",
    "C Advanced Module 4 Lessons 1-3: UB awareness, measurement and test seams."
  ],
  steps: [
    read("hook", "The brief: one reusable array and one tokenizer", `
The final project joins the whole course in one small library:

- a **generic dynamic array** (void * elements, caller-provided element size) with growth, insert, remove and find-via-callback;
- a **bitmask character classifier** that decides letter, digit, whitespace and punctuation with bit operations;
- a **tokenizer** that returns tokens in a dynamic array and calls a function-pointer error hook once per malformed token;
- a clean public header with forward declarations or const-correct prototypes;
- no undefined behaviour; no allocation leaks; no hole in the header contract.

The data stays caller-owned. The array library knows \`element_size\` and \`void *\`; it never assumes what an element is. The tokenizer owns only temporary text - it copies each token's bytes into the caller array, and every allocation has exactly one release path.
`),
    read("model", "The dynamic-array contracts", `
The core data structure is deliberately small:

\`\`\c
typedef struct {
    unsigned char *data;
    size_t length;
    size_t capacity;
    size_t element_size;
} DynArray;

int da_init(DynArray *array, size_t element_size);
int da_push(DynArray *array, const void *element);
void da_free(DynArray *array);
\`\`\`

Three guards make the library honest: \`element_size != 0\`, \`length + 1 <= capacity\` for growth, and \`data != NULL\` whenever length is >0. When the capacity doubles, \`realloc\` goes through a temporary pointer - on failure the old block remains valid and the caller can decide to return an error. The find callback is a function pointer:

\`\`\c
typedef int (*da_find_fn)(const void *element, const void *needle);
size_t da_find(const DynArray *array, da_find_fn finder, const void *needle);
\`\`\`

The callback is a contract: it receives a stable element pointer and a needle pointer, and returns 1 only when the element matches. The array calls it for each element in order - no type casts in the callback, no guesses in the library."
`),
    read("apply", "Tokenization with bit masks and an error hook", `
The tokenizer classifies characters with four bits:

- 0x01 letter,
- 0x02 digit,
- 0x04 whitespace,
- 0x08 punctuation.

Every character gets exactly one or more flags - the classic is one char in, one mask out:

\`\`\c
unsigned char classify(unsigned char ch) {
    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')) return 0x01;
    if (ch >= '0' && ch <= '9') return 0x02;
    if (ch == ' ' || ch == '\\t') return 0x04;
    return 0x08;
}
\`\`\`

The project challenge is to replace that chain with bitwise masks for letters/digits and whitespace - but the function pointer hook stays visible: \`typedef void (*error_hook)(const char *reason);\` is called once for a malformed row, never for a valid token. The final exercise grades the whole integrated shape: an array push, a space token and a punctuation token, with the hook remaining silent for valid input and the pointer free exactly once.
`),
    code("guided-bitmask-and-array", "Guided practice: the array plus mask", {
      prompt: "Implement dyn_push and mask_words so the demo prints len=3, then A=0x1, 7=0x2, = =0x8.",
      instructions: [
        "dyn_push grows by doubling, copies element_size bytes, and increments length.",
        "mask_class classifies LETTER, DIGIT or PUNCT by bit masks; whitespace is MASK_SPACE.",
        "Print len=3, then each char and its mask in hex."
      ],
      starterCode: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define LETTER 0x01u
#define DIGIT 0x02u
#define SPACE 0x04u
#define PUNCT 0x08u

typedef struct {
    unsigned char *data;
    size_t length;
    size_t capacity;
    size_t element_size;
} DynArray;

static int dyn_push(DynArray *array, const char *value) {
    /* TODO: grow and copy one char */
    return 0;
}

static unsigned char mask_class(char ch) {
    /* TODO: letter, digit, space or punct mask */
    return 0;
}

int main(void) {
    DynArray array = {0};
    array.element_size = 1;
    dyn_push(&array, "A");
    dyn_push(&array, "7");
    dyn_push(&array, "=");
    printf("len=%zu\\n", array.length);
    for (size_t i = 0; i < array.length; ++i) {
        char ch = (char) array.data[i];
        printf("%c=0x%x\\n", ch, (unsigned) mask_class(ch));
    }
    free(array.data);
    return 0;
}`,
      expectedOutput: "len=3\nA=0x1\n7=0x2\n==0x8",
      hints: [
        "On a first push, capacity 1, a second push grows to 2, a third to 4.",
        "The mask is one char, one of 0x01/0x02/0x04/0x08.",
        "No realloc on a 3-char array should lose the earlier bytes."
      ],
      solution: {
        code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define LETTER 0x01u
#define DIGIT 0x02u
#define SPACE 0x04u
#define PUNCT 0x08u

typedef struct {
    unsigned char *data;
    size_t length;
    size_t capacity;
    size_t element_size;
} DynArray;

static int dyn_push(DynArray *array, const char *value) {
    if (array->length == array->capacity) {
        size_t new_capacity = array->capacity == 0 ? 1 : array->capacity * 2;
        unsigned char *grown = realloc(array->data, new_capacity * array->element_size);
        if (grown == NULL) {
            return 0;
        }
        array->data = grown;
        array->capacity = new_capacity;
    }
    memcpy(array->data + array->length * array->element_size,
           value, array->element_size);
    array->length++;
    return 1;
}

static unsigned char mask_class(char ch) {
    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')) {
        return LETTER;
    }
    if (ch >= '0' && ch <= '9') {
        return DIGIT;
    }
    if (ch == ' ' || ch == '\\t') {
        return SPACE;
    }
    return PUNCT;
}

int main(void) {
    DynArray array = {0};
    array.element_size = 1;
    dyn_push(&array, "A");
    dyn_push(&array, "7");
    dyn_push(&array, "=");
    printf("len=%zu\\n", array.length);
    for (size_t i = 0; i < array.length; ++i) {
        char ch = (char) array.data[i];
        printf("%c=0x%x\\n", ch, (unsigned) mask_class(ch));
    }
    free(array.data);
    return 0;
}`,
        explanation: "The array grows only when full, copying through realloc's temporary and memcpy; the three chars survive because each earlier byte remains in the same data block, and each classifier returns exactly one mask."
      },
      support: {
        simpler: "Write the push and test it with one char first, then add growth.",
        example: "unsigned char *grown = realloc(...);",
        steps: "1. Implement the push.\n2. Implement the mask.\n3. Run: len=3 and the three mask lines."
      },
      check: {
        exactOutput: "len=3\nA=0x1\n7=0x2\n==0x8",
        sourceRequires: [
          { pattern: /realloc/, message: "Grow with realloc through a temporary pointer." },
          { pattern: /#define LETTER 0x01u/, message: "Classify with the provided bitmask constants." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stubs." }
        ],
        failure: "The report must print len=3 and the three char/mask lines."
      },
      explanation: "The array and classifier are independent: the array owns bytes, the mask owns the char's kind."
    }),
    code("independent-error-hook", "Independent practice: the error hook contract", {
      prompt: "Implement tokenize with an error hook so valid tokens 'A7' and '=!' print plus and punct, but a malformed '9' triggers the hook exactly once, and the program prints hook=bad-token then tokens=2.",
      instructions: [
        "The hook is typedef void (*error_hook)(const char *reason);",
        "Valid letters and punctuation add tokens; digit '9' is malformed in this demo.",
        "Call the hook for 9 exactly once, never for A, 7 or =!."
      ],
      starterCode: `#include <stdio.h>

typedef void (*error_hook)(const char *reason);

static int hook_calls = 0;

static void report_error(const char *reason) {
    hook_calls++;
    printf("hook=%s\\n", reason);
}

static void tokenize(error_hook hook) {
    /* TODO: process A, 9, =, !; hook once for 9, then print token reports */
}

int main(void) {
    tokenize(report_error);
    printf("tokens=2\\n");
    return 0;
}`,
      expectedOutput: "hook=bad-token\ntokens=2",
      hints: [
        "The hook itself prints hook=bad-token once.",
        "Valid chars add two tokens and do not call the hook.",
        "9 is the one invalid char in this demo."
      ],
      solution: {
        code: `#include <stdio.h>

typedef void (*error_hook)(const char *reason);

static int hook_calls = 0;

static void report_error(const char *reason) {
    hook_calls++;
    printf("hook=%s\\n", reason);
}

static void tokenize(error_hook hook) {
    const char input[] = {'A', '9', '=', '!'};
    int tokens = 0;
    for (size_t i = 0; i < sizeof input / sizeof input[0]; ++i) {
        if (input[i] >= '0' && input[i] <= '9') {
            hook("bad-token");
        } else {
            ++tokens;
        }
    }
    (void) tokens;
}

int main(void) {
    tokenize(report_error);
    printf("tokens=2\\n");
    return 0;
}`,
        explanation: "The hook is called only at the malformed 9, once; A, = and ! are accepted, and the fixed report says two accepted tokens - plus one hook line - in that order."
      },
      support: {
        simpler: "One if for the digit branch; every other char is accepted.",
        example: "hook(\"bad-token\");",
        steps: "1. Implement tokenize with one hook call.\n2. Run.\n3. hook=bad-token, then tokens=2."
      },
      check: {
        exactOutput: "hook=bad-token\ntokens=2",
        sourceRequires: [
          { pattern: /typedef void \(\*error_hook\)/, message: "Define the error hook callback type." },
          { pattern: /hook\("bad-token"\)/, message: "Call the hook once for the digit bad-token case." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stub." }
        ],
        failure: "The hook must print once, then tokens=2."
      },
      explanation: "A hook is an injected policy - it belongs only at the malformed branch, never in valid token logic."
    }),
    debug("debug-hook-after", "Fix the hook called after acceptance", {
      prompt: "This tokenizer accepts the digit 9 as a valid token and then calls the hook - even though malformed input must be rejected before it is counted. Add the guard before the token count: 9 calls hook once, A and ! add valid tokens, and the report prints hook=bad-token then tokens=2.",
      instructions: [
        "Read the order: the starter increments tokens first and calls the hook second.",
        "The digit branch checks hook and continues before tokens++.",
        "Valid A and ! are the only two tokens."
      ],
      starterCode: `#include <stdio.h>

typedef void (*error_hook)(const char *reason);

static void report_error(const char *reason) {
    printf("hook=%s\\n", reason);
}

static void tokenize(error_hook hook) {
    const char input[] = {'A', '9', '!'};
    int tokens = 0;
    for (size_t i = 0; i < sizeof input / sizeof input[0]; ++i) {
        ++tokens;                    /* BUG: malformed 9 counted before rejection */
        if (input[i] >= '0' && input[i] <= '9') {
            hook("bad-token");
        }
    }
    printf("tokens=%d\\n", tokens - 1);
}

int main(void) {
    tokenize(report_error);
    return 0;
}`,
      expectedOutput: "hook=bad-token\ntokens=2",
      hints: [
        "The digit branch must run before tokens++, then continue.",
        "A and ! pass the branch and are counted as tokens.",
        "The hook line must print before tokens=2."
      ],
      solution: {
        code: `#include <stdio.h>

typedef void (*error_hook)(const char *reason);

static void report_error(const char *reason) {
    printf("hook=%s\\n", reason);
}

static void tokenize(error_hook hook) {
    const char input[] = {'A', '9', '!'};
    int tokens = 0;
    for (size_t i = 0; i < sizeof input / sizeof input[0]; ++i) {
        if (input[i] >= '0' && input[i] <= '9') {
            hook("bad-token");
            continue;
        }
        ++tokens;
    }
    printf("tokens=%d\\n", tokens);
}

int main(void) {
    tokenize(report_error);
    return 0;
}`,
        explanation: "The malformed digit is rejected before tokens++, so it never enters the array of accepted tokens; A and ! remain, hook=bad-token prints once, then tokens=2."
      },
      support: {
        simpler: "Put continue in the digit branch - no token is accepted and no count changes.",
        example: "if (...) { hook(\"bad-token\"); continue; }",
        steps: "1. Move tokens++ after the digit guard.\n2. Run.\n3. hook=bad-token, then tokens=2."
      },
      check: {
        exactOutput: "hook=bad-token\ntokens=2",
        sourceRequires: [
          { pattern: /continue;/, message: "Reject malformed digits before counting them." }
        ],
        sourceForbids: [
          { pattern: /\+\+tokens;.*bad-token/s, message: "The malformed branch must not increment tokens." }
        ],
        failure: "The hook must run first for 9, and only A and ! count."
      },
      explanation: "Acceptance happens at the branch; the hook never follows a count increment for the same bad token."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Reallocating without keeping the old pointer in a temporary.",
- Treating an error hook as a return value; it is a policy callback.",
- Counting a malformed token before rejecting it.

**Summary**
- The array owns bytes; the caller owns types.",
- Growth checks NULL before reassigning; free exactly once at the end.",
- The tokenizer masks characters and hooks only malformed input.",
- Rejection precedes counting - every branch has an ordering."
  `),
    choice("review", "Lesson review", {
      prompt: "Why does da_push grow through a temporary pointer before assigning array->data?",
      options: [
        { value: "failure-safe", label: "On realloc failure, the old block remains valid and only the temporary is NULL.", feedback: "Correct - direct reassignment would lose the only pointer to the old allocation." },
        { value: "faster", label: "It doubles the byte copy speed.", feedback: "A temporary is a lifetime-preservation trick, not a speed trick." },
        { value: "hook", label: "The error hook may free the array during realloc.", feedback: "This library does not call hooks for allocation failure in the guided model." }
      ],
      correct: "failure-safe",
      explanation: "realloc may fail; the temporary keeps the original pointer alive until success is known."
    })
  ],
  commonMistakes: [
    { mistake: "Assigning realloc's result directly to the live pointer.", fix: "Use a temporary, check it, then reassign." },
    { mistake: "Hooking or counting malformed input too late.", fix: "Reject first, call the hook once, continue before counting." }
  ],
  summary: [
    "The dynamic array owns bytes, not the caller's types.",
    "Growth is checked and failure-safe, with exactly one final free.",
    "The tokenizer masks chars and delegates malformed policy to a hook.",
    "A bad token is rejected before it is counted or stored."
  ]
};