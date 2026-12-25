# Python Intermediate Module 2 - OOP Runner Phase 1 Report

**Status:** Phase 1 implemented and tested in an isolated worktree. Not committed, not pushed.
**Date:** 2026-12-23
**Branch:** `feat/python-oop-runner-phase1`
**Worktree:** `D:\Edunexa-oop-phase1` (based on `origin/develop` @ `510db39`)

Phase 1 scope: classes, instances, constructors, `self`, instance methods, instance attribute reads and writes.

---

## 1. Files changed

| File | Change |
|---|---|
| `frontend/leptos-app/src/app.rs` | The only source file changed: object model, `ClassDef` execution, attribute read/write, constructor and method binding, validation, and one new test |
| `docs/python-intermediate-module2-runner-phase1-report.md` | This report (new) |

No other file was modified. The six Module 2 lesson files, Python Basics, Module 1 content, the browser worker, UI/CSS, Supabase and migrations are untouched.

## 2. Object model design

Two new variants extend the closed `PyVal` enum (never a free-form dictionary):

```
PyVal::Class(ClassRef)
PyVal::Instance(InstanceRef)

ClassData  { name: String, methods: HashMap<String, UserFunction> }   // immutable
ClassRef   = Arc<ClassData>                                          // identity equality
InstanceData { class: ClassRef, attributes: HashMap<String, PyVal> }
InstanceRef  = Arc<Mutex<InstanceData>>                               // identity equality
```

Design decisions:
- **Classes are immutable after the class statement.** Methods live in the class map and are never exposed as attribute values, so student code cannot extract, replace or monkey-patch them.
- **Instances carry their own attribute map** and a reference to their class. `Arc<Mutex<..>>` keeps Python's reference semantics (two names can see the same object) while keeping `PyVal` `Send + Sync` for the Axum handler futures. Locks are only held for short map operations - never across a call.
- **Identity semantics** for `==`/`is`: two references to the same object are equal; different objects are not. `__eq__` dispatch is a later phase.
- **Distinguishable from dictionaries:** an instance is its own variant, so `obj["x"]` is rejected with the normal item-access TypeError.

## 3. Supported syntax and behaviour

- `class Name:` at any scope, with a body of method definitions (and a docstring / `pass`).
- `__init__` runs on `Name(...)`; `self` is bound to the new instance.
- Instance attribute assignment (`self.x = v`), augmented assignment (`self.x += 1`), reads (`self.x`), and external reads/writes (`obj.x`).
- Instance methods, including one method calling another through `self.other()`.
- Constructor arguments use the existing parameter machinery (positional, keyword, defaults, `*args`, `**kwargs` errors).
- Independent state per instance; methods only see the instance they were called on.
- Controlled errors: `AttributeError` for unknown attributes; `A() takes no arguments`; `A() missing 1 required positional argument` (the `__init__` name is replaced with the class name); `RecursionError` for recursive construction or self-recursive methods.

## 4. Unsupported syntax and security boundaries

Rejected with a clear `PermissionError` (validated before execution where possible):
- Inheritance (`class B(A)`), metaclasses (`metaclass=`), decorators (`@property`, `@x.setter`), class-level data attributes.
- Any special method other than `__init__` (`__getattr__`, `__setattr__`, `__del__`, ...).
- Attribute names starting with `__` in reads, writes and method calls (`__class__`, `__dict__`, `__globals__`, `__subclasses__`, ...).
- Attribute access on anything that is not an instance (builtin receivers keep the existing method allowlist).
- Methods as bare values (`obj.method` without calling).

Preserved safeguards: closed `PyVal` (no host pointers), no imports/files/network/processes, no `eval`/`exec` of strings, existing `MAX_CALL_DEPTH`, `MAX_SANDBOX_STEPS`, output limits, argument validation and the pre-execution AST validator.
Added bounds: `MAX_CLASS_METHODS = 100`, attribute count capped by `MAX_COLLECTION_ITEMS`, and `MAX_OOP_CALL_DEPTH = 15`.

Why the extra depth bound: during testing the recursive-construction case overflowed the Rust stack at the shared depth of 100 (test crashed with `STATUS_STACK_OVERFLOW`). OOP frames are heavier than plain function frames. A lower OOP-specific bound now guarantees a controlled `RecursionError` well before the native stack limit, without changing the existing global depth limit for plain functions.

## 5. Tests added and results

One focused test was added next to the existing sandbox tests: `oop_phase1_classes_instances_and_methods`.
It covers: class definition, instance creation, constructor initialisation, method invocation, `self` binding, attribute assignment/read/update, independent state across instances, external attribute access, invalid attribute access, introspection rejection (`__class__` read, `__dict__` write), reserved special methods, inheritance rejection, property rejection, class-level data rejection, recursive construction and endless method recursion (RecursionError), constructor argument errors, the execution-step limit with objects in a loop, and that instances are not dictionaries.

Result: `test app::guided_tests::oop_phase1_classes_instances_and_methods ... ok`

## 6. Existing test results

`cargo test --features ssr` in `D:\Edunexa-oop-phase1`:

```
test result: ok. 180 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.63s
test result: ok. 36 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.01s
test result: ok. 0 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
cargo test exit=0
```

This includes the existing beginner regression tests: `guided_sandbox_parity_solutions` (62 Basics solutions), `guided_sandbox_debug_starters_fail`, `guided_sandbox_documented_limits`, `guided_sandbox_module_2_3_features`, `sandbox_output_limit_aborts_run_distinct_from_timeout` and `sandbox_request_ignores_client_supplied_assessment_data`. No test was weakened or deleted.

Node test suites (`frontend/tests`, run with `node --test` per file):
- `python-curriculum.test.mjs`: 25 pass, 0 fail
- `python-guided.test.mjs`: 14 pass, 0 fail
- `python-learning.test.mjs`: 17 pass, 0 fail

## 7. Build results

| Check | Result |
|---|---|
| `cargo check --features ssr` | Finished, no errors (warnings are pre-existing dead-code warnings) |
| `cargo check --features hydrate --target wasm32-unknown-unknown` | `Finished dev profile ... in 52.66s`, no errors |
| `cargo test --features ssr` | exit 0, see above |
| `rustfmt --check` on `app.rs` (LF-normalised, vs the origin/develop baseline) | 0 diffs in both - the file is clean of new formatting issues |
| `git diff --check` | clean |

Toolchain: GNU toolchain override (`stable-x86_64-pc-windows-gnu`), MinGW at `D:\mingw64`, per the machine's rust-windows-gnu setup.

## 8. Known limitations

- No dunder dispatch: `print(instance)` shows `Rectangle object`; `==` compares identity; `len(instance)` is unsupported (Phase 2).
- No properties, class attributes, inheritance, `super()` or `isinstance()` (Phases 2-3).
- Attribute values are cloned on read; a self-referential attribute (`self.me = self`) creates an `Arc` cycle that is never freed - bounded by the step limit but a known leak.
- A poisoned instance lock would return a `RuntimeError` message; this can only happen after an internal panic.
- Only single-level method calls through instances exist for Phase 1; builtin-type methods keep their existing allowlist behaviour.

## 9. Actual Module 2 exercises now supported

- Lesson 1 (Classes and Objects): fully supported - `guided-rectangle`, `independent-temperature` and the `debug-missing-self` case all run in the Phase 1 sandbox.
- Lessons 2-6: not yet. They need properties (`@property`/setter), dunder methods, class attributes, inheritance/`super()` and `isinstance()`.

Module 2 is **not** fully interactive after Phase 1.

## 10. Remaining Phase 2 and Phase 3 requirements

Phase 2 (proposed): `@property`/`@x.setter` descriptors; `__str__`, `__repr__`, `__eq__`, `__len__` dispatch for print, f-strings, `==` and `len()`; `isinstance()` and the missing `max` builtin used by L2/L6.
Phase 3 (proposed): single inheritance with base chain, method overriding, `super()` resolved against the declared base, polymorphic loops, class-attribute lookup order; then the dataclass decision (read-only content today).

## 11. Git branch and worktree details

- Worktree: `D:\Edunexa-oop-phase1` (created for this task; the main worktree `D:\Edunexa` was not used).
- Branch: `feat/python-oop-runner-phase1`, created from `origin/develop` @ `510db39` (`git worktree add -b ...`).
- No commit, push, merge, rebase or reset was performed.

## 12. Confirmation

No unrelated work was modified: the main worktree's staged/unstaged changes, other worktrees, Python Basics, Module 1 content, Module 2 lesson content, the browser worker, UI/CSS, Supabase and database data are all untouched. Module 3 was not started.