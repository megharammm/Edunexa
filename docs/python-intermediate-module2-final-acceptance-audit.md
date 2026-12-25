# Python Intermediate Module 2 - Final OOP Runner Acceptance Audit

**Type:** Final READ-ONLY acceptance audit. Only this report was created.
**Date:** 2026-12-23
**Worktree:** `D:\Edunexa-oop-phase3` · **Branch:** `feat/python-oop-runner-phase3` · **Base:** `origin/develop @ 510db39` + Phase 1/2/3 patches
**Reviewed:** complete `frontend/leptos-app/src/app.rs` implementation, the three phase reports, the Phase 1 and Phase 2 review reports, and all six Module 2 lesson files.

---

## 1. Executive verdict

**PASS - GO for controlled student testing.** All 19 Module 2 coding/debugging exercises execute in the final runner and produce their lesson's expected output under the application's real normalization rules. No critical, high or medium security issue was found. The implementation stays a closed educational subset: no host objects, no introspection, no arbitrary dunders or descriptors, no monkey-patching, bounded recursion and preserved resource limits.

The independent exercise verification was not inferred from unit-test counts: a harness built outside the repository linked the runner library and executed every exercise's actual solution with `normalize_guided_output`.

## 2. Nineteen-exercise verification table

Harness: scratch crate in `%TEMP%\opencode\oop-acceptance` linking `edunexa` (path dependency, feature `ssr`); cases extracted programmatically from the six lesson files (file, id, kind, starter, solution, expected). Comparison used `edunexa::app::normalize_guided_output` on both sides.

| # | Lesson | Exercise | Kind | Result | Debug starter |
|---|---|---|---|---|---|
| 1 | L1 Classes and Objects | guided-rectangle | code | **PASS** | - |
| 2 | L1 | independent-temperature | code | **PASS** | - |
| 3 | L1 | debug-missing-self | debug | **PASS** | fails to run |
| 4 | L2 Methods, Class Attributes and Properties | guided-circle | code | **PASS** | - |
| 5 | L2 | independent-player-score | code | **PASS** | - |
| 6 | L2 | debug-property-recursion | debug | **PASS** | fails to run |
| 7 | L3 Dunder Methods | guided-money | code | **PASS** | - |
| 8 | L3 | independent-playlist | code | **PASS** | - |
| 9 | L3 | debug-str-returns-none | debug | **PASS** | fails to run |
| 10 | L4 Inheritance and Polymorphism | guided-square | code | **PASS** | - |
| 11 | L4 | independent-cat | code | **PASS** | - |
| 12 | L4 | debug-super-missing | debug | **PASS** | fails to run |
| 13 | L5 Composition and Dataclasses | guided-phone | code | **PASS** | - |
| 14 | L5 | independent-point | code | **PASS** | - |
| 15 | L5 | debug-shared-members | debug | **PASS** | runs but wrong output (shared list bug) |
| 16 | L6 Module 2 Assessment | assess-account | code | **PASS** | - |
| 17 | L6 | assess-temperature | code | **PASS** | - |
| 18 | L6 | assess-eq-guard | debug | **PASS** | fails to run |
| 19 | L6 | assess-shapes-loop | code | **PASS** | - |

**Summary: 19/19 PASS, 0 failed, 0 skipped.** No exercise was omitted. No temporary harness remains in the repository (`rg oop_module2_coverage_probe` in `app.rs`: no match).

## 3. OOP feature coverage

| Feature | Implementation | Verified by |
|---|---|---|
| Classes and instances | `PyVal::Class(Arc<ClassData>)`, `PyVal::Instance(Arc<Mutex<InstanceData>>)`, identity equality | `oop_phase1_classes_instances_and_methods` |
| Constructors and method binding | `construct_instance` + `call_instance_method` bind `self` as first argument through `call_user_function` | oop_phase1 |
| Properties and setters | `MethodEntry { Plain \| Property(setter) }`, syntactic `@property` / `@x.setter`, data-descriptor precedence | `oop_phase2_properties_dunders_and_builtins` |
| Fixed dunder protocol | `__init__`, `__str__`, `__repr__`, `__eq__`, `__len__` only, implicit dispatch | oop_phase2 |
| `max()` / `isinstance()` | arg-validated builtins; isinstance by class identity/chain | oop_phase2 + oop_phase3 |
| Single inheritance | one base, immutable, depth <= 5, metaclass/multiple inheritance rejected | `oop_phase3_inheritance_class_attributes_and_polymorphism` |
| Inherited constructors | `__init__` resolved through the chain | oop_phase3 |
| Method overriding | child entry found before parent | oop_phase3 |
| `super()` | zero-arg only, resolved from a method-context stack `(defining class, instance)` | oop_phase3 |
| Polymorphism | one call site, per-class overrides in a loop | oop_phase3 |
| Class attributes and instance shadowing | attribute lookup: property -> instance -> class chain -> method error; assignment always instance-level | oop_phase3 |
| Shared mutable class attributes | in-place mutation write-back updates the class value; lesson L5 bug reproduced and its fix verified | oop_phase3 |

## 4. Security findings (classified)

### Critical / High / Medium
None.

### Low
1. **Class-attribute mutation is shared by design.** `a.members.append(x)` with no instance attribute updates the shared class value (Python-faithful in-place mutation; this is exactly the L5 teaching bug). It is not a bypass: it only ever touches student data in the class attribute map - never methods, bases or host state. Direct assignment (`obj.x = ...`) still shadows on the instance, and `A.x = ...` is rejected. Covered by tests.
2. **Iteration/aliasing divergence:** mutating a *copy* of a class attribute (`b = a.members; b.append(x)`) does not update the class, because container values are copied on read. This is the interpreter's existing value-semantics limitation, not a new OOP hole.
3. **Method/attribute name collision:** an instance attribute shadows a method for reads, but `obj.method()` still calls the method (Python would raise `TypeError`). No security impact.
4. **Class-attribute lock poisoning** would make the attribute temporarily invisible (`.ok()` path) instead of an error. Only reachable after an internal panic; no untrusted path can poison it.
5. **Arc cycles** from self-referential attributes are never freed (bounded by the step limit). Pre-existing Phase 1 limitation.

### Informational (deliberate protocol limits)
- Reflected `__eq__` is not attempted; `__str__`/`__repr__` are not used in f-strings or containers; truthiness does not consult `__len__`; `isinstance` accepts one class, not a tuple; no `repr()` builtin.

### Verified protections
- Introspection: every `__*` attribute read/write/call is rejected (reserved-name checks in the instance read, write, method-call and super paths).
- Host isolation: the closed `PyVal` enum carries no host pointers; methods are never values; class internals are not attribute-addressable.
- Descriptors: only the syntactic property/setter pair; no `__get__`/`__set__` protocol, no descriptor objects.
- `super()`: zero-arg only, top-of-stack context only, `SuperRef` exposes nothing; bare `super().x` rejected.
- Inheritance depth: `MAX_INHERITANCE_DEPTH = 5` enforced at class creation; chain walks defensively bounded.
- Recursion/stack: `MAX_OOP_CALL_DEPTH = 15` plus `MAX_CALL_DEPTH = 100`; recursive construction, methods and property accessors return controlled `RecursionError`.
- Resource limits: `MAX_SANDBOX_STEPS = 200_000`, output caps, class-method and attribute caps unchanged.
- Controlled errors: no `unwrap`/`expect`/`panic!` in the OOP code paths; locks are brief and never held across calls (no deadlock path).

## 5. Regression results

| Check | Result |
|---|---|
| `cargo test --features ssr` (full) | **exit 0** - 182 lib tests passed, 36 integration tests passed, 0 failed |
| Python Basics regression | `guided_sandbox_parity_solutions` (62 Basics solutions), `guided_sandbox_debug_starters_fail`, `guided_sandbox_documented_limits`, `guided_sandbox_module_2_3_features` - all ok |
| Phase 1 / 2 / 3 OOP tests | all ok |
| Node `python-curriculum.test.mjs` | 25 tests, 25 pass |
| Node `python-guided.test.mjs` | 14 tests, 14 pass |
| Node `python-learning.test.mjs` | 17 tests, 17 pass |
| `git diff --check` | exit 0 (CRLF notice only) |

## 6. Build results

| Check | Result |
|---|---|
| `cargo check --features ssr` | Finished, no errors (0.39 s incremental) |
| `cargo check --features hydrate --target wasm32-unknown-unknown` | Finished, no errors (0.27 s incremental) |
| rustfmt on `app.rs` (LF-normalised) | 0 diffs |

## 7. Known limitations

- Inherited property setters are not extended by `@x.setter` in a child; redefine the property.
- Class-body assignments evaluate in the enclosing scope, not a class namespace.
- `isinstance` accepts a single class only.
- Dunder dispatch is limited to print/str display, `==`, and `len()`; no f-string/container `__str__`, no truthiness via `__len__`, no reflected `__eq__`, no `repr()` builtin.
- No multiple inheritance, metaclasses, dataclasses, or dynamic class modification.
- Container values copy on read (aliasing differs from CPython), a pre-existing interpreter property.
- `round()` keeps integers for `ndigits >= 0`; the negative-ndigits path for very large integers still goes through `f64`.
- `Arc` cycles from self-referential attributes leak within the step bound.

## 8. Exact files changed

This audit changed nothing in the runner or tests. The Phase 3 worktree contains:
- `frontend/leptos-app/src/app.rs` - modified by Phases 1-3 (the only tracked file changed).
- Reference reports copied in: `docs/python-intermediate-module2-runner-readiness-audit.md`, `...-runner-phase1-report.md`, `...-phase1-review-phase2-readiness.md`, `...-runner-phase2-report.md`, `...-phase2-review-phase3-readiness.md`, `...-runner-phase3-report.md`.
- Created by this audit: `docs/python-intermediate-module2-final-acceptance-audit.md` (this file).

No lesson file, browser worker, UI, CSS, Supabase or database file was touched. No branch was staged, committed, pushed, merged, deployed, reset or rebased.

## 9. Final recommendation

**GO for student testing** in a controlled pilot. All 19 Module 2 exercises pass in the final runner, existing Basics behaviour is unchanged, builds and suites are green, and the security boundaries hold. The documented limitations are behavioural edges outside the Module 2 exercises; none blocks the course.