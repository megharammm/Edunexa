// C Intermediate - Module 2, Lesson 1: Structs Revisited
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// the same helpers, step kinds and field names.
//
// Execution note: the code steps run only after the isolated C runner
// passes its security review and the owner approves exposing it. Content
// targets C17 and compiles clean with -std=c17 -Wall -Wextra -Werror.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Structs Revisited",
  minutes: 30,
  objectives: [
    "Build a nested struct (a struct inside a struct) and reach its fields with chained dot access.",
    "Store several structs in an array and aggregate a field across the whole array.",
    "Explain whole-struct assignment: it copies member values, so editing the copy cannot change the original.",
    "Diagnose an aliasing mistake where editing through a pointer changes the original record."
  ],
  prerequisites: [
    "C Intermediate Module 1: functions, pointers as references, and arrays.",
    "C Basic: declaring a struct, dot access, and loops."
  ],
  steps: [
    read("hook", "A struct inside a struct", `
A student record has an address, and an address is itself a record. C lets you nest one struct type inside another, and you reach the inner fields by chaining dots - one dot per level:

\`\`\`c
struct Address {
    char city[20];
    int postcode;
};

struct Student {
    char name[20];
    struct Address address;   /* a whole Address lives inside Student */
    int score;
};

struct Student ada = {"Ada", {"London", 1001}, 92};
printf("%s lives in %s\\n", ada.name, ada.address.city);  /* chained access */
\`\`\`

The initializer follows the declaration order, level by level: name first, then the address as its own braced pair {city, postcode}, then score. The inner braces are what make the nesting visible - without them the values still land in order, but nobody reading the code can see the structure.
`),
    read("arrays", "Arrays of structs", `
An array of structs is an array whose elements are records. Index first, then use the dot - \`books[i].pages\` means "the pages field of book number i":

\`\`\`c
struct Book {
    char title[24];
    int pages;
};

struct Book books[3] = {
    {"C Primer", 240},
    {"Algorithms", 320},
    {"Networks", 280}
};

int total = 0;
for (int i = 0; i < 3; i++) {
    total += books[i].pages;   /* 840 when the loop finishes */
}
\`\`\`

Each element is a complete struct stored side by side in memory, so every field of every book is reachable in one indexed access. Aggregation loops like this - sum, count, find the maximum - are the everyday work of records in C.
`),
    read("assignment", "Assignment copies the whole struct", `
C allows assigning one struct to another of the same type, and the assignment copies **every member value** into the destination:

\`\`\`c
struct Point { int x; int y; };
struct Point a = {3, 4};
struct Point b = a;   /* b now holds its own copy: x is 3, y is 4 */
b.x = 30;             /* changes b only - a.x is still 3 */
\`\`\`

This is a value copy, not sharing. Editing the copy can never reach back into the original, because after \`b = a\` there are two independent sets of bytes.

One caution to carry into Dynamic Memory: if a member is a **pointer**, only the pointer value is copied - both structs then point at the same pointee. That shallow copy is the ownership trap of Lesson 3. For plain members (numbers, embedded arrays, nested structs) the copy is complete and independent.
`),
    code("guided-nested", "Build a nested student record", {
      prompt: "Complete the nested record so ada holds city London, postcode 1001 and score 92. The program should print: Ada London 1001 92",
      instructions: [
        "Replace the initializer of ada with a nested brace initializer: name, then the address pair, then the score.",
        "Keep the declaration order: name, address, score - and inside address: city, then postcode.",
        "Do not change the printf in main."
      ],
      starterCode: `#include <stdio.h>

struct Address {
    char city[20];
    int postcode;
};

struct Student {
    char name[20];
    struct Address address;
    int score;
};

int main(void) {
    struct Student ada = {"Ada", {"", 0}, 0};
    /* TODO: set city to "London", postcode to 1001 and score to 92. */
    printf("%s %s %d %d\\n", ada.name, ada.address.city, ada.address.postcode, ada.score);
    return 0;
}`,
      expectedOutput: "Ada London 1001 92",
      expectedBehaviour: "The nested access ada.address.city prints London, and the full line is Ada London 1001 92.",
      hints: [
        "The address is the second field of Student, so the second initializer is a braced pair: {\"London\", 1001}.",
        "Brace elision would also work, but explicit inner braces show the nesting.",
        "After the initializer, ada.address.city reaches through two levels: Student, then Address."
      ],
      solution: {
        code: `#include <stdio.h>

struct Address {
    char city[20];
    int postcode;
};

struct Student {
    char name[20];
    struct Address address;
    int score;
};

int main(void) {
    struct Student ada = {"Ada", {"London", 1001}, 92};
    printf("%s %s %d %d\\n", ada.name, ada.address.city, ada.address.postcode, ada.score);
    return 0;
}`,
        explanation: "The nested initializer fills name, then the inner Address {city, postcode}, then score. Output: Ada London 1001 92."
      },
      support: {
        simpler: "Read the initializer against the declaration, field by field, outermost first.",
        example: `struct Point { int x; int y; };
struct Rect { struct Point corner; int width; };
struct Rect r = {{1, 2}, 5};   /* corner is a Point, so it gets its own braces */`,
        steps: "1. Write the name \"Ada\".\n2. Add the address pair {\"London\", 1001} in inner braces.\n3. Add the score 92 and run: the console shows Ada London 1001 92."
      },
      check: {
        exactOutput: "Ada London 1001 92",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /"London"/, message: "Set the city to London." },
          { pattern: /1001/, message: "Set the postcode to 1001." },
          { pattern: /\b92\b/, message: "Set the score to 92." }
        ],
        sourceForbids: [],
        failure: "The nested initializer must set city London, postcode 1001 and score 92; the output is Ada London 1001 92."
      },
      explanation: "Nested structs mirror nested data: declaration order plus one level of braces per level, and chained dots to read back out."
    }),
    code("independent-array", "Total the array, then prove the copy is independent", {
      prompt: "Loop over the three books and add each books[i].pages to total. Then copy books[1] into copy, set copy.pages to 0, and print total, the original books[1].pages and copy.pages. The output should be: 840 320 0",
      instructions: [
        "Write a for loop over indices 0 to 2 that adds books[i].pages to total.",
        "Keep the whole-struct assignment struct Book copy = books[1]; and the line copy.pages = 0;.",
        "Print total, books[1].pages and copy.pages in that order - the 320 proves the original was not touched."
      ],
      starterCode: `#include <stdio.h>

struct Book {
    char title[24];
    int pages;
};

int main(void) {
    struct Book books[3] = {
        {"C Primer", 240},
        {"Algorithms", 320},
        {"Networks", 280}
    };
    int total = 0;
    /* TODO: loop over the three books and add books[i].pages to total. */
    struct Book copy = books[1];
    copy.pages = 0;
    printf("%d %d %d\\n", total, books[1].pages, copy.pages);
    return 0;
}`,
      expectedOutput: "840 320 0",
      expectedBehaviour: "total accumulates 240 + 320 + 280 = 840, and because copy is an assignment copy, books[1].pages is still 320 while copy.pages is 0.",
      hints: [
        "Index first, then dot: books[i].pages is the pages of book i.",
        "total += books[i].pages; inside a loop from 0 while i < 3 does the whole aggregation.",
        "struct Book copy = books[1]; copies the record's values - editing copy.pages cannot edit books[1]."
      ],
      solution: {
        code: `#include <stdio.h>

struct Book {
    char title[24];
    int pages;
};

int main(void) {
    struct Book books[3] = {
        {"C Primer", 240},
        {"Algorithms", 320},
        {"Networks", 280}
    };
    int total = 0;
    for (int i = 0; i < 3; i++) {
        total += books[i].pages;
    }
    struct Book copy = books[1];
    copy.pages = 0;
    printf("%d %d %d\\n", total, books[1].pages, copy.pages);
    return 0;
}`,
        explanation: "The loop sums every pages field (840). The assignment copy holds independent values, so zeroing copy.pages leaves books[1].pages at 320. Output: 840 320 0."
      },
      support: {
        simpler: "An array of structs is indexed exactly like any array; the dot comes after the index.",
        example: `int best = 0;
for (int i = 1; i < 3; i++) {
    if (books[i].pages > books[best].pages) {
        best = i;
    }
}`,
        steps: "1. Add the for loop body total += books[i].pages;\n2. Keep the copy lines as they are.\n3. Run: the console shows 840 320 0."
      },
      check: {
        exactOutput: "840 320 0",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /books\[i\]\.pages/, message: "Add books[i].pages to the total inside the loop." },
          { pattern: /struct Book copy = books\[1\];/, message: "Copy books[1] into copy by whole-struct assignment." }
        ],
        sourceForbids: [],
        failure: "The loop must sum books[i].pages and copy must be made by assignment; the output is 840 320 0."
      },
      explanation: "Indexing gives you a struct value; assignment copies it. Aggregation reads the array, assignment protects the original."
    }),
    debug("debug-alias", "Fix the copy that edits the original", {
      prompt: "The program means to zero out a copy of the book while the original stays at 320 pages, but it prints 0 0. The output should be: 320 0",
      instructions: [
        "Trace p: it holds the address of a, so p->pages writes into a itself.",
        "Replace the pointer alias with a whole-struct assignment copy of a.",
        "Edit the copy's pages to 0 and print a.pages and copy.pages."
      ],
      starterCode: `#include <stdio.h>

struct Book {
    char title[24];
    int pages;
};

int main(void) {
    struct Book a = {"Algorithms", 320};
    struct Book *p = &a;
    p->pages = 0;
    printf("%d %d\\n", a.pages, p->pages);
    return 0;
}`,
      expectedOutput: "320 0",
      expectedBehaviour: "The original a keeps 320 pages because the edit happens on an assignment copy, which prints 0.",
      hints: [
        "p and &a name the same object - there is no second copy anywhere in this program.",
        "Editing through a pointer always edits the object it points at.",
        "struct Book copy = a; creates a separate object with copied values. Edit copy, not the original."
      ],
      solution: {
        code: `#include <stdio.h>

struct Book {
    char title[24];
    int pages;
};

int main(void) {
    struct Book a = {"Algorithms", 320};
    struct Book copy = a;
    copy.pages = 0;
    printf("%d %d\\n", a.pages, copy.pages);
    return 0;
}`,
        explanation: "A pointer aliases the original, so p->pages = 0 changed a. Whole-struct assignment makes an independent copy; zeroing copy.pages leaves a.pages at 320. Output: 320 0."
      },
      support: {
        simpler: "Assignment copies. A pointer shares. The bug is using sharing where a copy was wanted.",
        steps: "1. Delete the pointer p.\n2. Write struct Book copy = a; and set copy.pages = 0;\n3. Print a.pages and copy.pages: the console shows 320 0."
      },
      check: {
        exactOutput: "320 0",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /struct Book copy = a;/, message: "Make the copy by whole-struct assignment: struct Book copy = a;" }
        ],
        sourceForbids: [
          { pattern: /p->pages/, message: "Remove the pointer edit p->pages - it writes into the original." }
        ],
        failure: "The edit must happen on an assignment copy, not through a pointer to the original; the output is 320 0."
      },
      explanation: "Struct assignment copies member values, so a copy is safe to edit. A pointer to the original is an alias - every write lands in the original."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Flattening a nested initializer without inner braces, so nobody can tell which values belong to the inner struct.
- Indexing an array of structs and then forgetting the dot: books[i] is the record, books[i].pages is the field.
- Expecting a struct copy to share storage with the original - assignment copies values, it never aliases.
- Reaching for -> when you hold the struct value itself, or . when you hold a pointer to it.

**Summary**

- Nested structs mirror nested data: initialize level by level in declaration order, access with chained dots.
- Arrays of structs aggregate with the usual index loop: books[i].field per element.
- Whole-struct assignment copies every plain member; editing the copy leaves the original untouched.
- Pointer members are copied shallowly - only the address moves. Ownership of the pointee is Lesson 3.
`),
    choice("review", "Lesson review", {
      prompt: "struct Point { int x; int y; }; struct Point a = {3, 4}; struct Point b = a; b.x = 9; What is a.x afterwards?",
      options: [
        { value: "unchanged", label: "Still 3 - the assignment copied the member values into b.", feedback: "Correct - b.x = 9 writes only into b's own copy." },
        { value: "shared", label: "9 - b and a share the same storage after assignment.", feedback: "That is pointer aliasing. Struct assignment copies values into separate storage." },
        { value: "illegal", label: "The program does not compile - structs cannot be assigned in C.", feedback: "Assigning same-type structs is legal C and copies every member." },
        { value: "garbage", label: "Indeterminate - a.x becomes whatever was in memory.", feedback: "a is untouched by b.x = 9, so it keeps its initialized value 3." }
      ],
      correct: "unchanged",
      explanation: "Whole-struct assignment copies member values, so b is an independent object: writing b.x cannot change a.x."
    })
  ],
  commonMistakes: [
    { mistake: "Nested initializer with no inner braces", fix: "Wrap each nested struct's fields in their own braces, in declaration order." },
    { mistake: "Copying a struct through a pointer and editing the original", fix: "Use whole-struct assignment for an independent copy; use a pointer only when sharing is intended." },
    { mistake: "Using -> on a struct value (or . on a pointer)", fix: "Dot for values, arrow for pointers to values - decide by the type of the variable in hand." }
  ],
  summary: [
    "Nested structs mirror nested data: chained dots, level-by-level initializers.",
    "Arrays of structs aggregate with index-then-dot in a normal loop.",
    "Struct assignment copies every plain member; copies are independent.",
    "Pointer members copy shallowly - both structs then share one pointee."
  ]
};