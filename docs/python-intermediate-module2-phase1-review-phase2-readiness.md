# Python Intermediate Module 2 - Phase 1 Final Code Review & Phase 2 Readiness

**Type:** Read-only review. No implementation was modified.
**Date:** 2026-12-23
**Worktree:** `D:\Edunexa-oop-phase1` · **Branch:** `feat/python-oop-runner-phase1` · **Base:** `origin/develop @ 510db39`
**Reviewed diff:** `frontend/leptos-app/src/app.rs`, 532 insertions / 38 deletions (the only tracked file changed).
**Report reviewed:** `docs/python-intermediate-module2-runner-phase1-report.md`

Legend: **Verified** = confirmed from source/tests during this review. **Observed** = a concrete behaviour or risk seen in the code. **Recommended** = proposal only.

---

## 1. Phase 1 code review verdict

**PASS with GO for Phase 2** (no critical or high security findings).

The object model is minimal and consistent with the interpreter's existing architecture:

| Review area | Finding (Verified) |
|---|---|
| `PyVal::Class` / `PyVal::Instance` | Closed enum variants: `Class(Arc<ClassData>)` (name + method map, immutable) and `Instance(Arc<Mutex<InstanceData>>)` (class + attribute map). No host pointers, no open dictionaries. |
| Identity | `PartialEq` for `ClassRef`/`InstanceRef` is `Arc::ptr_eq`; `==`/`is` on objects therefore behave like Python's default identity. |
| Constructor / `__init__` | `construct_instance` allocates the instance, binds it as the first argument and calls the class's `__init__` through `call_user_function`; `__init__` errors are re-labelled with the class name. A class without `__init__` accepts no arguments. |
| Method binding / `self` | `call_instance_method` looks the method up on the class and prepends the receiver instance; `self` is an ordinary first parameter. |
| Attribute read/write | Read: `eval` Attribute arm - instance data attribute, else a clear error for methods, else `AttributeError`. Write: `assign_target` Attribute arm. `x.y += v` works through the existing read-then-write AugAssign path. |
| State isolation | One attribute map per instance; the tests show two instances never share state. |
| OOP recursion | `enter_oop_call` bounds constructor/method frames at `MAX_OOP_CALL_DEPTH = 15`, decremented on every path. The shared `MAX_CALL_DEPTH = 100` is unchanged. |
| Locking | `Mutex` guards are taken only for single map operations (`class()`, attribute read/write). No guard is held across a call, and no two locks are nested - **no deadlock path found**. Poisoning (only possible after an internal panic) maps to a `RuntimeError` message. |
| Execution limits | `bump()` still runs for every statement and call; output limits unchanged. The OOP depth bound is an *additional* stricter limit, not a weaker one. |
| Error handling | Unsupported syntax returns `PermissionError`/`AttributeError`/`TypeError`/`RecursionError` strings; nothing unwraps to a panic. |
| Host object exposure | None found: methods never become values, classes are not attribute-addressable, and every stored value is a `PyVal`. |

Fresh test evidence during this review: `oop_phase1_classes_instances_and_methods ... ok` and all four `guided_sandbox_*` tests pass (parity corpus, debug starters, documented limits, module 2-3 features).

## 2. Report-versus-code discrepancies

None material (Verified). Every quantitative claim in the Phase 1 report matches the code: `MAX_CLASS_METHODS = 100`, `MAX_OOP_CALL_DEPTH = 15`, attribute cap = `MAX_COLLECTION_ITEMS`, identity equality, `print(instance)` showing a stable label, and the "no dunder dispatch in Phase 1" limitation. The report's statement that locks are never held across calls is confirmed by the four instance-lock call sites.

Minor wording note only: the report says "only single-level method calls through instances exist". The code actually supports arbitrary method-to-method chains through `self` (tested), so the report understates a supported capability - not a defect.

## 3. Security findings (classified)

| # | Severity | Finding | Basis |
|---|---|---|---|
| 1 | **Info** | Introspection blocked: `__*` attribute names are rejected in reads, writes and method calls; class attributes are not reachable through instances or classes. | Verified in source + tests (`a.__class__`, `a.__dict__ = {}`). |
| 2 | **Info** | No unsupported dunder invocation: only `__init__` may be defined; `obj.__init__()` is rejected; methods are not values. | Verified. |
| 3 | **Info** | Recursion is bounded: `MAX_OOP_CALL_DEPTH = 15` plus `MAX_CALL_DEPTH = 100`; a native stack overflow was observed at the old limit during development and is now impossible through OOP frames (tested). | Verified by test. |
| 4 | **Low** | `obj.method()` always calls the method even when an instance attribute of the same name exists; Python would raise `TypeError: 'int' object is not callable` because attribute lookup shadows the method. | Observed in `call_instance_method` (method map only). No security impact. |
| 5 | **Low** | Self-referential attributes (`self.me = self`) create `Arc` cycles that are never freed; memory is bounded by the step limit but leaked per run. | Observed (documented in the Phase 1 report). Same failure mode as deeply nested containers on drop. |
| 6 | **Low** | The per-instance attribute cap equals `MAX_COLLECTION_ITEMS` (100,000); combined with 200k steps the worst case is tens of MB per run. | Observed constants. Consistent with existing container caps. |
| 7 | **Info** | Recursive drop of long object chains could overflow the stack at extreme lengths - the same pre-existing property of nested lists/tuples/dicts, not new to OOP. | Static analysis. |

No ways were found to reach host runtime objects, blocked introspection attributes, arbitrary descriptors, or to exceed the execution-step limit.

## 4. Compatibility findings

- **Only `app.rs` changed** (Verified with `git status`): the browser worker, UI, CSS, Python Basics, Module 1, Module 2 lessons, Supabase and migrations are untouched.
- **No limit was weakened**: `MAX_CALL_DEPTH`, `MAX_SANDBOX_STEPS`, output limits and the AST validator are unchanged; the OOP bound is additive.
- **Existing coverage intact**: 180 lib + 36 integration tests pass, including the Basics parity corpus (62 solutions) and the documented-limits tests; no test was removed or weakened.
- Full builds in Phase 1: `cargo check --features ssr` and `cargo check --features hydrate --target wasm32-unknown-unknown` both finished without errors; `rustfmt` on `app.rs` shows 0 diffs versus the origin/develop baseline.

## 5. Exact Phase 2 feature requirements (from the actual lesson files)

### Properties
| Lesson / step | Requirement |
|---|---|
| L2 `guided-circle` | `@property def area` read as `Circle(2).area` **without calling**; value recomputed from `self.radius` on every read. |
| L2 `independent-player-score` | `@score.setter`; setter stores a clamped value in `self._score`; needs the `max()` builtin. |
| L2 `debug-property-recursion` | The buggy getter `return self.balance` must fail with a **RecursionError** (not the current PermissionError); the fixed getter returns `self._balance`. |
| L6 `assess-temperature` | `@celsius.setter` clamping with `max(-273.15, value)`; reading `t.celsius` goes through the getter. |

Required behaviour: reading a property invokes the getter; assigning to it invokes the setter; assigning to a getter-only property is an error; recursion through property access is bounded like other OOP calls.

### Dunder methods actually used in Module 2 (exact list, nothing more)
| Method | Used by |
|---|---|
| `__init__` | All six lessons |
| `__str__` | L3 `guided-money` (`print(wallet)` -> `Rs 75`), L3 `debug-str-returns-none` |
| `__eq__` | L3 `guided-money`, L5 `independent-point`, L6 `assess-eq-guard` |
| `__len__` | L3 `independent-playlist` (`len(mix)`) |
| `__repr__` | L5 `independent-point` (`print(Point(1, 2))` falls back to `__repr__`) |

No other dunder method is needed: no `__hash__`, `__lt__`, `__add__`, `__bool__`, `__contains__`, `__iter__`, `__enter__` or `__getattr__` appears in any Module 2 exercise or solution. `__str__` is only used by `print`; `__repr__` only by direct `print` fallback (not inside containers); `__eq__` only by `==`; `__len__` only by `len()`.

Non-dunder builtins also required by the solutions: `isinstance()` (L3, L5, L6 equality guards) and `max()` (L2, L6).

## 6. Recommended minimal descriptor design

**Data model**
```
struct MethodEntry {
    function: UserFunction,
    access: MethodAccess,
}
enum MethodAccess {
    Plain,
    Property { setter: Option<UserFunction> },
}
ClassData.methods: HashMap<String, MethodEntry>
```

**Class execution** recognises exactly two decorator forms syntactically:
- `@property` on a method -> `Property { setter: None }`
- `@<method>.setter` -> must find an existing `Property` for `<method>` and attach the setter; otherwise a controlled error.
- Any other decorator keeps the existing `PermissionError`.

No `__get__`/`__set__` protocol, no descriptor objects as values, no `functools`, no host objects: a property is a fixed pair of optional student functions known to the interpreter.

**Attribute access on instances**
- Read: property -> call getter with `[instance]`; else data attribute; else the existing method-not-a-value error.
- Write: property with setter -> call setter with `[instance, value]`; property without setter -> `AttributeError: property 'x' of 'A' object has no setter`; else data attribute.
- Every property call goes through `enter_oop_call`, so recursion yields `RecursionError`.

**Dunder dispatch (fixed set only)**
- `__str__` / `__repr__`: a `&mut self` display helper used by `print` (and by f-string formatting after pre-converting instance arguments); fallback order `__str__` -> `__repr__` -> `A object`.
- `__eq__`: in the Compare path for `==`/`!=` when the left side is an instance and the class defines `__eq__`; otherwise identity as today.
- `__len__`: in the `len()` builtin; must return a non-negative `Int`. Truthiness stays default-true in Phase 2 (documented limitation; no lesson depends on it).
- `isinstance(value, Class)` builtin via class identity, and a `max()` builtin for two or more numbers/strings.
- Dunder names are never reachable through attribute syntax - only implicitly.

**Validation updates**: class-body decorators limited to `property` and `<name>.setter`; method names limited to `{__init__, __str__, __repr__, __eq__, __len__}`; all other `__*` names remain reserved.

## 7. Phase 2 test matrix

Positive (actual lesson examples):
1. `Circle(2).area` -> `12.56636` (property read, no brackets).
2. Property recomputes after `radius` changes.
3. `Player` setter clamp -> prints `0`; `Temperature` setter -> `-273.15` then `25`.
4. `Money` prints `Rs 75` and `Money(75) == Money(75)` -> `True`.
5. `Tag` `__str__` starter (print instead of return) -> controlled `TypeError`.
6. `Playlist` -> `len(mix)` is `2`, equality `True` then `False`.
7. `Point` with only `__repr__` -> prints `Point(x=1, y=2)`.
8. `Version(1) == 3` -> `False` (isinstance guard), `Version(1) == Version(1)` -> `True`.

Negative / unsupported:
9. Assigning to a getter-only property -> `AttributeError`.
10. Getter returning `self.balance` -> `RecursionError`; setter assigning `self.score` -> `RecursionError`.
11. `@staticmethod`, `@classmethod`, `@lru_cache` or any other decorator -> `PermissionError`.
12. `__getattr__`, `__setattr__`, `__hash__`, `__lt__` definitions -> `PermissionError`.
13. `obj.__str__` direct access -> `PermissionError`; `A.__str__` -> `PermissionError`.

Security boundaries:
14. Property getter cannot reach `__class__`, `__dict__`, `__globals__` (same reserved-name rule inside method bodies).
15. Property returning another instance's attribute only through an explicit reference (normal Python semantics), no implicit cross-instance access.
16. Deep property recursion still returns `RecursionError`, never a native crash.

Regression:
17. All Phase 1 OOP tests and the full Basics suite (`guided_sandbox_parity_solutions`, debug starters, documented limits, module 2-3 features) stay green.
18. Hydration/wasm check and Node suites unchanged.

## 8. Go / No-Go for Phase 2

**GO.** No critical or high-severity security issue was found; the Phase 1 implementation matches its report and preserves the existing security model and limits. Phase 2 is a contained extension: a fixed two-decorator descriptor and a five-method dunder set, all dispatched through the existing call machinery and the OOP depth guard.

Conditions carried into Phase 2: keep the fixed allowlists (no general descriptor protocol), keep the reserved-name rule for every dunder outside the fixed set, and keep all property/dunder calls under `enter_oop_call`.