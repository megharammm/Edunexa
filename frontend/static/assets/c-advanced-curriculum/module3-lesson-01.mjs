import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  "sortOrder": 1,
  "title": "Advanced Macros",
  "minutes": 35,
  "objectives": [
    "Write multi-argument function-like macros with every parameter and the whole body parenthesised.",
    "Explain why an unparenthesised macro is expanded textually and can change operator precedence at the call site.",
    "Use stringification (#) to turn a macro argument into a string literal and token pasting (##) to build identifiers.",
    "Diagnose a precedence bug where DOUBLE(3) * 2 prints 9 instead of 12 because the macro body lacked parentheses."
  ],
  "prerequisites": [
    "C Advanced Module 2: function pointers and callbacks - macros are the textual alternative this module contrasts with them.",
    "C Intermediate: #define basics, #include and conditional compilation at a first level."
  ],
  "steps": [
    {
      "id": "parentheses",
      "kind": "read",
      "title": "A macro is text substitution, not a function call",
      "body": "\nA function-like macro is expanded by the preprocessor **before** the compiler sees it. Arguments are substituted as raw token sequences, then the result is parsed in the caller's context:\n\n```c\n#define SQUARE(x) ((x) * (x))\n\nSQUARE(7)        /* expands to ((7) * (7))       -> 49 */\nSQUARE(3 + 2)    /* expands to ((3 + 2) * (3 + 2)) -> 25 */\n```\n\nThree parenthesations are the discipline, every time:\n\n- **Around each parameter use:** `(x)` - so `3 + 2` stays one operand instead of splitting across the operator.\n- **Around the whole body where it is an expression:** `((x) * (x))` - so `SQUARE(3) * 2` means `(3 * 3) * 2`, not `3 * 3 * 2` regrouped by an outside operator.\n- **Around the parameter in a stringifying/pasting macro, only where the operator needs it** - the # and ## operators below have their own rules.\n\nBecause expansion is textual, a macro argument with side effects is evaluated once **per use**: `SQUARE(i++)` increments `i` twice. Prefer a real function when arguments have side effects or types matter; use macros where the preprocessor itself is the point - generated names and strings, as the next reads show.\n"
    },
    {
      "id": "stringify",
      "kind": "read",
      "title": "Stringification: # turns tokens into text",
      "body": "\nThe `#` operator (**stringification**) converts a macro argument into a string literal, preserving the spelling:\n\n```c\n#define PRINT_VALUE(x) printf(\"%s = %d\\n\", #x, (x))\n\nPRINT_VALUE(score);   /* prints: score = 42 */\nPRINT_VALUE(a + b);   /* prints: a + b = 5  */\n```\n\nThe argument is **not** expanded before stringification, so `#x` is the tokens the caller wrote. That is what makes trace and logging macros possible: the label can never drift out of sync with the expression actually printed.\n\nRules that bite beginners:\n\n- `#` only works inside a function-like macro definition, directly before a parameter name.\n- Whitespace runs in the argument collapse to single spaces in the string, and string/character literals are escaped - `PRINT_VALUE(\"hi\")` prints `\"hi\"` with quotes, not by emitting a nested string.\n- The stringified argument is still substituted normally elsewhere: `(x)` in the body above evaluates the real expression, so it is used twice overall. Never pass a side-effecting argument to a stringifying macro.\n\nStringification pairs with token pasting, where instead of text you build a brand-new identifier.\n"
    },
    {
      "id": "paste",
      "kind": "read",
      "title": "Token pasting: ## builds new names",
      "body": "\n`##` (**token pasting**) glues two tokens into one during expansion:\n\n```c\n#define CAT(a, b) a##b\n#define DEFINE_COUNTER(name, start) int CAT(counter_, name) = (start);\n\nDEFINE_COUNTER(alpha, 40);\nDEFINE_COUNTER(beta, 2);\n/* now counter_alpha == 40 and counter_beta == 2 exist */\n```\n\n`##` is how one macro **generates** declarations: counter variables here, getters, table entries and test cases in larger codebases. The pasted result must be a valid token; `CAT(co++, unter)` produces nonsense the compiler then rejects.\n\nTwo limits to keep in the contract comment next to every such macro:\n\n- **Paste then expand needs one extra level.** An argument that should itself expand before pasting is first substituted into an intermediate macro, then pasted by the outer one. If your generated name comes out unexpanded, add that indirection macro rather than fighting the preprocessor.\n- **Generated names are a public API.** Callers must know the exact identifiers a macro creates (`counter_alpha`), or the next file cannot use them. Document the naming pattern where the macro is defined; Module 3 Lesson 4 returns to where such macros belong in headers.\n"
    },
    {
      "id": "guided-square",
      "kind": "code",
      "title": "Parenthesise SQUARE completely",
      "prompt": "Complete the SQUARE macro so SQUARE(7) prints 49 - and SQUARE(3 + 2) would still mean (3 + 2) squared. main prints SQUARE(7) on the first line only.",
      "instructions": [
        "Wrap every use of x in parentheses: (x).",
        "Wrap the whole multiplication in parentheses: ((x) * (x)).",
        "Leave main unchanged."
      ],
      "starterCode": "#include <stdio.h>\n\n#define SQUARE(x) x * x\n\nint main(void) {\n    printf(\"%d\\n\", SQUARE(7));\n    return 0;\n}",
      "expectedOutput": "49",
      "expectedBehaviour": "SQUARE(7) expands to ((7) * (7)) and prints 49.",
      "hints": [
        "Each x must be parenthesised so a compound argument stays a single operand.",
        "The whole ((x) * (x)) must be parenthesised so an outside operator cannot steal an operand.",
        "Copy the shape: #define SQUARE(x) ((x) * (x))"
      ],
      "solution": {
        "code": "#include <stdio.h>\n\n#define SQUARE(x) ((x) * (x))\n\nint main(void) {\n    printf(\"%d\\n\", SQUARE(7));\n    return 0;\n}",
        "explanation": "((7) * (7)) is 49, and the parentheses also make SQUARE(3 + 2) expand to ((3 + 2) * (3 + 2)) = 25 instead of 3 + 2 * 3 + 2 = 11. Both the parameter parentheses and the body parentheses are load-bearing."
      },
      "support": {
        "simpler": "A macro body is pasted into the call site, so it must arrive already grouped correctly.",
        "example": "#define SQUARE(x) ((x) * (x))",
        "steps": "1. Parenthesise each x.\n2. Parenthesise the product.\n3. Run: 49."
      },
      "check": {
        "exactOutput": "49",
        "sourceRequires": [
          {
            "pattern": /#define\s+SQUARE\(x\)\s*\(\s*\(\s*x\s*\)\s*\*\s*\(\s*x\s*\)\s*\)/,
            "message": "Parenthesise each parameter and the whole body: ((x) * (x))."
          }
        ],
        "sourceForbids": [
          {
            "pattern": /#define\s+SQUARE\(x\)\s+x\s*\*\s*x/,
            "message": "An unparenthesised body breaks on compound arguments and outside operators."
          }
        ],
        "failure": "SQUARE must expand as ((x) * (x)); the output is 49."
      },
      "explanation": "Full parenthesation is what makes a macro behave almost like a function: the expansion keeps the grouping the caller intended."
    },
    {
      "id": "independent-paste",
      "kind": "code",
      "title": "Generate counter variables with ##",
      "prompt": "Complete CAT and DEFINE_COUNTER so DEFINE_COUNTER(alpha, 40) creates int counter_alpha = 40 and DEFINE_COUNTER(beta, 2) creates int counter_beta = 2. main prints their sum and difference.",
      "instructions": [
        "CAT(a, b) pastes its two arguments: a##b.",
        "DEFINE_COUNTER(name, start) uses CAT(counter_, name) as the variable name and (start) as the initial value.",
        "Delete the dummy line in the starter and leave main unchanged - it uses the generated names counter_alpha and counter_beta."
      ],
      "starterCode": "#include <stdio.h>\n\n/* TODO: #define CAT(a, b) ... */\n#define CAT(a, b)\n\nint CAT(counter_, dummy) = 0;\n\n/* TODO: define DEFINE_COUNTER(name, start) using CAT. */\n\nDEFINE_COUNTER(alpha, 40);\nDEFINE_COUNTER(beta, 2);\n\nint main(void) {\n    printf(\"%d\\n\", counter_alpha + counter_beta);\n    printf(\"%d\\n\", counter_alpha - counter_beta);\n    return 0;\n}",
      "expectedOutput": "42\n38",
      "expectedBehaviour": "Token pasting creates counter_alpha = 40 and counter_beta = 2, so the sum is 42 and the difference is 38.",
      "hints": [
        "CAT(counter_, alpha) must become the single token counter_alpha: a##b.",
        "DEFINE_COUNTER(name, start) expands to int CAT(counter_, name) = (start) - each invocation supplies the semicolon.",
        "The dummy line in the starter only shows the paste shape - delete it and write the real macros."
      ],
      "solution": {
        "code": "#include <stdio.h>\n\n#define CAT(a, b) a##b\n\n#define DEFINE_COUNTER(name, start) int CAT(counter_, name) = (start)\n\nDEFINE_COUNTER(alpha, 40);\nDEFINE_COUNTER(beta, 2);\n\nint main(void) {\n    printf(\"%d\\n\", counter_alpha + counter_beta);\n    printf(\"%d\\n\", counter_alpha - counter_beta);\n    return 0;\n}",
        "explanation": "CAT(counter_, alpha) pastes to the identifier counter_alpha, CAT(counter_, beta) to counter_beta. DEFINE_COUNTER therefore declares two int variables initialised to 40 and 2, and main prints 42 then 38 using names the macros generated."
      },
      "support": {
        "simpler": "## is spelling-level glue: counter_ plus alpha becomes one new name.",
        "example": "#define CAT(a, b) a##b\n#define MAKE(name) int CAT(value_, name) = 0;",
        "steps": "1. Define CAT as a##b.\n2. Define DEFINE_COUNTER with CAT(counter_, name).\n3. Run: 42 then 38."
      },
      "check": {
        "exactOutput": "42\n38",
        "sourceRequires": [
          {
            "pattern": /#define\s+CAT\(a\s*,\s*b\)\s+a##b/,
            "message": "CAT must paste its arguments: a##b."
          },
          {
            "pattern": /DEFINE_COUNTER\(name\s*,\s*start\)[^\n]*CAT\(counter_\s*,\s*name\)/,
            "message": "DEFINE_COUNTER must build the name with CAT(counter_, name)."
          }
        ],
        "sourceForbids": [],
        "failure": "The macros must generate counter_alpha = 40 and counter_beta = 2; the output is 42 then 38."
      },
      "explanation": "Token pasting turns one macro definition into many declarations - the first step toward the generated tables of the next lesson."
    },
    {
      "id": "debug-precedence",
      "kind": "debug",
      "title": "DOUBLE(3) * 2 printed 9, not 12",
      "prompt": "This program prints 9 but is meant to print 12: twice 3, then times 2. The DOUBLE macro is missing parentheses. Fix only the #define line.",
      "instructions": [
        "Expand DOUBLE(3) * 2 by hand with the current body x + x.",
        "The caller wrote times 2, but expansion gives 3 + 3 * 2 - multiplication binds tighter and steals the second 3.",
        "Parenthesise the parameter and the whole body: ((x) + (x))."
      ],
      "starterCode": "#include <stdio.h>\n\n#define DOUBLE(x) x + x\n\nint main(void) {\n    printf(\"%d\\n\", DOUBLE(3) * 2);\n    return 0;\n}",
      "expectedOutput": "12",
      "expectedBehaviour": "With full parenthesation DOUBLE(3) * 2 expands to ((3) + (3)) * 2 = 12.",
      "hints": [
        "x + x pasted before * 2 becomes 3 + 3 * 2 = 9, not (3 + 3) * 2.",
        "The body must arrive grouped: ((x) + (x)).",
        "Do not change main - the call site is correct usage of a properly written macro."
      ],
      "solution": {
        "code": "#include <stdio.h>\n\n#define DOUBLE(x) ((x) + (x))\n\nint main(void) {\n    printf(\"%d\\n\", DOUBLE(3) * 2);\n    return 0;\n}",
        "explanation": "Unparenthesised, DOUBLE(3) * 2 expands to 3 + 3 * 2 = 9 because * binds tighter than +. Wrapping the body as ((x) + (x)) gives ((3) + (3)) * 2 = 12, and wrapping each x also protects compound arguments like DOUBLE(1 + 2)."
      },
      "support": {
        "simpler": "The macro body replaces the call textually, so outside operators see the inside tokens directly.",
        "example": "#define DOUBLE(x) x + x        /* 3 + 3 * 2 = 9  */\n#define DOUBLE(x) ((x) + (x))  /* ((3)+(3)) * 2 = 12 */",
        "steps": "1. Expand the buggy line on paper.\n2. Rewrite the macro as ((x) + (x)).\n3. Run: 12."
      },
      "check": {
        "exactOutput": "12",
        "sourceRequires": [
          {
            "pattern": /#define\s+DOUBLE\(x\)\s*\(\s*\(\s*x\s*\)\s*\+\s*\(\s*x\s*\)\s*\)/,
            "message": "Parenthesise parameters and body: ((x) + (x))."
          }
        ],
        "sourceForbids": [
          {
            "pattern": /#define\s+DOUBLE\(x\)\s+x\s*\+\s*x/,
            "message": "x + x lets an outside operator regroup the expansion."
          }
        ],
        "failure": "DOUBLE must expand as ((x) + (x)); the output is 12."
      },
      "explanation": "Precedence is not suspended inside a macro expansion. Parentheses are the entire fix - and the entire discipline."
    },
    {
      "id": "recap",
      "kind": "summary",
      "title": "Common mistakes and lesson summary",
      "body": "\n**Common mistakes**\n\n- Writing `x * x` or `x + x` without parentheses - an outside operator or compound argument regroups the expansion (9 instead of 12).\n- Passing a side-effecting argument like `i++` to a macro that uses its parameter twice; the increment happens twice.\n- Expecting `#x` to expand its argument first - stringification freezes the spelling the caller wrote.\n- Generating names with `##` and never documenting the pattern, so other files cannot discover `counter_alpha` exists.\n\n**Summary**\n\n- `#define SQUARE(x) ((x) * (x))` - parenthesise each parameter use and the whole body.\n- `#define PRINT_VALUE(x) printf(\"%s = %d\\n\", #x, (x))` - `#` stringifies the argument spelling.\n- `#define CAT(a, b) a##b` - `##` pastes tokens into generated identifiers like `counter_alpha`.\n"
    },
    {
      "id": "review",
      "kind": "choice",
      "title": "Lesson review",
      "prompt": "With #define DOUBLE(x) x + x (no parentheses), what does DOUBLE(3) * 2 evaluate to, and why?",
      "options": [
        {
          "value": "nine",
          "label": "9 - it expands to 3 + 3 * 2, and * binds tighter than +",
          "feedback": "Correct - textual expansion puts 3 + 3 before the caller's * 2, so multiplication grabs only the second 3."
        },
        {
          "value": "twelve",
          "label": "12 - the macro computes 3 + 3 first, then the caller multiplies",
          "feedback": "That would need ((x) + (x)); without body parentheses there is nothing grouping the sum before * applies."
        },
        {
          "value": "six",
          "label": "6 - DOUBLE ignores the trailing * 2",
          "feedback": "The expansion is tokens, not a call; the * 2 remains and applies to the nearest operand."
        },
        {
          "value": "error",
          "label": "It fails to compile",
          "feedback": "3 + 3 * 2 is perfectly valid C - the bug is silent and produces a plausible wrong answer, which is worse."
        }
      ],
      "correct": "nine",
      "explanation": "Expansion is textual: DOUBLE(3) * 2 becomes 3 + 3 * 2 = 9. ((x) + (x)) forces the sum to group first, giving 12."
    }
  ],
  "commonMistakes": [
    {
      "mistake": "Unparenthesised macro body: #define DOUBLE(x) x + x",
      "fix": "#define DOUBLE(x) ((x) + (x)) - parenthesise parameters and body."
    },
    {
      "mistake": "Side-effecting argument used twice by the macro body.",
      "fix": "Pass a plain variable, or use a real function instead of a macro."
    },
    {
      "mistake": "Expecting #x to expand the argument before stringifying.",
      "fix": "# freezes the caller's spelling; that is the feature trace macros rely on."
    },
    {
      "mistake": "Undocumented generated names from ##.",
      "fix": "Document the naming pattern beside the macro definition."
    }
  ],
  "summary": [
    "Function-like macros expand textually: ((x) * (x)) parenthesation preserves caller grouping.",
    "Stringification (#x) turns the argument spelling into a label that cannot drift from the expression.",
    "Token pasting (a##b) generates identifiers such as counter_alpha from one definition."
  ]
};
