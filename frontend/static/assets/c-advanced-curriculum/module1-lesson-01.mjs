// C Advanced - Module 1, Lesson 1: Bitwise Operations and Masks
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// the same helpers, step kinds and field names.
//
// Execution note: the code steps run only after the isolated C runner
// (services/c-runner) passes its security review and the owner approves
// exposing it. Content targets C17, compiles clean with -Wall -Wextra -pedantic.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  "sortOrder": 1,
  "title": "Bitwise Operations and Masks",
  "minutes": 25,
  "objectives": [
    "Apply &, |, ^, ~ and the shift operators to unsigned values.",
    "Test, set and clear a single bit with a mask.",
    "Explain why bitwise work belongs to unsigned types.",
    "Diagnose a bitwise/logical operator mix-up from a wrong result."
  ],
  "prerequisites": [
    "C Intermediate: functions, prototypes, pointers and dynamic memory basics."
  ],
  "steps": [
    {
      "id": "hook",
      "kind": "read",
      "title": "Talking to the machine in its own digits",
      "body": "\nEvery value in memory is bits. The bitwise operators work on those bits directly:\n\n```c\nunsigned flags = 0b00001100;   /* 12 */\n\nflags & 0b00000100             /* test:    0b00000100 - keeps only bit 2   */\nflags | 0b00000001             /* set:     0b00001101 - turns bit 0 on    */\nflags ^ 0b00001100             /* flip:    0b00000000 - XOR cancels equal */\n~flags                        /* invert:  every bit reversed             */\nflags << 2                    /* shift:   0b00110000 - move bits up       */\nflags >> 2                    /* shift:   0b00000011 - move bits down     */\n```\n\nThe trick that makes masks readable is `1u << n`: a mask with **only bit n** set. From there three idioms cover almost everything:\n\n```c\nvalue & (1u << n)    /* non-zero iff bit n is set        */\nvalue | (1u << n)    /* value with bit n set             */\nvalue & ~(1u << n)   /* value with bit n cleared          */\n```\n\nBitwise code talks to hardware registers, hash functions, permission flags and every compact bitmap - this is the lesson those all build on.\n"
    },
    {
      "id": "what",
      "kind": "read",
      "title": "The six operators on one page",
      "body": "\n```c\nunsigned a = 0b1100;   /* 12 */\nunsigned b = 0b1010;   /* 10 */\n\na & b   /* 1000 = 8   both bits must be 1              */\na | b   /* 1110 = 14  either bit may be 1               */\na ^ b   /* 0110 = 6   exactly one bit is 1              */\n~a      /* ...0011    every bit inverted                */\na << 1  /* 11000 = 24 shift left  = multiply by 2       */\na >> 1  /* 0110  = 6  shift right = divide by 2         */\n```\n\nLeft shift `<<` moves in zeros from the right. Right shift `>>` on an **unsigned** value moves in zeros from the left; on a signed negative value its behaviour is implementation-defined - one of several reasons bit work is written with `unsigned`.\n\nTwo classic building blocks with masks:\n\n```c\nunsigned pack(unsigned hi, unsigned lo) {\n    return (hi << 8) | lo;        /* two bytes into one word */\n}\n\nunsigned extract_lo(unsigned word) {\n    return word & 0xFFu;         /* keep the low byte       */\n}\n```\n\nAnd a warning that belongs in muscle memory: `&` and `|` are **bitwise**; `&&` and `||` are **logical** (they produce 0 or 1 and short-circuit). Mixing them up compiles fine and computes nonsense.\n"
    },
    {
      "id": "unsigned",
      "kind": "read",
      "title": "Why unsigned is the law for bits",
      "body": "\nBit manipulation assumes a fixed number of known-value bits. `unsigned` gives you exactly that: no sign bit to surprise you, defined right shift, and wrap-around arithmetic you can rely on:\n\n```c\nunsigned char u = 0xFFu;   /* 255               */\nu + 1                     /* wraps to 0: defined for unsigned */\n\nsigned char s = -1;       /* 0xFF as signed    */\ns >> 1                    /* implementation-defined result */\n```\n\nFor signed types, overflow is **undefined behaviour** and shifts that touch the sign bit vary by compiler. Professional bitwise code therefore reads, writes and shifts `unsigned` types - `unsigned`, `unsigned char`, `uint32_t` from `<stdint.h>` - and converts at the boundaries where the value is merely a number.\n\nMasks are written with the `u` suffix (`1u << n`, `0xFFu`) so the literal itself is unsigned and no promotion plays tricks on you.\n"
    },
    {
      "id": "guided-set-bit",
      "kind": "code",
      "title": "Set a bit with a mask",
      "prompt": "Complete set_bit so it returns value with bit n turned on, without changing any other bit. Then the program prints the results for the two calls in main.",
      "instructions": [
        "Build the mask 1u << bit.",
        "OR the mask into value.",
        "Do not use if statements - this is arithmetic, not branching."
      ],
      "starterCode": "#include <stdio.h>\n\n/* Return value with bit number `bit` set (bit 0 is the least significant). */\nunsigned set_bit(unsigned value, int bit) {\n    /* 1) Build the mask 1u << bit.\n       2) Return value with that bit turned on. */\n}\n\nint main(void) {\n    printf(\"%u\\n\", set_bit(0u, 3));   /* expect 8  */\n    printf(\"%u\\n\", set_bit(8u, 0));  /* expect 9  */\n    return 0;\n}",
      "expectedOutput": "8\n9",
      "expectedBehaviour": "set_bit(0, 3) is 8 and set_bit(8, 0) is 9; other bits are untouched.",
      "hints": [
        "The mask for bit n is 1u << n.",
        "OR sets bits: value | mask.",
        "One return statement is enough."
      ],
      "solution": {
        "code": "#include <stdio.h>\n\nunsigned set_bit(unsigned value, int bit) {\n    return value | (1u << bit);\n}\n\nint main(void) {\n    printf(\"%u\\n\", set_bit(0u, 3));\n    printf(\"%u\\n\", set_bit(8u, 0));\n    return 0;\n}",
        "explanation": "1u << 3 is 8; OR-ing it into 0 gives 8. 1u << 0 is 1; OR-ing into 8 gives 9. OR never clears bits, so the rest of value survives."
      },
      "support": {
        "simpler": "OR is a switch that can only turn bits on.",
        "example": "unsigned set_bit(unsigned v, int b) {\n    return v | (1u << b);\n}",
        "steps": "1. Write return value | (1u << bit);\n2. Run.\n3. The console shows 8 then 9."
      },
      "check": {
        "exactOutput": "8\n9",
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
            "pattern": /return\s+value\s*\|\s*\(/,
            "message": "OR the mask into value: return value | (1u << bit);"
          }
        ],
        "sourceForbids": [
          {
            "pattern": /&&|\|\|/,
            "message": "This step is bitwise, not logical: use | and &, not || and &&."
          }
        ],
        "failure": "set_bit must turn on exactly the requested bit; the output is 8 then 9."
      },
      "explanation": "Mask with 1u << n, then OR to set, AND to test, AND with the inverted mask to clear."
    },
    {
      "id": "independent-is-set",
      "kind": "code",
      "title": "Test a bit without branches",
      "prompt": "Write is_set so it returns 1 when bit number bit of value is 1, and 0 when it is not. One expression, no if.",
      "instructions": [
        "Shift the wanted bit down to position 0.",
        "AND with 1u to isolate it.",
        "Return the 0-or-1 result."
      ],
      "starterCode": "#include <stdio.h>\n\n/* Return 1 if bit number `bit` of value is set, else 0. */\nint is_set(unsigned value, int bit) {\n    /* Shift, then mask with 1u. */\n}\n\nint main(void) {\n    printf(\"%d\\n\", is_set(0x5u, 0));   /* expect 1 */\n    printf(\"%d\\n\", is_set(0x5u, 1));  /* expect 0 */\n    return 0;\n}",
      "expectedOutput": "1\n0",
      "expectedBehaviour": "is_set(0b0101, 0) is 1 and is_set(0b0101, 1) is 0.",
      "hints": [
        "value >> bit moves the wanted bit to position 0.",
        "AND with 1u throws away everything else.",
        "The result is already 0 or 1."
      ],
      "solution": {
        "code": "#include <stdio.h>\n\nint is_set(unsigned value, int bit) {\n    return (int)((value >> bit) & 1u);\n}\n\nint main(void) {\n    printf(\"%d\\n\", is_set(0x5u, 0));\n    printf(\"%d\\n\", is_set(0x5u, 1));\n    return 0;\n}",
        "explanation": "Shifting right by bit puts the requested bit at position 0; AND with 1u zeroes every other bit, leaving a clean 0 or 1."
      },
      "support": {
        "simpler": "First move the bit you care about to the bottom, then throw the rest away.",
        "example": "int is_set(unsigned v, int b) {\n    return (int)((v >> b) & 1u);\n}",
        "steps": "1. Write (value >> bit) & 1u.\n2. Return it.\n3. Run: 1 then 0."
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
            "pattern": />>\s*bit/,
            "message": "Shift the wanted bit down with >> bit."
          },
          {
            "pattern": /&\s*1u/,
            "message": "Isolate the bit with & 1u."
          }
        ],
        "sourceForbids": [
          {
            "pattern": /if\s*\(/,
            "message": "No if needed: the expression is already 0 or 1."
          }
        ],
        "failure": "is_set must answer with 1 or 0 for the requested bit; the output is 1 then 0."
      },
      "explanation": "Shift-then-mask is the canonical bit test; because AND yields 0 or 1 directly, no branch is required."
    },
    {
      "id": "debug-logical-vs-bitwise",
      "kind": "debug",
      "title": "Fix the wrong AND",
      "prompt": "clear_bit should turn bit 1 of 0b0110 off and print 4. It prints 0 instead. Find the operator that is doing the wrong job.",
      "instructions": [
        "Compare the two AND operators: & and &&.",
        "Decide which one works on bits.",
        "Change one character."
      ],
      "starterCode": "#include <stdio.h>\n\nunsigned clear_bit(unsigned value, int bit) {\n    return value && ~(1u << bit);\n}\n\nint main(void) {\n    printf(\"%u\\n\", clear_bit(0x6u, 1));\n    return 0;\n}",
      "expectedOutput": "4",
      "expectedBehaviour": "clear_bit(0b0110, 1) returns 0b0100 = 4.",
      "hints": [
        "value && mask produces 1 when both operands are non-zero - not the bits you wanted.",
        "0b0110 is 6, a non-zero number; ~(1u << 1) is also non-zero; the logical AND answers 1... or 0. Either way it is not 6 minus a bit.",
        "Bitwise AND is a single &."
      ],
      "solution": {
        "code": "#include <stdio.h>\n\nunsigned clear_bit(unsigned value, int bit) {\n    return value & ~(1u << bit);\n}\n\nint main(void) {\n    printf(\"%u\\n\", clear_bit(0x6u, 1));\n    return 0;\n}",
        "explanation": "~(1u << 1) is a mask of all ones except bit 1; AND-ing it with 0b0110 clears exactly that bit, leaving 0b0100 = 4."
      },
      "support": {
        "simpler": "&& asks are both of these non-zero? & computes bit by bit.",
        "example": "unsigned clear_bit(unsigned v, int b) {\n    return v & ~(1u << b);\n}",
        "steps": "1. Find value && ~(1u << bit).\n2. Replace && with &.\n3. Run: the console shows 4."
      },
      "check": {
        "exactOutput": "4",
        "sourceRequires": [
          {
            "pattern": /&\s*~\s*\(\s*1u\s*<<\s*bit\s*\)/,
            "message": "Clear the bit with value & ~(1u << bit)."
          }
        ],
        "sourceForbids": [
          {
            "pattern": /&&/,
            "message": "Logical AND (&&) works on truth values; bitwise AND (&) works on bits."
          }
        ],
        "failure": "The output should be exactly 4: 0b0110 with bit 1 cleared."
      },
      "explanation": "A bitwise program that silently compiles with logical operators is the classic bit-work bug; the wrong result, not an error, is what you see."
    },
    {
      "id": "recap",
      "kind": "summary",
      "title": "Common mistakes and lesson summary",
      "body": "\n**Common mistakes**\n\n- Using `&&`/'||' where `&`/`|` belong - the program compiles and computes nonsense.\n- Shifting into the sign bit of a signed value or shifting by a negative amount - both are undefined.\n- Dropping the `u` suffix so masks promote to signed types.\n- Testing bits with `if (value & mask == mask)` - comparison binds tighter than `&`; write `if ((value & mask) == mask)`.\n\n**Summary**\n\n- `&` AND, `|` OR, `^` XOR, `~` NOT, `<<` and `>>` shifts.\n- The mask `(1u << n)` plus set with `|`, test with `&`, clear with `& ~(1u << n)`.\n- Bit work is unsigned work: defined shifts, defined wrap-around, no sign surprises.\n- Parenthesise bit expressions; their precedence is lower than comparison.\n"
    },
    {
      "id": "review",
      "kind": "choice",
      "title": "Lesson review",
      "prompt": "Which expression clears bit 3 of value without touching any other bit?",
      "options": [
        {
          "value": "clear",
          "label": "value & ~(1u << 3)",
          "feedback": "Correct - the inverted mask has zeros only at bit 3, so AND clears exactly that bit."
        },
        {
          "value": "or",
          "label": "value | (1u << 3)",
          "feedback": "OR can only set bits; this turns bit 3 on."
        },
        {
          "value": "xor",
          "label": "value ^ (1u << 3)",
          "feedback": "XOR flips bit 3 - clearing it only if it was set; not the same operation."
        },
        {
          "value": "shift",
          "label": "value >> 3",
          "feedback": "That discards the low three bits and scales the value down by 8."
        }
      ],
      "correct": "clear",
      "explanation": "AND with an inverted single-bit mask clears one bit and leaves every other bit untouched."
    }
  ],
  "commonMistakes": [
    {
      "mistake": "Logical operators used on bits",
      "fix": "Use & | ^ ~ for bits; reserve && || for conditions."
    },
    {
      "mistake": "Signed shift or overflow while masking",
      "fix": "Use unsigned operands and the 1u / 0xFFu suffixes."
    },
    {
      "mistake": "Unparenthesised bit tests inside comparisons",
      "fix": "Write (value & mask) == mask, never value & mask == mask."
    }
  ],
  "summary": [
    "Bitwise operators work directly on the bits of a value.",
    "1u << n builds a single-bit mask; set with |, test with &, clear with & ~.",
    "Bit manipulation is unsigned manipulation.",
    "Parentheses first: bit operators bind loosely."
  ]
};
