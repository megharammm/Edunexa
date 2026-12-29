# Java Basic - Curriculum Outline

Course: **Java Programming - Basic** (new course; no prerequisites)
Prerequisite: none (first programming course)
Final project: **Library Desk Console Application**

This course reuses the Python Basics V2 content pipeline exactly: each lesson is a
guided content module (`.mjs`, source of truth) plus a V2 `LessonSpec` scene sequence
(`Explain / Quiz / Code / Appendix`). No new UI, components or interaction types are
introduced.

**Execution note:** Java code activities are authored with the same `code`/`debug` step
shapes (starter code, expected output, checks) as the Python courses. They only become
runnable after the isolated Java runner (services/java-runner) passes its security
review and the owner explicitly approves exposing it. Until then the lessons render and
teach, but the editor's Run button for Java stays gated.

---

## Module 1 - Getting Started with Java
1. **Source to Screen: How Java Runs Your Code** - JDK, javac, the JVM, hello world anatomy. *(drafted)*
2. **Variables and Primitive Types** - `int`, `double`, `boolean`, `char`, declaration rules.
3. **Operators and Expressions** - arithmetic, comparison, logical operators, precedence.
4. **Making Decisions** - `if`/`else`, `switch`, blocks and scope.
5. **Loops** - `for`, `while`, `do-while`, loop choice.
6. **Methods** - parameters, return types, method calls.
7. **Module 1 Assessment**

## Module 2 - Object-Oriented Fundamentals
1. **Classes and Objects** - state plus behaviour, `new`, references.
2. **Constructors and `this`** - initialising objects, overloading.
3. **Encapsulation** - private fields, getters and setters.
4. **Inheritance Basics** - `extends`, overriding, `super`.
5. **Polymorphism Intro** - one reference type, many runtime types.
6. **Strings** - immutability, common `String` methods.
7. **Module 2 Assessment**

## Module 3 - Arrays, Collections and Errors
1. **Arrays** - indexed storage, iteration, length.
2. **ArrayList** - resizing collections, boxing.
3. **Exceptions** - `try`/`catch`/`finally`, checked vs unchecked.
4. **Reading Input** - `Scanner`, validation loops.
5. **Module 3 Assessment**

## Module 4 - Putting It Together
1. **Program Design** - splitting behaviour into methods and classes.
2. **Testing Basics** - assertions, small test habits.
3. **Final Project: Library Desk Console Application**

---

## Final Project - Library Desk Console Application

Build a menu-driven console application for a small library desk.

Required features:
- Menu loop: add book, lend book, return book, list stock, quit.
- A `Book` class with private fields, constructor and accessors.
- An `ArrayList`-backed catalogue; lending marks a book unavailable.
- Input read with `Scanner` and validated with a loop until valid.
- Small focused methods; no method longer than a screen.
- Friendly messages for empty catalogue and duplicate ids.

Milestones mapped to modules:
| Milestone | Uses |
|---|---|
| 1. Program skeleton, variables, loops | Module 1 |
| 2. `Book` class with encapsulation | Module 2 |
| 3. Catalogue collection + exception-safe input | Module 3 |
| 4. Method decomposition and final polish | Module 4 |

---

## Content conventions (mirrors Python Basics V2)
- One lesson = one `.mjs` guided content module + one `LessonSpec` with 5-8 scenes.
- Scene kinds only `Explain`, `Quiz`, `Code`, `Appendix`.
- Code scenes either reuse a guided step (`CodeSpec::Curriculum { step_id }`) or an owner-approved
  authored activity; assessment checks stay server-only.
- No new visuals: reuse existing `VisualSpec` variants or `None`.
- Every lesson ends with a knowledge check and a summary of common mistakes.
- Java content targets Java 21 (LTS).
