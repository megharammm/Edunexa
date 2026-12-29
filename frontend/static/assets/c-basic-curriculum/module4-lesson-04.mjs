// C Basic - Module 4, Lesson 4: Final Project: Student Gradebook Console Program
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Final Project: Student Gradebook Console Program",
  minutes: 45,
  objectives: [
    "Model the gradebook as a Gradebook struct with fixed capacity, bounds-checked on every add.",
    "Implement the desk actions - add student, record score, list all, summary - one function each.",
    "Give every action a friendly message for duplicates, full rosters and unknown ids.",
    "Diagnose a capacity check that runs after the overflow instead of before it."
  ],
  prerequisites: [
    "C Basic Module 3 Lessons 1-6: structs, dynamic memory, files and defensive checks.",
    "C Basic Module 4 Lessons 1-3: multi-file layout, program design and compiler warnings."
  ],
  steps: [
    read("hook", "The brief: a gradebook that answers every bad case with a message", `
The final project is the **Student Gradebook Console Program**. The brief:

- Menu loop: **add student, record score, list all, summary, quit**.
- Fixed-capacity storage with bounds checks - capacity is a constant, every add asks permission first.
- Per student: id, a bounded name, up to three scores.
- Averages printed to two decimals; grade bands via a switch.
- Every bad case answers with a friendly line: duplicate id, full roster, unknown student, no room for scores.
- The program is split across at least two translation units in a real build; here the same layout is simulated with the header section at the top.

Every requirement is a Module 1-4 idea at work: structs (Module 3), bounds discipline (Module 3 Lesson 5), single-job functions (Module 4 Lesson 2) and warning-clean builds (Module 4 Lesson 3).
`),
    read("model", "One struct to own the data, four functions to act on it", `
The data model, straight from the structs lesson:

\`\`\`c
#define GRADEBOOK_CAPACITY 4
#define SCORES_PER_STUDENT 3

typedef struct {
    int id;
    char name[16];
    int scores[SCORES_PER_STUDENT];
    size_t score_count;
} Student;

typedef struct {
    Student students[GRADEBOOK_CAPACITY];
    size_t count;
} Gradebook;
\`\`\`

The actions are one function each, and every one checks before it touches:

- \`add_student\`: full roster? duplicate id? Then copy the name with the bounded-copy loop from Defensive C.
- \`record_score\`: unknown id? score slots full? Then store.
- \`list_all\`: prints id, name and score count per student.
- \`summary\`: prints each student's average to two decimals plus a grade band.

The bounds checks come before the writes - that ordering is the whole defensive habit in miniature.
`),
    read("apply", "The menu loop - and why the actions never read input", `
The menu uses the safe-input pattern from Module 2:

\`\`\`c
char line[32];
while (fgets(line, sizeof line, stdin) != NULL) {
    int choice = atoi(line);
    if (choice == 5) { break; }        /* quit */
    switch (choice) {
        case 1: /* ask for id and name, call add_student */ break;
        case 2: /* ask for id and score, call record_score */ break;
        case 3: list_all(&book); break;
        case 4: summary(&book); break;
    }
}
\`\`\`

The menu **only reads input and calls actions** - the actions never read stdin themselves. That separation is what makes them testable: the exercises script the same calls a menu would make, so every friendly message and every bounds check is checkable without a keyboard.

Trace the guided script by hand before running: two adds (one rejected as duplicate), three scores for student 1, a fourth score rejected for room, one score rejected as unknown - eight lines, every one of them a friendly answer.
`),
    code("guided-add-and-record", "Guided practice: the checked actions", {
      prompt: "Implement add_student and record_score with all their checks. The scripted run must print the eight expected lines - two adds succeed, the duplicate is rejected, three scores record, the fourth is rejected for room, and the unknown student is refused.",
      instructions: [
        "add_student: full roster first, then duplicate id, then the bounded name copy.",
        "record_score: find the student, then check the score slots, then store.",
        "Every rejection prints its friendly line; every success prints its confirmation."
      ],
      starterCode: `#include <stdio.h>
#include <string.h>

#define GRADEBOOK_CAPACITY 4
#define SCORES_PER_STUDENT 3

typedef struct {
    int id;
    char name[16];
    int scores[SCORES_PER_STUDENT];
    size_t score_count;
} Student;

typedef struct {
    Student students[GRADEBOOK_CAPACITY];
    size_t count;
} Gradebook;

int add_student(Gradebook *book, int id, const char *name) {
    /* TODO: full check, duplicate check, bounded name copy, confirm */
    return 0;
}

int record_score(Gradebook *book, int id, int score) {
    /* TODO: unknown check, room check, store, confirm */
    return 0;
}

int main(void) {
    Gradebook book = {0};
    add_student(&book, 1, "Asha");
    add_student(&book, 1, "Again");
    add_student(&book, 2, "Ben");
    record_score(&book, 1, 82);
    record_score(&book, 1, 91);
    record_score(&book, 1, 74);
    record_score(&book, 1, 100);
    record_score(&book, 9, 50);
    return 0;
}`,
      expectedOutput: "added 1 Asha\nduplicate 1\nadded 2 Ben\nscore 1: 82\nscore 1: 91\nscore 1: 74\nno room for 1\nunknown 9",
      hints: [
        "The full check compares book->count with GRADEBOOK_CAPACITY before writing.",
        "Duplicate means some stored student already has this id - a small loop.",
        "The name copy must respect sizeof student->name, reserving a byte for the terminator."
      ],
      solution: {
        code: `#include <stdio.h>
#include <string.h>

#define GRADEBOOK_CAPACITY 4
#define SCORES_PER_STUDENT 3

typedef struct {
    int id;
    char name[16];
    int scores[SCORES_PER_STUDENT];
    size_t score_count;
} Student;

typedef struct {
    Student students[GRADEBOOK_CAPACITY];
    size_t count;
} Gradebook;

int add_student(Gradebook *book, int id, const char *name) {
    if (book->count >= GRADEBOOK_CAPACITY) {
        printf("full\\n");
        return 0;
    }
    for (size_t i = 0; i < book->count; ++i) {
        if (book->students[i].id == id) {
            printf("duplicate %d\\n", id);
            return 0;
        }
    }
    Student *student = &book->students[book->count];
    student->id = id;
    size_t i = 0;
    while (i + 1 < sizeof student->name && name[i] != '\\0') {
        student->name[i] = name[i];
        i++;
    }
    student->name[i] = '\\0';
    student->score_count = 0;
    book->count++;
    printf("added %d %s\\n", id, student->name);
    return 1;
}

int record_score(Gradebook *book, int id, int score) {
    for (size_t i = 0; i < book->count; ++i) {
        if (book->students[i].id == id) {
            Student *student = &book->students[i];
            if (student->score_count >= SCORES_PER_STUDENT) {
                printf("no room for %d\\n", id);
                return 0;
            }
            student->scores[student->score_count] = score;
            student->score_count++;
            printf("score %d: %d\\n", id, score);
            return 1;
        }
    }
    printf("unknown %d\\n", id);
    return 0;
}

int main(void) {
    Gradebook book = {0};
    add_student(&book, 1, "Asha");
    add_student(&book, 1, "Again");
    add_student(&book, 2, "Ben");
    record_score(&book, 1, 82);
    record_score(&book, 1, 91);
    record_score(&book, 1, 74);
    record_score(&book, 1, 100);
    record_score(&book, 9, 50);
    return 0;
}`,
        explanation: "Every action checks before it writes: the duplicate and full guards protect the roster, the room check protects the score array, and the unknown check answers the missing student with a message instead of undefined behaviour."
      },
      support: {
        simpler: "Write add_student's two guards first and test them with the duplicate call alone.",
        example: "if (book->count >= GRADEBOOK_CAPACITY) { printf(\"full\\\\n\"); return 0; }",
        steps: "1. Implement add_student with its guards.\n2. Implement record_score with its checks.\n3. Run and compare all eight lines."
      },
      check: {
        exactOutput: "added 1 Asha\nduplicate 1\nadded 2 Ben\nscore 1: 82\nscore 1: 91\nscore 1: 74\nno room for 1\nunknown 9",
        sourceRequires: [
          { pattern: /book->count >= GRADEBOOK_CAPACITY/, message: "Check the roster limit before adding." },
          { pattern: /score_count >= SCORES_PER_STUDENT/, message: "Check the score slots before storing." },
          { pattern: /i \+ 1 < sizeof student->name/, message: "Copy the name with the bounded loop." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stubs." }
        ],
        failure: "The scripted run must print the eight expected lines in order."
      },
      explanation: "Bounds-checked actions compose: the same functions the menu will call already answer every bad case correctly."
    }),
    code("independent-list-and-summary", "Independent practice: the reports", {
      prompt: "Implement list_all and summary. After the same scripted actions, list_all prints each student's id, name and score count; summary prints each student's average to two decimals with a grade band - or a friendly line when a student has no scores.",
      instructions: [
        "list_all: one line per student - '%d %s scores=%zu'.",
        "summary: skip the average when score_count is 0 and print 'no scores'; otherwise '%d %s %.2f %c'.",
        "Grade bands: A at 90 and above, B at 80, C at 70, otherwise D."
      ],
      starterCode: `#include <stdio.h>
#include <string.h>

#define GRADEBOOK_CAPACITY 4
#define SCORES_PER_STUDENT 3

typedef struct {
    int id;
    char name[16];
    int scores[SCORES_PER_STUDENT];
    size_t score_count;
} Student;

typedef struct {
    Student students[GRADEBOOK_CAPACITY];
    size_t count;
} Gradebook;

int add_student(Gradebook *book, int id, const char *name) {
    if (book->count >= GRADEBOOK_CAPACITY) {
        printf("full\\n");
        return 0;
    }
    for (size_t i = 0; i < book->count; ++i) {
        if (book->students[i].id == id) {
            printf("duplicate %d\\n", id);
            return 0;
        }
    }
    Student *student = &book->students[book->count];
    student->id = id;
    size_t i = 0;
    while (i + 1 < sizeof student->name && name[i] != '\\0') {
        student->name[i] = name[i];
        i++;
    }
    student->name[i] = '\\0';
    student->score_count = 0;
    book->count++;
    printf("added %d %s\\n", id, student->name);
    return 1;
}

int record_score(Gradebook *book, int id, int score) {
    for (size_t i = 0; i < book->count; ++i) {
        if (book->students[i].id == id) {
            Student *student = &book->students[i];
            if (student->score_count >= SCORES_PER_STUDENT) {
                printf("no room for %d\\n", id);
                return 0;
            }
            student->scores[student->score_count] = score;
            student->score_count++;
            printf("score %d: %d\\n", id, score);
            return 1;
        }
    }
    printf("unknown %d\\n", id);
    return 0;
}

void list_all(const Gradebook *book) {
    /* TODO: one line per student */
}

void summary(const Gradebook *book) {
    /* TODO: average and band, or the no-scores line */
}

int main(void) {
    Gradebook book = {0};
    add_student(&book, 1, "Asha");
    add_student(&book, 2, "Ben");
    record_score(&book, 1, 82);
    record_score(&book, 1, 91);
    record_score(&book, 1, 74);
    list_all(&book);
    summary(&book);
    return 0;
}`,
      expectedOutput: "added 1 Asha\nadded 2 Ben\nscore 1: 82\nscore 1: 91\nscore 1: 74\n1 Asha scores=3\n2 Ben scores=0\n1 Asha 82.33 B\n2 Ben no scores",
      hints: [
        "82 + 91 + 74 = 247; 247 / 3.0 = 82.333... - %.2f gives 82.33, band B.",
        "The band is a switch or an if-chain over the integer average.",
        "list_all uses %zu for the score count; summary guards score_count == 0 first."
      ],
      solution: {
        code: `#include <stdio.h>
#include <string.h>

#define GRADEBOOK_CAPACITY 4
#define SCORES_PER_STUDENT 3

typedef struct {
    int id;
    char name[16];
    int scores[SCORES_PER_STUDENT];
    size_t score_count;
} Student;

typedef struct {
    Student students[GRADEBOOK_CAPACITY];
    size_t count;
} Gradebook;

int add_student(Gradebook *book, int id, const char *name) {
    if (book->count >= GRADEBOOK_CAPACITY) {
        printf("full\\n");
        return 0;
    }
    for (size_t i = 0; i < book->count; ++i) {
        if (book->students[i].id == id) {
            printf("duplicate %d\\n", id);
            return 0;
        }
    }
    Student *student = &book->students[book->count];
    student->id = id;
    size_t i = 0;
    while (i + 1 < sizeof student->name && name[i] != '\\0') {
        student->name[i] = name[i];
        i++;
    }
    student->name[i] = '\\0';
    student->score_count = 0;
    book->count++;
    printf("added %d %s\\n", id, student->name);
    return 1;
}

int record_score(Gradebook *book, int id, int score) {
    for (size_t i = 0; i < book->count; ++i) {
        if (book->students[i].id == id) {
            Student *student = &book->students[i];
            if (student->score_count >= SCORES_PER_STUDENT) {
                printf("no room for %d\\n", id);
                return 0;
            }
            student->scores[student->score_count] = score;
            student->score_count++;
            printf("score %d: %d\\n", id, score);
            return 1;
        }
    }
    printf("unknown %d\\n", id);
    return 0;
}

void list_all(const Gradebook *book) {
    for (size_t i = 0; i < book->count; ++i) {
        const Student *student = &book->students[i];
        printf("%d %s scores=%zu\\n", student->id, student->name, student->score_count);
    }
}

void summary(const Gradebook *book) {
    for (size_t i = 0; i < book->count; ++i) {
        const Student *student = &book->students[i];
        if (student->score_count == 0) {
            printf("%d %s no scores\\n", student->id, student->name);
            continue;
        }
        int total = 0;
        for (size_t j = 0; j < student->score_count; ++j) {
            total += student->scores[j];
        }
        double average = (double) total / (double) student->score_count;
        char band = 'D';
        if (average >= 90) {
            band = 'A';
        } else if (average >= 80) {
            band = 'B';
        } else if (average >= 70) {
            band = 'C';
        }
        printf("%d %s %.2f %c\\n", student->id, student->name, average, band);
    }
}

int main(void) {
    Gradebook book = {0};
    add_student(&book, 1, "Asha");
    add_student(&book, 2, "Ben");
    record_score(&book, 1, 82);
    record_score(&book, 1, 91);
    record_score(&book, 1, 74);
    list_all(&book);
    summary(&book);
    return 0;
}`,
        explanation: "list_all reports membership exactly as stored, and summary derives the average at print time - Asha earns 82.33 and band B, while Ben's empty record gets its friendly line instead of a division by zero."
      },
      support: {
        simpler: "Handle the no-scores case first; the average then never divides by zero.",
        example: "printf(\"%d %s %.2f %c\\\\n\", student->id, student->name, average, band);",
        steps: "1. Implement list_all.\n2. Implement summary with its guard and band chain.\n3. Run and compare all ten lines."
      },
      check: {
        exactOutput: "added 1 Asha\nadded 2 Ben\nscore 1: 82\nscore 1: 91\nscore 1: 74\n1 Asha scores=3\n2 Ben scores=0\n1 Asha 82.33 B\n2 Ben no scores",
        sourceRequires: [
          { pattern: /score_count == 0/, message: "Guard the no-scores case in summary." },
          { pattern: /%zu/, message: "Print the size_t score count with %zu." },
          { pattern: /%\.2f/, message: "Print the average with two decimals." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stubs." }
        ],
        failure: "The report must print the action lines, the listing and the summary exactly."
      },
      explanation: "The two reports read the same state the actions built, so their lines are the program's receipt: three scores averaged to 82.33 B, and an honest 'no scores' for Ben."
    }),
    debug("debug-late-capacity-check", "Fix the check that runs after the overflow", {
      prompt: "This roster accepts a fifth student - and writing students[4] into a four-slot array is undefined behaviour. The capacity check uses > (after the overflow) instead of >= (before it). Fix the comparison so the fifth add prints full and the roster stays safe.",
      instructions: [
        "Read add_student: book->count > GRADEBOOK_CAPACITY can only be true one student too late.",
        "The guard must fire when the roster is already full - count == CAPACITY - which >= catches.",
        "The first four adds succeed; only the fifth is refused."
      ],
      starterCode: `#include <stdio.h>

#define GRADEBOOK_CAPACITY 4

typedef struct {
    int id;
    char name[16];
} Student;

typedef struct {
    Student students[GRADEBOOK_CAPACITY];
    size_t count;
} Gradebook;

int add_student(Gradebook *book, int id, const char *name) {
    if (book->count > GRADEBOOK_CAPACITY) {   /* BUG: too late - writes happen first */
        printf("full\\n");
        return 0;
    }
    Student *student = &book->students[book->count];
    student->id = id;
    size_t i = 0;
    while (i + 1 < sizeof student->name && name[i] != '\\0') {
        student->name[i] = name[i];
        i++;
    }
    student->name[i] = '\\0';
    book->count++;
    printf("added %d %s\\n", id, student->name);
    return 1;
}

int main(void) {
    Gradebook book = {0};
    add_student(&book, 1, "Asha");
    add_student(&book, 2, "Ben");
    add_student(&book, 3, "Cara");
    add_student(&book, 4, "Dev");
    add_student(&book, 5, "Esha");
    return 0;
}`,
      expectedOutput: "added 1 Asha\nadded 2 Ben\nadded 3 Cara\nadded 4 Dev\nfull",
      hints: [
        "An array of 4 has indices 0..3; the write at students[4] is already outside.",
        ">= GRADEBOOK_CAPACITY fires exactly when count is 4 - before the dangerous write.",
        "The fifth student is refused politely instead of corrupting memory."
      ],
      solution: {
        code: `#include <stdio.h>

#define GRADEBOOK_CAPACITY 4

typedef struct {
    int id;
    char name[16];
} Student;

typedef struct {
    Student students[GRADEBOOK_CAPACITY];
    size_t count;
} Gradebook;

int add_student(Gradebook *book, int id, const char *name) {
    if (book->count >= GRADEBOOK_CAPACITY) {
        printf("full\\n");
        return 0;
    }
    Student *student = &book->students[book->count];
    student->id = id;
    size_t i = 0;
    while (i + 1 < sizeof student->name && name[i] != '\\0') {
        student->name[i] = name[i];
        i++;
    }
    student->name[i] = '\\0';
    book->count++;
    printf("added %d %s\\n", id, student->name);
    return 1;
}

int main(void) {
    Gradebook book = {0};
    add_student(&book, 1, "Asha");
    add_student(&book, 2, "Ben");
    add_student(&book, 3, "Cara");
    add_student(&book, 4, "Dev");
    add_student(&book, 5, "Esha");
    return 0;
}`,
        explanation: "With >= the guard fires while count is still 4 - the roster is full, the write is refused, and Esha gets the friendly line instead of corrupting the array."
      },
      support: {
        simpler: "Ask: what is count when the roster is exactly full? That is the value the guard must catch.",
        example: "if (book->count >= GRADEBOOK_CAPACITY) { printf(\"full\\\\n\"); return 0; }",
        steps: "1. Change > to >=.\n2. Run.\n3. Four added lines, then full."
      },
      check: {
        exactOutput: "added 1 Asha\nadded 2 Ben\nadded 3 Cara\nadded 4 Dev\nfull",
        sourceRequires: [
          { pattern: />= GRADEBOOK_CAPACITY/, message: "Refuse adds when the roster is already full." }
        ],
        sourceForbids: [
          { pattern: /> GRADEBOOK_CAPACITY/, message: "The late check is the bug - it fires after the overflow." }
        ],
        failure: "Four students join; the fifth must print full."
      },
      explanation: "A bounds check only protects what it runs before - one comparison character separates a safe roster from undefined behaviour."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Writing to the array before asking whether there is room.",
- Letting the average divide by zero for a student with no scores.",
- Mixing input reading into the action functions.

**Summary**
- Fixed capacity means every add asks permission first.",
- Every bad case - full, duplicate, unknown, no room - answers with a message.",
- Averages are derived at print time and guarded.",
- The menu reads input; the actions take parameters and stay testable.
`),
    choice("review", "Lesson review", {
      prompt: "Why does add_student check the capacity before touching book->students?",
      options: [
        { value: "before-write", label: "A bounds check only protects a write when it runs before the write.", feedback: "Correct - after the write, the overflow has already happened." },
        { value: "faster", label: "Checking first is faster than checking after.", feedback: "Speed is irrelevant; safety is the whole point." },
        { value: "style", label: "It reads better that way.", feedback: "It does, but the reason is correctness - one comparison prevents undefined behaviour." }
      ],
      correct: "before-write",
      explanation: "Order is everything in defensive C: ask permission, then write."
    })
  ],
  commonMistakes: [
    { mistake: "Capacity checks that run after the write.", fix: "Check >= CAPACITY before touching the array." },
    { mistake: "Dividing by a zero score count in reports.", fix: "Guard score_count == 0 and print a friendly line instead." }
  ],
  summary: [
    "The Gradebook owns the roster; one function per action, checks first.",
    "Friendly lines answer full, duplicate, unknown and no-room cases.",
    "Averages derive at print time, guarded against zero counts.",
    "Menu reads input; actions take parameters - that keeps them testable.",
    "Bounds checks protect writes only when they run before them."
  ]
};