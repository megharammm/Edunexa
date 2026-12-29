import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "Iterators and Visitor Patterns in C",
  minutes: 35,
  objectives: [
    "Distinguish a visitor (behaviour passed to data) from an iterator (data traversal abstracted over containers).",
    "Implement apply_each traversal that calls a Visitor with each element and a caller-supplied context pointer.",
    "Use a context struct instead of globals so visitors carry accumulator and search state.",
    "Implement an early-stop visitor whose return value ends traversal, and diagnose an off-by-one bound that skips the last element."
  ],
  prerequisites: [
    "C Advanced Module 2 Lessons 1-4: callbacks, linked lists, dynamic arrays and void * boundaries.",
    "Comfort with structs as state bundles passed by pointer."
  ],
  steps: [
    read("hook", "Pass the behaviour to the data", `
C has no closures and no lambdas, but a traversal does not need them. Two related ideas pass behaviour over data without hard-coding what happens per element:

- A **visitor** is a callback the container calls once per element. The traversal code stays in one place; the per-element action arrives as a function pointer parameter.
- An **iterator** abstracts the walk itself: index-stepping for an array, \`next\`-following for a list. Both containers can present the same visiting loop even though their links differ.

\`\`\`c
typedef void (*Visitor)(int value, void *ctx);

void apply_each(const int *data, size_t n, Visitor visit, void *ctx) {
    for (size_t i = 0; i < n; i++) {
        visit(data[i], ctx);     /* the action is chosen by the caller */
    }
}
\`\`\`

\`apply_each\` knows nothing about sums, printing or searching. It knows the contract: for each element, in order, call \`visit\` with the value and the context. Swap the visitor and the same walk sums, counts, prints or copies - behaviour is data (a function pointer), supplied per call.
`),
    read("pattern", "The context pointer replaces the closure", `
A visitor often needs somewhere to put results: a running total, a count, a destination vector. Convention gives it one \`void *ctx\` parameter, and the caller passes the address of their own state:

\`\`\`c
void add_to_sum(int value, void *ctx) {
    int *total = ctx;        /* cast at the boundary: ctx IS an int* here */
    *total += value;
}

int total = 0;
apply_each(data, n, add_to_sum, &total);   /* total is now the sum */
\`\`\`

Three habits make this safe:

- **No globals.** State travels in \`ctx\`; two traversals with different contexts cannot interfere, and the same visitor is reusable and re-entrant. A global accumulator would silently corrupt nested or repeated traversals.
- **Cast once, first line.** The concrete type of \`ctx\` exists only by the caller's promise; the visitor's first statement names it (\`int *total = ctx;\` or \`FindCtx *fc = ctx;\`). Every later use is typed.
- **Const where read-only.** \`apply_each\` takes \`const int *data\` because walking and visiting need not modify the container. A visitor that legitimately mutates elements takes a non-const element type - that promise belongs in its signature.

For multi-field state, the context is a struct (\`threshold\`, \`found_value\`, \`found\`) cast in the visitor - the same pattern scaled up.
`),
    read("apply", "Early stop, mutation and ownership", `
Two refinements cover most real traversals.

**Early stop.** A \`void\` visitor cannot end the walk. Searching needs a return channel, so the contract changes to \`int (*StopVisitor)(int, void *)\`: return 1 to continue, 0 to stop. The traversal honours it immediately:

\`\`\`c
void traverse_until(const int *data, size_t n, StopVisitor visit, void *ctx) {
    for (size_t i = 0; i < n; i++) {
        if (visit(data[i], ctx) == 0) {
            break;             /* visitor said stop: leave now */
        }
    }
}
\`\`\`

**Mutation during the visit.** A visitor that inserts into or deletes from the very container being walked can invalidate the cursor (a freed node, a reallocated array buffer). Read-only visitors over \`const\` data avoid this by construction; mutating visitors must be designed with the iterator's invalidation rules stated, or the walk collected into a separate pass.

**Ownership.** Traversal borrows: \`apply_each\` frees nothing and owns nothing. The caller keeps ownership of the container and its nodes/buffer and destroys them after the walk - the Lesson 2 and Lesson 3 rules are unchanged by who performed the visit.
`),
    code("guided-apply", "Walk the array, call the visitor", {
      prompt: "Complete apply_each so it calls visit(data[i], ctx) for every element in order. main passes add_to_sum with the address of total, applies it to {1, 2, 3, 4, 5} and prints the sum.",
      instructions: [
        "Loop i from 0 while i < n - the same bound as every array walk.",
        "Call visit with data[i] and the untouched ctx, in that order.",
        "Do not add to any total here - the visitor (already written) owns that."
      ],
      starterCode: `#include <stddef.h>
#include <stdio.h>

typedef void (*Visitor)(int value, void *ctx);

void apply_each(const int *data, size_t n, Visitor visit, void *ctx) {
    /* For each i in [0, n): call visit(data[i], ctx). */
}

void add_to_sum(int value, void *ctx) {
    int *total = ctx;
    *total += value;
}

int main(void) {
    int data[] = { 1, 2, 3, 4, 5 };
    int total = 0;
    apply_each(data, 5, add_to_sum, &total);
    printf("%d\\n", total);
    return 0;
}`,
      expectedOutput: "15",
      expectedBehaviour: "add_to_sum runs once per element (1+2+3+4+5), accumulating through the ctx pointer; total prints 15.",
      hints: [
        "ctx is forwarded unchanged - apply_each must not cast, dereference or store it.",
        "The loop bound i < n visits every element including the last; i < n - 1 would skip one (the debug bug).",
        "add_to_sum is already complete: your job is only the walk that calls it."
      ],
      solution: {
        code: `#include <stddef.h>
#include <stdio.h>

typedef void (*Visitor)(int value, void *ctx);

void apply_each(const int *data, size_t n, Visitor visit, void *ctx) {
    for (size_t i = 0; i < n; i++) {
        visit(data[i], ctx);
    }
}

void add_to_sum(int value, void *ctx) {
    int *total = ctx;
    *total += value;
}

int main(void) {
    int data[] = { 1, 2, 3, 4, 5 };
    int total = 0;
    apply_each(data, 5, add_to_sum, &total);
    printf("%d\\n", total);
    return 0;
}`,
        explanation: "apply_each indexes the array and calls the supplied Visitor once per element, forwarding ctx untouched each time. add_to_sum casts ctx to int * and accumulates 1+2+3+4+5 = 15 into the caller's total - traversal and action stay in separate functions."
      },
      support: {
        simpler: "The walk delivers each value; the visitor decides what it means.",
        example: `for (size_t i = 0; i < n; i++) {
    visit(data[i], ctx);
}`,
        steps: "1. Loop i < n.\n2. Call visit(data[i], ctx).\n3. Run: 15."
      },
      check: {
        exactOutput: "15",
        sourceRequires: [
          { pattern: /visit\s*\(\s*data\[i\]\s*,\s*ctx\s*\)/, message: "Call the visitor per element: visit(data[i], ctx);" },
          { pattern: /i\s*<\s*n\s*;/, message: "Visit all n elements: i < n." }
        ],
        sourceForbids: [
          { pattern: /i\s*<\s*n\s*-\s*1/, message: "i < n - 1 skips the last element." }
        ],
        failure: "apply_each must visit every element and forward ctx; the sum is 15."
      },
      explanation: "A visitor traversal is a loop plus a forwarded context: the container-side code never learns what the visitor does with each value."
    }),
    code("independent-until", "Stop the walk when the visitor says so", {
      prompt: "Write check_above (records the first value above ctx->threshold into the FindCtx, returns 0 to stop, else 1) and traverse_until (calls the visitor per element and breaks when it returns 0). main searches {4, 9, 12, 20} for the first value above 10 and prints it.",
      instructions: [
        "check_above casts ctx to FindCtx *, compares value against fc->threshold.",
        "On a hit: store value in fc->found_value, set fc->found = 1, return 0. Otherwise return 1 (keep going).",
        "traverse_until breaks out of its loop as soon as the visitor returns 0."
      ],
      starterCode: `#include <stddef.h>
#include <stdio.h>

typedef int (*StopVisitor)(int value, void *ctx);

typedef struct {
    int threshold;
    int found_value;
    int found;
} FindCtx;

int check_above(int value, void *ctx) {
    /* Cast ctx to FindCtx *. If value > threshold: record it, set found,
       return 0 (stop). Otherwise return 1 (continue). */
}

void traverse_until(const int *data, size_t n, StopVisitor visit, void *ctx) {
    /* Call visit(data[i], ctx) for each i; break when it returns 0. */
}

int main(void) {
    int data[] = { 4, 9, 12, 20 };
    FindCtx ctx = { 10, 0, 0 };
    traverse_until(data, 4, check_above, &ctx);
    if (ctx.found) {
        printf("%d\\n", ctx.found_value);
    }
    return 0;
}`,
      expectedOutput: "12",
      expectedBehaviour: "4 and 9 do not exceed 10, so the walk continues; 12 exceeds it, is recorded, and stops the walk before 20 is visited. Prints 12.",
      hints: [
        "The return value is the control channel: 0 stops, 1 continues - traverse_until must branch on it.",
        "4 first, then 9 (1, continue), then 12 (record, 0, break): 20 is never visited.",
        "found_value and found live in the ctx struct in main - no globals anywhere."
      ],
      solution: {
        code: `#include <stddef.h>
#include <stdio.h>

typedef int (*StopVisitor)(int value, void *ctx);

typedef struct {
    int threshold;
    int found_value;
    int found;
} FindCtx;

int check_above(int value, void *ctx) {
    FindCtx *fc = ctx;
    if (value > fc->threshold) {
        fc->found_value = value;
        fc->found = 1;
        return 0;
    }
    return 1;
}

void traverse_until(const int *data, size_t n, StopVisitor visit, void *ctx) {
    for (size_t i = 0; i < n; i++) {
        if (visit(data[i], ctx) == 0) {
            break;
        }
    }
}

int main(void) {
    int data[] = { 4, 9, 12, 20 };
    FindCtx ctx = { 10, 0, 0 };
    traverse_until(data, 4, check_above, &ctx);
    if (ctx.found) {
        printf("%d\\n", ctx.found_value);
    }
    return 0;
}`,
        explanation: "check_above compares each value with the threshold stored in the context struct; at 12 it records the hit and returns 0, and traverse_until breaks immediately, so 20 is never visited. All search state lives in the caller's FindCtx - the visitor pattern with an early-stop return channel."
      },
      support: {
        simpler: "Return 1 means keep walking; return 0 means stop now - the visitor drives the loop.",
        example: `FindCtx *fc = ctx;
if (value > fc->threshold) {
    fc->found_value = value;
    return 0;
}
return 1;`,
        steps: "1. Write check_above with the FindCtx cast.\n2. Write traverse_until breaking on return 0.\n3. Run: 12."
      },
      check: {
        exactOutput: "12",
        sourceRequires: [
          { pattern: /fc->found_value\s*=\s*value\s*;/, message: "Record the hit in the context: fc->found_value = value;" },
          { pattern: /return\s+0\s*;/, message: "Return 0 to stop the traversal on a hit." },
          { pattern: /break\s*;/, message: "traverse_until must break out of the loop on return 0." }
        ],
        sourceForbids: [],
        failure: "check_above must record the first value above threshold and stop the walk; the output is 12."
      },
      explanation: "Early stop turns a visitor into a search: state in ctx, decision in the return value, control in the traversal loop."
    }),
    debug("debug-skips-last", "The element the walk never reached", {
      prompt: "apply_each below prints a sum of 15 for {5, 10, 15} instead of 30: the loop bound stops one element early. Fix the bound so every element is visited.",
      instructions: [
        "Trace i values against n = 3: which indexes does i < n - 1 actually visit?",
        "The last element lives at index n - 1, so the condition must admit it.",
        "Change only the loop condition - the visitor and main are correct."
      ],
      starterCode: `#include <stddef.h>
#include <stdio.h>

typedef void (*Visitor)(int value, void *ctx);

void apply_each(const int *data, size_t n, Visitor visit, void *ctx) {
    for (size_t i = 0; i < n - 1; i++) {
        visit(data[i], ctx);
    }
}

void add_to_sum(int value, void *ctx) {
    int *total = ctx;
    *total += value;
}

int main(void) {
    int data[] = { 5, 10, 15 };
    int total = 0;
    apply_each(data, 3, add_to_sum, &total);
    printf("%d\\n", total);
    return 0;
}`,
      expectedOutput: "30",
      expectedBehaviour: "With i < n the walk visits 5, 10 and 15; the sum is 30.",
      hints: [
        "i < n - 1 with n = 3 admits i = 0 and 1 only - 15 at index 2 is never visited.",
        "Half-open intervals [0, n) are the C array idiom: i < n, never i < n - 1.",
        "n - 1 would also underflow for n == 0 with size_t - another reason the idiom is i < n."
      ],
      solution: {
        code: `#include <stddef.h>
#include <stdio.h>

typedef void (*Visitor)(int value, void *ctx);

void apply_each(const int *data, size_t n, Visitor visit, void *ctx) {
    for (size_t i = 0; i < n; i++) {
        visit(data[i], ctx);
    }
}

void add_to_sum(int value, void *ctx) {
    int *total = ctx;
    *total += value;
}

int main(void) {
    int data[] = { 5, 10, 15 };
    int total = 0;
    apply_each(data, 3, add_to_sum, &total);
    printf("%d\\n", total);
    return 0;
}`,
        explanation: "i < n - 1 stops at i = 1 when n = 3, so the visitor only sees 5 and 10 (sum 15). The half-open bound i < n visits indexes 0, 1 and 2 - every element, no overflow - and is also correct for n == 0, where n - 1 would wrap as a huge size_t."
      },
      support: {
        simpler: "Elements are indexed 0 to n - 1, so the loop must run while i < n.",
        example: `for (size_t i = 0; i < n; i++) {
    visit(data[i], ctx);
}`,
        steps: "1. Change i < n - 1 to i < n.\n2. Run.\n3. The sum is now 30."
      },
      check: {
        exactOutput: "30",
        sourceRequires: [
          { pattern: /for\s*\([^;]*;[^;]*i\s*<\s*n\s*;/, message: "Use the half-open bound i < n so the last element is visited." }
        ],
        sourceForbids: [
          { pattern: /i\s*<\s*n\s*-\s*1/, message: "i < n - 1 skips the last element (and underflows at n = 0)." }
        ],
        failure: "The loop must visit all three elements; the sum is 30."
      },
      explanation: "Off-by-one at the traversal bound is the visitor analogue of the classic loop bug: the walk is correct except it silently drops the final element - or, with size_t, wraps on empty input."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Using a global accumulator instead of \`ctx\`: nested or repeated traversals corrupt each other, and the visitor cannot be reused.
- Forgetting to forward \`ctx\` unchanged in the traversal, or casting it in the traversal instead of the visitor - the concrete state type belongs to the visitor's boundary.
- Loop bound \`i < n - 1\`: skips the last element and, for \`size_t\` \`n == 0\`, wraps to a huge bound. The idiom is \`i < n\`.
- Mutating the container (freeing nodes, reallocating) while walking it with a cursor that the mutation invalidates.
- Expecting traversal to clean up: apply_each borrows the container; the caller still owns and frees it.

**Summary**

- A visitor is behaviour supplied per call; an iterator abstracts the walk (index step or next-link) over the container.
- \`void *ctx\` carries caller state - cast once at the visitor boundary, never use globals.
- An \`int\`-returning visitor adds early stop: 0 breaks the walk.
`),
    choice("review", "Lesson review", {
      prompt: "What is the purpose of the void *ctx parameter in the Visitor contract?",
      options: [
        { value: "state", label: "It carries the caller's per-traversal state (total, destination, search record) without globals", feedback: "Correct - the visitor casts it to the concrete state type; each call site owns its own state." },
        { value: "element", label: "It carries the current element value", feedback: "The element arrives as the int value parameter; ctx is the side channel for results and configuration." },
        { value: "size", label: "It carries the element count", feedback: "The traversal knows n itself; ctx is caller state forwarded untouched." },
        { value: "free", label: "It tells the traversal which container to free afterwards", feedback: "Traversal borrows and frees nothing; ownership stays with the caller." }
      ],
      correct: "state",
      explanation: "ctx is the closure substitute in C: a pointer to caller-owned state the visitor casts at its boundary, keeping traversals independent and reusable."
    })
  ],
  commonMistakes: [
    { mistake: "Global accumulator instead of ctx (breaks reuse and nesting).", fix: "Pass the address of caller state as void *ctx; cast in the visitor." },
    { mistake: "i < n - 1 bound silently skipping the last element.", fix: "Half-open iteration: for (i = 0; i < n; i++)." },
    { mistake: "Visitor cannot stop a search because its contract returns void.", fix: "int-returning StopVisitor: return 0 to break, 1 to continue." },
    { mistake: "Mutating/freeing the walked container mid-traversal.", fix: "Read-only visitors over const data, or state invalidation rules explicitly." }
  ],
  summary: [
    "Visitors pass behaviour over data; iterators abstract the walk over arrays and lists alike.",
    "void *ctx is caller state forwarded untouched by the traversal and cast at the visitor boundary.",
    "An int-returning visitor gives early stop; traversal still borrows ownership from the caller."
  ]
};