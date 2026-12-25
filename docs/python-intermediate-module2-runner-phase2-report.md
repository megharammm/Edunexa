# Python Intermediate Module 2 - OOP Runner Phase 2 Report

**Status:** Phase 2 implemented and tested in an isolated worktree. Not committed, not pushed.
**Date:** 2026-12-23
**Branch:** `feat/python-oop-runner-phase2`
**Worktree:** `D:\Edunexa-oop-phase2`

Phase 2 scope: restricted properties (`@property`, `@x.setter`), the fixed dunder protocol (`__str__`, `__repr__`, `__eq__`, `__len__` on top of Phase 1 `__init__`), and the `max()` / `isinstance()` builtins.

---

## 1. Implementation summary

Phase 2 builds on the accepted Phase 1 object model without changing its security model:

- **Restricted descriptor**: methods are stored as `MethodEntry { function, access }`, where `access` is `Plain` or `Property { setter: Option<UserFunction> }`. `@property` and `@name.setter` are recognised syntactically while the class statement runs; there is no `__get__`/`__set__` protocol and no descriptor object ever reaches student code.
- **Property reads and writes**: reading an instance attribute consults the property first (data-descriptor precedence), then the instance attribute map. Assignment to a property calls its setter; assignment to a getter-only property raises `AttributeError`.
- **Fixed dunder protocol**: exactly `__init__`, `__str__`, `__repr__`, `__eq__`, `__len__` may be defined. They are invoked implicitly only (print/str, equality, len); they are never exposed as callable attribute values.
- **Builtins**: `max()` and `isinstance()` implemented; `isinstance` added to the safe builtin list.
- **Bounded recursion**: every property accessor and dunder call goes through `call_dunder` -> `enter_oop_call`, so recursion still ends in a controlled `RecursionError`.

## 2. Files changed

| File | Change |
|---|---|
| `frontend/leptos-app/src/app.rs` | The only source file changed (descriptor model, property dispatch, dunder dispatch, `max`, `isinstance`, validation, tests) |
| `docs/python-intermediate-module2-runner-phase2-report.md` | This report (new) |

The Phase 1 report and review were copied into this worktree as reference documents. No lesson file, Python Basics file, worker, UI, CSS, Supabase or migration file was modified.

## 3. Property implementation design

```
MethodEntry { function: UserFunction, access: MethodAccess }
MethodAccess::Plain
MethodAccess::Property { setter: Option<UserFunction> }
ClassData.methods: HashMap<String, MethodEntry>      // immutable after class statement
```

- Class execution walks `decorator_list`: `@property` marks the entry as a property; `@<name>.setter` attaches the setter to an existing property (errors if the target is missing, is not a property, or already has a setter); any other decorator keeps the existing `PermissionError`.
- Attribute read (instance): property -> getter called with `[instance]`; otherwise data attribute; otherwise the existing method-not-a-value error.
- Attribute write (instance): property -> setter called with `[instance, value]` (or `AttributeError: property 'x' of 'A' object has no setter`); otherwise data attribute.
- Ordinary attributes are unchanged, and a property always wins over a same-named instance attribute, as in Python.

## 4. Supported dunder behaviour

| Method | Trigger | Return handling |
|---|---|---|
| `__init__` | `Class(...)` | Return ignored; argument errors re-labelled with the class name |
| `__str__` | `print(obj)`, `str(obj)` | Must return `str`, else `TypeError: __str__ returned non-string (type X)` |
| `__repr__` | `print(obj)`/`str(obj)` when no `__str__` | Same string requirement |
| `__eq__` | `==` / `!=` when the left side is an instance | Result tested for truthiness; identity comparison when undefined |
| `__len__` | `len(obj)` | Must return a non-negative `Int`, else `TypeError`/`ValueError` |

Not supported: dunder methods inside containers (`print([obj])`), `__str__` inside f-strings, the `repr()` builtin (not added - not required by the lessons), truthiness through `__len__`, and the reflected `__eq__` call.

## 5. max() and isinstance()

- `max(iterable)` and `max(a, b, ...)` are supported for comparable values (numbers, strings, sequences) using the existing ordering rules; ties keep the first maximal element, `max()` with no arguments is a `TypeError`, an empty sequence is a `ValueError`, and incomparable values give a `TypeError`.
- `isinstance(value, Class)` accepts exactly a value and a class object from this workspace. It returns True only when the instance's class is that exact class (no inheritance in Phase 2), False for other values, and raises `TypeError` for a wrong argument count or a non-class second argument. No other type-system features are exposed.

## 6. Security boundaries

Preserved from Phase 1 and extended:

- `__*` attribute names remain reserved except the five protocol methods defined in class bodies; `obj.__str__` is still rejected.
- No arbitrary dunder lookup: only the five fixed methods are ever dispatched, and only implicitly.
- No host objects: every stored value is a `PyVal`; property accessors and methods are `UserFunction`s inside `ClassRef`/`InstanceRef`.
- No general descriptor protocol, no monkey-patching (classes remain immutable; attribute assignment on a class is rejected).
- No inheritance or `super()` - still rejected.
- Limits unchanged: `MAX_CALL_DEPTH = 100`, `MAX_OOP_CALL_DEPTH = 15`, `MAX_SANDBOX_STEPS = 200_000`, output caps.
- Recursive getters, recursive setters and self-recursive dunders end in a controlled `RecursionError` (tested).

## 7. Test cases and results

New test `oop_phase2_properties_dunders_and_builtins` (21 required categories):

Positive cases (11): Circle property getter -> `12.56636`; Player setter clamp -> `0`; Temperature setter clamp -> `-273.15`, `25`; property recomputation -> `9`, `25`; Money `__str__` with print/str -> `Rs 75` twice; Point `__repr__` fallback -> `Point(x=1, y=2)`; Money `__eq__` with isinstance -> `True/False/False`; Playlist `__len__` -> `2`; `max()` forms -> `7/9/0`; `isinstance` matching/unrelated/non-instance -> `True/False/False`; property/attribute interaction -> `50`.

Controlled failures (17): getter error propagation (AttributeError); recursive getter and setter (RecursionError); getter-only assignment ("has no setter"); non-string `__str__`; non-integer and negative `__len__`; `obj.__str__` access; `__hash__` definition; `@staticmethod`; setter without property; calling a property; `max()` with no args, empty sequence and mixed types; `isinstance` with one argument and with a non-class second argument.

Result: `oop_phase2_properties_dunders_and_builtins ... ok`.

One Phase 1 test expectation was updated because the behaviour intentionally changed: the case that asserted `@property` is rejected now asserts `@staticmethod` is rejected. No test was removed or weakened.

## 8. Phase 1 regression results

`cargo test --features ssr`:

```
test result: ok. 181 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.45s
test result: ok. 36 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.01s
test result: ok. 0 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
cargo test exit=0
```

`oop_phase1_classes_instances_and_methods` and all `guided_sandbox_*` tests (Basics parity corpus, debug starters, documented limits, module 2-3 features) remain green.

## 9. Build and verification results

| Check | Result |
|---|---|
| `cargo test --features ssr` | exit 0, 181 + 36 passed |
| `cargo check --features ssr` | compiles cleanly (no errors) |
| `cargo check --features hydrate --target wasm32-unknown-unknown` | `Finished dev profile ... in 1m 42s` |
| `rustfmt --check` on `app.rs` (LF-normalised) | 0 diffs |
| Node suites | `python-curriculum` 25 pass, `python-guided` 14 pass, `python-learning` 17 pass |
| `git diff --check` | exit 0 (CRLF notice only) |

## 10. Actual Module 2 exercises supported after Phase 2

14 of 19 code/debug exercises:

| Lesson | Supported |
|---|---|
| L1 Classes and Objects | 3/3 |
| L2 Methods, Class Attributes and Properties | 3/3 (property, setter, recursive-getter debug) |
| L3 Dunder Methods | 3/3 |
| L4 Inheritance and Polymorphism | 0/3 |
| L5 Composition and Dataclasses | 2/3 (`guided-phone`, `independent-point`; `debug-shared-members` needs class-level data) |
| L6 Module 2 Assessment | 3/4 (`assess-account`, `assess-temperature`, `assess-eq-guard`; `assess-shapes-loop` needs inheritance) |

Module 2 is **not** fully interactive after Phase 2.

## 11. Remaining Phase 3 requirements

- Single inheritance with a base-class chain, method overriding, `super()`, polymorphic loops (L4, L6 shapes).
- Class-level data attributes and lookup order (L5 debug).
- `isinstance` across an inheritance chain.
- Revisit the dataclass decision (read-only content today).

## 12. Known limitations

- No inheritance, `super()` or `isinstance` across subclasses.
- No class-level data attributes.
- `__eq__` does not attempt the reflected comparison; containers and f-strings do not use `__str__`/`__repr__`; truthiness ignores `__len__`; `repr()` builtin not added.
- Attribute access on non-instances keeps the Phase 1 `PermissionError` (so an unguarded `__eq__` on an int yields `PermissionError` rather than CPython's `AttributeError`; the debug exercise still fails and its fixed version still passes).
- Method calls ignore shadowing instance attributes (Phase 1 note).
- Self-referential attributes leak `Arc` cycles, bounded by the step limit.
- Mutex poisoning maps to a `RuntimeError` message (only reachable after an internal panic).

## 13. Branch and worktree details

- Worktree: `D:\Edunexa-oop-phase2`.
- Branch: `feat/python-oop-runner-phase2`, created from `origin/develop @ 510db39`; the uncommitted Phase 1 implementation was transferred as a patch (the Phase 1 worktree was left untouched).
- No commit, push, merge, rebase or reset was performed.