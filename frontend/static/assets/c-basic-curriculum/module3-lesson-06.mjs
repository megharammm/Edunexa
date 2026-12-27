// C Basic - Module 3, Lesson 6: Module 3 Assessment
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 6,
  title: "Module 3 Assessment",
  minutes: 35,
  objectives: [
    "Combine structs, dynamic memory and file I/O in one honest program.",
    "Persist a struct roster to a text file and load it back into heap memory.",
    "Grow a heap array with realloc through a temporary pointer.",
    "Diagnose a resize that forgets to record the new capacity."
  ],
  prerequisites: [
    "C Basic Module 3 Lessons 1-5: structs, malloc/free, realloc, files and defensive checks."
  ],
  steps: [
    read("hook", "The assessment: a gradebook that survives a restart", `
This assessment builds the core of the course's final project: a small **gradebook** whose records live in structs, pass through a text file, and come back into heap memory.

The program, in order:

1. Three \`Student\` structs (id plus three scores) start on the stack.
2. \`fprintf\` writes them to \`grades.txt\` - one line per student.
3. \`malloc\` creates a heap array for loading; \`fscanf\` fills it back.
4. Averages print with two decimals, and every allocation is freed.

Nothing here is new - that is the point. An assessment shows that the pieces compose: a struct without bounds checks corrupts quietly, a file without checks vanishes, a malloc without free leaks. The next steps grade each seam.
`),
    read("model", "Two state machines, one file between them", `
The write half and the read half are independent programs sharing a format:

\`\`\`c
typedef struct {
    int id;
    int scores[3];
} Student;

/* write: one line per student */
fprintf(out, "%d %d %d %d\\n", s.id, s.scores[0], s.scores[1], s.scores[2]);

/* read: four fields per line, checked */
if (fscanf(in, "%d %d %d %d", &loaded[i].id, &loaded[i].scores[0],
           &loaded[i].scores[1], &loaded[i].scores[2]) != 4) { /* truncated file */ }
\`\`\`

The heap side uses the discipline from the dynamic-memory lessons: \`malloc(3 * sizeof *loaded)\`, check for NULL, and exactly one \`free\` on every exit path - including the error paths. Averages are derived, never stored: \`total / 3.0\` with \`%.2f\` prints two decimals.
`),
    read("apply", "Then the harder half: memory that grows", `
Fixed-size arrays are fine until the roster isn't. The resize pattern from the realloc lesson is the assessment's second half:

\`\`\`c
if (count == capacity) {
    size_t new_capacity = capacity * 2;
    int *grown = realloc(values, new_capacity * sizeof *grown);
    if (grown == NULL) { /* the old block is still valid: free it and leave */ }
    values = grown;        /* ONLY through a temporary pointer */
    capacity = new_capacity;  /* and the bookkeeping must follow */
}
\`\`\`

Two rules make or break it. **Reassign through the temporary**: on failure realloc returns NULL and the old pointer is still yours - assign only after the check. **Update the bookkeeping**: \`capacity\` is what the next decision reads; a resize that grows memory but not \`capacity\` will resize again and again, and the numbers it prints are lies. That second rule is the debug step.
`),
    code("guided-persist-roster", "Guided practice: write, load and average", {
      prompt: "Complete the persistence half: write the three students to grades.txt (one line each), load them back into the malloc'd array, and print each id with its average to two decimals. Clean up the file and the allocation.",
      instructions: [
        "Write each student with one fprintf: id then three scores, then a newline.",
        "Load with fscanf into loaded[i]; require 4 fields per student.",
        "Print '%d: %.2f' per student - id, then total/3.0; then remove the file and free."
      ],
      starterCode: `#include <stdio.h>
#include <stdlib.h>

typedef struct {
    int id;
    int scores[3];
} Student;

int main(void) {
    Student roster[3] = {
        {1, {82, 91, 74}},
        {2, {67, 75, 70}},
        {3, {95, 88, 92}}
    };
    FILE *out = fopen("grades.txt", "w");
    if (out == NULL) {
        return 1;
    }
    /* TODO: one fprintf line per student, then fclose */

    Student *loaded = malloc(3 * sizeof *loaded);
    if (loaded == NULL) {
        return 1;
    }
    FILE *in = fopen("grades.txt", "r");
    if (in == NULL) {
        free(loaded);
        return 1;
    }
    /* TODO: fscanf each student, requiring 4 fields */

    fclose(in);
    remove("grades.txt");
    for (int i = 0; i < 3; ++i) {
        double total = loaded[i].scores[0] + loaded[i].scores[1] + loaded[i].scores[2];
        /* TODO: print id and total / 3.0 with %.2f */
    }
    free(loaded);
    return 0;
}`,
      expectedOutput: "1: 82.33\n2: 70.67\n3: 91.67",
      hints: [
        "fprintf(out, \"%d %d %d %d\\\\n\", ...) - id first, then the three scores.",
        "The average is (a + b + c) / 3.0 - double division keeps the decimals.",
        "%.2f rounds to two places: 82.333... prints as 82.33."
      ],
      solution: {
        code: `#include <stdio.h>
#include <stdlib.h>

typedef struct {
    int id;
    int scores[3];
} Student;

int main(void) {
    Student roster[3] = {
        {1, {82, 91, 74}},
        {2, {67, 75, 70}},
        {3, {95, 88, 92}}
    };
    FILE *out = fopen("grades.txt", "w");
    if (out == NULL) {
        return 1;
    }
    for (int i = 0; i < 3; ++i) {
        fprintf(out, "%d %d %d %d\\n", roster[i].id,
                roster[i].scores[0], roster[i].scores[1], roster[i].scores[2]);
    }
    fclose(out);

    Student *loaded = malloc(3 * sizeof *loaded);
    if (loaded == NULL) {
        return 1;
    }
    FILE *in = fopen("grades.txt", "r");
    if (in == NULL) {
        free(loaded);
        return 1;
    }
    for (int i = 0; i < 3; ++i) {
        if (fscanf(in, "%d %d %d %d", &loaded[i].id,
                   &loaded[i].scores[0], &loaded[i].scores[1],
                   &loaded[i].scores[2]) != 4) {
            fclose(in);
            free(loaded);
            return 1;
        }
    }
    fclose(in);
    remove("grades.txt");
    for (int i = 0; i < 3; ++i) {
        double total = loaded[i].scores[0] + loaded[i].scores[1] + loaded[i].scores[2];
        printf("%d: %.2f\\n", loaded[i].id, total / 3.0);
    }
    free(loaded);
    return 0;
}`,
        explanation: "The roster round-trips through the file with checked writes and reads, and the averages are computed from the loaded copy - proof the whole pipeline worked."
      },
      support: {
        simpler: "Write the file, then read it back with your editor before adding the averages.",
        example: "printf(\"%d: %.2f\\\\n\", loaded[i].id, total / 3.0);",
        steps: "1. Write and close.\n2. Load with checked scans.\n3. Print averages; free and remove."
      },
      check: {
        exactOutput: "1: 82.33\n2: 70.67\n3: 91.67",
        sourceRequires: [
          { pattern: /fprintf/, message: "Write each student with fprintf." },
          { pattern: /fscanf/, message: "Load them back with fscanf." },
          { pattern: /malloc/, message: "The load array comes from malloc." },
          { pattern: /free\(/, message: "Free the allocation on every path." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stubs." }
        ],
        failure: "The report must print the three id: average lines with two decimals."
      },
      explanation: "Structs in, file in between, heap out: the whole module in one honest round trip."
    }),
    code("independent-grow-array", "Independent practice: grow with realloc", {
      prompt: "Complete the resize so the array can absorb four values starting from capacity 2: grow through a temporary pointer when full, double the capacity, and record it. The report must print count=4 capacity=4 and then the four values.",
      instructions: [
        "When count equals capacity: realloc into a temporary, check it, then reassign.",
        "Update capacity to the doubled value - the bookkeeping is part of the resize.",
        "Free once at the end; print with %zu for the size_t values."
      ],
      starterCode: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    size_t count = 0;
    size_t capacity = 2;
    int *values = malloc(capacity * sizeof *values);
    if (values == NULL) {
        return 1;
    }
    int input[4] = {5, 10, 15, 20};
    for (size_t i = 0; i < 4; ++i) {
        if (count == capacity) {
            /* TODO: realloc into a temporary, check, reassign, update capacity */
        }
        values[count] = input[i];
        count++;
    }
    printf("count=%zu capacity=%zu\\n", count, capacity);
    for (size_t i = 0; i < count; ++i) {
        printf("%d\\n", values[i]);
    }
    free(values);
    return 0;
}`,
      expectedOutput: "count=4 capacity=4\n5\n10\n15\n20",
      hints: [
        "grown = realloc(values, new_capacity * sizeof *grown) - never assign realloc's result directly.",
        "If grown is NULL the old block is still valid: free it and return.",
        "capacity = new_capacity is the line the whole pattern depends on."
      ],
      solution: {
        code: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    size_t count = 0;
    size_t capacity = 2;
    int *values = malloc(capacity * sizeof *values);
    if (values == NULL) {
        return 1;
    }
    int input[4] = {5, 10, 15, 20};
    for (size_t i = 0; i < 4; ++i) {
        if (count == capacity) {
            size_t new_capacity = capacity * 2;
            int *grown = realloc(values, new_capacity * sizeof *grown);
            if (grown == NULL) {
                free(values);
                return 1;
            }
            values = grown;
            capacity = new_capacity;
        }
        values[count] = input[i];
        count++;
    }
    printf("count=%zu capacity=%zu\\n", count, capacity);
    for (size_t i = 0; i < count; ++i) {
        printf("%d\\n", values[i]);
    }
    free(values);
    return 0;
}`,
        explanation: "The array grows once - 2 to 4 - through a checked temporary pointer, and capacity records the truth, so all four values land safely and free() releases exactly one allocation."
      },
      support: {
        simpler: "The resize has four lines: compute, check, reassign, bookkeep.",
        example: "int *grown = realloc(values, new_capacity * sizeof *grown);",
        steps: "1. Write the four-line resize.\n2. Trace it: growth happens at the third input.\n3. Run: count=4 capacity=4."
      },
      check: {
        exactOutput: "count=4 capacity=4\n5\n10\n15\n20",
        sourceRequires: [
          { pattern: /realloc/, message: "Grow through realloc." },
          { pattern: /grown/, message: "Use a temporary pointer for the realloc result." },
          { pattern: /capacity = new_capacity/, message: "Record the new capacity." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stub." }
        ],
        failure: "The report must print count=4 capacity=4 and the four values in order."
      },
      explanation: "Resize is four lines in a fixed order; skipping the last one is the bug the debug step grades."
    }),
    debug("debug-stale-capacity", "Fix the resize that forgets the bookkeeping", {
      prompt: "This program resizes correctly but still prints capacity=2 - the resize never records the new capacity, so every later decision reads stale bookkeeping. Add the missing update so the report prints count=4 capacity=4 with the four values.",
      instructions: [
        "Read the resize: it reallocs and reassigns values, then stops.",
        "capacity is what the next 'am I full?' question reads - it must say 4 after the growth.",
        "One line fixes it; the values themselves already print correctly."
      ],
      starterCode: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    size_t count = 0;
    size_t capacity = 2;
    int *values = malloc(capacity * sizeof *values);
    if (values == NULL) {
        return 1;
    }
    int input[4] = {5, 10, 15, 20};
    for (size_t i = 0; i < 4; ++i) {
        if (count == capacity) {
            size_t new_capacity = capacity * 2;
            int *grown = realloc(values, new_capacity * sizeof *grown);
            if (grown == NULL) {
                free(values);
                return 1;
            }
            values = grown;
            /* BUG: capacity never becomes new_capacity */
        }
        values[count] = input[i];
        count++;
    }
    printf("count=%zu capacity=%zu\\n", count, capacity);
    for (size_t i = 0; i < count; ++i) {
        printf("%d\\n", values[i]);
    }
    free(values);
    return 0;
}`,
      expectedOutput: "count=4 capacity=4\n5\n10\n15\n20",
      hints: [
        "The memory grew; the number that describes it did not.",
        "capacity = new_capacity; right after the reassignment.",
        "Stale bookkeeping lies to every later decision - data structures need honest metadata."
      ],
      solution: {
        code: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    size_t count = 0;
    size_t capacity = 2;
    int *values = malloc(capacity * sizeof *values);
    if (values == NULL) {
        return 1;
    }
    int input[4] = {5, 10, 15, 20};
    for (size_t i = 0; i < 4; ++i) {
        if (count == capacity) {
            size_t new_capacity = capacity * 2;
            int *grown = realloc(values, new_capacity * sizeof *grown);
            if (grown == NULL) {
                free(values);
                return 1;
            }
            values = grown;
            capacity = new_capacity;
        }
        values[count] = input[i];
        count++;
    }
    printf("count=%zu capacity=%zu\\n", count, capacity);
    for (size_t i = 0; i < count; ++i) {
        printf("%d\\n", values[i]);
    }
    free(values);
    return 0;
}`,
        explanation: "With capacity updated, the growth happens once and the report tells the truth: four values in a capacity-4 array, freed exactly once."
      },
      support: {
        simpler: "Every resize changes two things: the pointer and the number describing it.",
        example: "values = grown;  capacity = new_capacity;",
        steps: "1. Add the capacity update.\n2. Run.\n3. count=4 capacity=4, then 5, 10, 15, 20."
      },
      check: {
        exactOutput: "count=4 capacity=4\n5\n10\n15\n20",
        sourceRequires: [
          { pattern: /capacity = new_capacity/, message: "Record the new capacity after the resize." }
        ],
        sourceForbids: [],
        failure: "The report must print count=4 capacity=4 and the four values."
      },
      explanation: "Memory and its bookkeeping change together; half-updated state is how 'it works' programs quietly become haunted ones."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Assigning realloc's result directly - a NULL return leaks the old block.
- Growing the memory without growing the bookkeeping.
- Freeing nothing, or freeing twice, on one of the error paths.

**Summary**
- Structs persist as text one record per line, with checked reads.
- Averages are derived with double division and %.2f, never stored.
- Resize = compute, check, reassign, bookkeep.
- Every allocation has exactly one free, on every path.
`),
    choice("review", "Lesson review", {
      prompt: "After a successful realloc into a temporary pointer, what must happen before the resize is complete?",
      options: [
        { value: "bookkeep", label: "Reassign the pointer and update the recorded capacity.", feedback: "Correct - the memory and its description must agree." },
        { value: "free-temp", label: "Free the temporary pointer; the old block is gone.", feedback: "The temporary IS the new block - freeing it would destroy the array." },
        { value: "nothing", label: "Nothing - realloc has already finished the resize.", feedback: "The bytes moved, but capacity still says the old size - the next decision lies." }
      ],
      correct: "bookkeep",
      explanation: "A resize is two updates: the pointer to the memory and the number that describes it."
    })
  ],
  commonMistakes: [
    { mistake: "Assigning realloc's result directly to the original pointer.", fix: "Realloc into a temporary; check; then reassign." },
    { mistake: "Forgetting to update capacity after growth.", fix: "capacity = new_capacity; every time memory grows." }
  ],
  summary: [
    "Persistence = structs to fprintf lines to checked fscanf loads.",
    "Derived values print with double division and %.2f.",
    "Resize through a temporary pointer, then update the bookkeeping.",
    "One malloc, one realloc pattern, one free - on every exit path."
  ]
};