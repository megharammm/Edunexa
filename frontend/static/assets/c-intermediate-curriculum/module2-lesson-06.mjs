// C Intermediate - Module 2, Lesson 6: Module 2 Assessment
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// the same helpers, step kinds and field names.
//
// Execution note: the code steps run only after the isolated C runner
// passes its security review and the owner approves exposing it. Content
// targets C17 and compiles clean with -std=c17 -Wall -Wextra -Werror.
// Every allocation in the solutions is freed exactly once by its owner.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 6,
  title: "Module 2 Assessment",
  minutes: 40,
  objectives: [
    "Combine nested/array structs, tagged unions, and enums in one records program.",
    "Allocate an array of structs with malloc and free it exactly once.",
    "Grow a struct list with realloc doubling, tracking length and capacity separately.",
    "Dispatch behaviour through a function pointer table whose order matches the enum."
  ],
  prerequisites: [
    "C Intermediate Module 2 Lessons 1-5: structs revisited, unions and enums, dynamic memory, resizing data, and function pointers."
  ],
  steps: [
    read("brief", "What this assessment puts together", `
Module 2 built the data machinery of real C programs, one layer at a time:

- **Structs revisited** - records inside records, arrays of records, assignment copies.
- **Unions and enums** - overlapping storage made safe by an enum tag: the tagged union.
- **Dynamic memory** - malloc with a NULL check, one owner, exactly one free.
- **Resizing data** - realloc through a temporary, length versus capacity, doubling growth.
- **Function pointers** - callbacks behind a typedef, and tables that dispatch by index.

The exercises compose them the way production code does: a heap list of tagged records, grown with realloc, printed by dispatching through a function pointer table. Nothing here needs a new language feature - it needs the five habits applied at once, in the right order.
`),
    read("warmup", "Warm-up: predict before running", `
Call each answer out loud before the exercises:

- \`enum Code { A, B = 5, C };\` - what is C? Numbering resumes after the explicit value: **6**.
- \`union Word { char c; double d; };\` - what is sizeof(union Word)? The largest member rules: **8**.
- Five appends from empty with doubling growth (2, 4, 8) - length and capacity? **5 and 8**.
- \`struct Point b = a; b.x = 9;\` - what is a.x? Assignment copied the values: **unchanged**.

If any line surprises you, the matching lesson is where the fix lives: enums and unions in Lesson 2, growth in Lesson 4, assignment copies in Lesson 1. The exercises assume all four.
`),
    read("checklist", "The pre-submission checklist", `
Before running any exercise, sweep the program against the module's contracts:

- **Allocation:** every malloc/realloc result NULL-checked; realloc goes through a temporary, and capacity is updated with the pointer.
- **Ownership:** exactly one owner per block; the list is freed once at the end (\`free(list.items)\`), never per element, never twice.
- **Tagged data:** the enum tag is written with the union member, and printers read only the member the tag names.
- **Dispatch:** table order matches enum order slot for slot - slot 0 is KIND_INT, slot 1 is KIND_TEXT - because the index *is* the kind.

The guided step wires malloc'd structs to a callback; the independent step grows a tagged list and dispatches through a table; the debug step breaks exactly one contract from this list.
`),
    code("guided-assessment", "Heap structs scored through a callback", {
      prompt: "Complete grade so it applies the callback to the entry's score. Ada (90) and Grace (80) should print with a +5 boost. The output should be: Ada 95 85",
      instructions: [
        "Inside grade, return fn(entry.score); - entry arrives by value, a copy of the array element.",
        "Keep the malloc(2 * sizeof *entries), the NULL check, and free(entries) in main unchanged.",
        "Print entries[0].name with grade applied to both entries, as main already does."
      ],
      starterCode: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef int (*ScoreFn)(int);

struct Entry {
    char name[20];
    int score;
};

static int boosted(int score) {
    return score + 5;
}

static int grade(struct Entry entry, ScoreFn fn) {
    (void)entry;
    (void)fn;
    /* TODO: return fn(entry.score); */
    return 0;
}

int main(void) {
    struct Entry *entries = malloc(2 * sizeof *entries);
    if (entries == NULL) {
        return 1;
    }
    strcpy(entries[0].name, "Ada");
    entries[0].score = 90;
    strcpy(entries[1].name, "Grace");
    entries[1].score = 80;
    printf("%s %d %d\\n", entries[0].name,
           grade(entries[0], boosted), grade(entries[1], boosted));
    free(entries);
    return 0;
}`,
      expectedOutput: "Ada 95 85",
      expectedBehaviour: "grade passes each struct copy's score through boosted (+5): 90 becomes 95 and 80 becomes 85; the heap array is freed once by main.",
      hints: [
        "entry is a struct passed by value - a copy of the array element, safe to read fields from.",
        "fn is a ScoreFn: call it on the score, fn(entry.score).",
        "The callback is boosted this time, but grade works for any ScoreFn the caller passes."
      ],
      solution: {
        code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef int (*ScoreFn)(int);

struct Entry {
    char name[20];
    int score;
};

static int boosted(int score) {
    return score + 5;
}

static int grade(struct Entry entry, ScoreFn fn) {
    return fn(entry.score);
}

int main(void) {
    struct Entry *entries = malloc(2 * sizeof *entries);
    if (entries == NULL) {
        return 1;
    }
    strcpy(entries[0].name, "Ada");
    entries[0].score = 90;
    strcpy(entries[1].name, "Grace");
    entries[1].score = 80;
    printf("%s %d %d\\n", entries[0].name,
           grade(entries[0], boosted), grade(entries[1], boosted));
    free(entries);
    return 0;
}`,
        explanation: "grade receives a struct copy and a ScoreFn callback, and applies the callback to entry.score - 90 and 80 become 95 and 85. The array of structs lives on the heap and is freed once. Output: Ada 95 85."
      },
      support: {
        simpler: "Array of structs on the heap, scored by a callback: malloc sizes it, the callback grades it.",
        example: `static int grade(struct Entry entry, ScoreFn fn) {
    return fn(entry.score);
}`,
        steps: "1. Replace the grade stub with return fn(entry.score);\n2. Keep the allocation and free in main.\n3. Run: the console shows Ada 95 85."
      },
      check: {
        exactOutput: "Ada 95 85",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /fn\(entry\.score\)/, message: "Apply the callback to entry.score inside grade." },
          { pattern: /malloc\(2 \* sizeof \*entries\)/, message: "Allocate the array of structs with malloc." },
          { pattern: /free\(entries\)/, message: "Free the array exactly once in main." }
        ],
        sourceForbids: [],
        failure: "grade must call the callback on entry.score, with the heap array allocated and freed in main; the output is Ada 95 85."
      },
      explanation: "Three module habits at once: structs passed by value (copies), a heap array owned and freed by main, and behaviour supplied through a function pointer."
    }),
    code("independent-list", "A growing list of tagged values, dispatched by table", {
      prompt: "In main, append an int value 42 and a text value ok to the list, then print each element by dispatching printers[list.items[i].kind](list.items[i]). The output should be: 42 on the first line, ok on the second.",
      instructions: [
        "Build the two tagged values with their enum kind and only the matching union member set.",
        "Append both with push_value(&list, ...) - it grows the storage with realloc doubling.",
        "Loop i from 0 while i < list.len and call through printers indexed by the element's kind.",
        "Leave the final free(list.items) in place."
      ],
      starterCode: `#include <stdio.h>
#include <stdlib.h>

enum Kind { KIND_INT, KIND_TEXT };

struct Value {
    enum Kind kind;
    union {
        int number;
        char text[16];
    } value;
};

struct ValueList {
    struct Value *items;
    int len;
    int cap;
};

static int push_value(struct ValueList *list, struct Value v) {
    if (list->len == list->cap) {
        int new_cap = (list->cap == 0) ? 2 : list->cap * 2;
        struct Value *tmp = realloc(list->items,
                                     (size_t)new_cap * sizeof *list->items);
        if (tmp == NULL) {
            return 0;
        }
        list->items = tmp;
        list->cap = new_cap;
    }
    list->items[list->len++] = v;
    return 1;
}

static void print_int(struct Value v) {
    printf("%d\\n", v.value.number);
}

static void print_text(struct Value v) {
    printf("%s\\n", v.value.text);
}

int main(void) {
    struct ValueList list = {NULL, 0, 0};
    void (*printers[2])(struct Value) = {print_int, print_text};
    (void)printers;
    (void)push_value;
    /* TODO: append int 42 and text "ok", then dispatch each
       element through printers[list.items[i].kind]. */
    free(list.items);
    return 0;
}`,
      expectedOutput: "42\nok",
      expectedBehaviour: "The int item dispatches to print_int (42) and the text item to print_text (ok); push_value grew the storage from empty, and main frees it once.",
      hints: [
        "Write tag and member together: {KIND_INT, .value.number = 42} and {KIND_TEXT, .value.text = \"ok\"}.",
        "The enum value is the table index: KIND_INT is 0, KIND_TEXT is 1, matching the printers order.",
        "push_value takes the struct by value - the append stores a copy in the list."
      ],
      solution: {
        code: `#include <stdio.h>
#include <stdlib.h>

enum Kind { KIND_INT, KIND_TEXT };

struct Value {
    enum Kind kind;
    union {
        int number;
        char text[16];
    } value;
};

struct ValueList {
    struct Value *items;
    int len;
    int cap;
};

static int push_value(struct ValueList *list, struct Value v) {
    if (list->len == list->cap) {
        int new_cap = (list->cap == 0) ? 2 : list->cap * 2;
        struct Value *tmp = realloc(list->items,
                                     (size_t)new_cap * sizeof *list->items);
        if (tmp == NULL) {
            return 0;
        }
        list->items = tmp;
        list->cap = new_cap;
    }
    list->items[list->len++] = v;
    return 1;
}

static void print_int(struct Value v) {
    printf("%d\\n", v.value.number);
}

static void print_text(struct Value v) {
    printf("%s\\n", v.value.text);
}

int main(void) {
    struct ValueList list = {NULL, 0, 0};
    void (*printers[2])(struct Value) = {print_int, print_text};
    struct Value a = {KIND_INT, .value.number = 42};
    struct Value b = {KIND_TEXT, .value.text = "ok"};
    push_value(&list, a);
    push_value(&list, b);
    for (int i = 0; i < list.len; i++) {
        printers[list.items[i].kind](list.items[i]);
    }
    free(list.items);
    return 0;
}`,
        explanation: "Each value is a tagged union (enum kind plus the one active member). push_value stores copies in a realloc-grown list; the loop dispatches through printers by kind - int to print_int, text to print_text - and main frees the list once. Output: 42 then ok."
      },
      support: {
        simpler: "Tag says which member; kind says which printer; push grows; main frees.",
        example: `struct Value a = {KIND_INT, .value.number = 42};
for (int i = 0; i < list.len; i++) {
    printers[list.items[i].kind](list.items[i]);
}`,
        steps: "1. Create the two tagged values and push both.\n2. Loop over list.len, dispatching printers by kind.\n3. Run: the console shows 42 and ok, and the list is freed."
      },
      check: {
        exactOutput: "42\nok",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /push_value\(&list, a\)/, message: "Append the int value with push_value." },
          { pattern: /push_value\(&list, b\)/, message: "Append the text value with push_value." },
          { pattern: /printers\[list\.items\[i\]\.kind\]/, message: "Dispatch through printers indexed by the element's kind." },
          { pattern: /free\(list\.items\)/, message: "Free the grown list exactly once." }
        ],
        sourceForbids: [],
        failure: "Both tagged values must be appended and printed by table dispatch; the output is 42 then ok."
      },
      explanation: "Tagged unions carry heterogeneous data safely, realloc growth owns the storage, and the function pointer table turns the enum tag into behaviour - the whole module in one loop."
    }),
    debug("debug-order", "Fix the table that runs the wrong printers", {
      prompt: "This program appends int 42 then text ok and should print 42 then ok, but it prints a stray * on the first line and 27503 on the second. The values and tags are correct - the dispatch is not.",
      instructions: [
        "Compare the enum declaration order (KIND_INT, KIND_TEXT) with the printers table order.",
        "The kind is used directly as the table index: slot 0 must be the int printer.",
        "Reorder the table entries to match the enum; change nothing else."
      ],
      starterCode: `#include <stdio.h>
#include <stdlib.h>

enum Kind { KIND_INT, KIND_TEXT };

struct Value {
    enum Kind kind;
    union {
        int number;
        char text[16];
    } value;
};

struct ValueList {
    struct Value *items;
    int len;
    int cap;
};

static int push_value(struct ValueList *list, struct Value v) {
    if (list->len == list->cap) {
        int new_cap = (list->cap == 0) ? 2 : list->cap * 2;
        struct Value *tmp = realloc(list->items,
                                     (size_t)new_cap * sizeof *list->items);
        if (tmp == NULL) {
            return 0;
        }
        list->items = tmp;
        list->cap = new_cap;
    }
    list->items[list->len++] = v;
    return 1;
}

static void print_int(struct Value v) {
    printf("%d\\n", v.value.number);
}

static void print_text(struct Value v) {
    printf("%s\\n", v.value.text);
}

int main(void) {
    struct ValueList list = {NULL, 0, 0};
    void (*printers[2])(struct Value) = {print_text, print_int};
    struct Value a = {KIND_INT, .value.number = 42};
    struct Value b = {KIND_TEXT, .value.text = "ok"};
    push_value(&list, a);
    push_value(&list, b);
    for (int i = 0; i < list.len; i++) {
        printers[list.items[i].kind](list.items[i]);
    }
    free(list.items);
    return 0;
}`,
      expectedOutput: "42\nok",
      expectedBehaviour: "Slot 0 runs print_int and slot 1 runs print_text, matching KIND_INT = 0 and KIND_TEXT = 1, so the output is 42 then ok.",
      hints: [
        "KIND_INT is 0, so printers[0] is called for the int item - but slot 0 holds print_text.",
        "The loop and the values are fine; the table initializer disagrees with the enum order.",
        "Swap the two entries: {print_int, print_text}."
      ],
      solution: {
        code: `#include <stdio.h>
#include <stdlib.h>

enum Kind { KIND_INT, KIND_TEXT };

struct Value {
    enum Kind kind;
    union {
        int number;
        char text[16];
    } value;
};

struct ValueList {
    struct Value *items;
    int len;
    int cap;
};

static int push_value(struct ValueList *list, struct Value v) {
    if (list->len == list->cap) {
        int new_cap = (list->cap == 0) ? 2 : list->cap * 2;
        struct Value *tmp = realloc(list->items,
                                     (size_t)new_cap * sizeof *list->items);
        if (tmp == NULL) {
            return 0;
        }
        list->items = tmp;
        list->cap = new_cap;
    }
    list->items[list->len++] = v;
    return 1;
}

static void print_int(struct Value v) {
    printf("%d\\n", v.value.number);
}

static void print_text(struct Value v) {
    printf("%s\\n", v.value.text);
}

int main(void) {
    struct ValueList list = {NULL, 0, 0};
    void (*printers[2])(struct Value) = {print_int, print_text};
    struct Value a = {KIND_INT, .value.number = 42};
    struct Value b = {KIND_TEXT, .value.text = "ok"};
    push_value(&list, a);
    push_value(&list, b);
    for (int i = 0; i < list.len; i++) {
        printers[list.items[i].kind](list.items[i]);
    }
    free(list.items);
    return 0;
}`,
        explanation: "The dispatch index is the enum kind itself: KIND_INT = 0 must land on print_int. The table listed print_text first, so the int item was printed as text (byte 42 is '*') and the text item was read as an int (27503). Reordering the table to enum order fixes the output: 42 then ok."
      },
      support: {
        simpler: "Index 0 in the enum is index 0 in the table. The table disobeyed its own contract.",
        steps: "1. Read the enum order: KIND_INT (0), KIND_TEXT (1).\n2. Swap the table entries to {print_int, print_text}.\n3. Run: the console shows 42 then ok."
      },
      check: {
        exactOutput: "42\nok",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /print_int,\s*print_text/, message: "Order the table to match the enum: print_int, then print_text." }
        ],
        sourceForbids: [
          { pattern: /print_text,\s*print_int/, message: "Remove the reversed table order print_text, print_int." }
        ],
        failure: "The table must be in enum order (print_int, print_text); the output is 42 then ok."
      },
      explanation: "When an enum value indexes a function pointer table, the enum order and the table order are the same contract written twice - a mismatch dispatches the wrong behaviour with no compiler complaint."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Table order drifting from enum order, so dispatch silently runs the wrong function.
- Reading a union member its tag did not name, or writing the member without updating the tag.
- Growing with realloc assigned straight over the only pointer, or updating the pointer without the capacity.
- Freeing per element, twice, or never - the list block has one owner and one free.

**Summary**

- Records compose: structs hold tagged unions; lists hold records; tables dispatch on tags.
- Ownership is singular: allocate with checks, grow through temporaries, free once at the end.
- Length, capacity, and the pointer move together or the list corrupts its own bookkeeping.
- Enum order, table order, and dispatch indices are one contract - keep them identical.
`),
    choice("review", "Lesson review", {
      prompt: "Which design stores a mix of int and text records safely and prints each by its kind?",
      options: [
        { value: "tagged", label: "A struct with an enum tag plus a union payload; read only the member the tag names, dispatch on the tag.", feedback: "Correct - the tag makes the overlapping storage safe and doubles as the dispatch index." },
        { value: "union-only", label: "A bare union where text records are read back through the int member.", feedback: "Reading the inactive member reinterprets bytes - nonsense values, implementation-defined." },
        { value: "enum-only", label: "An enum whose constants hold the text itself.", feedback: "Enumerators are integer constants; they cannot carry a string payload." },
        { value: "table-only", label: "A function pointer table with no tag anywhere in the record.", feedback: "Without a tag in the record, nothing at print time says which printer an element needs." }
      ],
      correct: "tagged",
      explanation: "The tagged union is the module's central pattern: enum tag for safety and dispatch, union payload for the heterogeneous data."
    })
  ],
  commonMistakes: [
    { mistake: "Table order not matching enum order", fix: "Write the enum and the table in the same order, slot for slot." },
    { mistake: "Reading the union member the tag did not name", fix: "Branch on the tag first; touch only its member." },
    { mistake: "Losing ownership while growing or freeing", fix: "realloc through a temporary, update capacity with the pointer, free the list once." }
  ],
  summary: [
    "Module 2 composes: structs, tagged unions, heap lists, growth, and dispatch.",
    "One owner frees each block exactly once; growth goes through a temporary.",
    "The enum tag both guards the union member and indexes the printer table.",
    "Table order and enum order are a single contract."
  ]
};