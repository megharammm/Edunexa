# Python Intermediate - Curriculum Outline

Course: **Python Programming - Intermediate** (separate course from Python Basics)
Prerequisite: Python Basics (or equivalent comfort with variables, print, decisions, loops, lists and functions)
Final project: **Personal Finance Management Application**

This course reuses the Python Basics V2 content pipeline exactly: each lesson is a
guided content module (`.mjs`, source of truth) plus a V2 `LessonSpec` scene sequence
(`Explain / Quiz / Code / Appendix`). No new UI, components or interaction types are
introduced.

---

## Module 1 - Advanced Functions and Functional Programming
1. **Functions Are Values** - functions as objects, higher-order functions, closures. *(drafted)*
2. **Flexible Signatures** - defaults, keyword arguments, `*args` and `**kwargs`.
3. **Lambdas and Functional Tools** - `lambda`, `map`, `filter`, `sorted(key=...)`, `functools.reduce`.
4. **Decorators** - wrapping behaviour without rewriting the wrapped function.
5. **Recursion** - a function that calls itself; base cases and the call stack.
6. **Generators and Lazy Pipelines** - `yield`, generator expressions, chaining.
7. **Module 1 Assessment** - mixed reading, debugging and independent coding.

## Module 2 - Object-Oriented Programming
1. **Classes and Objects** - data with behaviour; `__init__` and `self`.
2. **Methods, Class Attributes and Properties** - `@property`, class vs instance state.
3. **Dunder Methods** - `__str__`, `__repr__`, `__eq__`, `__len__`.
4. **Inheritance and Polymorphism** - overriding, `super()`, shared interfaces.
5. **Composition and Dataclasses** - when OOP pays off; `@dataclass`.
6. **Module 2 Assessment**

## Module 3 - File Handling and Exception Handling
1. **Reading and Writing Text Files** - `with open(...)`, modes, encodings.
2. **Paths, JSON and CSV** - `pathlib`, `json`, `csv`.
3. **Exceptions: try / except / else / finally** - handling specific errors.
4. **Raising and Designing Custom Exceptions**
5. **Writing Your Own Context Managers**
6. **Module 3 Assessment**

## Module 4 - Modules and Packages
1. **Import Mechanics** - `import`, `from ... import`, `__name__ == "__main__"`.
2. **Creating Packages** - modules, `__init__.py`, relative imports.
3. **Project Layout and Virtual Environments** - `venv`, `pip`, a clean src layout.
4. **Reusing Code Across Files** - building a small utility package.
5. **Module 4 Assessment**

## Module 5 - Data Structures and Algorithms
1. **Choosing the Right Structure** - list, tuple, set, dict in practice.
2. **Measuring Cost** - Big-O intuition with real measurements.
3. **Searching** - linear vs binary search.
4. **Sorting** - the built-in sort and the ideas behind it.
5. **Stacks, Queues and Deques** - `collections.deque`, practical patterns.
6. **Module 5 Assessment**

## Module 6 - Databases and SQL
1. **The Relational Model** - tables, rows, keys.
2. **Querying with SQL** - `SELECT`, `WHERE`, `ORDER BY`.
3. **Changing Data** - `INSERT`, `UPDATE`, `DELETE`, transactions.
4. **Joins and Grouping** - combining tables, aggregates.
5. **SQLite from Python** - `sqlite3`, parameterized queries, SQL injection.
6. **Module 6 Assessment**

---

## Final Project - Personal Finance Management Application

Build a small command-line application that records income and expenses, stores them
in SQLite, and reports on them.

Required features:
- Add, edit and delete transactions (amount, category, date, note).
- Persist data in SQLite with a parameterized-query data layer.
- Monthly summary: total income, total expenses and balance.
- Category report: spending grouped by category, sorted.
- Budget warning when a category exceeds its monthly limit.
- Import/export transactions as CSV.
- Robust input handling with custom exceptions (invalid amount, unknown category).
- A small set of unit tests for the calculation and storage layers.

Milestones mapped to modules:
| Milestone | Uses |
|---|---|
| 1. Transaction model + in-memory report functions | Module 1 |
| 2. `Transaction`, `Budget` classes with dunder methods | Module 2 |
| 3. CSV import/export + file error handling | Module 3 |
| 4. Split into `finance/` package (storage, reports, cli) | Module 4 |
| 5. Efficient category lookup + sorted report | Module 5 |
| 6. SQLite persistence layer | Module 6 |

---

## Content conventions (mirrors Python Basics V2)
- One lesson = one `.mjs` guided content module + one `LessonSpec` with 5-7 scenes.
- Scene kinds only `Explain`, `Quiz`, `Code`, `Appendix`.
- Code scenes either reuse a guided step (`CodeSpec::Curriculum { step_id }`) or an owner-approved
  authored activity; assessment checks stay server-only.
- No new visuals: reuse existing `VisualSpec` variants or `None`.
- Every lesson ends with a knowledge check and a summary of common mistakes.
