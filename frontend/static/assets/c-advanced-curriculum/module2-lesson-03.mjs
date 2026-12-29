import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Dynamic Arrays",
  minutes: 35,
  objectives: [
    "Separate length (elements in use) from capacity (slots allocated) in a growable array struct.",
    "Implement push with doubling growth through a temporary realloc pointer.",
    "Explain amortised O(1) push under doubling versus O(n^2) under grow-by-one.",
    "Implement pop with a shrink policy (quarter-full shrinks to half, floored) that avoids grow/shrink thrashing."
  ],
  prerequisites: [
    "C Advanced Module 2 Lesson 2: linked structures and node ownership.",
    "C Intermediate: malloc, realloc and free; size_t and SIZE_MAX."
  ],
  steps: [
    read("hook", "Length is not capacity", `
A dynamic array is one allocation plus two counters, and confusing them is the root of nearly every bug in this pattern:

\`\`\`c
typedef struct {
    int *data;      /* the allocation: cap slots, cap * sizeof(int) bytes */
    size_t len;     /* elements currently stored: len <= cap               */
    size_t cap;     /* slots allocated                                     */
} IntVec;
\`\`\`

Pushing onto an empty vector grows it for the first time: \`len\` becomes 1 while \`cap\` jumps straight to 4, because allocation granularity smaller than 4 makes \`realloc\` the bottleneck. From then on \`len\` and \`cap\` drift apart and rejoin only at growth moments:

| pushes so far | len | cap | spare slots |
|---|---|---|---|
| 0 | 0 | 0 | 0 |
| 1-4 | 1-4 | 4 | shrinks to 0 at len 4 |
| 5 | 5 | 8 | 3 |
| 9 | 9 | 16 | 7 |

The invariants to recite: \`len <= cap\` always; \`data\` points to \`cap\` valid \`int\` slots (or is \`NULL\` when \`cap == 0\`); slots at indexes \`>= len\` hold stale values nobody may read as elements.
`),
    read("pattern", "Grow before you write, double to amortise", `
\`push\` has exactly one growth moment - when \`len == cap\`, the next write would land outside the allocation:

\`\`\`c
int vec_push(IntVec *v, int value) {
    if (v->len == v->cap) {
        size_t new_cap = v->cap == 0 ? 4 : v->cap * 2;
        int *bigger = realloc(v->data, new_cap * sizeof *bigger);
        if (bigger == NULL) {
            return 0;              /* original buffer still valid */
        }
        v->data = bigger;
        v->cap = new_cap;
    }
    v->data[v->len] = value;
    v->len++;
    return 1;
}
\`\`\`

Three details carry the correctness:

- **Grow before writing.** Writing \`data[len]\` first and growing after overflows the buffer on the push that fills it.
- **Temporary pointer.** \`v->data = realloc(v->data, ...)\` leaks the old buffer if \`realloc\` fails and returns \`NULL\` - the original allocation is still owned and still valid, so it must survive the call.
- **Double, do not increment.** Growing by one copies the whole array on every push: 1+2+...+n copies, O(n^2) total. Doubling copies 4+8+16+...<2n elements in total, so the copying cost spread over n pushes is O(1) each - **amortised** constant time.

The guard \`new_cap > SIZE_MAX / sizeof *bigger\` catches the multiplication wrapping \`size_t\` before it can under-allocate.
`),
    read("shrink", "Shrinking without thrashing", `
Growth without shrinkage pins memory forever: push a million values, pop them all, and the vector still owns a million slots. The fix is a **shrink policy with hysteresis** - shrink at a different threshold than you grow, so alternating push/pop near a boundary cannot thrash:

\`\`\`c
/* inside pop, after len has been decremented */
if (v->cap > 4 && v->len <= v->cap / 4) {
    size_t new_cap = v->cap / 2;
    int *smaller = realloc(v->data, new_cap * sizeof *smaller);
    if (smaller != NULL) {     /* shrink failure is not fatal */
        v->data = smaller;
        v->cap = new_cap;
    }
}
\`\`\`

- **Quarter-full triggers, half is the target.** When \`len\` falls to \`cap/4\`, halving to \`cap/2\` leaves the vector half full: the next pushes have room, so no immediate regrowth. Shrinking all the way to \`len\` would regrow on the very next push - thrashing.
- **A floor stops micro-shrinks.** Below \`cap == 4\` the savings are worthless; keep the minimum allocation.
- **Shrink failure keeps the old buffer.** Unlike growth, a failed shrink loses nothing - the elements are intact, just in a larger allocation than ideal. Treat it as success with more memory, not as an error.

\`vec_free\` ends the story: \`free(v->data)\`, then reset \`data = NULL, len = cap = 0\` so a freed vector is indistinguishable from a fresh one and double-free via reuse becomes a safe no-op path.
`),
    code("guided-push", "Grow by doubling on push", {
      prompt: "Complete vec_push: when len == cap, double the capacity (starting at 4) through a temporary realloc pointer, then store value. main pushes 10, 20, 30 and prints len, cap and the three elements.",
      instructions: [
        "Grow BEFORE writing data[len] - check len == cap first.",
        "Use a temporary pointer for realloc; on NULL return 0 with the vector unchanged.",
        "On success update both v->data and v->cap = new_cap, then append and return 1."
      ],
      starterCode: `#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

typedef struct {
    int *data;
    size_t len;
    size_t cap;
} IntVec;

void vec_init(IntVec *v) {
    v->data = NULL;
    v->len = 0;
    v->cap = 0;
}

void vec_free(IntVec *v) {
    free(v->data);
    v->data = NULL;
    v->len = 0;
    v->cap = 0;
}

int vec_push(IntVec *v, int value) {
    /* 1) If len == cap: new_cap = cap == 0 ? 4 : cap * 2, realloc via a
          temporary pointer, return 0 on failure, else store buffer + cap.
       2) Append value at data[len], increment len, return 1. */
}

int main(void) {
    IntVec v;
    vec_init(&v);
    vec_push(&v, 10);
    vec_push(&v, 20);
    vec_push(&v, 30);
    printf("%zu\\n", v.len);
    printf("%zu\\n", v.cap);
    for (size_t i = 0; i < v.len; i++) {
        printf("%d\\n", v.data[i]);
    }
    vec_free(&v);
    return 0;
}`,
      expectedOutput: "3\n4\n10\n20\n30",
      expectedBehaviour: "Three pushes on an empty vector grow cap 0 -> 4 on the first push; len is 3, cap is 4, elements are 10, 20, 30.",
      hints: [
        "v->data is NULL at cap 0 - realloc(NULL, n) behaves like malloc(n), so one code path covers the first growth.",
        "Assign realloc to a temporary (int *bigger) and only commit to v->data after the NULL check.",
        "v->cap must become new_cap - forgetting it was a classic bug (see the debug step)."
      ],
      solution: {
        code: `#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

typedef struct {
    int *data;
    size_t len;
    size_t cap;
} IntVec;

void vec_init(IntVec *v) {
    v->data = NULL;
    v->len = 0;
    v->cap = 0;
}

void vec_free(IntVec *v) {
    free(v->data);
    v->data = NULL;
    v->len = 0;
    v->cap = 0;
}

int vec_push(IntVec *v, int value) {
    if (v->len == v->cap) {
        size_t new_cap = v->cap == 0 ? 4 : v->cap * 2;
        if (new_cap < v->cap || new_cap > SIZE_MAX / sizeof *v->data) {
            return 0;
        }
        int *bigger = realloc(v->data, new_cap * sizeof *bigger);
        if (bigger == NULL) {
            return 0;
        }
        v->data = bigger;
        v->cap = new_cap;
    }
    v->data[v->len] = value;
    v->len++;
    return 1;
}

int main(void) {
    IntVec v;
    vec_init(&v);
    vec_push(&v, 10);
    vec_push(&v, 20);
    vec_push(&v, 30);
    printf("%zu\\n", v.len);
    printf("%zu\\n", v.cap);
    for (size_t i = 0; i < v.len; i++) {
        printf("%d\\n", v.data[i]);
    }
    vec_free(&v);
    return 0;
}`,
        explanation: "The first push finds len == cap == 0, grows to cap 4 through a temporary pointer (realloc(NULL, ...) is malloc here), then appends. Pushes two and three only append. len ends at 3, cap at 4, and vec_free releases the single allocation and resets the struct."
      },
      support: {
        simpler: "Full? Double the buffer first. Then write into the new buffer.",
        example: `size_t new_cap = v->cap == 0 ? 4 : v->cap * 2;
int *bigger = realloc(v->data, new_cap * sizeof *bigger);
if (bigger == NULL) return 0;
v->data = bigger;
v->cap = new_cap;`,
        steps: "1. Grow when len == cap, via a temporary pointer.\n2. Append value and increment len.\n3. Run: 3, 4, 10, 20, 30."
      },
      check: {
        exactOutput: "3\n4\n10\n20\n30",
        sourceRequires: [
          { pattern: /v->cap\s*==\s*0\s*\?\s*4\s*:\s*v->cap\s*\*\s*2/, message: "Start at 4, then double: new_cap = cap == 0 ? 4 : cap * 2." },
          { pattern: /realloc\s*\(\s*v->data/, message: "Grow the existing buffer with realloc(v->data, ...)." },
          { pattern: /v->cap\s*=\s*new_cap\s*;/, message: "Record the new capacity: v->cap = new_cap;" },
          { pattern: /v->data\[v->len\]\s*=\s*value\s*;/, message: "Append after growing: v->data[v->len] = value;" }
        ],
        sourceForbids: [
          { pattern: /v->data\s*=\s*realloc\s*\(/, message: "Assign realloc to a temporary first - direct assignment leaks the buffer on failure." }
        ],
        failure: "vec_push must grow 0 -> 4 by doubling through a temporary; the output is 3, 4, 10, 20, 30."
      },
      explanation: "Length/capacity separation plus grow-before-write through a temporary pointer is the whole dynamic array idiom; doubling is what makes push amortised O(1)."
    }),
    code("independent-pop", "Pop with a shrink policy", {
      prompt: "Write vec_pop: return 0 on an empty vector; otherwise remove the last element into *out, return 1, and shrink when the vector drops to quarter-full (cap/4), halving capacity with a floor of 4. main pushes 1..8, pops everything printing each value, then prints len and cap.",
      instructions: [
        "Empty check first: len == 0 returns 0 and touches nothing.",
        "Decrement len, copy data[len] into *out, then apply the shrink test len <= cap/4.",
        "A failed shrink realloc keeps the old buffer and still counts as a successful pop."
      ],
      starterCode: `#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

typedef struct {
    int *data;
    size_t len;
    size_t cap;
} IntVec;

void vec_init(IntVec *v) {
    v->data = NULL;
    v->len = 0;
    v->cap = 0;
}

void vec_free(IntVec *v) {
    free(v->data);
    v->data = NULL;
    v->len = 0;
    v->cap = 0;
}

int vec_push(IntVec *v, int value) {
    if (v->len == v->cap) {
        size_t new_cap = v->cap == 0 ? 4 : v->cap * 2;
        if (new_cap < v->cap || new_cap > SIZE_MAX / sizeof *v->data) {
            return 0;
        }
        int *bigger = realloc(v->data, new_cap * sizeof *bigger);
        if (bigger == NULL) {
            return 0;
        }
        v->data = bigger;
        v->cap = new_cap;
    }
    v->data[v->len] = value;
    v->len++;
    return 1;
}

int vec_pop(IntVec *v, int *out) {
    /* 1) Empty: return 0.
       2) Remove the last element into *out.
       3) If cap > 4 && len <= cap / 4: halve via realloc, keep old buffer on failure.
       4) Return 1. */
}

int main(void) {
    IntVec v;
    vec_init(&v);
    for (int i = 1; i <= 8; i++) {
        vec_push(&v, i);
    }
    int out = 0;
    while (vec_pop(&v, &out)) {
        printf("%d\\n", out);
    }
    printf("%zu\\n", v.len);
    printf("%zu\\n", v.cap);
    vec_free(&v);
    return 0;
}`,
      expectedOutput: "8\n7\n6\n5\n4\n3\n2\n1\n0\n4",
      expectedBehaviour: "Pops print 8 down to 1; the shrink fires once (len falls to 2 at cap 8, halving cap to the floor 4), so the empty vector ends len 0, cap 4.",
      hints: [
        "After 8 pushes len == cap == 8. The shrink test len <= cap/4 first becomes true at len 2, halving cap 8 -> 4.",
        "Cap 4 is the floor: cap > 4 in the condition stops further shrinking, leaving cap 4 at the end.",
        "Shrinking realloc failure is non-fatal: keep v->data and v->cap unchanged, still return 1."
      ],
      solution: {
        code: `#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

typedef struct {
    int *data;
    size_t len;
    size_t cap;
} IntVec;

void vec_init(IntVec *v) {
    v->data = NULL;
    v->len = 0;
    v->cap = 0;
}

void vec_free(IntVec *v) {
    free(v->data);
    v->data = NULL;
    v->len = 0;
    v->cap = 0;
}

int vec_push(IntVec *v, int value) {
    if (v->len == v->cap) {
        size_t new_cap = v->cap == 0 ? 4 : v->cap * 2;
        if (new_cap < v->cap || new_cap > SIZE_MAX / sizeof *v->data) {
            return 0;
        }
        int *bigger = realloc(v->data, new_cap * sizeof *bigger);
        if (bigger == NULL) {
            return 0;
        }
        v->data = bigger;
        v->cap = new_cap;
    }
    v->data[v->len] = value;
    v->len++;
    return 1;
}

int vec_pop(IntVec *v, int *out) {
    if (v->len == 0) {
        return 0;
    }
    v->len--;
    *out = v->data[v->len];
    if (v->cap > 4 && v->len <= v->cap / 4) {
        size_t new_cap = v->cap / 2;
        int *smaller = realloc(v->data, new_cap * sizeof *smaller);
        if (smaller != NULL) {
            v->data = smaller;
            v->cap = new_cap;
        }
    }
    return 1;
}

int main(void) {
    IntVec v;
    vec_init(&v);
    for (int i = 1; i <= 8; i++) {
        vec_push(&v, i);
    }
    int out = 0;
    while (vec_pop(&v, &out)) {
        printf("%d\\n", out);
    }
    printf("%zu\\n", v.len);
    printf("%zu\\n", v.cap);
    vec_free(&v);
    return 0;
}`,
        explanation: "Pops print 8..1 as len falls 8 -> 0. At len 2 with cap 8 the quarter test (2 <= 8/4) fires and cap halves to the floor 4; below that the cap > 4 guard stops further shrinking. The empty vector therefore reports len 0, cap 4, and vec_free releases the buffer."
      },
      support: {
        simpler: "Shrink at quarter-full, halve once, never below the starting block of 4.",
        example: `v->len--;
*out = v->data[v->len];
if (v->cap > 4 && v->len <= v->cap / 4) {
    /* halve via a temporary realloc pointer */
}`,
        steps: "1. Guard empty, remove last into *out.\n2. Quarter-full test, halve via temporary.\n3. Run: 8..1, then 0, then 4."
      },
      check: {
        exactOutput: "8\n7\n6\n5\n4\n3\n2\n1\n0\n4",
        sourceRequires: [
          { pattern: /v->len\s*<=\s*v->cap\s*\/\s*4/, message: "Shrink test at quarter-full: len <= cap / 4." },
          { pattern: /\*\s*out\s*=\s*v->data\[v->len\]/, message: "Hand the removed element back: *out = v->data[v->len];" },
          { pattern: /realloc\s*\(/, message: "Halve the buffer with realloc through a temporary pointer." }
        ],
        sourceForbids: [],
        failure: "vec_pop must remove from the end and shrink at quarter-full to half; the output is 8..1, 0, 4."
      },
      explanation: "Quarter-trigger plus halving is hysteresis: after shrinking the vector is half full, so a few pushes cannot immediately regrow it - the anti-thrashing half of the growth policy."
    }),
    debug("debug-capacity", "The capacity that never grew", {
      prompt: "vec_push below grows the buffer but the program prints capacity 0 after three pushes, and a fourth push would write past the recorded capacity. One assignment is missing in the growth branch - find it.",
      instructions: [
        "The buffer grows (elements print correctly) but v->cap is never updated.",
        "After a successful realloc, commit both the buffer and the new capacity.",
        "Everything else in vec_push is correct - change one line."
      ],
      starterCode: `#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

typedef struct {
    int *data;
    size_t len;
    size_t cap;
} IntVec;

void vec_init(IntVec *v) {
    v->data = NULL;
    v->len = 0;
    v->cap = 0;
}

void vec_free(IntVec *v) {
    free(v->data);
    v->data = NULL;
    v->len = 0;
    v->cap = 0;
}

int vec_push(IntVec *v, int value) {
    if (v->len == v->cap) {
        size_t new_cap = v->cap == 0 ? 4 : v->cap * 2;
        if (new_cap < v->cap || new_cap > SIZE_MAX / sizeof *v->data) {
            return 0;
        }
        int *bigger = realloc(v->data, new_cap * sizeof *bigger);
        if (bigger == NULL) {
            return 0;
        }
        v->data = bigger;
        /* BUG: the new capacity is never recorded */
    }
    v->data[v->len] = value;
    v->len++;
    return 1;
}

int main(void) {
    IntVec v;
    vec_init(&v);
    vec_push(&v, 10);
    vec_push(&v, 20);
    vec_push(&v, 30);
    printf("%zu\\n", v.len);
    printf("%zu\\n", v.cap);
    for (size_t i = 0; i < v.len; i++) {
        printf("%d\\n", v.data[i]);
    }
    vec_free(&v);
    return 0;
}`,
      expectedOutput: "3\n4\n10\n20\n30",
      expectedBehaviour: "With v->cap = new_cap recorded, the first push sets cap 4; len is 3, cap is 4, elements 10, 20, 30.",
      hints: [
        "len is right (3) and the elements are right - only the recorded capacity is wrong (0).",
        "cap is the program's memory of the allocation size; if it stays 0, the next growth test len == cap misfires.",
        "The missing line sits next to v->data = bigger; inside the success branch."
      ],
      solution: {
        code: `#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

typedef struct {
    int *data;
    size_t len;
    size_t cap;
} IntVec;

void vec_init(IntVec *v) {
    v->data = NULL;
    v->len = 0;
    v->cap = 0;
}

void vec_free(IntVec *v) {
    free(v->data);
    v->data = NULL;
    v->len = 0;
    v->cap = 0;
}

int vec_push(IntVec *v, int value) {
    if (v->len == v->cap) {
        size_t new_cap = v->cap == 0 ? 4 : v->cap * 2;
        if (new_cap < v->cap || new_cap > SIZE_MAX / sizeof *v->data) {
            return 0;
        }
        int *bigger = realloc(v->data, new_cap * sizeof *bigger);
        if (bigger == NULL) {
            return 0;
        }
        v->data = bigger;
        v->cap = new_cap;
    }
    v->data[v->len] = value;
    v->len++;
    return 1;
}

int main(void) {
    IntVec v;
    vec_init(&v);
    vec_push(&v, 10);
    vec_push(&v, 20);
    vec_push(&v, 30);
    printf("%zu\\n", v.len);
    printf("%zu\\n", v.cap);
    for (size_t i = 0; i < v.len; i++) {
        printf("%d\\n", v.data[i]);
    }
    vec_free(&v);
    return 0;
}`,
        explanation: "The growth branch enlarged the allocation to 4 slots but never recorded that fact, so v->cap stayed 0 while len advanced to 3. Recording v->cap = new_cap alongside v->data = bigger restores the invariant len <= cap that every later push relies on."
      },
      support: {
        simpler: "data and cap are a pair: every successful realloc must update both, together.",
        example: `v->data = bigger;
v->cap = new_cap;   /* the missing half of the commit */`,
        steps: "1. Add v->cap = new_cap; after v->data = bigger.\n2. Run.\n3. Capacity now prints 4."
      },
      check: {
        exactOutput: "3\n4\n10\n20\n30",
        sourceRequires: [
          { pattern: /v->cap\s*=\s*new_cap\s*;/, message: "Record the grown capacity: v->cap = new_cap;" }
        ],
        sourceForbids: [],
        failure: "The growth branch must record new_cap; the output is 3, 4, 10, 20, 30."
      },
      explanation: "A buffer and its recorded capacity are one fact in two places; updating only the pointer breaks the invariant silently until a later push writes out of bounds."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Writing \`data[len]\` before growing, so the push that fills the buffer overflows it. Grow first, write second.
- \`v->data = realloc(v->data, ...)\` directly: on failure the old buffer leaks (and its pointer is lost). Always use a temporary.
- Updating \`v->data\` without \`v->cap = new_cap\` (or vice versa): the recorded capacity drifts from the real allocation.
- Shrinking to exactly \`len\` at \`len == cap/2\`: the next push regrows immediately - thrashing. Quarter-trigger halving to half-full prevents it.
- Reading slots between \`len\` and \`cap\` as elements: they are spare capacity holding stale values.

**Summary**

- \`len\` counts elements, \`cap\` counts allocated slots; \`len <= cap\` is the invariant.
- Doubling growth makes push amortised O(1): total copying stays under 2n elements.
- Shrink at quarter-full down to half, floored at the initial block; failed shrinks keep the old buffer.
`),
    choice("review", "Lesson review", {
      prompt: "Why does doubling capacity make push amortised O(1), while growing by one slot each time is O(n^2) total?",
      options: [
        { value: "geometric", label: "Doubling copies 4+8+16+... < 2n elements total, so copying spreads to O(1) per push", feedback: "Correct - the geometric series sums to under twice the final size; grow-by-one copies 1+2+...+n = O(n^2)." },
        { value: "realloc-free", label: "realloc never copies when growing by doubling", feedback: "realloc may still move and copy the block; the saving comes from growing rarely, not from avoiding copies." },
        { value: "len-check", label: "The len == cap test is cheaper with doubling", feedback: "The test costs the same either way; the difference is how often the expensive copy happens." },
        { value: "cache", label: "Doubling keeps the array cache-resident", feedback: "Cache behaviour is a side benefit at best; the amortised bound is about total elements copied." }
      ],
      correct: "geometric",
      explanation: "Growth moments at 4, 8, 16, ... copy a geometric series totalling < 2n elements for n pushes - constant amortised cost per push, versus triangular-number copying for grow-by-one."
    })
  ],
  commonMistakes: [
    { mistake: "Writing data[len] before the growth check (buffer overflow on the filling push).", fix: "if (len == cap) grow; then write." },
    { mistake: "v->data = realloc(v->data, ...) loses the buffer on failure.", fix: "int *bigger = realloc(...); if (bigger != NULL) v->data = bigger;" },
    { mistake: "Forgetting v->cap = new_cap after a successful realloc.", fix: "Commit pointer and capacity together in the success branch." },
    { mistake: "Shrinking to len or at half-full without hysteresis (grow/shrink thrash).", fix: "Shrink only at len <= cap/4, halving to cap/2, floored at 4." }
  ],
  summary: [
    "len is elements in use, cap is slots allocated; len <= cap always.",
    "Grow before writing, through a temporary realloc pointer, doubling capacity for amortised O(1) push.",
    "Shrink at quarter-full to half (floor 4); a failed shrink keeps the old buffer and is not an error."
  ]
};