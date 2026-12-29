# Java Advanced - Curriculum Outline

Course: **Java Programming - Advanced** (new course)
Prerequisite: Java Intermediate (or equivalent comfort with inheritance, polymorphism, interfaces, exceptions, generics basics and the core collections)
Final project: **Concurrent Movie Stats Pipeline**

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

## Module 1 - Generics and Functional Java
1. **Generics Fundamentals** - type parameters, generic classes and methods, bounds. *(drafted)*
2. **Wildcards and Erasure** - `? extends`, `? super`, what the compiler erases.
3. **Lambdas and Functional Interfaces** - behaviour as values, the standard interfaces.
4. **The Stream API** - pipeline thinking: source, intermediate, terminal operations.
5. **Optional and Records** - modelling absence and immutable data.
6. **Module 1 Assessment**

## Module 2 - Collections and Performance
1. **Choosing Collections** - List vs Set vs Map implementations and costs.
2. **equals and hashCode Contracts** - hashing done right.
3. **Ordering** - Comparable, Comparator, thenComparing chains.
4. **Big-O of Everyday Operations** - what each structure costs and why.
5. **Module 2 Assessment**

## Module 3 - Concurrency
1. **Threads and Executors** - tasks, thread pools, never raw threads at scale.
2. **Synchronization and Visibility** - shared state, happens-before, volatile.
3. **Concurrent Collections** - blocking queues, concurrent maps.
4. **Asynchronous Patterns** - CompletableFuture pipelines.
5. **Module 3 Assessment**

## Module 4 - The JVM and Quality
1. **Memory and GC Basics** - generations, allocation cost, leaks via references.
2. **Measuring Before Optimizing** - JFR-style thinking, microbenchmark pitfalls.
3. **Testing Concurrent Code** - deterministic seams for hard-to-test paths.
4. **Final Project: Concurrent Movie Stats Pipeline**

---

## Final Project - Concurrent Movie Stats Pipeline

Build a program that processes movie rating files concurrently and reports statistics.

Required features:
- `record` types for Movie and Rating; parse with validated factory methods.
- Read several rating files through a fixed thread pool; merge results safely.
- Stream pipelines for aggregations: per-genre averages, top-N movies, busiest rater.
- A custom collector or groupingBy downstream for the report format.
- CompletableFuture fan-out for one independent enrichment step.
- Deterministic ordering in the final report; clear failure handling for malformed rows.

Milestones mapped to modules:
| Milestone | Uses |
|---|---|
| 1. Records + generic Result<T> container | Module 1 |
| 2. Stream aggregation report | Modules 1-2 |
| 3. Thread-pool ingestion of rating files | Module 3 |
| 4. Profiling notes + final polish | Module 4 |

---

## Content conventions (mirrors Python Basics V2)
- One lesson = one `.mjs` guided content module + one `LessonSpec` with 5-8 scenes.
- Scene kinds only `Explain`, `Quiz`, `Code`, `Appendix`.
- No new visuals: reuse existing `VisualSpec` variants or `None`.
- Every lesson ends with a knowledge check and a summary of common mistakes.
- Java content targets Java 21 (LTS).
