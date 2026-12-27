// C Advanced - Module 1, Lesson 6: Module 1 Assessment
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  "sortOrder": 6,
  "title": "Module 1 Assessment",
  "minutes": 30,
  "objectives": [
    "Combine masks, pointers-to-pointers, const and layout reasoning.",
    "Write a bit-flag API over a struct field.",
    "Reorder a struct and prove the saving with sizeof.",
    "Diagnose a const violation from its compiler message."
  ],
  "prerequisites": [
    "C Advanced Module 1 Lessons 1-5: bitwise work, representation, double pointers, const and structs."
  ],
  "steps": [
    {
      "id": "brief",
      "kind": "read",
      "title": "What this assessment covers",
      "body": "\nModule 1 went under C's hood: bits and masks, two's complement, pointers to pointers, const contracts and struct layout. This assessment composes them - a small flags API is the perfect host, because bit work, representation, const and layout all meet there.\n\nThe three habits being tested:\n\n- **Masks over magic** - `(1u << n)` plus set/test/clear idioms, unsigned throughout.\n- **Const at the boundary** - read-only parameters promise it; violations fail the build.\n- **Layout as a decision** - field order changes sizeof; measure, never assume.\n"
    },
    {
      "id": "warmup",
      "kind": "read",
      "title": "Warm-up: predict before running",
      "body": "\nBefore writing anything, predict each result:\n\n```c\nunsigned f = 0u;\nf |= (1u << 2);          /* 4  - bit 2 set      */\nf & (1u << 2)            /* 4  - non-zero: set  */\nf &= ~(1u << 2);         /* 0  - bit 2 cleared  */\n```\n\nAnd one layout question: `struct { char c; int i; }` - is sizeof 5 or 8? (8: three pad bytes align i, none needed after.) If any line surprises you, that lesson is where to go after the assessment.\n"
    },
    {
      "id": "setup",
      "kind": "read",
      "title": "How to work through the exercises",
      "body": "\nEach code step stands alone. For the flags step, build the mask first and verify it with one test before wiring it into the struct - the module's repeated lesson: isolate the bit algebra, then integrate.\n\nThe debug step shows a compile error, not wrong output. Read the message as the contract it defends: which promise is being broken, and what signature would keep it?\n"
    },
    {
      "id": "guided-flags",
      "kind": "code",
      "title": "A struct with bit flags",
      "prompt": "Complete flag_set and flag_get for the Job struct's unsigned flags field. The program prints 1 then 0.",
      "instructions": [
        "flag_set: value | (1u << bit).",
        "flag_get: (int)((value >> bit) & 1u).",
        "Do not change main."
      ],
      "starterCode": "#include <stdio.h>\n\ntypedef struct {\n    unsigned flags;\n} Job;\n\nunsigned flag_set(unsigned value, int bit) {\n    /* Return value with the bit set. */\n}\n\nint flag_get(unsigned value, int bit) {\n    /* Return 1 if the bit is set, else 0. */\n}\n\nint main(void) {\n    Job job = {0};\n    job.flags = flag_set(job.flags, 3);\n    printf(\"%d\\n\", flag_get(job.flags, 3));\n    printf(\"%d\\n\", flag_get(job.flags, 1));\n    return 0;\n}",
      "expectedOutput": "1\n0",
      "expectedBehaviour": "Bit 3 is set and reads back 1; bit 1 reads 0.",
      "hints": [
        "flag_set: return value | (1u << bit);",
        "flag_get: return (int)((value >> bit) & 1u);",
        "Keep everything unsigned - the module's first lesson."
      ],
      "solution": {
        "code": "#include <stdio.h>\n\ntypedef struct {\n    unsigned flags;\n} Job;\n\nunsigned flag_set(unsigned value, int bit) {\n    return value | (1u << bit);\n}\n\nint flag_get(unsigned value, int bit) {\n    return (int)((value >> bit) & 1u);\n}\n\nint main(void) {\n    Job job = {0};\n    job.flags = flag_set(job.flags, 3);\n    printf(\"%d\\n\", flag_get(job.flags, 3));\n    printf(\"%d\\n\", flag_get(job.flags, 1));\n    return 0;\n}",
        "explanation": "The struct stores one unsigned word; the two functions are the module's set and test idioms. Compact, branch-free, and unsigned end to end."
      },
      "support": {
        "simpler": "Set with |, test with shift-and-mask.",
        "example": "f |= 1u << n;      /* set   */\n(f >> n) & 1u      /* test  */",
        "steps": "1. Write the OR-based setter.\n2. Write the shift-mask getter.\n3. Run: 1 then 0."
      },
      "check": {
        "exactOutput": "1\n0",
        "exampleOutput": "",
        "outputPattern": "",
        "patternMessage": "",
        "minOutputLines": 2,
        "minComments": 0,
        "minPrintCalls": 2,
        "sourceRequires": [
          {
            "pattern": /1u\s*<<\s*bit/,
            "message": "Build the mask with 1u << bit."
          },
          {
            "pattern": /&\s*1u/,
            "message": "Isolate the bit with & 1u."
          }
        ],
        "sourceForbids": [],
        "failure": "Bit 3 must read 1 and bit 1 must read 0."
      },
      "explanation": "One unsigned field, two functions: the flags pattern behind every real C driver and allocator."
    },
    {
      "id": "independent-shrink",
      "kind": "code",
      "title": "Reorder and measure",
      "prompt": "Reorder struct slow (char, double, char) into struct fast, and print both sizeofs: 24 then 16.",
      "instructions": [
        "struct fast declares the same fields largest-alignment-first: double, char, char.",
        "Print sizeof(struct slow) then sizeof(struct fast) with %zu.",
        "No field may be removed or added."
      ],
      "starterCode": "#include <stdio.h>\n\nstruct slow {\n    char a;\n    double d;\n    char c;\n};\n\n/* 1) struct fast: same fields, largest alignment first. */\n\nint main(void) {\n    /* 2) Print both sizeofs, one per line. */\n    return 0;\n}",
      "expectedOutput": "24\n16",
      "expectedBehaviour": "Same data, reordered layout: 24 bytes becomes 16.",
      "hints": [
        "struct fast { double d; char a; char c; };",
        "printf(\"%zu\\\\n\", sizeof(struct slow)); then fast.",
        "Largest alignment first - the module's ordering heuristic."
      ],
      "solution": {
        "code": "#include <stdio.h>\n\nstruct slow {\n    char a;\n    double d;\n    char c;\n};\n\nstruct fast {\n    double d;\n    char a;\n    char c;\n};\n\nint main(void) {\n    printf(\"%zu\\n\", sizeof(struct slow));\n    printf(\"%zu\\n\", sizeof(struct fast));\n    return 0;\n}",
        "explanation": "The double leads, both chars share its tail slot, one pad closes the struct: 16 versus 24, proven by sizeof rather than assumed."
      },
      "support": {
        "simpler": "Sort fields by alignment; measure the result.",
        "example": "struct ok { double d; int i; char c; };",
        "steps": "1. Declare fast with double first.\n2. Print both sizeofs.\n3. Run: 24 then 16."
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
            "pattern": /struct\s+fast\s*\{[\s\S]*?double/,
            "message": "fast must lead with the double."
          },
          {
            "pattern": /sizeof\s*\(\s*struct\s+fast\s*\)/,
            "message": "Measure fast with sizeof."
          }
        ],
        "sourceForbids": [],
        "failure": "The reordering must measure smaller: 24 then 16."
      },
      "explanation": "Layout is a performance decision you can verify in four lines of output."
    },
    {
      "id": "debug-const-violation",
      "kind": "debug",
      "title": "The promise that failed to build",
      "prompt": "This program refuses to compile: passing 'const char *' to parameter of type 'char *' discards qualifiers. The reporting function only reads - fix its signature to keep the caller's promise.",
      "instructions": [
        "Read the error: the const string cannot flow into a writable parameter.",
        "report never writes through msg - it can promise const.",
        "Change char *msg to const char *msg."
      ],
      "starterCode": "#include <stdio.h>\n\nvoid report(char *msg) {\n    printf(\"[log] %s\\n\", msg);\n}\n\nint main(void) {\n    const char *status = \"ready\";\n    report(status);\n    return 0;\n}",
      "expectedOutput": "[log] ready",
      "expectedBehaviour": "The read-only string flows into a read-only parameter and prints.",
      "hints": [
        "status is const; report demands writable access.",
        "report never modifies msg - the stricter promise is free.",
        "const char *msg accepts both const and plain strings."
      ],
      "solution": {
        "code": "#include <stdio.h>\n\nvoid report(const char *msg) {\n    printf(\"[log] %s\\n\", msg);\n}\n\nint main(void) {\n    const char *status = \"ready\";\n    report(status);\n    return 0;\n}",
        "explanation": "Adding const to the parameter widens what callers may pass and documents the function's real behaviour: it reads, it does not write."
      },
      "support": {
        "simpler": "Read-only functions take const pointers.",
        "example": "void show(const int *v) { printf(\"%d\\n\", *v); }",
        "steps": "1. Change char *msg to const char *msg.\n2. Rebuild: no error.\n3. Run: [log] ready."
      },
      "check": {
        "exactOutput": "[log] ready",
        "sourceRequires": [
          {
            "pattern": /void\s+report\s*\(\s*const\s+char\s*\*/,
            "message": "The parameter must be const char *."
          }
        ],
        "sourceForbids": [],
        "failure": "The const string must flow in unmodified: [log] ready."
      },
      "explanation": "The compiler defended the caller's promise; the signature now honours it."
    },
    {
      "id": "recap",
      "kind": "summary",
      "title": "Common mistakes and lesson summary",
      "body": "\n**Common mistakes**\n\n- Signed operands in bit work - unsigned and `1u` suffixes are the law.\n- Assuming layout instead of measuring - `sizeof` is the only oracle.\n- Taking `char *` where the data is const - the build stops, and should.\n- Comparing structs byte-wise - padding lies.\n\n**Summary**\n\n- Flags: mask with `(1u << n)`, set with `|`, test with shift-and-mask, all unsigned.\n- Layout: largest alignment first, verified with sizeof.\n- const: promise only what you do; accept what callers have.\n- Module 1's theme: C gives you the machine - these habits keep it safe.\n"
    },
    {
      "id": "review",
      "kind": "choice",
      "title": "Lesson review",
      "prompt": "Why does flag_get shift before masking instead of masking directly?",
      "options": [
        {
          "value": "isolate",
          "label": "Shifting moves the wanted bit to position 0, so & 1u yields a clean 0 or 1",
          "feedback": "Correct - shift to the bottom, mask to one bit: the canonical branch-free test."
        },
        {
          "value": "speed",
          "label": "Shifting is faster than masking alone",
          "feedback": "It is not about speed; the shift is what makes the result 0/1 regardless of position."
        },
        {
          "value": "sign",
          "label": "Shifting avoids signedness problems",
          "feedback": "Unsignedness avoids those; the shift is about bit position."
        },
        {
          "value": "size",
          "label": "The mask would be too large without shifting",
          "feedback": "A direct mask works too - but it needs a full-width constant per bit; the shift form is universal."
        }
      ],
      "correct": "isolate",
      "explanation": "value >> bit puts bit n at position 0; & 1u keeps exactly it. One expression, any bit."
    }
  ],
  "commonMistakes": [
    {
      "mistake": "Signed bit arithmetic",
      "fix": "unsigned values and 1u/0xFFu literals throughout."
    },
    {
      "mistake": "Assumed struct sizes",
      "fix": "Measure with sizeof; reorder largest-first."
    },
    {
      "mistake": "Non-const read-only parameters",
      "fix": "Promise const; widen your callers."
    }
  ],
  "summary": [
    "Module 1: bits, representation, double pointers, const, layout.",
    "Flags live in unsigned words behind small functions.",
    "Layout decisions are measurable.",
    "Contracts compile or they do not exist."
  ]
};
