// C Basic - Module 1, Lesson 7: Module 1 Assessment
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  "sortOrder": 7,
  "title": "Module 1 Assessment",
  "minutes": 30,
  "objectives": [
    "Write a complete program with a function, a loop and a decision.",
    "Predict integer division and remainder results.",
    "Combine accumulator and boundary habits under time pressure.",
    "Diagnose a mixed-signals program from its output."
  ],
  "prerequisites": [
    "C Basic Module 1 Lessons 1-6: programs, types, operators, decisions, loops and functions."
  ],
  "steps": [
    {
      "id": "brief",
      "kind": "read",
      "title": "What this assessment covers",
      "body": "\nModule 1 built the C foundation in six layers: the compilation pipeline, variables and types, operators, decisions, loops, and functions. This assessment combines them the way real programs do - one program, several ideas.\n\nThree habits the graders look for:\n\n- **Declare and initialise together** - no uninitialised reads.\n- **Boundaries on purpose** - `<` vs `<=` is a decision, not an accident.\n- **Functions compute; main prints** - the return value carries the answer.\n\nWork through the steps without the lessons open; the hints are the safety net.\n"
    },
    {
      "id": "warmup",
      "kind": "read",
      "title": "Warm-up: predict before running",
      "body": "\nBefore writing anything, predict each output:\n\n```c\nprintf(\"%d\n\", 9 / 2);        /* 4  - integer division truncates */\nprintf(\"%d\n\", 9 % 2);        /* 1  - remainder */\nprintf(\"%d\n\", 7 >= 7);       /* 1  - inclusive boundary is true */\n```\n\nIf any of those surprised you, that is the exact lesson to revisit after the assessment. The exercises below use all three: division and remainder in one function, inclusive boundaries in a loop, and a decision to classify the result.\n"
    },
    {
      "id": "setup",
      "kind": "read",
      "title": "How to work through the exercises",
      "body": "\nEach code step stands alone. For the first one, write the function first, verify it with one call, then build the loop around it - the same outside-in order you have practised since lesson 6.\n\nThe debug step shows wrong output, not an error. Read the output as data: count the lines, check the values, and ask which habit produced the difference.\n"
    },
    {
      "id": "guided-sumeven",
      "kind": "code",
      "title": "Sum the even numbers",
      "prompt": "Write sum_evens(n) that returns the sum of even numbers from 1 to n inclusive, then print sum_evens(10). The program prints 30.",
      "instructions": [
        "Loop i from 1 to n inclusive.",
        "Add i to the total only when i % 2 == 0.",
        "Return the total; main prints it."
      ],
      "starterCode": "#include <stdio.h>\n\n/* 1) Define sum_evens: int parameter, int result. */\n\nint main(void) {\n    /* 2) Print sum_evens(10). */\n    return 0;\n}",
      "expectedOutput": "30",
      "expectedBehaviour": "2+4+6+8+10 = 30; the function computes it, main prints it.",
      "hints": [
        "int sum_evens(int n) { int total = 0; for (int i = 1; i <= n; i++) ... }",
        "Inside the loop: if (i % 2 == 0) { total += i; }",
        "Return total after the loop."
      ],
      "solution": {
        "code": "#include <stdio.h>\n\nint sum_evens(int n) {\n    int total = 0;\n    for (int i = 1; i <= n; i++) {\n        if (i % 2 == 0) {\n            total += i;\n        }\n    }\n    return total;\n}\n\nint main(void) {\n    printf(\"%d\\n\", sum_evens(10));\n    return 0;\n}",
        "explanation": "A loop with an inclusive boundary, an accumulator, and a decision inside - three module-1 ideas in six lines."
      },
      "support": {
        "simpler": "Accumulate before / inside / after; test with %.",
        "example": "int total = 0;\nfor (int i = 1; i <= 4; i++) {\n    if (i % 2 == 0) total += i;\n}\n/* total = 6 */",
        "steps": "1. Define sum_evens with the loop.\n2. Add the even test.\n3. Print sum_evens(10).\n4. Run: 30."
      },
      "check": {
        "exactOutput": "30",
        "exampleOutput": "",
        "outputPattern": "",
        "patternMessage": "",
        "minOutputLines": 0,
        "minComments": 0,
        "minPrintCalls": 1,
        "sourceRequires": [
          {
            "pattern": /int\s+sum_evens\s*\(\s*int\s+\w+\s*\)/,
            "message": "Define sum_evens(int) returning int."
          },
          {
            "pattern": /%\s*2\s*==\s*0/,
            "message": "Test even with i % 2 == 0."
          },
          {
            "pattern": /return\s+total/,
            "message": "Return the accumulated total."
          }
        ],
        "sourceForbids": [],
        "failure": "The even numbers 2..10 must sum to 30."
      },
      "explanation": "Function + loop + decision + accumulator: the assessment's spine."
    },
    {
      "id": "independent-divmod",
      "kind": "code",
      "title": "Division with a report",
      "prompt": "Write split_items(total, groups) that returns nothing but prints two lines: the whole items per group (integer division) and the leftover. split_items(13, 4) prints 3 then 1.",
      "instructions": [
        "Signature: void split_items(int total, int groups).",
        "Print total / groups with %d, then total % groups with %d.",
        "main calls split_items(13, 4) - nothing else prints."
      ],
      "starterCode": "#include <stdio.h>\n\n/* 1) Define split_items: two ints, void result, two printed lines. */\n\nint main(void) {\n    split_items(13, 4);\n    return 0;\n}",
      "expectedOutput": "3\n1",
      "expectedBehaviour": "13 items in 4 groups: 3 whole each, 1 left over.",
      "hints": [
        "printf(\"%d\\\\n\", total / groups);",
        "printf(\"%d\\\\n\", total % groups);",
        "void return: the function's job IS the printing."
      ],
      "solution": {
        "code": "#include <stdio.h>\n\nvoid split_items(int total, int groups) {\n    printf(\"%d\\n\", total / groups);\n    printf(\"%d\\n\", total % groups);\n}\n\nint main(void) {\n    split_items(13, 4);\n    return 0;\n}",
        "explanation": "A void function is right when printing is the job. Division answers how many whole groups; remainder answers what is left."
      },
      "support": {
        "simpler": "/ gives the count, % gives the remainder.",
        "example": "printf(\"%d\\n\", 13 / 4);   /* 3 */\nprintf(\"%d\\n\", 13 % 4);   /* 1 */",
        "steps": "1. Define split_items as void.\n2. Print the quotient and the remainder.\n3. Run: 3 then 1."
      },
      "check": {
        "exactOutput": "3\n1",
        "exampleOutput": "",
        "outputPattern": "",
        "patternMessage": "",
        "minOutputLines": 2,
        "minComments": 0,
        "minPrintCalls": 2,
        "sourceRequires": [
          {
            "pattern": /void\s+split_items\s*\(\s*int\s+\w+\s*,\s*int\s+\w+\s*\)/,
            "message": "Define split_items(int, int) as void."
          },
          {
            "pattern": /total\s*\/\s*groups/,
            "message": "Print the integer quotient."
          },
          {
            "pattern": /total\s*%\s*groups/,
            "message": "Print the remainder."
          }
        ],
        "sourceForbids": [],
        "failure": "Two lines: 3 whole per group, 1 leftover."
      },
      "explanation": "void functions are the right shape when the effect is the output."
    },
    {
      "id": "debug-off-by-report",
      "kind": "debug",
      "title": "The sum that came up short",
      "prompt": "This program should print 55 (the sum 1..10), but it prints 45: the loop stops one value early. Fix the boundary.",
      "instructions": [
        "Count what the loop visits: 1 through 9, not 10.",
        "The condition i < n excludes n itself.",
        "Make the boundary inclusive."
      ],
      "starterCode": "#include <stdio.h>\n\nint sum_to(int n) {\n    int total = 0;\n    for (int i = 1; i < n; i++) {\n        total += i;\n    }\n    return total;\n}\n\nint main(void) {\n    printf(\"%d\\n\", sum_to(10));\n    return 0;\n}",
      "expectedOutput": "55",
      "expectedBehaviour": "The sum includes 10: 55.",
      "hints": [
        "i < 10 runs for 1..9 - ten never joins the sum.",
        "i <= n is the inclusive form.",
        "45 + 10 = 55."
      ],
      "solution": {
        "code": "#include <stdio.h>\n\nint sum_to(int n) {\n    int total = 0;\n    for (int i = 1; i <= n; i++) {\n        total += i;\n    }\n    return total;\n}\n\nint main(void) {\n    printf(\"%d\\n\", sum_to(10));\n    return 0;\n}",
        "explanation": "The missing 10 was exactly the boundary's difference: < excludes, <= includes."
      },
      "support": {
        "simpler": "Inclusive end -> <=.",
        "example": "for (int i = 1; i <= 5; i++) { }   /* 1..5 */",
        "steps": "1. Change i < n to i <= n.\n2. Run: 55."
      },
      "check": {
        "exactOutput": "55",
        "sourceRequires": [
          {
            "pattern": /\w+\s*<=\s*n\s*;/,
            "message": "Include n itself: use i <= n."
          }
        ],
        "sourceForbids": [
          {
            "pattern": /for\s*\(\s*int\s+\w+\s*=\s*1\s*;\s*\w+\s*<\s*n\s*;/,
            "message": "i < n excludes the last value - use <=."
          }
        ],
        "failure": "The full sum 1..10 is 55."
      },
      "explanation": "The off-by-one from lesson 5, now inside a function - same fix, same one character."
    },
    {
      "id": "recap",
      "kind": "summary",
      "title": "Common mistakes and lesson summary",
      "body": "\n**Common mistakes**\n\n- Loop boundaries under assessment pressure - the off-by-one returns the moment you stop deciding.\n- Printing inside compute functions - the split between compute and print is the module's lasting habit.\n- Forgetting the inclusive test (`>=`, `<=`) when the boundary itself qualifies.\n- Uninitialised accumulators when the loop is written first and the variable declared later.\n\n**Summary**\n\n- Combine layers deliberately: function computes, loop accumulates, decision selects, main prints.\n- Predict before running: division truncates, remainder complements, boundaries include or exclude.\n- Read wrong output as data - count lines, check values, find the habit.\n"
    },
    {
      "id": "review",
      "kind": "choice",
      "title": "Lesson review",
      "prompt": "sum_evens(10) must return 30. Which loop header collects exactly 2, 4, 6, 8, 10?",
      "options": [
        {
          "value": "inclusive",
          "label": "for (int i = 1; i <= 10; i++) with an even test inside",
          "feedback": "Correct - inclusive boundary plus the % 2 == 0 decision collects exactly the evens."
        },
        {
          "value": "exclusive",
          "label": "for (int i = 1; i < 10; i++) with an even test inside",
          "feedback": "That stops before 10 - the sum is 20, missing the last even number."
        },
        {
          "value": "step",
          "label": "for (int i = 2; i < 10; i += 2)",
          "feedback": "Close - but it stops at 8: 2+4+6+8 = 20, missing 10."
        },
        {
          "value": "zero",
          "label": "for (int i = 0; i <= 10; i += 2)",
          "feedback": "That collects 0,2,4,6,8,10 - the sum is 30, but it includes a useless 0 iteration; the even test version is the assessment's target shape."
        }
      ],
      "correct": "inclusive",
      "explanation": "Inclusive boundary (<= 10) plus the even test - the two decisions this module taught, working together."
    }
  ],
  "commonMistakes": [
    {
      "mistake": "Boundary errors under pressure",
      "fix": "Decide inclusive vs exclusive out loud before writing the loop."
    },
    {
      "mistake": "Printing inside compute functions",
      "fix": "Return the value; main displays it."
    },
    {
      "mistake": "Accumulator declared inside the loop",
      "fix": "Initialise before the loop starts."
    }
  ],
  "summary": [
    "Module 1: pipeline, types, operators, decisions, loops, functions.",
    "Compute and print stay separated.",
    "Boundaries are decisions.",
    "Wrong output is data - read it."
  ]
};
