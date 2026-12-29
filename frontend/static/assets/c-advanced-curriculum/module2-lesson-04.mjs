import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "void * and Generic Interfaces",
  minutes: 35,
  objectives: [
    "Explain what void * permits (implicit conversion to/from any object pointer) and forbids (dereference, arithmetic, sizeof).",
    "View generic storage as unsigned char * bytes and stride by an explicit element size.",
    "Write a type-agnostic byte swap and a callback-driven generic find over void * storage.",
    "Diagnose a wrong-cast bug where treating stored bytes as int corrupts a double."
  ],
  prerequisites: [
    "C Advanced Module 2 Lesson 3: dynamic arrays with length/capacity.",
    "Module 2 Lesson 1: callback contracts for generic comparators and predicates."
  ],
  steps: [
    read("hook", "A pointer that knows no type", `
Most C pointers carry two facts: where the object is, and what type it is. \`void *\` keeps only the first:

\`\`\`c
int i = 42;
double d = 2.5;
void *p = &i;        /* int * converts to void * implicitly    */
void *q = &d;        /* double * converts to void * implicitly */
int *back = p;       /* and back again - in C this is implicit */
\`\`\`

That free conversion both ways is what makes generic containers possible: a buffer can hold \`int\`s today and \`double\`s tomorrow, as long as every operation that touches the bytes states the element type at the boundary.

The price is three prohibitions - the compiler knows nothing about the pointee, so these are illegal on a \`void *\`:

- \`*p\` - dereferencing needs a type to know what object to read;
- \`p + 1\` - pointer arithmetic needs an element size to step by;
- \`sizeof *p\` - size needs a type.

Every generic interface therefore passes \`size_t size\` (or \`count\` plus \`size\`) alongside the \`void *\`, and casts to \`unsigned char *\` whenever it needs byte-level movement.
`),
    read("pattern", "The boundary cast: bytes inside, type at the edge", `
A generic operation has two regions. Inside, it sees only bytes via \`unsigned char *\` and an element size. At the boundary - where a concrete type is read, written or handed to a callback - it casts immediately, in one auditable place:

\`\`\`c
/* Byte-wise swap: works for int, double, struct - anything. */
void swap_bytes(void *a, void *b, size_t size) {
    unsigned char *pa = a;
    unsigned char *pb = b;
    for (size_t i = 0; i < size; i++) {
        unsigned char tmp = pa[i];
        pa[i] = pb[i];
        pb[i] = tmp;
    }
}

/* Callback receives const void * and casts first thing. */
int is_even(const void *p) {
    const int *v = p;
    return *v % 2 == 0;
}
\`\`\`

\`unsigned char *\` is the byte view every object representation may legally be inspected through, so byte stepping is defined behaviour where \`void *\` arithmetic is not. The stride idiom \`bytes + i * size\` (with \`bytes\` an \`unsigned char *\`) replaces typed pointer arithmetic everywhere in generic code.

The callback contract here mirrors Lesson 1: \`int (*pred)(const void *)\` promises "given one element's address, answer 0 or non-zero" - and the cast inside the predicate is where the concrete element type lives. Mismatch that cast with the actual array type and the predicate reads the wrong bytes silently; the compiler cannot help, because \`void *\` erased the evidence.
`),
    read("risks", "Where generic interfaces bite", `
Type erasure moves checking from the compiler to your discipline. The recurring failure modes:

- **Wrong boundary cast.** Viewing a \`double\` array as \`int *\` does not give approximate doubles; it reinterprets exponent and mantissa bits as integers. The program compiles, runs, and corrupts values quietly - the debug step demonstrates exactly this.
- **Alignment.** Element accesses through a wrong type, or byte buffers cast to over-aligned types, can fault or misbehave. \`malloc\` returns storage aligned for any object type; sliced offsets \`base + i * size\` preserve alignment only when \`size\` is the true element size.
- **Strict aliasing / punning.** Reading an object through a pointer of an incompatible type is undefined behaviour even if both types are 8 bytes. The legal way to reinterpret bytes is \`memcpy\` into a correctly typed object (or a \`union\` for the exchange in C11) - not a cast-and-dereference.
- **Ownership ambiguity.** A \`void *\` container owns its buffer; whether it also owns the pointees depends on \`size\`: elements stored by value belong to the container, pointers stored as elements belong to the caller unless a destructor callback says otherwise. State it in the interface comment or users will leak or double-free.

A generic interface is a promise that the size and the cast agree. Write the promise down, cast in exactly one place per operation, and test with at least two different element types.
`),
    code("guided-swap", "Swap any bytes with unsigned char *", {
      prompt: "Complete swap_bytes so it swaps the size bytes at a and b byte by byte. main swaps two ints (10, 20) and two doubles (1.5, 2.5) and prints all four values.",
      instructions: [
        "Cast both parameters to unsigned char * before indexing - void * has no arithmetic.",
        "Loop i from 0 to size - 1, swapping pa[i] and pb[i] through a temporary.",
        "The same three lines must work for int and double without knowing either type."
      ],
      starterCode: `#include <stddef.h>
#include <stdio.h>

void swap_bytes(void *a, void *b, size_t size) {
    /* 1) Cast a and b to unsigned char * locals.
       2) For each byte i < size: swap pa[i] and pb[i] via a temporary. */
}

int main(void) {
    int x = 10;
    int y = 20;
    swap_bytes(&x, &y, sizeof x);
    printf("%d\\n", x);
    printf("%d\\n", y);

    double p = 1.5;
    double q = 2.5;
    swap_bytes(&p, &q, sizeof p);
    printf("%.1f %.1f\\n", p, q);
    return 0;
}`,
      expectedOutput: "20\n10\n2.5 1.5",
      expectedBehaviour: "Byte-wise swapping exchanges the int values (20, 10) and the double values (2.5, 1.5) with no type knowledge in swap_bytes.",
      hints: [
        "sizeof x is the byte count for the int call; sizeof p for the double call - the caller states the size.",
        "unsigned char * pa = a; - the implicit void * conversion needs no cast in C, but writing it is fine.",
        "One temporary unsigned char per iteration swaps the bytes; order within the loop does not matter."
      ],
      solution: {
        code: `#include <stddef.h>
#include <stdio.h>

void swap_bytes(void *a, void *b, size_t size) {
    unsigned char *pa = (unsigned char *)a;
    unsigned char *pb = (unsigned char *)b;
    for (size_t i = 0; i < size; i++) {
        unsigned char tmp = pa[i];
        pa[i] = pb[i];
        pb[i] = tmp;
    }
}

int main(void) {
    int x = 10;
    int y = 20;
    swap_bytes(&x, &y, sizeof x);
    printf("%d\\n", x);
    printf("%d\\n", y);

    double p = 1.5;
    double q = 2.5;
    swap_bytes(&p, &q, sizeof p);
    printf("%.1f %.1f\\n", p, q);
    return 0;
}`,
        explanation: "Casting to unsigned char * is the legal byte view of any object. The loop exchanges size bytes through a temporary, so the same function swaps ints, doubles or structs - the caller supplies the size, swap_bytes supplies only byte movement."
      },
      support: {
        simpler: "Forget the element type entirely: move bytes, count them with size.",
        example: `unsigned char *pa = (unsigned char *)a;
unsigned char tmp = pa[i];
pa[i] = pb[i];
pb[i] = tmp;`,
        steps: "1. Cast both to unsigned char *.\n2. Loop i < size swapping bytes.\n3. Run: 20, 10, then 2.5 1.5."
      },
      check: {
        exactOutput: "20\n10\n2.5 1.5",
        sourceRequires: [
          { pattern: /\(\s*unsigned char\s*\*\s*\)\s*a/, message: "Take the byte view of a: (unsigned char *)a." },
          { pattern: /\(\s*unsigned char\s*\*\s*\)\s*b/, message: "Take the byte view of b: (unsigned char *)b." },
          { pattern: /for\s*\([^;]*;[^;]*<\s*size\s*;/, message: "Exchange exactly size bytes." }
        ],
        sourceForbids: [
          { pattern: /\*\s*\(\s*int\s*\*\s*\)\s*a/, message: "swap_bytes must move bytes, not assume int elements." }
        ],
        failure: "swap_bytes must exchange size unsigned-char bytes; the output is 20, 10, 2.5 1.5."
      },
      explanation: "The unsigned char * cast at the boundary is the one legal way to do arithmetic on generic storage - everything inside stays type-blind."
    }),
    code("independent-find", "Generic find with a predicate callback", {
      prompt: "Complete find_first: walk count elements of the given size starting at base, stride with an unsigned char *, call pred on each element address, and return the first element pred accepts (NULL if none). main searches {3, 7, 8, 9} for the first even int and prints it.",
      instructions: [
        "Cast base to const unsigned char * and compute each element as bytes + i * size.",
        "Pass that address to pred(elem) and return elem on the first hit.",
        "Return NULL after the loop if no element matched."
      ],
      starterCode: `#include <stddef.h>
#include <stdio.h>

typedef int (*Pred)(const void *);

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

int main(void) {
    int data[] = { 3, 7, 8, 9 };
    const int *found = find_first(data, 4, sizeof data[0], is_even);
    if (found != NULL) {
        printf("%d\\n", *found);
    }
    return 0;
}`,
      expectedOutput: "8",
      expectedBehaviour: "3 and 7 are odd, 8 is even: find_first returns &data[2] and main prints 8.",
      hints: [
        "void * arithmetic is illegal - the unsigned char * cast makes bytes + i * size a byte offset.",
        "pred receives const void *: pass elem directly, the predicate casts inside.",
        "is_even casts to const int * itself - the element type lives in the predicate, not in find_first."
      ],
      solution: {
        code: `#include <stddef.h>
#include <stdio.h>

typedef int (*Pred)(const void *);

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

int main(void) {
    int data[] = { 3, 7, 8, 9 };
    const int *found = find_first(data, 4, sizeof data[0], is_even);
    if (found != NULL) {
        printf("%d\\n", *found);
    }
    return 0;
}`,
        explanation: "bytes + i * size strides one element per iteration in bytes, because bytes is unsigned char *. pred(elem) hands the element address to is_even, which casts to const int * and tests it. The first match (8) is returned as const void * and cast back in main - the boundary cast in both directions."
      },
      support: {
        simpler: "Bytes in, element addresses out: stride by size, ask the predicate, stop at the first yes.",
        example: `const unsigned char *bytes = (const unsigned char *)base;
const void *elem = bytes + i * size;
if (pred(elem)) return elem;`,
        steps: "1. Cast base to const unsigned char *.\n2. Loop with stride i * size, test pred(elem).\n3. Run: 8."
      },
      check: {
        exactOutput: "8",
        sourceRequires: [
          { pattern: /unsigned char\s*\*\s*bytes/, message: "Stride through an unsigned char * byte view." },
          { pattern: /i\s*\*\s*size/, message: "Each element sits at byte offset i * size." },
          { pattern: /pred\s*\(\s*elem\s*\)/, message: "Ask the callback about each element: pred(elem)." }
        ],
        sourceForbids: [
          { pattern: /\(\s*const\s+void\s*\*\s*\)\s*base\s*\+/, message: "void * has no arithmetic - cast to unsigned char * first." }
        ],
        failure: "find_first must stride bytes + i * size and return the first pred hit; the output is 8."
      },
      explanation: "Generic search = byte stride + callback predicate. The void * interface stays honest because size travels with the pointer and every concrete cast happens at a named boundary."
    }),
    debug("debug-wrong-cast", "An int-sized hole in a double", {
      prompt: "increment_first should add 1.0 to the stored double, but the program prints 2.5 unchanged. The function treats the caller's double as an int. Fix the cast (and the increment) so it operates on a double.",
      instructions: [
        "The caller passes a double *; the function casts to int * and increments the low bytes of the double's representation.",
        "Change the declared pointer type to double * and increment by 1.0.",
        "Do not change main - the caller is correct, the boundary cast is wrong."
      ],
      starterCode: `#include <stddef.h>
#include <stdio.h>

void increment_first(void *base) {
    int *p = base;
    *p += 1;
}

int main(void) {
    double x = 2.5;
    increment_first(&x);
    printf("%.1f\\n", x);
    return 0;
}`,
      expectedOutput: "3.5",
      expectedBehaviour: "increment_first adds 1.0 to the double: 2.5 becomes 3.5.",
      hints: [
        "An int view of a double adds 1 to the low mantissa bytes - the value barely moves, hence 2.5 still prints.",
        "The stored type is double, so the boundary cast must be double * and the step 1.0.",
        "void * erased the type; only the cast - written by you - can restore it correctly."
      ],
      solution: {
        code: `#include <stddef.h>
#include <stdio.h>

void increment_first(void *base) {
    double *p = base;
    *p += 1.0;
}

int main(void) {
    double x = 2.5;
    increment_first(&x);
    printf("%.1f\\n", x);
    return 0;
}`,
        explanation: "Casting the double's address to int * and adding 1 increments the least significant bytes of its IEEE representation - a change far below 0.05, so %.1f still prints 2.5 (and reading a double object through int * is undefined behaviour). Casting to double * and adding 1.0 performs the arithmetic on the value itself: 2.5 + 1.0 = 3.5."
      },
      support: {
        simpler: "The cast at the boundary must name the type actually stored.",
        example: `double *p = base;   /* the stored element is a double */
*p += 1.0;`,
        steps: "1. Change int *p to double *p.\n2. Change *p += 1 to *p += 1.0.\n3. Run: 3.5."
      },
      check: {
        exactOutput: "3.5",
        sourceRequires: [
          { pattern: /double\s*\*\s*p\s*=\s*base\s*;/, message: "Cast to the stored type: double *p = base;" },
          { pattern: /\*\s*p\s*\+=\s*1\.0\s*;/, message: "Increment as a double: *p += 1.0;" }
        ],
        sourceForbids: [
          { pattern: /int\s*\*\s*p\s*=\s*base\s*;/, message: "The stored element is a double, not an int." }
        ],
        failure: "increment_first must treat the storage as double; the output is 3.5."
      },
      explanation: "With void *, the boundary cast is the type system: a wrong cast does not fail to compile, it silently reinterprets bits - the central risk of every generic interface."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Doing arithmetic or \`sizeof\` on a \`void *\` directly - illegal in standard C. Cast to \`unsigned char *\` for bytes first.
- Casting to the wrong concrete type at the boundary (int view of a double): compiles fine, corrupts quietly.
- Forgetting that \`size\` must travel with the pointer - stride bugs read mid-element bytes as values.
- Reading an object through an incompatible pointer type (strict-aliasing violation) instead of \`memcpy\`-ing bytes into a correctly typed object.
- Leaving ownership unstated: whether the container frees pointees or only its own buffer must be in the interface comment.

**Summary**

- \`void *\` converts freely to/from any object pointer, but supports no dereference, arithmetic or \`sizeof\`.
- Generic code works in an \`unsigned char *\` byte view and strides by an explicit \`size\`.
- Every concrete cast happens at a boundary - in the operation, or inside the callback that receives \`const void *\`.
`),
    choice("review", "Lesson review", {
      prompt: "Which operation is illegal on a void * in standard C17?",
      options: [
        { value: "arith", label: "p + 1 (pointer arithmetic)", feedback: "Correct - arithmetic needs an element size, which void * does not have; cast to unsigned char * and stride by size instead." },
        { value: "assign", label: "q = p where q is int * and p is void *", feedback: "Legal in C - void * converts implicitly to and from any object pointer type." },
        { value: "pass", label: "Passing p to a function taking void *", feedback: "Legal - that is exactly what void * parameters are for." },
        { value: "compare", label: "p == NULL", feedback: "Legal - comparing a void * against NULL needs no type knowledge." }
      ],
      correct: "arith",
      explanation: "void * knows an address but no element size, so p + 1, *p and sizeof *p are all constraints the language refuses; unsigned char * plus an explicit size is the generic substitute."
    })
  ],
  commonMistakes: [
    { mistake: "Arithmetic or sizeof on void * (p + 1, *p).", fix: "Cast to unsigned char * and stride by an explicit size_t size." },
    { mistake: "Wrong concrete cast at the boundary (int view of stored doubles).", fix: "Cast to the type actually stored; the caller/callback contract states it." },
    { mistake: "Strict-aliasing violation: reading a double through int *.", fix: "memcpy bytes into a correctly typed object for reinterpretation." },
    { mistake: "Unstated ownership of elements in a void * container.", fix: "Document shallow (buffer only) vs deep (destructor callback) in the interface." }
  ],
  summary: [
    "void * erases element type: no dereference, arithmetic or sizeof - size must be passed explicitly.",
    "Generic code strides an unsigned char * byte view and casts concretely only at boundaries.",
    "The boundary cast is the type system for generic code: a wrong one corrupts silently."
  ]
};