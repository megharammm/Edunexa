# Java Intermediate - Curriculum Outline

Course: **Java Programming - Intermediate** (new course)
Prerequisite: Java Basic (or equivalent comfort with variables, operators, control flow, methods, classes and objects, arrays, ArrayList and Scanner input)
Final project: **Campus Event Manager**

This course reuses the Python Basics V2 content pipeline exactly: each lesson is a
guided content module (`.mjs`, source of truth) plus a V2 `LessonSpec` scene sequence
(`Explain / Quiz / Code / Appendix`). No new UI, components or interaction types are
introduced.

**Execution note:** Java code activities are authored with the same `code`/`debug` step
shapes as the Python courses. They only become runnable after the isolated Java runner
(services/java-runner) passes its security review and the owner explicitly approves
exposing it. Until then the lessons render and teach, but the editor's Run button for
Java stays gated.

---

## Module 1 - Classes in Depth
1. **Methods and Overloading** - signatures, overload resolution, parameters by value. *(drafted)*
2. **Constructors and this** - initialisation order, constructor chaining.
3. **Encapsulation and Invariants** - private state, validating setters.
4. **Inheritance and super** - `extends`, overriding, constructor cooperation.
5. **Polymorphism and Dynamic Dispatch** - one reference type, many runtime types.
6. **Interfaces and Abstract Classes** - contracts vs partial implementations.
7. **Module 1 Assessment**

## Module 2 - Exceptions and Files
1. **Exceptions Done Right** - catch specifics, no swallowed errors.
2. **Checked vs Unchecked** - when to catch, when to let go.
3. **try-with-Resources** - auto-closing and AutoCloseable.
4. **Reading and Writing Files** - Path, Files, Readers, buffered IO.
5. **Module 2 Assessment**

## Module 3 - Generics and Collections
1. **Generics Fundamentals** - type parameters, why raw types are banned.
2. **List, Set, Map** - choosing the right collection.
3. **equals, hashCode and Ordering** - Comparator, Comparable.
4. **Iterating and Removing Safely** - for-each limits, Iterator remove.
5. **Module 3 Assessment**

## Module 4 - Design and Quality
1. **Composition over Inheritance** - delegation, interfaces as seams.
2. **Records and Enums** - modelling data without boilerplate.
3. **Small Test Habits** - testing methods and classes in isolation.
4. **Final Project: Campus Event Manager**

---

## Final Project - Campus Event Manager

Build a console application that manages campus events.

Required features:
- `Event` class with private fields, validated constructor and accessors.
- `EventManager` using `List`/`Map`; register, cancel, list by date, count attendees.
- Custom exceptions for duplicate events and full capacity.
- Load/save events from a text file with try-with-resources.
- An `interface` for notifications with (at least) one console implementation.
- Small focused methods and a menu loop with clean quit behaviour.

Milestones mapped to modules:
| Milestone | Uses |
|---|---|
| 1. Event class with encapsulation and invariants | Module 1 |
| 2. Custom exceptions + file persistence | Module 2 |
| 3. Map-based lookup and ordering | Module 3 |
| 4. Interface-driven notifications + polish | Module 4 |

---

## Content conventions (mirrors Python Basics V2)
- One lesson = one `.mjs` guided content module + one `LessonSpec` with 5-8 scenes.
- Scene kinds only `Explain`, `Quiz`, `Code`, `Appendix`.
- No new visuals: reuse existing `VisualSpec` variants or `None`.
- Every lesson ends with a knowledge check and a summary of common mistakes.
- Java content targets Java 21 (LTS).
