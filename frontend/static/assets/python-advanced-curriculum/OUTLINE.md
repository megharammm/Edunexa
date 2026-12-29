# Python Advanced - Curriculum Outline

Course: **Python Programming - Advanced** (separate course from Python Basics and Intermediate)
Prerequisite: Python Intermediate (or equivalent comfort with functions as values, OOP, exceptions, modules and core data structures)
Final project: **Concurrent Log Analysis and Reporting Service**

This course reuses the Python Basics V2 content pipeline exactly: each lesson is a
guided content module (`.mjs`, source of truth) plus a V2 `LessonSpec` scene sequence
(`Explain / Quiz / Code / Appendix`). No new UI, components or interaction types are
introduced. All code activities execute through the existing Python runner.

---

## Module 1 - Advanced Function Machinery
1. **Decorators in Depth** - the `@` protocol, wrappers that forward arguments, `functools.wraps`. *(drafted)*
2. **Advanced Signatures** - keyword-only and positional-only parameters, `*args`/`**kwargs` forwarding.
3. **Closures, Scope and Late Binding** - LEGB in practice, `nonlocal`, loop capture pitfalls.
4. **The functools Toolbox** - `partial`, `lru_cache`, `reduce`, `singledispatch`.
5. **Iterators, Generators and itertools** - custom iterators, streaming pipelines, `groupby`/`islice`.
6. **Module 1 Assessment** - mixed reading, debugging and independent coding.

## Module 2 - Classes at Depth
1. **Dataclasses Beyond Defaults** - `field`, `frozen`, `__post_init__`.
2. **Protocols and ABCs** - structural vs nominal typing, `runtime_checkable`.
3. **Dunder Methods in Depth** - `__init_subclass__`, comparisons, hashing protocols.
4. **Instance Layout** - `__slots__`, attribute lookup order, memory behaviour.
5. **Descriptors and the Property Machinery** - how `@property` actually works.
6. **Module 2 Assessment**

## Module 3 - Modules, Packaging and Tooling
1. **Import System Internals** - `sys.modules`, finders and loaders, circular imports.
2. **Packaging and Entry Points** - `pyproject.toml`, console scripts.
3. **Type Hints in Practice** - annotating real APIs, `Protocol`, generics.
4. **Testing with pytest** - fixtures, parametrize, raising tests.
5. **Logging and Configuration** - loggers, handlers, environment-driven settings.
6. **Module 3 Assessment**

## Module 4 - Concurrency and Parallelism
1. **Threads and the GIL** - what parallelism is actually possible.
2. **multiprocessing** - process pools, pickling boundaries, shared state.
3. **asyncio Foundations** - the event loop, `async`/`await`, coroutines.
4. **Async Patterns** - `gather`, queues, timeouts and cancellation.
5. **Choosing a Concurrency Model** - IO-bound vs CPU-bound decision rules.
6. **Module 4 Assessment**

## Module 5 - Performance and Profiling
1. **Measuring Before Optimizing** - timing, `cProfile`, hotspot reading.
2. **Algorithms in Practice** - Big-O in real code paths.
3. **Memory and Allocation** - references, `__slots__`, allocation costs.
4. **Caching Strategies** - `lru_cache`, invalidation, when not to cache.
5. **The Optimisation Workflow** - measure, change, re-measure, keep or revert.
6. **Module 5 Assessment**

## Module 6 - Parsing and Data Formats
1. **Regex in Practice** - greedy vs lazy, groups, `finditer` streaming.
2. **Structured Text** - CSV and JSON round trips with edge cases.
3. **Binary Data with struct** - packing, unpacking, endianness.
4. **Dates and Time Zones** - `datetime`, `zoneinfo`, aware vs naive.
5. **Validation at the Boundary** - parsing untrusted input safely.
6. **Module 6 Assessment**

---

## Final Project - Concurrent Log Analysis and Reporting Service

Build a service that ingests web-server logs, analyses them and reports on them.

Required features:
- Stream large log files with generators (no full-file loads).
- Parse lines with a validated regex and report malformed rows.
- Aggregations: per-level counts, per-hour counts, top endpoints.
- Memoize repeated lookups with `functools.lru_cache`.
- A thread-pool worker for multi-file ingestion and an asyncio variant.
- A profiling pass with documented bottleneck findings and one optimisation.
- Typed, packaged layout with pytest tests for the parsing and aggregation layers.

Milestones mapped to modules:
| Milestone | Uses |
|---|---|
| 1. Decorator-driven instrumentation and logging | Module 1 |
| 2. Typed record classes for log entries | Module 2 |
| 3. Installed CLI entry point with logging config | Module 3 |
| 4. Concurrent ingestion (threads + asyncio) | Module 4 |
| 5. Profiled and optimised aggregation hot path | Module 5 |
| 6. Regex log grammar + strict boundary validation | Module 6 |

---

## Content conventions (mirrors Python Basics V2)
- One lesson = one `.mjs` guided content module + one `LessonSpec` with 5-8 scenes.
- Scene kinds only `Explain`, `Quiz`, `Code`, `Appendix`.
- Code scenes either reuse a guided step (`CodeSpec::Curriculum { step_id }`) or an owner-approved
  authored activity; assessment checks stay server-only.
- No new visuals: reuse existing `VisualSpec` variants or `None`.
- Every lesson ends with a knowledge check and a summary of common mistakes.
