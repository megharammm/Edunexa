# Python Intermediate Module 2 - Phase 2 Security & Correctness Review (Phase 3 Readiness)

**Type:** Read-only review. No source, tests, lessons or other files were modified.
**Date:** 2026-12-23
**Worktree reviewed:** `D:\Edunexa-oop-phase2` · **Branch:** `feat/python-oop-runner-phase2`
**Diff reviewed:** Phase 2 worktree `app.rs` against the Phase 1 worktree `app.rs`, which itself is `origin/develop @ 510db39` plus the Phase 1 patch (503 changed lines excluding diff headers).
**Reports reviewed:** `docs/python-intermediate-module2-runner-phase2-report.md`, `docs/python-intermediate-module2-phase1-review-phase2-readiness.md`, `docs/python-intermediate-module2-runner-phase1-report.md`.

---

## 1. Verdict

**PASS - GO for Phase 3.** No critical, high or medium security or correctness issue was found. The Phase 2 implementation is a contained extension of the reviewed Phase 1 model: a fixed two-decorator descriptor, a five-method dunder protocol, and two builtins, all dispatched through the existing call machinery and the OOP depth guard. Low-severity behavioural divergences from CPython are listed below; none affects the Module 2 exercises.

## 2. Findings by severity

### Critical / High / Medium
None.

### Low (behavioural divergences, none lesson-relevant)
1. `@x.setter` attaches the setter to the property but does not bind the decorated method's own name (CPython binds both names to the new property). Observed in `exec_class_def`; not used by any lesson.
2. `__eq__` results are coerced to `bool` by the comparison path, and the reflected `right.__eq__(left)` is not attempted when the left side has no `__eq__`. Python returns the raw result and tries the reflected operation.
3. `__len__` returning `bool` is rejected (`non-integer`), while CPython accepts bool as an int subclass. No lesson returns a bool from `__len__`.
4. `max()` rejects `key=` with a controlled `TypeError`; `isinstance()` accepts only one class, not a tuple of classes. Neither form appears in the lessons.
5. `__str__`/`__repr__` are not used by f-strings or container display; the `repr()` builtin is absent; truthiness ignores `__len__`. These are documented limitations in the Phase 2 report.
6. `max("abc")` works (string iteration is supported by `iterable_to_vec`, app.rs:5201) but is not covered by a test.

### Informational (pre-existing or by design)
- Self-referential attributes create `Arc` cycles that are never freed (Phase 1, bounded by the step limit).
- Method calls ignore a shadowing instance attribute of the same name (Phase 1 note).
- An unguarded `__eq__` comparing with an int yields the sandbox `PermissionError` instead of CPython's `AttributeError`; the debug starter still fails and its fixed version still passes (documented).

## 3. Security assessment (all Verified)

- **Property dispatch**: accessors are `UserFunction`s stored inside immutable `ClassData`; getter and setter are invoked only from attribute read/write paths. Property values are never exposed as callable attributes (`obj.area()` -> controlled `TypeError`).
- **Precedence/collisions**: properties win over data attributes on read; assignment always routes through the setter when one exists; a getter-only property cannot be assigned. Tested.
- **Recursion**: every accessor and dunder call goes through `call_dunder` -> `enter_oop_call`; recursive getters, setters and dunders end in a controlled `RecursionError` (tested), never a native crash.
- **Return-type validation**: non-string `__str__`/`__repr__` -> `TypeError`; non-integer or negative `__len__` -> `TypeError`/`ValueError`. Tested.
- **Host isolation**: the closed `PyVal` enum still holds only student data; no descriptor objects, bound methods, class internals or Rust objects can reach student code. `__*` attribute access remains reserved. No monkey-patching (classes immutable).
- **Locking**: no `Mutex` guard is held across a property, dunder or method call - the only lock sites are single map operations. No deadlock path.
- **Limits**: `MAX_CALL_DEPTH`, `MAX_OOP_CALL_DEPTH`, `MAX_SANDBOX_STEPS` and output caps are unchanged and still enforced.

## 4. Report-versus-code discrepancies

None material. Every claim in the Phase 2 report was verified against the diff, including the 21 test categories and the documented limitations. Two notes:
- The report's `cargo check --features ssr` row was re-verified during this review (`Finished dev profile ... in 29.10s`), because the original run predated the final fixes; it is accurate.
- The Phase 1 test expectation that asserted `@property` is rejected was intentionally updated to assert `@staticmethod` is rejected. This is a behaviour change, not a weakened test, and it is documented in the Phase 2 report.

## 5. Test coverage assessment

Current tests cover: property getter, setter, getter-only assignment, recursive getter/setter, `__str__`/`__repr__`/`__eq__`/`__len__` successes and invalid returns, unsupported dunder access and definitions, `max()` forms and errors, `isinstance()` forms and errors, property/attribute interaction, Phase 1 OOP regression, and the full Basics parity corpus.

Fresh results during this review:
- `oop_phase1_classes_instances_and_methods ... ok`
- `oop_phase2_properties_dunders_and_builtins ... ok`
- All four `guided_sandbox_*` tests ... ok
- Full suite: 181 lib + 36 integration tests passed, `cargo test` exit 0.

Uncovered (Low, listed above): string `max`, `bool` from `__len__`, setter name rebinding, reflected `__eq__`, instance in f-string/container.

## 6. Exact Phase 3 requirements from the actual lessons

| Requirement | Lesson evidence |
|---|---|
| Single inheritance `class Square(Rectangle):` | L4 `guided-square`, L6 `assess-shapes-loop` |
| `super().__init__(...)` | L4 `guided-square`, L4 `debug-super-missing`, L6 `assess-shapes-loop` |
| Inherited method resolution (child uses parent's `area()`) | L4 `guided-square` |
| Overriding `__init__` and adding child state | L4 `guided-square` (`self.name = "square"`), L4 `debug-super-missing` |
| Overriding a normal method | L4 `independent-cat` (`Cat.speak`) |
| Polymorphic loop over mixed instances | L4 `independent-cat`, L6 `assess-shapes-loop` |
| Class attributes (`members = []` shared) | L5 `debug-shared-members` |
| Class attribute read through an instance (`self.members`) and instance assignment shadowing | L5 `debug-shared-members` |
| `isinstance` across an inheritance chain | Recommended for semantic correctness; not required by a lesson (L3/L5/L6 use same-class checks only) |

Phase 3 should keep every Phase 1-2 boundary: fixed dunder set, no metaclasses, no multiple inheritance, no descriptor protocol, no class mutation after definition, and the same depth/step/output limits.

## 7. GO / NO-GO

**GO for Phase 3.** The Phase 2 code matches its report, preserves all existing limits and tests, and keeps the interpreter a closed educational subset. No security issue blocks further work.