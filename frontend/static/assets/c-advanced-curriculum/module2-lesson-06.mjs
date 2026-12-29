import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 6,
  title: "Module 2 Assessment",
  minutes: 40,
  objectives: [
    "Combine a void * generic find (byte stride plus predicate callback) with a visitor sum over int data.",
    "Copy a singly linked list into a dynamic array through a visitor and a traversal, freeing both structures.",
    "Diagnose a visitor that computes into a local but never writes back through ctx.",
    "State the ownership terms for every allocation the integrated programs make and free."
  ],
  prerequisites: [
    "C Advanced Module 2 Lessons 1-5: function pointers, linked structures, dynamic arrays, void * interfaces, iterators and visitors in C."
  ],
  steps: [
    read("brief", "What this assessment integrates", `
Module 2 built five parts. This assessment uses all of them in two small programs, because real C code never uses one pattern at a time:

- **Lesson 1 - callbacks.** \`int (*Pred)(const void *)\` and \`void (*Visitor)(int, void *)\` are contracts; the typedefs fix the shapes before any call happens.
- **Lesson 2 - linked structures.** A list is \`head\` plus \`next\` links, NULL-terminated, owned by its creator and freed save-next-first.
- **Lesson 3 - dynamic arrays.** \`len\` counts elements, \`cap\` counts slots; doubling grows, quarter-full halving shrinks.
- **Lesson 4 - \`void *\`.** Generic storage is bytes plus an explicit element size, cast concretely only at boundaries.
- **Lesson 5 - visitors in C.** \`apply_each\` walks and calls; \`ctx\` carries state; an \`int\` return adds early stop.

The guided program is a generic \`find_first\` over an \`int\` array (Lesson 4 stride + Lesson 1 predicate) composed with a visitor sum (Lesson 5) in one \`main\`. The independent program pours a linked list (Lesson 2) into a dynamic array (Lesson 3) using a visitor as the transfer mechanism (Lesson 5) - the exact shape of real glue code.
`),
    read("warmup", "Warm-up: predict before running", `
Call each result before you touch code - hesitation here is the lesson to revisit:

\`\`\`c
BinaryOp ops[3] = { add, subtract, multiply };
ops[2](20, 5)            /* 100: third table entry, 20 * 5          */

push_front 1, then 2, then 3;  traverse: 3, 2, 1;  sum = 6
vec_push x9 on empty:          len 9, cap 16  (0->4->8->16 by doubling)
\`\`\`

And the two traps this module drilled:

- \`free(head); head = head->next;\` reads freed memory. The safe order is save \`next\`, free, advance - even when the output looks correct, the behaviour is undefined.
- \`v->data = realloc(v->data, ...)\` directly: a failed realloc returns \`NULL\` and the old buffer leaks. Temporary pointer, check, then commit buffer **and** capacity together.

If any warm-up answer surprised you, re-read that lesson's read steps before the code steps - the assessment assumes all five contracts.
`),
    read("setup", "Ownership checklist for both programs", `
Every allocation in these programs has a named owner and exactly one \`free\`:

| allocation | created by | freed by |
|---|---|---|
| list nodes (independent) | \`push_front\` (\`malloc\` per node) | \`free_list\` save-next walk, then caller \`head = NULL\` |
| vector buffer (independent) | \`vec_push\` growth (\`realloc\` chain) | \`vec_free\`: \`free(data)\`, reset \`data=NULL, len=cap=0\` |
| array storage (guided) | \`main\`'s automatic array | nothing - no heap allocation |

Three checks before you submit any step:

- **Walk the free order.** List destroyed save-next-first; vector buffer freed once; no pointer used after its free; no \`head\`/\`data\` left dangling.
- **Name every cast.** Each \`void *\` boundary states its concrete type in one place: predicate casts elements, visitor casts \`ctx\`, \`find_first\` casts to \`unsigned char *\` for striding.
- **Exact output.** Both programs print only the specified lines - no debug prints, no prompts.

The debug step is the module's quietest bug: a visitor that happily computes the new total into a local and discards it. Output 0, no crash, no warning worth fearing - only the write-back through \`ctx\` was missing.
`),
    code("guided-integrate", "Generic find plus visitor sum", {
      prompt: "Complete find_first (byte stride over base, pred per element, return first hit or NULL). main searches {3, 7, 8, 9, 25} for the first even int and prints it, then visitor-sums the array and prints the total.",
      instructions: [
        "Stride with const unsigned char *bytes = base and element address bytes + i * size.",
        "Call pred(elem); return elem on the first non-zero result; return NULL after the loop.",
        "Leave is_even, add_to_sum, apply_each and main unchanged - they are Lessons 1, 4 and 5 already completed."
      ],
      starterCode: `#include <stddef.h>
#include <stdio.h>

typedef int (*Pred)(const void *);
typedef void (*Visitor)(int value, void *ctx);

int is_even(const void *p) {
    const int *v = p;
    return *v % 2 == 0;
}

const void *find_first(const void *base, size_t count, size_t size, Pred pred) {
    /* 1) const unsigned char *bytes = base;
       2) for i < count: elem = bytes + i * size; if pred(elem) return elem;
       3) return NULL; */
    return NULL;
}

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
    int data[] = { 3, 7, 8, 9, 25 };
    const int *found = find_first(data, 5, sizeof data[0], is_even);
    if (found != NULL) {
        printf("%d\\n", *found);
    }
    int total = 0;
    apply_each(data, 5, add_to_sum, &total);
    printf("%d\\n", total);
    return 0;
}`,
      expectedOutput: "8\n52",
      expectedBehaviour: "The first even element is 8 (found by byte-stride search); the visitor sum 3+7+8+9+25 is 52.",
      hints: [
        "void * cannot do arithmetic: the stride needs (const unsigned char *)base and i * size as a byte offset.",
        "is_even already casts the element to const int * - find_first only supplies addresses.",
        "apply_each and add_to_sum are given complete; the only missing function is find_first."
      ],
      solution: {
        code: `#include <stddef.h>
#include <stdio.h>

typedef int (*Pred)(const void *);
typedef void (*Visitor)(int value, void *ctx);

int is_even(const void *p) {
    const int *v = p;
    return *v % 2 == 0;
}

const void *find_first(const void *base, size_t count, size_t size, Pred pred) {
    const unsigned char *bytes = (const unsigned char *)base;
    for (size_t i = 0; i < count; i++) {
        const void *elem = bytes + i * size;
        if (pred(elem)) {
            return elem;
        }
    }
    return NULL;
}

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
    int data[] = { 3, 7, 8, 9, 25 };
    const int *found = find_first(data, 5, sizeof data[0], is_even);
    if (found != NULL) {
        printf("%d\\n", *found);
    }
    int total = 0;
    apply_each(data, 5, add_to_sum, &total);
    printf("%d\\n", total);
    return 0;
}`,
        explanation: "find_first strides bytes + i * size (Lesson 4) and settles each element with the is_even predicate (Lesson 1), returning &data[2] whose value main prints as 8 after the const void * -> const int * cast. apply_each then runs the add_to_sum visitor (Lesson 5) over the same array: 3+7+8+9+25 = 52 through the ctx pointer."
      },
      support: {
        simpler: "Bytes + size to walk, predicate to decide, visitor + ctx to accumulate - three contracts, zero globals.",
        example: `const unsigned char *bytes = (const unsigned char *)base;
const void *elem = bytes + i * size;
if (pred(elem)) return elem;`,
        steps: "1. Byte-stride loop with pred(elem) test.\n2. Return first hit, else NULL.\n3. Run: 8 then 52."
      },
      check: {
        exactOutput: "8\n52",
        sourceRequires: [
          { pattern: /unsigned char\s*\*\s*bytes/, message: "Stride through an unsigned char * byte view." },
          { pattern: /bytes\s*\+\s*i\s*\*\s*size/, message: "Element address is a byte offset: bytes + i * size." },
          { pattern: /pred\s*\(\s*elem\s*\)/, message: "Settle each element with the predicate: pred(elem)." }
        ],
        sourceForbids: [],
        failure: "find_first must byte-stride and return the first pred hit; the output is 8 then 52."
      },
      explanation: "Lesson 4's generic container walk plus Lesson 1's predicate contract, composed with Lesson 5's visitor sum in a single main - the module's patterns working together."
    }),
    code("independent-copy", "Pour a list into a dynamic array", {
      prompt: "Write push_to_vec (cast ctx to IntVec * and vec_push the value) and copy_list_to_vec (walk the list with a const Node * cursor, visiting each value into the vector). main builds 4 -> 8 -> 15, copies it, prints len and elements, then frees both structures.",
      instructions: [
        "push_to_vec: IntVec *v = (IntVec *)ctx; then vec_push(v, value). Ignore vec_push failure reporting here - it returns int, discarding is allowed for this exercise.",
        "copy_list_to_vec: for (const Node *cur = head; cur != NULL; cur = cur->next) push_to_vec(cur->value, out);",
        "main frees the list nodes and the vector buffer - your functions must not free either structure."
      ],
      starterCode: `#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

typedef struct Node {
    int value;
    struct Node *next;
} Node;

typedef struct {
    int *data;
    size_t len;
    size_t cap;
} IntVec;

typedef void (*Visitor)(int value, void *ctx);

void push_front(Node **head, int value) {
    Node *node = malloc(sizeof *node);
    if (node == NULL) {
        return;
    }
    node->value = value;
    node->next = *head;
    *head = node;
}

void free_list(Node *head) {
    while (head != NULL) {
        Node *next = head->next;
        free(head);
        head = next;
    }
}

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

void push_to_vec(int value, void *ctx) {
    /* Cast ctx to IntVec * and vec_push(v, value). */
}

void copy_list_to_vec(const Node *head, IntVec *out) {
    /* Walk cur from head while cur != NULL:
       push_to_vec(cur->value, out); then cur = cur->next. */
}

int main(void) {
    Node *head = NULL;
    push_front(&head, 15);
    push_front(&head, 8);
    push_front(&head, 4);

    IntVec v;
    vec_init(&v);
    copy_list_to_vec(head, &v);

    printf("%zu\\n", v.len);
    for (size_t i = 0; i < v.len; i++) {
        printf("%d\\n", v.data[i]);
    }

    free_list(head);
    head = NULL;
    vec_free(&v);
    return 0;
}`,
      expectedOutput: "3\n4\n8\n15",
      expectedBehaviour: "The list 4 -> 8 -> 15 is visited in order; each value is pushed into the vector, so len is 3 and the elements print 4, 8, 15. Both structures are then freed.",
      hints: [
        "The ctx cast belongs in push_to_vec, the visitor: IntVec *v = (IntVec *)ctx;.",
        "The list walk follows next links and stops at NULL - Lesson 2 traversal, read-only const Node *.",
        "push_to_vec matches Visitor exactly: (int value, void *ctx) - that is what makes ctx forwarding work."
      ],
      solution: {
        code: `#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

typedef struct Node {
    int value;
    struct Node *next;
} Node;

typedef struct {
    int *data;
    size_t len;
    size_t cap;
} IntVec;

typedef void (*Visitor)(int value, void *ctx);

void push_front(Node **head, int value) {
    Node *node = malloc(sizeof *node);
    if (node == NULL) {
        return;
    }
    node->value = value;
    node->next = *head;
    *head = node;
}

void free_list(Node *head) {
    while (head != NULL) {
        Node *next = head->next;
        free(head);
        head = next;
    }
}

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

void push_to_vec(int value, void *ctx) {
    IntVec *v = (IntVec *)ctx;
    vec_push(v, value);
}

void copy_list_to_vec(const Node *head, IntVec *out) {
    for (const Node *cur = head; cur != NULL; cur = cur->next) {
        push_to_vec(cur->value, out);
    }
}

int main(void) {
    Node *head = NULL;
    push_front(&head, 15);
    push_front(&head, 8);
    push_front(&head, 4);

    IntVec v;
    vec_init(&v);
    copy_list_to_vec(head, &v);

    printf("%zu\\n", v.len);
    for (size_t i = 0; i < v.len; i++) {
        printf("%d\\n", v.data[i]);
    }

    free_list(head);
    head = NULL;
    vec_free(&v);
    return 0;
}`,
        explanation: "push_front builds 4 -> 8 -> 15. copy_list_to_vec walks it with a const cursor (Lesson 2 read traversal) and for each node calls the push_to_vec visitor (Lesson 5), which casts ctx to IntVec * and appends via the doubling vec_push (Lesson 3, cap 0 -> 4 on the first push). main prints len 3 and 4, 8, 15, then free_list releases the nodes and vec_free the buffer - each allocation freed exactly once by its owner."
      },
      support: {
        simpler: "Walk the list, visit each value into the vector: traversal owns the order, visitor owns the transfer.",
        example: `void push_to_vec(int value, void *ctx) {
    IntVec *v = (IntVec *)ctx;
    vec_push(v, value);
}`,
        steps: "1. Write the visitor with its ctx cast.\n2. Write the const-cursor list walk calling it.\n3. Run: 3, 4, 8, 15."
      },
      check: {
        exactOutput: "3\n4\n8\n15",
        sourceRequires: [
          { pattern: /\(\s*IntVec\s*\*\s*\)\s*ctx/, message: "Cast the context in the visitor: (IntVec *)ctx." },
          { pattern: /push_to_vec\s*\(\s*cur->value\s*,\s*out\s*\)/, message: "Visit each list value into the vector: push_to_vec(cur->value, out);" },
          { pattern: /cur\s*=\s*cur->next/, message: "Advance along the list: cur = cur->next." }
        ],
        sourceForbids: [],
        failure: "The visitor must cast ctx to IntVec * and the walk must visit every node; the output is 3, 4, 8, 15."
      },
      explanation: "Lessons 2, 3 and 5 in one transfer: list traversal drives a visitor that grows a dynamic array - glue code with every ownership term intact."
    }),
    debug("debug-writeback", "The total that never landed", {
      prompt: "add_value below computes the new total into a local variable and discards it, so main prints 0 for {10, 20, 30}. Rewrite add_value to accumulate through the ctx pointer itself.",
      instructions: [
        "ctx points at main's total; a local copy updated then dropped changes nothing the caller sees.",
        "Write through the cast directly: *(int *)ctx += value;",
        "Keep apply_each and main unchanged - the traversal forwards ctx correctly."
      ],
      starterCode: `#include <stddef.h>
#include <stdio.h>

typedef void (*Visitor)(int value, void *ctx);

void apply_each(const int *data, size_t n, Visitor visit, void *ctx) {
    for (size_t i = 0; i < n; i++) {
        visit(data[i], ctx);
    }
}

void add_value(int value, void *ctx) {
    int total = *(int *)ctx + value;
    (void)total;
}

int main(void) {
    int data[] = { 10, 20, 30 };
    int total = 0;
    apply_each(data, 3, add_value, &total);
    printf("%d\\n", total);
    return 0;
}`,
      expectedOutput: "60",
      expectedBehaviour: "add_value accumulates through *(int *)ctx: 10 + 20 + 30 lands in main's total, printing 60.",
      hints: [
        "The computed sum exists only inside the call; on return the local vanishes and total in main is untouched.",
        "ctx is int * by contract: *(int *)ctx += value; writes the caller's variable directly.",
        "No local is needed at all - the one-line form is the whole visitor."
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

void add_value(int value, void *ctx) {
    *(int *)ctx += value;
}

int main(void) {
    int data[] = { 10, 20, 30 };
    int total = 0;
    apply_each(data, 3, add_value, &total);
    printf("%d\\n", total);
    return 0;
}`,
        explanation: "The buggy visitor read *ctx into a local, added value, and discarded the local - main's total therefore stayed 0. Accumulating through the pointer (*(int *)ctx += value;) writes each partial sum into the caller's variable, ending at 10 + 20 + 30 = 60."
      },
      support: {
        simpler: "ctx is the destination itself: accumulate into *ctx, not into a copy of it.",
        example: `void add_value(int value, void *ctx) {
    *(int *)ctx += value;
}`,
        steps: "1. Replace the local computation with *(int *)ctx += value;\n2. Run.\n3. The total is now 60."
      },
      check: {
        exactOutput: "60",
        sourceRequires: [
          { pattern: /\*\s*\(\s*int\s*\*\s*\)\s*ctx\s*\+=\s*value\s*;/, message: "Accumulate through the context pointer: *(int *)ctx += value;" }
        ],
        sourceForbids: [
          { pattern: /int\s+total\s*=\s*\*\s*\(\s*int\s*\*\s*\)\s*ctx/, message: "Copying *ctx into a local and discarding it never updates the caller." }
        ],
        failure: "add_value must write back through ctx; the sum is 60."
      },
      explanation: "The visitor contract's whole point is the write through ctx; computing into a local breaks the channel silently - no crash, just a total stuck at 0."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Computing a visitor result into a local and never writing it back through \`ctx\` - output stays at the initial value with no error.
- Striding generic storage without the \`unsigned char *\` cast, or with the wrong \`size\`: element addresses land mid-value.
- Freeing from inside a traversal/visitor, or forgetting the caller's \`head = NULL\` / \`vec_free\` reset afterwards - dangling pointers and double frees follow.
- Reallocating a vector (or freeing a list node) while a visitor walk still holds cursors into it.

**Summary**

- Generic find = byte stride \`bytes + i * size\` + predicate callback; visitor sum = \`apply_each\` + ctx write-back.
- List-to-array transfer = const traversal driving a \`push_to_vec\` visitor into a doubling dynamic array.
- Every allocation has one owner and one free: nodes via save-next walk, buffer via \`vec_free\` reset.
`),
    choice("review", "Lesson review", {
      prompt: "After copy_list_to_vec finishes, which cleanup sequence is correct in main?",
      options: [
        { value: "both-reset", label: "free_list(head); head = NULL; vec_free(&v);", feedback: "Correct - the list owner frees nodes save-next-first and resets head; vec_free releases the buffer and resets the struct. Each allocation freed once." },
        { value: "vec-only", label: "vec_free(&v); only - the list nodes belong to the vector now", feedback: "The vector holds copies of the values, not the nodes; skipping free_list leaks every node." },
        { value: "free-head-value", label: "free(head) once, then vec_free(&v)", feedback: "free(head) releases only the first node and leaks the rest of the chain - free_list walks all of them." },
        { value: "no-reset", label: "free_list(head); vec_free(&v); and keep using head and v", feedback: "Both pointers dangle after freeing; head = NULL and the vec_free reset are what make reuse safe." }
      ],
      correct: "both-reset",
      explanation: "Ownership stayed split all along: copy_list_to_vec borrowed the list and appended values; main destroys each structure through its own destroy function and resets the handles."
    })
  ],
  commonMistakes: [
    { mistake: "Visitor computes into a local, never writes back through ctx.", fix: "*(int *)ctx += value; - accumulate in the caller's variable." },
    { mistake: "Generic stride without unsigned char * cast or with wrong size.", fix: "const unsigned char *bytes = base; elem = bytes + i * size;" },
    { mistake: "Freeing only part of a structure (free(head) for a whole list).", fix: "Destroy through the owning walk: free_list(head), then head = NULL; vec_free(&v);" },
    { mistake: "Dangling head/data reused after destruction.", fix: "Reset head = NULL and vec_free's data=NULL, len=cap=0 after freeing." }
  ],
  summary: [
    "Module 2 integrated: callbacks, lists, dynamic arrays, void * genericity and visitors/iterators in C.",
    "Generic find strides bytes and asks a predicate; visitor accumulation writes back through ctx.",
    "List-to-vector transfer keeps ownership split: each structure is destroyed by its own function and reset."
  ]
};