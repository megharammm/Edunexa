# C Basic - Curriculum Outline

Course: **C Programming - Basic** (new course; no prerequisites)
Prerequisite: none (first programming course)
Final project: **Student Gradebook Console Program**

This course reuses the Python Basics V2 content pipeline exactly: each lesson is a
guided content module (`.mjs`, source of truth) plus a V2 `LessonSpec` scene sequence
(`Explain / Quiz / Code / Appendix`). No new UI, components or interaction types are
introduced.

**Execution note:** C code activities are authored with the same `code`/`debug` step
shapes (starter code, expected output, checks) as the Python courses. They only become
runnable after the isolated C runner (services/c-runner) passes its security review and
the owner explicitly approves exposing it. Until then the lessons render and teach, but
the editor's Run button for C stays gated.

---

## Module 1 - First Steps in C
1. **From Source to Running Program** - compiled vs interpreted, the compilation pipeline, hello world anatomy. *(drafted)*
2. **Variables and Types** - `int`, `double`, `char`, declarations, `printf` format specifiers.
3. **Operators and Expressions** - arithmetic, comparison, precedence, integer division surprises.
4. **Making Decisions** - `if`/`else`, `switch`, truth values in C.
5. **Loops** - `for`, `while`, `do-while`, off-by-one awareness.
6. **Functions** - prototypes, parameters, return values, scope.
7. **Module 1 Assessment**

## Module 2 - Arrays, Strings and Pointers
1. **Arrays** - indexing, iteration, initialisers.
2. **Strings** - `char` arrays, `'\0'`, `<string.h>` basics.
3. **Pointers** - addresses, the `&` and `*` operators.
4. **Pointers and Arrays** - the decay rule, pointer arithmetic.
5. **Reading Input Safely** - `fgets`, validation, avoiding `scanf` traps.
6. **Module 2 Assessment**

## Module 3 - Structs, Memory and Files
1. **Structs** - grouping data, member access, `typedef`.
2. **Dynamic Memory** - `malloc`, `free`, ownership discipline.
3. **More Dynamic Memory** - resizing, `realloc`, leak prevention.
4. **Files** - `fopen`, `fread`/`fwrite`, text vs binary.
5. **Defensive C** - bounds, NULL checks, undefined behaviour awareness.
6. **Module 3 Assessment**

## Module 4 - Putting It Together
1. **Multi-File Programs** - headers, translation units, the linker.
2. **Program Design in C** - breaking a program into functions and data.
3. **Debugging and Compiler Warnings** - reading errors, `-Wall`, printf tracing.
4. **Final Project: Student Gradebook Console Program**

---

## Final Project - Student Gradebook Console Program

Build a menu-driven console program that manages student records.

Required features:
- Menu loop: add student, record score, list all, summary, quit.
- Fixed-capacity storage with bounds checks (no dynamic memory required at Basic level).
- Per-student: id, name (bounded string), up to N scores.
- Averages printed to two decimals; grade bands via `if`/`switch`.
- Input validated with `fgets` + parsing helpers; no `scanf` for text.
- Program split across at least two translation units with a header.
- Compiles clean under `-Wall -Wextra`.

Milestones mapped to modules:
| Milestone | Uses |
|---|---|
| 1. Compilation pipeline and program skeleton | Module 1 |
| 2. Arrays and validated input handling | Module 2 |
| 3. Struct records and persistence to a file | Module 3 |
| 4. Multi-file layout and final polish | Module 4 |

---

## Content conventions (mirrors Python Basics V2)
- One lesson = one `.mjs` guided content module + one `LessonSpec` with 5-8 scenes.
- Scene kinds only `Explain`, `Quiz`, `Code`, `Appendix`.
- Code scenes either reuse a guided step (`CodeSpec::Curriculum { step_id }`) or an owner-approved
  authored activity; assessment checks stay server-only.
- No new visuals: reuse existing `VisualSpec` variants or `None`.
- Every lesson ends with a knowledge check and a summary of common mistakes.
- C content targets C17 (ISO/IEC 9899:2018) and compiles clean with `-Wall -Wextra`.
