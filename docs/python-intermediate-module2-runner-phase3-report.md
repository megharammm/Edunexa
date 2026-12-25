# Python Intermediate Module 2 - OOP Runner Phase 3 Report

**Status:** Phase 3 implemented and verified in an isolated worktree. Not committed, not pushed.
**Date:** 2026-12-23
**Branch:** `feat/python-oop-runner-phase3`
**Worktree:** `D:\Edunexa-oop-phase3` (based on the Phase 2 worktree state, which contains the Phase 1 + Phase 2 implementation; transferred as a patch because none of it is committed)

Phase 3 scope: single inheritance, method resolution and overriding, `super()`, class attributes, polymorphism and `isinstance()` across the chain.

---

## 1. Object model and inheritance design

```
ClassData {
    name: String,
    methods: HashMap<String, MethodEntry>,   // Phase 2 descriptor model
    attributes: Mutex<HashMap<String, PyVal>>, // class-level data (shared)
    base: Option<ClassRef>,                    // single parent, immutable
}
ClassRef   = Arc<ClassData>                   // identity equality
InstanceData { class: ClassRef, attributes: HashMap<String, PyVal> }
InstanceRef  = Arc<Mutex<InstanceData>>
PyVal::Super(SuperRef { class: ClassRef, instance: InstanceRef })
```

- One base per class. `class B(A, C)` is rejected; `metaclass=` keywords are rejected.
- The base must already be a `PyVal::Class` from this workspace - host objects can never be inherited from, because all values are the closed `PyVal` set.
- Classes remain immutable after creation: the base and the method table never change. Only *class data attributes* can be updated through an in-place mutation write-back (see section 4).
- Identity is preserved: `ClassRef`/`InstanceRef` compare by `Arc::ptr_eq`.

## 2. Method-resolution behaviour

`find_method(class, name)` walks the chain child -> parent -> ... and returns the defining class plus the method. Depth is bounded by the creation-time limit, with a defensive counter so a cycle could never loop.

- Inherited methods: found on the ancestor.
- Overriding: the child's entry is found first.
- `self`: always the original receiver instance, even when the method is defined on a parent.
- Constructors: `__init__` is resolved through the chain, so a child without `__init__` inherits the parent's; a child with one overrides it (and can call `super().__init__(...)`).
- Properties: inherited getters/setters are resolved through the chain for both reads and writes.
- Methods are never exposed as attribute values (`A.f`, `obj.f` without a call and `obj.__init__` are all rejected).

## 3. super() implementation

- `super()` is evaluated only inside a method-like call: the interpreter keeps a stack of `(defining class, bound instance)` entries pushed by `call_method_entry` for constructors, methods, property accessors and dunders.
- Zero-argument form only; `super(A, self)` raises `TypeError: super() takes no arguments in this workspace.`
- Lookup starts at the base of the defining class and uses the same chain walk; the original instance stays `self`.
- `PyVal::Super` carries only those two references. It prints as `<super object>`, its `__*` attributes are rejected, and only call-position method lookup is supported (`super().x` as a bare value is rejected).
- Outside a method, `super()` raises a `PermissionError`.

## 4. Class attribute semantics

- `class Student: school = "SVCE"` stores class-level data (simple name assignments only).
- Lookup order on an instance: property (data descriptor) -> instance attribute -> class attribute (chain) -> method error -> `AttributeError`. Instance attributes shadow class attributes.
- Direct assignment `obj.school = ...` always creates an instance attribute; the class attribute is untouched (tested).
- Class attributes are readable through the class (`Student.school`), but methods are not.
- Shared update rule: an in-place mutation of an attribute that resolves to the class (`a.members.append(...)` with no instance attribute) writes back to the class attribute, so every instance sees it - this reproduces the Module 2 shared-list bug exactly, and the lesson's fix (initialising `self.members = []`) restores per-instance behaviour.
- Direct class-attribute assignment (`A.x = 5`) is rejected; there is no monkey-patching.

## 5. Polymorphism and isinstance()

- One loop over mixed instances dispatches each override correctly (`for shape in [Square(3), Circle(2)]`).
- `isinstance(x, C)` walks the instance's chain: true for the exact class and for any ancestor; false for unrelated classes and non-instances; `TypeError` for a non-class second argument.

## 6. Security boundaries

- No parent-chain introspection: `A.__bases__`, `obj.__class__`, `super().__class__` are rejected by the reserved-name rule.
- No arbitrary `super` object: resolution is limited to the class that defines the running method and the bound instance.
- No class internals exposed: method tables, bases and class data are never values; only data attributes are readable.
- Inheritance depth is capped (`MAX_INHERITANCE_DEPTH = 5`); a longer chain is rejected with "too deep or circular" (a true cycle is structurally impossible because a base must exist before the child, so the depth guard is the defensive enforcement).
- Recursive constructors, methods, properties and dunders remain bounded by `MAX_OOP_CALL_DEPTH = 15` and `MAX_CALL_DEPTH = 100`.
- Attribute/class mutation limits, `MAX_SANDBOX_STEPS`, output caps and the closed `PyVal` value model are unchanged. Locks are taken briefly and never across a call.
- All Phase 1 and Phase 2 protections are preserved.

## 7. Tests and results

New test `oop_phase3_inheritance_class_attributes_and_polymorphism`:
- 13 positive cases: inherited method with parent `self` binding; child `super().__init__`; inherited constructor; overriding; `super().method_name()`; self through base methods; polymorphic loop; `isinstance` child/parent/child/unrelated/non-instance; class attribute access through instance and class with shadowing; shared-list bug reproduction and its fix; inherited property + setter; the L4 Square/Rectangle example.
- 10 controlled failures: multiple inheritance, metaclass keyword, non-class base, excessive depth, `super()` outside a method, two-argument `super`, `A.__bases__`, `super().__class__`, `A.f`, and `A.x = 5`.

Two earlier cases in the Phase 1 test were updated because Phase 3 intentionally changed behaviour: the "inheritance rejected" case became "multiple inheritance rejected" and the "class-level data rejected" case became "annotated assignment still rejected". No test was deleted or weakened.

Final suite (`cargo test --features ssr`):

```
test result: ok. 182 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out
test result: ok. 36 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out
test result: ok. 0 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out
cargo test exit=0
```

Phase 1 and Phase 2 tests (`oop_phase1...`, `oop_phase2...`) and all `guided_sandbox_*` Basics regression tests stay green.

## 8. Actual Module 2 exercise coverage

Verified per exercise, not inferred from test counts: all 19 code/debug exercise solutions were extracted programmatically from the six lesson files and executed in the Rust sandbox with a temporary probe (removed afterwards). Result: **19/19 produce their lesson's expected output**:

| Lesson | Exercises | Result |
|---|---|---|
| L1 Classes and Objects | guided-rectangle, independent-temperature, debug-missing-self | 3/3 |
| L2 Methods, Class Attributes and Properties | guided-circle, independent-player-score, debug-property-recursion | 3/3 |
| L3 Dunder Methods | guided-money, independent-playlist, debug-str-returns-none | 3/3 |
| L4 Inheritance and Polymorphism | guided-square, independent-cat, debug-super-missing | 3/3 |
| L5 Composition and Dataclasses | guided-phone, independent-point, debug-shared-members | 3/3 |
| L6 Module 2 Assessment | assess-account, assess-temperature, assess-eq-guard, assess-shapes-loop | 4/4 |

The probe also found a real pre-existing gap: `round(9, 2)` returned `9.0` instead of `9`, which broke `assess-shapes-loop` expected output. Fixed minimally in the `round` builtin (integers stay integers when `ndigits` is not negative), matching CPython.

## 9. Other verification

| Check | Result |
|---|---|
| `cargo check --features ssr` | Finished, no errors (18.45s) |
| `cargo check --features hydrate --target wasm32-unknown-unknown` | Finished, no errors (12.89s) |
| rustfmt on `app.rs` (LF-normalised) | 0 diffs |
| Node suites | python-curriculum 25 pass, python-guided 14 pass, python-learning 17 pass |
| `git diff --check` | exit 0 |

## 10. Changed files

| File | Change |
|---|---|
| `frontend/leptos-app/src/app.rs` | The only source file changed (inheritance, class attributes, super, isinstance, round fix, tests) |
| `docs/python-intermediate-module2-runner-phase3-report.md` | This report (new) |

The five earlier reports were copied into the worktree for reference only.

## 11. Known limitations

- `@x.setter` is resolved only on the same class, not on an inherited property; redefine the property in the child to extend it.
- Class-body assignments are evaluated in the enclosing scope, not in a class namespace, so later class-body code cannot read earlier class attributes.
- Methods and class data share a name space only loosely: a data attribute shadows a method for reads, but a call still resolves the method.
- `isinstance` accepts a single class only, not a tuple of classes.
- `__eq__` does not attempt the reflected comparison; `__str__`/`__repr__` are not used in f-strings or containers; truthiness does not consult `__len__`.
- Direct class attribute assignment is unsupported by design (no monkey-patching).
- `round()` keeps integers for `ndigits >= 0`; the negative-ndigits path for very large integers still goes through `f64`.
- Existing Phase 1 limitations remain: `Arc` cycles from self-referential attributes leak within the step bound.

## 12. Remaining unsupported features

- Multiple inheritance, metaclasses, abstract base classes, dataclasses, `__hash__`/ordering/operator dunders beyond the fixed five, descriptors beyond property, and dynamic class modification.

## 13. Branch and worktree details

- Worktree: `D:\Edunexa-oop-phase3`.
- Branch: `feat/python-oop-runner-phase3`, created from `origin/develop @ 510db39` with the uncommitted Phase 1 + Phase 2 diff applied as a patch.
- The Phase 1 and Phase 2 worktrees were left untouched.
- No commit, push, merge, rebase or reset was performed; no lesson, worker, UI, Supabase or other worktree file was modified.