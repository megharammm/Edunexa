# C Advanced - Curriculum Outline

Course: **C Programming - Advanced** (new course)
Prerequisite: C Intermediate (or equivalent comfort with pointers, dynamic memory, function pointers, files and multi-file builds)
Final project: **Dynamic Array Library with a Bitmask Tokenizer**

This course reuses the Python Basics V2 content pipeline exactly: each lesson is a
guided content module (`.mjs`, source of truth) plus a V2 `LessonSpec` scene sequence
(`Explain / Quiz / Code / Appendix`). No new UI, components or interaction types are
introduced.

**Execution note:** C code activities are authored with the same `code`/`debug` step
shapes as the Python courses. They only become runnable after the isolated C runner
(services/c-runner) passes its security review and the owner explicitly approves
exposing it. Until then the lessons render and teach, but the editor's Run button for
C stays gated.

---

## Module 1 - Bits, Representation and Correctness
1. **Bitwise Operations and Masks** - `&`, `|`, `^`, `~`, shifts, testing/setting/clearing bits. *(drafted)*
2. **Integer Representation** - two's complement, signedness pitfalls, `<limits.h>`.
3. **Pointers to Pointers** - `T **`, out-parameters, pointer arrays.
4. **const Correctness** - const-qualified pointers, read-only interfaces.
5. **Structs, Alignment and Padding** - layout rules, `sizeof`, `_Alignof`.
6. **Module 1 Assessment**

## Module 2 - Advanced Pointers and Data Structures
1. **Function Pointers in Depth** - callback contracts, function pointer arrays.
2. **Linked Structures** - singly linked lists, ownership of nodes.
3. **Dynamic Arrays** - length/capacity, amortised growth, shrink policy.
4. **void * and Generic Interfaces** - type-agnostic containers and their risks.
5. **Iterators and Visitor Patterns in C** - passing behaviour over data.
6. **Module 2 Assessment**

## Module 3 - The Preprocessor and Build Architecture
1. **Advanced Macros** - multi-argument macros, stringification, token pasting.
2. **X-Macros and Code Generation** - one list, many expansions.
3. **Inline and Linkage** - `inline`, `static`, `extern`, the odd rules around both.
4. **Cross-Cutting Headers** - include guards, forward declarations, dependency hygiene.
5. **Module 3 Assessment**

## Module 4 - Performance and Undefined Behaviour
1. **Undefined Behaviour Awareness** - UB list that matters, sanitiser-minded habits.
2. **Measuring Performance** - timing, profiling tools, benchmark discipline.
3. **Cache-Friendly C** - data layout, pointer chasing vs arrays.
4. **Final Project: Dynamic Array Library with a Bitmask Tokenizer**

---

## Final Project - Dynamic Array Library with a Bitmask Tokenizer

Build a small reusable library plus a parser that exercises it.

Required features:
- Generic-ish dynamic array (void * elements, caller-provided element size) with growth, insert, remove, find via callback.
- Bitmask token flags: classify characters with bit operations, no branch chains.
- Tokenizer producing tokens into the dynamic array with a function pointer hook for error reporting.
- Clean public header with const-correct signatures and include guards.
- No undefined behaviour; compiles clean under `-Wall -Wextra -pedantic`.
- Every allocation paired with exactly one free; library owns nothing the caller must not free.

Milestones mapped to modules:
| Milestone | Uses |
|---|---|
| 1. Bit classification table + masks | Module 1 |
| 2. void * dynamic array with callback find | Module 2 |
| 3. X-macro token-kind table + headers | Module 3 |
| 4. Profiled, UB-free final assembly | Module 4 |

---

## Content conventions (mirrors Python Basics V2)
- One lesson = one `.mjs` guided content module + one `LessonSpec` with 5-8 scenes.
- Scene kinds only `Explain`, `Quiz`, `Code`, `Appendix`.
- No new visuals: reuse existing `VisualSpec` variants or `None`.
- Every lesson ends with a knowledge check and a summary of common mistakes.
- C content targets C17 and compiles clean with `-Wall -Wextra -pedantic`.
