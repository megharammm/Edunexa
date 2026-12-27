# C Intermediate - Curriculum Outline

Course: **C Programming - Intermediate** (new course)
Prerequisite: C Basic (or equivalent comfort with variables, operators, decisions, loops, functions, arrays, strings, pointers, structs and files)
Final project: **Contact Book with Persistence**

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

## Module 1 - Functions, Scope and the Stack
1. **Functions and Prototypes** - declarations vs definitions, call order, parameters by value. *(drafted)*
2. **Scope and Storage Classes** - block scope, `static`, `extern`, lifetime vs visibility.
3. **Pointers as References** - passing addresses, modifying caller state.
4. **Arrays and Pointer Arithmetic** - decay, `p + i`, pointer subtraction.
5. **Strings in Depth** - `<string.h>` functions, building strings safely.
6. **Module 1 Assessment**

## Module 2 - Structs, Unions and Memory
1. **Structs Revisited** - nested structs, arrays of structs, assignment semantics.
2. **Unions and Enums** - overlapping storage, named constants.
3. **Dynamic Memory** - `malloc`/`free` discipline, ownership rules.
4. **Resizing Data** - `realloc`, capacity vs length, growth strategy.
5. **Function Pointers** - callbacks, tables of functions.
6. **Module 2 Assessment**

## Module 3 - Files and the Preprocessor
1. **File I/O** - modes, reading lines, error checking.
2. **Formatted I/O** - `fprintf`/`fscanf`, round trips and their traps.
3. **Macros with Arguments** - function-like macros, parentheses, multiple evaluation.
4. **Conditional Compilation** - `#ifdef`, include guards, configuration.
5. **Module 3 Assessment**

## Module 4 - Multi-File Programs and Design
1. **Headers and Translation Units** - sharing declarations, `static` for privacy.
2. **Building Programs** - what a build tool automates, out-of-date rebuilding.
3. **Debugging Practice** - reading warnings seriously, isolation techniques.
4. **Final Project: Contact Book with Persistence**

---

## Final Project - Contact Book with Persistence

Build a menu-driven contact book that survives restarts.

Required features:
- Dynamic array of contact structs (name, phone, email) with `realloc` growth.
- Menu: add, find, delete, list, save, load, quit.
- Search by name prefix; delete compacts the array.
- Save/load to a text file with `fprintf`/`fgets`, validated on load.
- Function pointer dispatch for menu actions.
- Compiles clean under `-Wall -Wextra`; no leaks (every `malloc` has an owner).

Milestones mapped to modules:
| Milestone | Uses |
|---|---|
| 1. Function-driven menu loop | Module 1 |
| 2. Dynamic array with realloc growth | Module 2 |
| 3. Save/load with files + include-guarded headers | Module 3 |
| 4. Multi-file layout with function-pointer dispatch | Module 4 |

---

## Content conventions (mirrors Python Basics V2)
- One lesson = one `.mjs` guided content module + one `LessonSpec` with 5-8 scenes.
- Scene kinds only `Explain`, `Quiz`, `Code`, `Appendix`.
- No new visuals: reuse existing `VisualSpec` variants or `None`.
- Every lesson ends with a knowledge check and a summary of common mistakes.
- C content targets C17 (ISO/IEC 9899:2018) and compiles clean with `-Wall -Wextra`.
