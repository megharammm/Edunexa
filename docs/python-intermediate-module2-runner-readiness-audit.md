# Python Intermediate Module 2 - OOP Runner Readiness Audit

**Status:** READ-ONLY audit. No code, lesson, runner or database changes were made.
**Date:** 2026-12-23
**Scope:** Can the Python execution systems run the actual OOP exercises in Python Intermediate Module 2, and what is the minimum safe work required?
**Reference revision inspected:** `origin/develop` @ `510db39` (temp worktree `.../Temp/opencode/edunexa-develop-preview`).

Legend: **Verified** = read directly from the source in this audit. **Assumed** = plausible but not proven. **Recommended** = a proposal, not existing behaviour.

---

## 1. Executive verdict

Module 2 cannot run as an interactive course on the current runner. The server-side lesson runner is a hand-written Rust Python-subset interpreter (`frontend/leptos-app/src/app.rs`) whose value model has no class or instance representation, whose statement dispatch has no `ClassDef` arm, and which explicitly rejects bare attribute reads such as `self.width`. The browser worker (`python-execution.worker.mjs`) is narrower still: its AST allowlist permits only expressions, assignments and `if`, with eight builtins, so none of the Module 2 exercises can run there either.

The lessons themselves are fine content: every solution executes correctly under real CPython 3.12 and produces the declared expected output (42/42 across Modules 1-2). The gap is purely in the execution engines.

Rough size: this is a **high-complexity** runner change (object model, descriptors, dunder protocol, inheritance), not a one-line `ClassDef` dispatch. The minimum viable support is described in section 10.

---

## 2. Actual Module 2 feature inventory

Extracted from the real starter code, solutions, expected outputs and checks of all six lesson files (not from titles). "Server" and "Worker" refer to the current engines as verified in this audit.

| # | Python feature / operation | Where it is used (lesson / step) | Server runner | Browser worker | Essential? |
|---|---|---|---|---|---|
| 1 | `class Name:` definition | L1 guided/indep/debug; L2 all; L3 all; L4 all; L5 all; L6 all | No | No | Essential |
| 2 | `__init__` constructor + `self` | All six lessons | No | No | Essential |
| 3 | Instance attribute store `self.x = v` | All six lessons | No | No | Essential |
| 4 | Instance attribute read `self.x` | All six lessons | No | No | Essential |
| 5 | Instance methods (`def area(self)`) | All six lessons | No | No | Essential |
| 6 | Instantiation with arguments (`Rectangle(3, 4)`) | All six lessons | No | No | Essential |
| 7 | Method call on an instance (`square.area()`) | L1-L6 | No | No | Essential |
| 8 | Augmented attribute assignment (`self.value += 1`) | L1 debug, L3 debug | No | No | Essential |
| 9 | Class attributes (incl. shared mutable list) | L2 debug, L5 debug | No | No | Essential |
| 10 | `@property` | L2 guided/debug, L6 | No | No | Essential |
| 11 | `@name.setter` | L2 independent, L6 | No | No | Essential |
| 12 | `__str__` | L3 guided/debug | No | No | Essential |
| 13 | `__eq__` | L3, L5, L6 | No | No | Essential |
| 14 | `__repr__` | L5 independent | No | No | Essential (L5) |
| 15 | `__len__` | L3 independent | No | No | Essential (L3) |
| 16 | `isinstance(obj, Class)` | L3, L5, L6 | No (not a builtin) | No | Essential |
| 17 | Inheritance `class Child(Parent)` | L4, L6 | No | No | Essential |
| 18 | `super().__init__(...)` | L4, L6 | No | No | Essential |
| 19 | Method overriding | L4, L6 | No | No | Essential |
| 20 | Polymorphism (shared method in a loop) | L4, L6 | No | No | Essential |
| 21 | Composition (`self.battery = Battery(100)`) | L5 guided | No | No | Essential (L5) |
| 22 | Delegation (`self.battery.drain(n)`) | L5 guided | No | No | Essential (L5) |
| 23 | `print(instance)` (dunder dispatch) | L3 | No | No | Essential |
| 24 | `len(instance)` | L3 | No | No | Essential |
| 25 | `==` on instances | L3, L5, L6 | No | No | Essential |
| 26 | f-strings in method bodies | L3, L4 debug, L5 | Yes (JoinedStr/FormattedValue) | No | Essential |
| 27 | Tuple comparison `(a, b) == (c, d)` | L5 independent | Assumed (Compare exists; tuple case untested) | No | Essential (L5) |
| 28 | `max()` | L2 independent, L6 | **No** (not in builtin allowlist) | No | Essential |
| 29 | `round()` | L6 | Yes | Yes | Used |
| 30 | `list.append()` | L2 debug, L5 debug | Yes | No (attribute calls rejected) | Used |
| 31 | `for` loop over instances | L4, L6 | Yes | No | Used |
| 32 | Default parameter (`balance=0`) | L6 assess-account | Yes | No | Used |
| 33 | Arithmetic incl. float division | All six lessons | Yes | **No** (`BinOp` not allowed) | Used |
| 34 | `@dataclass` / `field(default_factory=...)` | L5 read-only content only | No (imports blocked) | No | Optional (not executed) |

Every code, debug and assessment exercise requires items 1-8; therefore **0 of the Module 2 exercises can run in either engine today**.

---

## 3. Server-side runner capability matrix

Engine: `run_python_sandbox` (app.rs:8246) -> `parse_sandbox_suite` (app.rs:8094) -> `validate_suite` -> `Interp::exec_suite`.

| Capability | Status today | Evidence |
|---|---|---|
| Python parsing | Full Python grammar via `rustpython-parser 0.4` (ssr feature), so `ClassDef` parses fine | `Cargo.toml` dependency; `rustpython_parser::parse_program` (app.rs:8095) |
| Pre-execution AST validation | Second allowlist (`validate_expr`, app.rs:8010-8075) mirroring exec support | Verified |
| Statements | `Expr`, `Assign`, `AnnAssign`, `AugAssign`, `If`, `For`, `While`, `FunctionDef`, `Return`, `Break`, `Continue`, `Pass`, `Delete`; everything else -> `PERMISSION_NODE_MSG` | app.rs:5344-5490 |
| `ClassDef` | **Rejected** by the fallback arm | app.rs:5490 |
| Expressions | Constants, names, calls (by name or allowlisted method), subscript/slice, binops, unary, bool, compare, if-exp, list/tuple/set/dict, f-strings, list/dict comprehensions | app.rs:5497-5808 |
| Bare attribute read (`self.x`) | **Hard-rejected** with a `PermissionError` message | app.rs:5805 |
| Attribute assignment target | **Not supported** (only Name, Tuple, List, Subscript; Starred errors) | app.rs:5543-5568 |
| Attribute method calls | Only on builtin receivers (`list`, `tuple`, `dict`, `str`) with explicit method allowlists | `call_method_on` app.rs:6949; list at 6963-7485 |
| Value model | `PyVal::{None, Bool, Int, Float, Str, List, Tuple, Dict, Builtin(String), Func(String)}` - no class/instance/property/bound-method variants | app.rs:4860-4871 |
| Function model | `UserFunction { name, params, vararg, kwonly, kwarg, body }` stored per scope in `funcs`; no bound methods, no closures over instances | app.rs:5130-5138, 5140-5152 |
| Environment | Stack of `HashMap` scopes + parallel function maps; no object heap | app.rs:5141-5142 |
| Builtins | `print, str, int, float, bool, len, abs, round, range, list, tuple, dict, sum, sorted, enumerate, zip, reversed` - **no `max`, `min`, `isinstance`** | `call_builtin` app.rs:6231 |
| Stringification / dunders | `py_to_str`, `py_repr`, `format_value` switch on `PyVal`; no user-object `__str__`/`__repr__`/`__format__` dispatch | app.rs:4985, 6846 |
| `==` on objects | Builtin-type comparison only; no `__eq__` dispatch | `_compare` path |
| `len()` on objects | Builtin types only; no `__len__` dispatch | Verified via value model |
| `isinstance` | Not implemented | Builtin list above |
| Imports | Blocked | Subset message app.rs:4921 |
| Resource limits | `MAX_SANDBOX_STEPS=200_000`, output 4_000 chars / 200 lines, `MAX_CALL_DEPTH=100` (RecursionError message), code length limit, collection size limit | app.rs:4924-4935, 6121-6126, 5272 |
| Recursion | Supported for user functions (tested with `fact`) | app.rs test 13097+ |

**How Module 2 code currently fails, concretely:** `class Rectangle:` parses, `validate_suite`/`exec_suite` reject the `ClassDef`; even if dispatch were added, `self.width = width` would be rejected by the assignment target match, `return self.width * self.height` would be rejected by the attribute-read arm, and `print(Rectangle(3, 4).area())` would fail because `Rectangle` has no callable representation.

---

## 4. Browser worker capability matrix

File: `frontend/static/assets/python-execution.worker.mjs`; created by `python-runner.mjs` (7 s execution timeout, 60 s init); used by `dashboard-courses.js:1014` for the **Courses-page practice editor** (not the guided lessons, which post to the server endpoints `/guided-run`, `/project-run`, `/playground/run`).

| Capability | Status today | Evidence |
|---|---|---|
| Runtime | Real CPython via Pyodide (CDN) | worker line 1 |
| Pre-exec validation | AST allowlist before `exec` | worker lines 76-125 |
| Allowed nodes | `Module, Expr, Assign, AnnAssign, Name, Load, Store, Constant, Call, keyword, UnaryOp (UAdd/USub/Not), Compare (Eq/NotEq/Lt/LtE/Gt/GtE), BoolOp (And/Or), If, IfExp` | Verified |
| `ClassDef` / `FunctionDef` | **Not allowed** | Not in allowlist |
| `BinOp` (any arithmetic) | **Not allowed** | Not in allowlist |
| Loops, `AugAssign`, tuple/list literals, f-strings, attribute access in calls | **Not allowed** | Not in allowlist |
| Safe builtins | `print, str, int, float, bool, len, abs, round` | Verified |
| Limits | 20,000 char output cap, 1,000 AST nodes, 7 s timeout, 20,000 char source | Verified |

**Which Module 2 exercises can run there today: none.** Every Module 2 exercise needs `class`, `def` or arithmetic, all of which are rejected before execution.

**Are the two engines different in capability and restriction?** Yes - fundamentally:
- The **worker** is full CPython in the browser guarded by a strict *syntax* allowlist; it has almost no runtime sandboxing beyond the timeout/output caps, so the allowlist is the entire security boundary.
- The **server runner** is a hand-written Rust interpreter with a *runtime* security model: no host objects are reachable at all, plus step/depth/output limits.
Supporting OOP in one does **not** imply the other: the worker needs its AST allowlist extended (easy but security-sensitive since the runtime underneath is real CPython); the server needs object-model work in the interpreter.

---

## 5. Missing implementation dependencies

Adding `ClassDef` dispatch alone is **not sufficient** (Verified). Dependencies, in dependency order:

1. **Object model in `PyVal`** - class objects and instances. Recommended shape: `PyVal::Class(shared class)`, `PyVal::Instance(shared instance)`, `PyVal::BoundMethod { receiver, function }`, backed by `Rc<RefCell<...>>` tables with size guards. Must integrate with `Clone`, `py_type_name`, `py_to_str`, `py_repr`, `format_value`, comparison, and truthiness.
2. **Class execution** - `Stmt::ClassDef` arm that evaluates the body in a fresh class namespace, collects methods (with their decorators) and class attributes, resolves a single base class from the inheritance chain, and binds the class name in the enclosing scope.
3. **Attribute read** - replace the hard error at app.rs:5805 with a policy-checked lookup: user instance data -> class attribute -> base chain; builtin receivers keep the existing method allowlist.
4. **Attribute write** - extend assignment targets (app.rs:5543) for `instance.attr = value`, routed through a property setter when the class defines one.
5. **Method binding and calls** - when the receiver is an instance, look the method up on the class (or base chain), bind `self`, and run through `call_user_function` so `MAX_CALL_DEPTH` and step limits apply.
6. **Constructor call** - calling a class allocates an instance and invokes `__init__` (bound).
7. **Descriptor protocol** - `@property` / `@x.setter` stored per method and honoured on attribute read/write.
8. **Dunder protocol** - a fixed set dispatched implicitly: `__str__`/`__repr__` (print, f-strings, containers), `__eq__` (==), `__len__` (len() and truthiness). Everything else stays a reserved name.
9. **Inheritance and `super()`** - base chain, method resolution in the child-to-parent order, and a `super()` context that resolves statically to the declared base (no frame introspection).
10. **`isinstance()`** - plus the missing `max` builtin (used by L2/L6).
11. **Validation updates** - `validate_suite` must accept `ClassDef` and class-level `FunctionDef`, allow the six dunder names above while still reserving all other `__*` names, and validate decorators.
12. **Error messages** - `AttributeError: 'Rectangle' object has no attribute 'x'`, constructor argument errors, etc.
13. **Test corpus wiring** - the Intermediate lessons are not part of `all_guided_lessons()` (that is generated from Python Basics), so Module 2 parity tests need either wiring the Intermediate curriculum into the generator (a separate content/build decision) or standalone Rust test cases in app.rs.

**Dataclasses:** `@dataclass` requires importing a stdlib module. Imports are blocked by design, and Module 2 uses dataclasses in reading content only, so no dataclass support is required for the exercises. If runnable dataclass examples are ever wanted, the safe options are a builtin `dataclass` decorator or an explicit import allowlist - both larger decisions (Recommended: defer).

---

## 6. Security risks and recommended boundaries

Risks of extending the interpreter (Recommended analysis):

| Risk | Why it matters here | Recommended boundary |
|---|---|---|
| Arbitrary attribute access | `obj.__class__.__bases__[0].__subclasses__()` is the classic sandbox escape in real Python | Never expose introspection dunders on user objects. Allow only the fixed protocol set (`__init__, __str__, __repr__, __eq__, __len__`); deny `__class__, __dict__, __globals__, __bases__, __mro__, __subclasses__, __getattr__, __setattr__, __getattribute__, __del__` and every other `__*` name (the existing "reserved" rule already does this - keep it except for the protocol set) |
| Host runtime objects | Values must never carry Rust-side internals into Python | Keep the closed `PyVal` enum: no variant holds a host pointer, module or function trait object |
| Recursive/infinite calls | Property getters and methods can recurse | Reuse `MAX_CALL_DEPTH` and `MAX_SANDBOX_STEPS` for every method, constructor and property access; a self-referential property must produce the existing RecursionError message, not a Rust stack overflow |
| Inheritance complexity | MRO cycles and deep chains | Single inheritance only, base must already exist, maximum depth (e.g. 3), no metaclasses (`metaclass=` keyword rejected), no multiple bases |
| Object mutation | Shared class attributes and mutable instances | Count attributes per instance against `MAX_COLLECTION_ITEMS`; no monkey-patching: attribute assignment on a *class* object stays rejected; class body is evaluated once |
| Access to builtins | `type`, `object`, `vars`, `dir`, `getattr`, `setattr`, `globals`, `eval`, `exec` | Keep the explicit builtin allowlist; add only `max`/`min`/`isinstance` |
| Resource exhaustion | Instance graphs, long inheritance chains, big reprs | Existing step/output limits cover execution; add attribute and inheritance caps; repr/str output already goes through the output cap |
| Dynamic code | No `eval`/`exec` of student strings | Do not add them; the interpreter walks the parsed AST only |

Explicitly not recommended: delegating student code to unrestricted CPython `eval`/`exec`, or any design where a Python object can reach the Rust runtime.

---

## 7. Proposed implementation phases

Phase 0 - Design and tests first (Recommended): add failing tests for the Phase A examples below; document the protocol dunder set.

Phase A - Classes and instances (makes L1 runnable): `PyVal` class/instance variants, `ClassDef` execution (no bases), `__init__`, `self`, instance attributes (read/write), methods, bound calls, constructor calls, `py_type_name`/`py_to_str` defaults, `AttributeError` messages.

Phase B - Descriptors and dunder protocol (makes L2/L3 runnable): `@property`/setter, `__str__`, `__repr__`, `__eq__`, `__len__`, print/len/== dispatch, f-string integration, `max` builtin.

Phase C - Inheritance and isinstance (makes L4/L5/L6 runnable): single base chain, override, `super()` with a call-frame class context, `isinstance`, polymorphic loops, class-attribute lookup order.

Phase D - Hardening and regression: security boundary tests, the full Module 2 parity corpus, existing Basics parity re-run, documentation update.

Each phase is independently shippable and testable; Module 2 becomes fully runnable only after Phase C.

---

## 8. Test strategy

Proposed matrix (Recommended). "Existing harness" = the `run_sandbox_blocking` helper in `frontend/leptos-app/src/app.rs` tests (app.rs:13001).

**Positive execution + expected output** (actual Module 2 solutions):

| Test | Source | Expected |
|---|---|---|
| Rectangle area | L1 guided solution | `12` |
| Temperature | L1 independent solution | `212.0` |
| Counter debug | L1 debug fixed | `11` |
| Circle property | L2 guided solution | `12.56636` |
| Score setter clamp | L2 independent solution | `0` |
| Money display/equality | L3 guided solution | `Rs 75` then `True` |
| Playlist len/eq | L3 independent solution | `2`, `True`, `False` |
| Square inheritance | L4 guided solution | `9` then `square` |
| Cat polymorphism | L4 independent solution | `Rex Woof`, `Mia Meow` |
| Phone composition | L5 guided solution | `Pixel: 80% left` |
| Point dataclass-like | L5 independent solution | `True`, `Point(x=1, y=2)` |
| Assessment solutions | L6 (4 code/debug steps) | `120/120`, `-273.15/25`, `True/False`, `circle 12.57/square 9` |

**Invalid syntax / unsupported feature tests:** `class A(metaclass=type)` rejected; multiple bases rejected; 4-level inheritance rejected; `import dataclasses` still rejected; `class A: x = 1` then `A.x = 2` rejected; `def __getattr__` rejected; `obj.__class__` rejected.

**Security boundary tests:** `__class__`, `__dict__`, `__globals__`, `__bases__`, `__subclasses__` all rejected; function objects expose no attributes; self-referential `@property` yields RecursionError (not a crash); mutually recursive methods hit `MAX_CALL_DEPTH`; a loop creating large instances stops at the step/collection limit; output flooding stops at the output limit.

**Regression tests (existing beginner functionality):** keep and re-run `guided_sandbox_parity_solutions` (62 Basics solutions), `guided_sandbox_debug_starters_fail`, `guided_sandbox_documented_limits`, `guided_sandbox_module_2_3_features`, `sandbox_output_limit_aborts_run_distinct_from_timeout`, and `sandbox_request_ignores_client_supplied_assessment_data` (main.rs:1077). The JS worker's own allowlist behaviour should also be re-checked if its tests exist.

**Files to extend:** `frontend/leptos-app/src/app.rs` test module (the `guided_sandbox_*` group) and, if the Intermediate content is later wired into the generated curriculum, the parity corpus itself. New standalone tests are needed for the object model because Intermediate lessons are currently outside `all_guided_lessons()`. No tests were implemented in this audit.

---

## 9. Estimated complexity

**High.**

Reasons (Verified basis): the interpreter has no object model at all (`PyVal` is a closed enum of primitives); attribute reads and writes are not just unsupported but explicitly forbidden in two places; methods require binding machinery in the call path; properties and dunders require descriptor and protocol layers; inheritance requires a class context for `super()`; and every new surface is a security boundary in an educational sandbox that must stay a closed subset of Python. It is a multi-phase change of roughly the scale of the existing guided lesson interpreter itself, with a large test surface, rather than a localized feature.

---

## 10. Recommendation - minimum viable support

Before Module 2 can be offered as an interactive course (Recommended):

1. Server runner: Phases A-C above (classes, instances, `__init__`, attributes, methods, properties, the five protocol dunders, single inheritance with `super()`, `isinstance`, `max`), with the security boundaries of section 6 enforced and tested.
2. Browser worker: either extend its AST allowlist for the practice playground (`ClassDef`, `FunctionDef`, `BinOp`, `Attribute` calls, `AugAssign`, f-strings) with the corresponding security review, **or** keep the worker as-is and route Module 2 practice to the server runner. The two engines have separate security models, so this is a separate decision.
3. Dataclasses: not required for the current exercises (read-only content); defer.

Until then Module 2 remains reviewable content, not an interactive course.

---

## Appendix - files inspected in this audit

- `frontend/static/assets/python-intermediate-curriculum/module2-lesson-01.mjs` ... `module2-lesson-06.mjs` (all six lessons, full contents)
- `frontend/static/assets/python-intermediate-curriculum/OUTLINE.md` (Module 2 section)
- `frontend/leptos-app/src/app.rs` (PyVal model 4860-4871, limits 4921-4935, Interp 5113-5180, statement dispatch 5344-5490, assignment targets 5543-5568, expression evaluation 5497-5808, method calls 6075-6215, builtins 6231-6948, builtin-type method allowlists 6949-7485, validation 7960-8075, sandbox harness 8084-8250, sandbox tests 13001-13140)
- `frontend/leptos-app/src/main.rs` (sandbox request handling and tests)
- `frontend/leptos-app/Cargo.toml` (rustpython-parser 0.4 under ssr)
- `frontend/static/assets/python-execution.worker.mjs` (AST allowlist and output limits)
- `frontend/static/assets/python-runner.mjs` (worker lifecycle, 7 s timeout)
- `frontend/static/assets/dashboard-courses.js` (worker consumer, practice editor)

**Checks performed:** read-only source inspection, AST/dispatch cross-referencing, allowlist extraction, and comparison of actual lesson code with runner capabilities. No build, no code execution against the runners, and no file changes other than this report.