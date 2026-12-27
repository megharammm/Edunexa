import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  "sortOrder": 2,
  "title": "X-Macros and Code Generation",
  "minutes": 35,
  "objectives": [
    "Keep one X-macro list as the single source for an enum, a name table and a count constant.",
    "Expand the same list several times by defining a different helper macro before each use and #undef-ing it after.",
    "Generate a switch's cases from the list with #name so labels can never drift from the enum.",
    "Diagnose enum/name table drift where hand-written names print green for RED, and fix it by generating names from the same list."
  ],
  "prerequisites": [
    "C Advanced Module 3 Lesson 1: stringification (#) and token pasting (##) - X-macros compose both.",
    "C Advanced Module 1: enum basics and arrays of strings, and Module 2: dispatch by index."
  ],
  "steps": [
    {
      "id": "one-list",
      "kind": "read",
      "title": "One list, many expansions",
      "body": "\nAn **X-macro** is a macro whose body is a list of macro invocations. The list is written once; several helper macros are then defined in turn, each expanding the list a different way:\n\n```c\n#define COLOR_LIST(X) \\\n    X(RED,   \"red\")   \\\n    X(GREEN, \"green\") \\\n    X(BLUE,  \"blue\")\n\n#define AS_ENUM(name, label) name,\n#define AS_NAME(name, label) label,\n\nenum Color { COLOR_LIST(AS_ENUM) COLOR_COUNT };\nstatic const char *color_names[] = { COLOR_LIST(AS_NAME) };\n```\n\nThe payoff is a **single source of truth**: add `X(YELLOW, \"yellow\")` to the list and the enum, the names and `COLOR_COUNT` all grow together. The classic bug this prevents - a hand-maintained parallel array drifting out of sync with the enum - is exactly the debug step below.\n\nNote the continuation backslashes: a multi-line macro body needs `\\` at the end of every line except the last, or the definition ends early and the rest becomes stray tokens.\n"
    },
    {
      "id": "undef",
      "kind": "read",
      "title": "Redefining the helper between expansions",
      "body": "\nEach expansion pass needs a **different** meaning for the helper macro `X` (here `AS_ENUM`, then `AS_NAME`). The pattern is:\n\n```c\n#define ENTRY(name, label) name,\nenum Color { COLOR_LIST(ENTRY) COLOR_COUNT };\n#undef ENTRY\n\n#define ENTRY(name, label) label,\nstatic const char *color_names[] = { COLOR_LIST(ENTRY) };\n#undef ENTRY\n```\n\n- **`#undef` between passes is mandatory.** Defining `ENTRY` again without undefining it first is a macro redefinition: at best a warning, at worst the old meaning silently survives and the second pass generates enum values where strings belong.\n- **The list macro itself (`COLOR_LIST`) is not undefined** between passes - only the per-pass helper changes meaning. Undefined it too at the end if the header should not leak it to includers (Lesson 4).\n- **Order is the contract.** Enum and names are generated in list order, so index `i` always pairs `COLORS[i]` with `color_names[i]`. That invariant is what makes `color_names[COLOR_BLUE]` safe.\n\nThe per-pass helper is a macro taking the same argument list as the entry macro - two arguments here (`name`, `label`). Mismatched argument counts are the most common first-pass compile error.\n"
    },
    {
      "id": "switch",
      "kind": "read",
      "title": "Generating switch cases and const tables",
      "body": "\nThe same list can generate a **switch** instead of a declaration. Define the helper as a labelled case using stringification from Lesson 1:\n\n```c\n#define OP_LIST(X)        \\\n    X(OP_ADD, '+')        \\\n    X(OP_SUBTRACT, '-')   \\\n    X(OP_MULTIPLY, '*')\n\n#define AS_CASE(name, sym) case name: return #name;\n\nstatic const char *describe(int op) {\n    switch (op) {\n        OP_LIST(AS_CASE)\n    default:\n        return \"unknown\";\n    }\n}\n#undef AS_CASE\n```\n\n`describe(OP_ADD)` now returns `\"OP_ADD\"` - the label is the enum name itself, stringified, so renaming an entry renames its case label automatically.\n\nKeep these generation rules in the contract comment beside the list:\n\n- **Trailing commas are your friend.** Helpers emit `name,` / `label,` including after the last entry, which C allows in enums and initialisers. Forgetting the comma joins two entries into one token and produces baffling errors.\n- **A generated table is read-only data.** `static const char *names[]` at file scope is fine; never let callers write through it, and bounds-check any index derived from outside data before using it (Lesson 3 of Module 2).\n- **One list per concept.** If two concepts share entries, generate two lists - merging them couples their ordering for no benefit.\n"
    },
    {
      "id": "guided-colors",
      "kind": "code",
      "title": "Generate the enum and names from one list",
      "prompt": "Complete the two helper macros so COLOR_LIST generates both the enum (RED, GREEN, BLUE, COLOR_COUNT) and the color_names array. main prints COLOR_COUNT and the name of COLOR_BLUE.",
      "instructions": [
        "AS_ENUM(name, label) expands each entry to just its name followed by a comma: name,",
        "AS_NAME(name, label) expands each entry to just its label followed by a comma: label,",
        "main prints 3 then blue. Do not hand-edit the COLOR_LIST itself."
      ],
      "starterCode": "#include <stdio.h>\n\n#define COLOR_LIST(X) \\\n    X(RED, \"red\") \\\n    X(GREEN, \"green\") \\\n    X(BLUE, \"blue\")\n\n/* TODO: define AS_ENUM(name, label) and AS_NAME(name, label). */\n\nenum Color {\n    /* TODO: COLOR_LIST(AS_ENUM) then COLOR_COUNT */\n    COLOR_COUNT\n};\n\nstatic const char *color_names[] = {\n    /* TODO: COLOR_LIST(AS_NAME) */\n    \"missing\"\n};\n\nint main(void) {\n    printf(\"%d\\n\", COLOR_COUNT);\n    printf(\"%s\\n\", color_names[BLUE]);\n    return 0;\n}",
      "expectedOutput": "3\nblue",
      "expectedBehaviour": "The generated enum has three colours plus COLOR_COUNT = 3, and color_names[COLOR_BLUE] is the generated label blue.",
      "hints": [
        "AS_ENUM discards the label: #define AS_ENUM(name, label) name,",
        "AS_NAME discards the name: #define AS_NAME(name, label) label,",
        "Each helper ends with a comma - trailing commas are legal here and keep entries separated."
      ],
      "solution": {
        "code": "#include <stdio.h>\n\n#define COLOR_LIST(X) \\\n    X(RED, \"red\") \\\n    X(GREEN, \"green\") \\\n    X(BLUE, \"blue\")\n\n#define AS_ENUM(name, label) name,\n#define AS_NAME(name, label) label,\n\nenum Color {\n    COLOR_LIST(AS_ENUM) COLOR_COUNT\n};\n\nstatic const char *color_names[] = {\n    COLOR_LIST(AS_NAME)\n};\n\nint main(void) {\n    printf(\"%d\\n\", COLOR_COUNT);\n    printf(\"%s\\n\", color_names[BLUE]);\n    return 0;\n}",
        "explanation": "COLOR_LIST(AS_ENUM) expands to RED, GREEN, BLUE, so COLOR_COUNT is 3. COLOR_LIST(AS_NAME) expands to the three string literals, so color_names[COLOR_BLUE] (index 2) is blue. One list generated the enum, the table and the count together."
      },
      "support": {
        "simpler": "Two helpers, one list: the enum pass keeps names, the table pass keeps labels.",
        "example": "#define AS_ENUM(name, label) name,\n#define AS_NAME(name, label) label,",
        "steps": "1. Define AS_ENUM to emit name,.\n2. Define AS_NAME to emit label,.\n3. Run: 3 then blue."
      },
      "check": {
        "exactOutput": "3\nblue",
        "sourceRequires": [
          {
            "pattern": /#define\s+AS_ENUM\(name\s*,\s*label\)\s+name\s*,/,
            "message": "The enum pass emits the name: AS_ENUM expands to name,"
          },
          {
            "pattern": /#define\s+AS_NAME\(name\s*,\s*label\)\s+label\s*,/,
            "message": "The names pass emits the label: AS_NAME expands to label,"
          },
          {
            "pattern": /COLOR_LIST\(AS_ENUM\)/,
            "message": "Generate the enum from the list."
          },
          {
            "pattern": /COLOR_LIST\(AS_NAME\)/,
            "message": "Generate the names from the same list."
          }
        ],
        "sourceForbids": [],
        "failure": "Enum and names must both be generated from COLOR_LIST; the output is 3 then blue."
      },
      "explanation": "A single list is the whole design: enum values, labels and count all derive from COLOR_LIST, so they cannot disagree."
    },
    {
      "id": "independent-switch",
      "kind": "code",
      "title": "Generate switch cases with AS_CASE",
      "prompt": "OP_LIST and the op enum are given. Define AS_CASE(name, sym) as a case label that returns the stringified name, and write the switch in describe using OP_LIST(AS_CASE). main prints describe(OP_ADD) and describe(OP_MULTIPLY).",
      "instructions": [
        "AS_CASE(name, sym) expands to: case name: return #name;",
        "In describe, expand OP_LIST(AS_CASE) inside the switch, before the default arm.",
        "Leave the enum, OP_LIST and main unchanged."
      ],
      "starterCode": "#include <stdio.h>\n\n#define OP_LIST(X) \\\n    X(OP_ADD, '+') \\\n    X(OP_SUBTRACT, '-') \\\n    X(OP_MULTIPLY, '*')\n\n#define AS_ENUM(name, sym) name,\nenum Op { OP_LIST(AS_ENUM) OP_COUNT };\n#undef AS_ENUM\n\n/* TODO: #define AS_CASE(name, sym) case name: return #name; */\n\nstatic const char *describe(enum Op op) {\n    switch (op) {\n        /* TODO: OP_LIST(AS_CASE) goes here. */\n    default:\n        return \"unknown\";\n    }\n}\n\nint main(void) {\n    printf(\"%s\\n\", describe(OP_ADD));\n    printf(\"%s\\n\", describe(OP_MULTIPLY));\n    return 0;\n}",
      "expectedOutput": "OP_ADD\nOP_MULTIPLY",
      "expectedBehaviour": "The generated cases return the stringified enum names: OP_ADD for OP_ADD and OP_MULTIPLY for OP_MULTIPLY.",
      "hints": [
        "The case helper is one line: case name: return #name;",
        "Stringification #name turns the enum identifier itself into the label text.",
        "The default arm already handles OP_COUNT and any other value."
      ],
      "solution": {
        "code": "#include <stdio.h>\n\n#define OP_LIST(X) \\\n    X(OP_ADD, '+') \\\n    X(OP_SUBTRACT, '-') \\\n    X(OP_MULTIPLY, '*')\n\n#define AS_ENUM(name, sym) name,\nenum Op { OP_LIST(AS_ENUM) OP_COUNT };\n#undef AS_ENUM\n\n#define AS_CASE(name, sym) case name: return #name;\n\nstatic const char *describe(enum Op op) {\n    switch (op) {\n        OP_LIST(AS_CASE)\n    default:\n        return \"unknown\";\n    }\n}\n\nint main(void) {\n    printf(\"%s\\n\", describe(OP_ADD));\n    printf(\"%s\\n\", describe(OP_MULTIPLY));\n    return 0;\n}",
        "explanation": "OP_LIST(AS_CASE) expands inside the switch to three case arms, each returning the stringified name: OP_ADD, OP_SUBTRACT, OP_MULTIPLY. describe therefore prints OP_ADD then OP_MULTIPLY, and any value outside the list - OP_COUNT included - falls to the default unknown arm."
      },
      "support": {
        "simpler": "Generate the cases, do not type them: one helper line becomes three arms.",
        "example": "#define AS_CASE(name, sym) case name: return #name;",
        "steps": "1. Define AS_CASE as case + return #name.\n2. Expand OP_LIST(AS_CASE) in the switch.\n3. Run: OP_ADD then OP_MULTIPLY."
      },
      "check": {
        "exactOutput": "OP_ADD\nOP_MULTIPLY",
        "sourceRequires": [
          {
            "pattern": /#define\s+AS_CASE\(name\s*,\s*sym\)\s+case\s+name\s*:\s*return\s+#name\s*;/,
            "message": "The case helper returns the stringified name."
          },
          {
            "pattern": /OP_LIST\(AS_CASE\)/,
            "message": "Generate the switch arms from OP_LIST."
          }
        ],
        "sourceForbids": [],
        "failure": "The switch arms must be generated by OP_LIST(AS_CASE); the output is OP_ADD then OP_MULTIPLY."
      },
      "explanation": "Stringification plus X-expansion: the case labels are the enum names themselves, generated from the one list that also made the enum."
    },
    {
      "id": "debug-drift",
      "kind": "debug",
      "title": "RED printed as green: the names drifted",
      "prompt": "The enum is generated from COLOR_LIST, but the names array was typed by hand - and RED now prints as green. Replace the hand-written names array with one generated from COLOR_LIST using an AS_NAME helper, keeping the enum pass unchanged.",
      "instructions": [
        "The hand-written array is { green, red, blue } - the first two entries are swapped relative to the enum order RED, GREEN, BLUE.",
        "Hand-synced parallel tables always drift; derive the names from the same list instead.",
        "Define AS_NAME(name, label) label, and generate color_names with COLOR_LIST(AS_NAME), deleting the hand-written array."
      ],
      "starterCode": "#include <stdio.h>\n\n#define COLOR_LIST(X) \\\n    X(RED, \"red\") \\\n    X(GREEN, \"green\") \\\n    X(BLUE, \"blue\")\n\n#define AS_ENUM(name, label) name,\nenum Color { COLOR_LIST(AS_ENUM) COLOR_COUNT };\n#undef AS_ENUM\n\n/* Hand-written names - BUG: first two entries are swapped. */\nstatic const char *color_names[] = { \"green\", \"red\", \"blue\" };\n\nint main(void) {\n    printf(\"%s\\n\", color_names[RED]);\n    printf(\"%d\\n\", COLOR_COUNT);\n    return 0;\n}",
      "expectedOutput": "red\n3",
      "expectedBehaviour": "With names generated from COLOR_LIST, color_names[COLOR_RED] is red and COLOR_COUNT is 3.",
      "hints": [
        "color_names[RED] reads index 0, which the hand-written array filled with green.",
        "Generate the table: COLOR_LIST(AS_NAME) with #define AS_NAME(name, label) label,",
        "Delete the hand-written array entirely - keeping both copies keeps the bug's opportunity."
      ],
      "solution": {
        "code": "#include <stdio.h>\n\n#define COLOR_LIST(X) \\\n    X(RED, \"red\") \\\n    X(GREEN, \"green\") \\\n    X(BLUE, \"blue\")\n\n#define AS_ENUM(name, label) name,\nenum Color { COLOR_LIST(AS_ENUM) COLOR_COUNT };\n#undef AS_ENUM\n\n#define AS_NAME(name, label) label,\nstatic const char *color_names[] = { COLOR_LIST(AS_NAME) };\n#undef AS_NAME\n\nint main(void) {\n    printf(\"%s\\n\", color_names[RED]);\n    printf(\"%d\\n\", COLOR_COUNT);\n    return 0;\n}",
        "explanation": "The hand-written array put green at index 0 (RED) and red at index 1 (GREEN) - correct strings, wrong slots, because nothing tied the array to the enum order. Generating names with COLOR_LIST(AS_NAME) makes index and entry the same fact: color_names[COLOR_RED] is red, and COLOR_COUNT stays 3."
      },
      "support": {
        "simpler": "Two hand-kept lists will drift; one generated list cannot disagree with itself.",
        "example": "#define AS_NAME(name, label) label,\nstatic const char *color_names[] = { COLOR_LIST(AS_NAME) };",
        "steps": "1. Define AS_NAME to emit label,.\n2. Replace the hand-written array with the generated one.\n3. Run: red then 3."
      },
      "check": {
        "exactOutput": "red\n3",
        "sourceRequires": [
          {
            "pattern": /COLOR_LIST\(AS_NAME\)/,
            "message": "Generate the names from COLOR_LIST, do not hand-write them."
          },
          {
            "pattern": /#define\s+AS_NAME\(name\s*,\s*label\)\s+label\s*,/,
            "message": "AS_NAME emits the label: label,"
          }
        ],
        "sourceForbids": [
          {
            "pattern": /"green"\s*,\s*"red"/,
            "message": "The swapped hand-written pair is the bug - delete the hand-written array."
          }
        ],
        "failure": "Names must be generated from COLOR_LIST so RED maps to red; the output is red then 3."
      },
      "explanation": "Parallel hand-written tables are a drift bug waiting for an editor. X-macro generation makes the enum and its names one fact."
    },
    {
      "id": "recap",
      "kind": "summary",
      "title": "Common mistakes and lesson summary",
      "body": "\n**Common mistakes**\n\n- Hand-writing a names array beside a generated enum - indices drift (RED printed green).\n- Forgetting `#undef` between expansion passes, so the second pass reuses the first helper's meaning.\n- Missing the trailing comma in a helper (`name` instead of `name,`), gluing two entries into one token.\n- Forgetting the line-continuation `\\` in a multi-line list macro, ending the definition early.\n\n**Summary**\n\n- `COLOR_LIST(X)` is the single source: enum pass `AS_ENUM`, names pass `AS_NAME`, count `COLOR_COUNT`.\n- `#undef` the helper between passes; the list macro itself stays put.\n- `AS_CASE(name, sym) case name: return #name;` generates switch arms whose labels are the enum names.\n"
    },
    {
      "id": "review",
      "kind": "choice",
      "title": "Lesson review",
      "prompt": "You generated the enum with COLOR_LIST(AS_ENUM). What must happen before reusing a helper name for the names pass?",
      "options": [
        {
          "value": "undef",
          "label": "#undef the helper first, then define it with the new meaning",
          "feedback": "Correct - redefining a macro without undefining it is an error/warning and the old meaning can survive into the second pass."
        },
        {
          "value": "rename-list",
          "label": "Redefine COLOR_LIST itself with the entries swapped",
          "feedback": "The list is the shared source and must not change between passes - only the per-pass helper's meaning changes."
        },
        {
          "value": "nothing",
          "label": "Nothing - C allows a macro to have two definitions",
          "feedback": "A second #define of the same name without #undef is a redefinition; compilers warn and behaviour is not portable."
        },
        {
          "value": "endif",
          "label": "Wrap the passes in #ifdef/#endif and skip the second pass",
          "feedback": "Guards stop re-inclusion of a whole header; they do not switch a helper macro's meaning between expansions."
        }
      ],
      "correct": "undef",
      "explanation": "#undef ENTRY ends the old meaning; the next #define ENTRY gives the same helper name its new per-pass meaning, while COLOR_LIST itself is untouched."
    }
  ],
  "commonMistakes": [
    {
      "mistake": "Hand-written names array beside a generated enum.",
      "fix": "Generate names with COLOR_LIST(AS_NAME) from the same list."
    },
    {
      "mistake": "Redefining a helper macro without #undef between passes.",
      "fix": "#undef the helper, then #define it with the new meaning."
    },
    {
      "mistake": "Missing trailing comma in a helper macro.",
      "fix": "Emit name, / label, - trailing commas are legal in enums and initialisers."
    },
    {
      "mistake": "Missing backslash continuation in a multi-line list macro.",
      "fix": "End every line but the last of the macro body with a backslash."
    }
  ],
  "summary": [
    "One X-macro list generates the enum, the name table, the count and the switch cases.",
    "#undef between passes; the list macro remains the single source of truth in list order.",
    "Helpers emit trailing commas, and #name makes case labels follow enum renames automatically."
  ]
};
