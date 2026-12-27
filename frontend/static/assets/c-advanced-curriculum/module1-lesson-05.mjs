// C Advanced - Module 1, Lesson 5: Structs, Alignment and Padding
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  "sortOrder": 5,
  "title": "Structs, Alignment and Padding",
  "minutes": 25,
  "objectives": [
    "Define and initialise structs; copy them by assignment.",
    "Explain why the compiler inserts padding.",
    "Read sizeof results against alignment rules.",
    "Reorder fields to shrink a struct and prove it with sizeof."
  ],
  "prerequisites": [
    "C Advanced Module 1 Lessons 1-4: representation, pointers and const."
  ],
  "steps": [
    {
      "id": "hook",
      "kind": "read",
      "title": "A struct is a named box of fields",
      "body": "\nA struct bundles related values into one type you can pass, return and copy:\n\n```c\nstruct point {\n    int x;\n    int y;\n};\n\nstruct point p = {3, 4};\np.x = 10;                       /* member access with the dot */\nstruct point q = p;             /* full copy: q gets its own x and y */\n```\n\nAssignment copies every field - structs are values, not references (unlike arrays, which decay). `typedef` removes the repeated `struct` keyword:\n\n```c\ntypedef struct { int x; int y; } Point;\nPoint p = {3, 4};\n```\n\nSo far this is plain organisation. The interesting part is what the compiler does *between* the fields.\n"
    },
    {
      "id": "align",
      "kind": "read",
      "title": "Why padding exists",
      "body": "\nThe CPU reads memory fastest when values sit at addresses that are multiples of their size - a 4-byte int wants a 4-byte-aligned address. The compiler inserts invisible **padding** bytes to keep that promise:\n\n```c\nstruct example {\n    char  a;    /* 1 byte  + 3 padding */\n    int   b;    /* 4 bytes            */\n    char  c;    /* 1 byte  + 3 tail   */\n};              /* sizeof = 12, not 6 */\n```\n\n`a` takes one byte, then three pad bytes so `b` lands on a 4-byte boundary; after `c`, three more so the *next* struct in an array is aligned too. Every struct's size is rounded up to its alignment - that is why the total is 12, not the 6 the fields add to.\n\nTwo hard rules: field **order** is preserved (the standard forbids reordering), and padding content is unspecified - never memcmp two structs for equality, compare the fields.\n"
    },
    {
      "id": "shrink",
      "kind": "read",
      "title": "Ordering fields to save memory",
      "body": "\nSince order is preserved and padding follows alignment, reordering fields changes the size:\n\n```c\nstruct wasteful {                    struct packed {\n    char a;   /* 1 + 7 pad */            double d;  /* 8          */\n    double d; /* 8            */         char a;    /* 1          */\n    char c;   /* 1 + 7 tail */            char c;    /* 1 + 6 tail */\n};   /* 24 bytes */                  };   /* 16 bytes */\n```\n\nThe heuristic: **largest alignment first** - group the 8-byte fields, then 4-byte, then the chars. Same data, one third less memory; across a million-element array, that is cache lines and real speed. Verify with `sizeof`, never assume: the exact padding is implementation-defined, but the *direction* (sorted by alignment shrinks) is not.\n"
    },
    {
      "id": "guided-sizeof",
      "kind": "code",
      "title": "Measure the padding",
      "prompt": "Print sizeof(struct sample) and the two field sizes. The program shows the struct is bigger than its parts.",
      "instructions": [
        "The struct has char a; int b; char c; - given in the starter.",
        "Print sizeof(struct sample), then sizeof(int), with %zu.",
        "Compare the numbers: the gap is padding."
      ],
      "starterCode": "#include <stdio.h>\n\nstruct sample {\n    char a;\n    int b;\n    char c;\n};\n\nint main(void) {\n    /* Print sizeof(struct sample), then sizeof(int), one per line. */\n    return 0;\n}",
      "expectedOutput": "12\n4",
      "expectedBehaviour": "The struct occupies 12 bytes although its fields total 6 - padding explains the difference.",
      "hints": [
        "printf(\"%zu\\\\n\", sizeof(struct sample));",
        "sizeof(int) is 4; a and c are 1 byte each.",
        "12 - 6 = 6 padding bytes: 3 after a, 3 after c."
      ],
      "solution": {
        "code": "#include <stdio.h>\n\nstruct sample {\n    char a;\n    int b;\n    char c;\n};\n\nint main(void) {\n    printf(\"%zu\\n\", sizeof(struct sample));\n    printf(\"%zu\\n\", sizeof(int));\n    return 0;\n}",
        "explanation": "6 bytes of fields, 12 bytes of struct: three pad bytes align b, three close out the struct so arrays of it stay aligned."
      },
      "support": {
        "simpler": "sizeof tells the truth about layout; the fields tell less than half the story.",
        "example": "printf(\"%zu\\n\", sizeof(char));   /* always 1 */",
        "steps": "1. Print both sizeofs.\n2. Run: 12 then 4.\n3. The 6-byte gap is padding."
      },
      "check": {
        "exactOutput": "12\n4",
        "exampleOutput": "",
        "outputPattern": "",
        "patternMessage": "",
        "minOutputLines": 2,
        "minComments": 0,
        "minPrintCalls": 2,
        "sourceRequires": [
          {
            "pattern": /sizeof\s*\(\s*struct\s+sample\s*\)/,
            "message": "Measure the whole struct with sizeof."
          },
          {
            "pattern": /sizeof\s*\(\s*int\s*\)/,
            "message": "Measure int with sizeof."
          }
        ],
        "sourceForbids": [],
        "failure": "The struct's size (12) then int's size (4), one per line."
      },
      "explanation": "sizeof is the measurement tool; the mismatch between fields and total is padding made visible."
    },
    {
      "id": "independent-shrink",
      "kind": "code",
      "title": "Reorder to shrink",
      "prompt": "Reorder the fields of struct heavy (char, double, char) into the packed order and print both sizeofs: the original 24 and your packed 16.",
      "instructions": [
        "struct heavy keeps its given field order: char a; double d; char c;",
        "struct packed declares the same fields largest-first: double d; char a; char c;",
        "Print both sizeofs with %zu - packed must come out smaller."
      ],
      "starterCode": "#include <stdio.h>\n\nstruct heavy {\n    char a;\n    double d;\n    char c;\n};\n\n/* 1) struct packed: same fields, largest alignment first. */\n\nint main(void) {\n    /* 2) Print both sizeofs, one per line. */\n    return 0;\n}",
      "expectedOutput": "24\n16",
      "expectedBehaviour": "The reordered struct occupies 16 bytes instead of 24 - same fields, less padding.",
      "hints": [
        "double first: struct packed { double d; char a; char c; };",
        "The two chars then share one 8-byte slot's tail.",
        "printf(\"%zu\\\\n\", sizeof(struct heavy)); then packed."
      ],
      "solution": {
        "code": "#include <stdio.h>\n\nstruct heavy {\n    char a;\n    double d;\n    char c;\n};\n\nstruct packed {\n    double d;\n    char a;\n    char c;\n};\n\nint main(void) {\n    printf(\"%zu\\n\", sizeof(struct heavy));\n    printf(\"%zu\\n\", sizeof(struct packed));\n    return 0;\n}",
        "explanation": "Largest alignment first packs the two chars behind the double with a single tail pad: 16 bytes versus 24. Same data, one third smaller."
      },
      "support": {
        "simpler": "Sort fields by alignment, big to small.",
        "example": "struct ok { double d; int i; char c; };   /* tight */",
        "steps": "1. Declare packed with double first.\n2. Print both sizeofs.\n3. Run: 24 then 16."
      },
      "check": {
        "exactOutput": "24\n16",
        "exampleOutput": "",
        "outputPattern": "",
        "patternMessage": "",
        "minOutputLines": 2,
        "minComments": 0,
        "minPrintCalls": 2,
        "sourceRequires": [
          {
            "pattern": /struct\s+packed\s*\{[\s\S]*?double[\s\S]*?char[\s\S]*?char/,
            "message": "packed must declare double before the chars."
          },
          {
            "pattern": /sizeof\s*\(\s*struct\s+packed\s*\)/,
            "message": "Measure packed with sizeof."
          }
        ],
        "sourceForbids": [],
        "failure": "The reordered struct must measure smaller: 24 then 16."
      },
      "explanation": "Field order is a memory-layout decision; sorting by alignment is the default answer."
    },
    {
      "id": "debug-memcmp",
      "kind": "debug",
      "title": "The equality check that lied",
      "prompt": "This program should print equal, but it prints different: two structs hold identical field values, yet memcmp compares their unspecified padding bytes too. Fix the comparison to compare fields.",
      "instructions": [
        "Read the symptom: same values, memcmp says different.",
        "Padding bytes are unspecified - they may differ between two objects.",
        "Replace the memcmp with explicit field comparisons."
      ],
      "starterCode": "#include <stdio.h>\n#include <string.h>\n\nstruct sample {\n    char a;\n    int b;\n};\n\nint main(void) {\n    struct sample p = {1, 2};\n    struct sample q = {1, 2};\n    q.a = 1; q.b = 2;\n    if (memcmp(&p, &q, sizeof p) == 0) {\n        printf(\"equal\\n\");\n    } else {\n        printf(\"different\\n\");\n    }\n    return 0;\n}",
      "expectedOutput": "equal",
      "expectedBehaviour": "Field-by-field comparison reports equal for identical values.",
      "hints": [
        "p.a == q.a && p.b == q.b is the honest comparison.",
        "memcmp sees padding bytes the compiler never promised to zero.",
        "There is no library equality for structs in C - you write it."
      ],
      "solution": {
        "code": "#include <stdio.h>\n#include <string.h>\n\nstruct sample {\n    char a;\n    int b;\n};\n\nint main(void) {\n    struct sample p = {1, 2};\n    struct sample q = {1, 2};\n    q.a = 1; q.b = 2;\n    if (p.a == q.a && p.b == q.b) {\n        printf(\"equal\\n\");\n    } else {\n        printf(\"different\\n\");\n    }\n    return 0;\n}",
        "explanation": "Padding is unspecified storage: two byte-identical-looking structs can differ in their holes. Field comparison is the only defined equality."
      },
      "support": {
        "simpler": "Structs have no built-in ==; compare the fields you care about.",
        "example": "if (p.x == q.x && p.y == q.y) { /* same point */ }",
        "steps": "1. Replace memcmp with field comparisons.\n2. Run: equal."
      },
      "check": {
        "exactOutput": "equal",
        "sourceRequires": [
          {
            "pattern": /\\w+\\.a\\s*==\\s*\\w+\\.a/,
            "message": "Compare the a fields directly."
          },
          {
            "pattern": /\\w+\\.b\\s*==\\s*\\w+\\.b/,
            "message": "Compare the b fields directly."
          }
        ],
        "sourceForbids": [
          {
            "pattern": /memcmp/,
            "message": "memcmp compares padding too - compare the fields instead."
          }
        ],
        "failure": "Identical field values must report equal."
      },
      "explanation": "memcmp on structs is defined byte-for-byte but meaningless across padding - the fields are the truth."
    },
    {
      "id": "recap",
      "kind": "summary",
      "title": "Common mistakes and lesson summary",
      "body": "\n**Common mistakes**\n\n- Assuming sizeof adds up to the fields - alignment inserts padding between and after members.\n- memcmp-ing structs for equality - padding bytes are unspecified.\n- Assuming padding is zeroed - read it and you get garbage; it is not even guaranteed stable.\n- Writing portability-critical code against exact sizes - use `sizeof` and `<stdint.h>` fixed types.\n\n**Summary**\n\n- Structs are copied by value; assignment copies every field.\n- Alignment rules insert padding; order is preserved by the standard.\n- Largest-alignment-first ordering shrinks layouts; verify with sizeof.\n- Equality is field-wise; never byte-wise.\n"
    },
    {
      "id": "review",
      "kind": "choice",
      "title": "Lesson review",
      "prompt": "struct { char c; double d; char t; } measures 24. Why?",
      "options": [
        {
          "value": "pad",
          "label": "7 pad bytes align d, and 7 tail bytes align the next struct in an array",
          "feedback": "Correct - alignment before d and rounding after t produce 1+7+8+1+7 = 24."
        },
        {
          "value": "extra",
          "label": "char occupies 8 bytes in C",
          "feedback": "char is exactly 1 byte; the extra bytes are padding, not size."
        },
        {
          "value": "double",
          "label": "double needs 16 bytes",
          "feedback": "sizeof(double) is 8 on typical platforms; it is the alignment that costs space here."
        },
        {
          "value": "copy",
          "label": "The struct stores a hidden copy of itself",
          "feedback": "Nothing hidden is stored - only alignment padding."
        }
      ],
      "correct": "pad",
      "explanation": "1 + 7 (align d) + 8 + 1 + 7 (round the total) - padding, both between fields and after the last."
    }
  ],
  "commonMistakes": [
    {
      "mistake": "Field-sum assumptions about sizeof",
      "fix": "Measure; expect padding between and after members."
    },
    {
      "mistake": "memcmp for struct equality",
      "fix": "Compare fields explicitly."
    },
    {
      "mistake": "Unsorted field order in hot data",
      "fix": "Largest alignment first; verify with sizeof."
    }
  ],
  "summary": [
    "Structs copy by value; arrays do not.",
    "Padding serves alignment; order is preserved.",
    "sizeof is the only honest measurement.",
    "Equality compares fields, never bytes."
  ]
};
