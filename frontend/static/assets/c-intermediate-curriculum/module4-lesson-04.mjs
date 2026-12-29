import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";
function activity(kind, id, title, prompt, instructions, starterCode, solutionCode, expectedOutput, hints, sourceRequires, explanation) {
  const makeStep = kind === "debug" ? debug : code;
  return makeStep(id, title, { prompt, instructions, starterCode, expectedOutput, expectedBehaviour: explanation, hints,
    solution: { code: solutionCode, explanation }, support: { simpler: "Start with the contact data, then trace one complete save/load cycle.", example: solutionCode, steps: hints.join(" ") },
    check: { exactOutput: expectedOutput, exampleOutput: "", outputPattern: "", patternMessage: "", minOutputLines: 0, minComments: 0, minPrintCalls: 1, sourceRequires, sourceForbids: [], failure: explanation }, explanation });
}
export const lesson = {
  sortOrder: 4,
  title: "Final Project: Contact Book with Persistence",
  minutes: 50,
  objectives: ["Represent contacts as records and keep a clear owner for their storage.", "Persist fixed-format contact data with fprintf and restore it with bounded input.", "Validate loaded records and clean up both allocated memory and temporary files."],
  prerequisites: ["C Intermediate Modules 1-3: functions, dynamic memory, structs, and file I/O; Module 4 Lessons 1-3: headers, builds, and debugging."],
  steps: [
    read("project-shape", "Start with a contact record and an owner", `
A contact book begins with a struct that gives each record a name and phone field. Keep the storage owner obvious: a fixed-size array is a good first milestone, while a growing book can use malloc and realloc with a tracked length and capacity.

Every successful allocation needs exactly one eventual free. When realloc may fail, store its result in a temporary pointer so the original allocation remains reachable.`),
    read("project-persistence", "Choose a simple persistence contract", `
For a small project, write one contact per line with fprintf and read it back with fgets or a width-limited fscanf. A simple whitespace-delimited format means these example names and phone tokens contain no spaces. A production contact book would need escaping, validation, and a documented file format.

Check fopen, write results, parse results, and fclose. Reject incomplete or malformed records rather than displaying uninitialized fields. Keep the filename controlled and deterministic in this exercise.`),
    read("project-finish", "Make cleanup part of the design", `
A complete flow has a clear order: allocate contacts, populate them, save, load and validate, close each stream, remove the test file, then free the contacts. Every failure after allocation must still reach one free; every successful open must reach one close.

The editor exercise demonstrates the persistence and ownership core without stdin or a menu loop. The full project can extend it with add, find, delete, list, and quit actions while preserving the same ownership and validation rules.`),
    activity("code", "guided-contact-roundtrip", "Persist and reload two contacts", "Complete a small contact-book round trip: save two fixed contacts, reload them with bounded fields, and print the restored entries.", ["Use a Contact struct with fixed-size name and phone arrays.", "Check each fprintf and fclose result.", "Read two bounded records, print only complete records, then remove the file."], `#include <stdio.h>

struct Contact { char name[20]; char phone[20]; };

int main(void) {
    const char *path = "c_intermediate_contacts.txt";
    const struct Contact contacts[2] = {{"Ada", "555-0100"}, {"Lin", "555-0101"}};
    FILE *file = fopen(path, "w");
    if (file == NULL) return 1;
    /* TODO: write each contact and close the file. */
    file = fopen(path, "r");
    if (file == NULL) { (void)remove(path); return 1; }
    char name[20];
    char phone[20];
    for (int i = 0; i < 2; i++) {
        if (fscanf(file, "%19s %19s", name, phone) != 2) {
            (void)fclose(file); (void)remove(path); return 1;
        }
        printf("%s %s\\n", name, phone);
    }
    if (fclose(file) != 0) { (void)remove(path); return 1; }
    (void)remove(path);
    return 0;
}`, `#include <stdio.h>

struct Contact { char name[20]; char phone[20]; };

int main(void) {
    const char *path = "c_intermediate_contacts.txt";
    const struct Contact contacts[2] = {{"Ada", "555-0100"}, {"Lin", "555-0101"}};
    FILE *file = fopen(path, "w");
    if (file == NULL) return 1;
    int write_ok = 1;
    for (int i = 0; i < 2; i++) {
        if (fprintf(file, "%s %s\\n", contacts[i].name, contacts[i].phone) < 0) write_ok = 0;
    }
    int close_ok = fclose(file) == 0;
    if (!write_ok || !close_ok) { (void)remove(path); return 1; }
    file = fopen(path, "r");
    if (file == NULL) { (void)remove(path); return 1; }
    char name[20];
    char phone[20];
    for (int i = 0; i < 2; i++) {
        if (fscanf(file, "%19s %19s", name, phone) != 2) {
            (void)fclose(file); (void)remove(path); return 1;
        }
        printf("%s %s\\n", name, phone);
    }
    if (fclose(file) != 0) { (void)remove(path); return 1; }
    (void)remove(path);
    return 0;
}`, "Ada 555-0100\nLin 555-0101", ["The width 19 leaves room for a terminator in each 20-byte array.", "Close the writer before reopening the same path.", "Require both fields before printing a loaded contact."], [{ pattern: /struct\s+Contact\s*\{\s*char\s+name\[20\];\s*char\s+phone\[20\];\s*\}/, message: "Represent each contact as a record." }, { pattern: /fprintf\s*\(file,\s*"%s %s/, message: "Persist name and phone fields." }, { pattern: /fscanf\s*\(file,\s*"%19s %19s"/, message: "Bound both loaded fields." }, { pattern: /remove\s*\(path\)/, message: "Remove the persistence test file." }], "Two contacts are stored in a fixed record format, validated during reload, printed, and removed cleanly."),
    activity("code", "independent-growing-contact-book", "Grow and persist the contact list", "Allocate a contact list, grow it safely when adding a second contact, save both records, reload them, and print the names.", ["Start with capacity one and grow through a temporary realloc pointer.", "Track count and capacity separately and keep one owner for the allocation.", "Save and reload bounded fields, then close, remove, and free on every path."], `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct Contact { char name[20]; char phone[20]; };

int main(void) {
    const char *path = "c_intermediate_growing_contacts.txt";
    size_t count = 0;
    size_t capacity = 1;
    struct Contact *contacts = malloc(capacity * sizeof *contacts);
    if (contacts == NULL) return 1;
    /* TODO: grow to two contacts, then persist and reload them. */
    free(contacts);
    return 0;
}`, `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct Contact { char name[20]; char phone[20]; };

int main(void) {
    const char *path = "c_intermediate_growing_contacts.txt";
    size_t count = 0;
    size_t capacity = 1;
    struct Contact *contacts = malloc(capacity * sizeof *contacts);
    if (contacts == NULL) return 1;
    if (count == capacity) {
        size_t new_capacity = capacity * 2;
        struct Contact *tmp = realloc(contacts, new_capacity * sizeof *contacts);
        if (tmp == NULL) { free(contacts); return 1; }
        contacts = tmp;
        capacity = new_capacity;
    }
    strcpy(contacts[count].name, "Ada");
    strcpy(contacts[count].phone, "555-0100");
    count++;
    if (count == capacity) {
        size_t new_capacity = capacity * 2;
        struct Contact *tmp = realloc(contacts, new_capacity * sizeof *contacts);
        if (tmp == NULL) { free(contacts); return 1; }
        contacts = tmp;
        capacity = new_capacity;
    }
    strcpy(contacts[count].name, "Lin");
    strcpy(contacts[count].phone, "555-0101");
    count++;
    FILE *file = fopen(path, "w");
    if (file == NULL) { free(contacts); return 1; }
    int write_ok = 1;
    for (size_t i = 0; i < count; i++) {
        if (fprintf(file, "%s %s\\n", contacts[i].name, contacts[i].phone) < 0) write_ok = 0;
    }
    int close_ok = fclose(file) == 0;
    if (!write_ok || !close_ok) { (void)remove(path); free(contacts); return 1; }
    file = fopen(path, "r");
    if (file == NULL) { (void)remove(path); free(contacts); return 1; }
    char name[20];
    char phone[20];
    size_t loaded = 0;
    int parse_ok = 1;
    while (loaded < count) {
        if (fscanf(file, "%19s %19s", name, phone) != 2) { parse_ok = 0; break; }
        puts(name);
        loaded++;
    }
    if (fclose(file) != 0) parse_ok = 0;
    (void)remove(path);
    free(contacts);
    if (!parse_ok || loaded != count) return 1;
    return 0;
}`, "Ada\nLin", ["Do not overwrite contacts when realloc fails; use a temporary pointer.", "Increase capacity only after realloc succeeds.", "The single allocation owner frees the final pointer once."], [{ pattern: /struct\s+Contact\s*\*tmp\s*=\s*realloc\(contacts,\s*new_capacity\s*\*\s*sizeof\s*\*contacts\)/, message: "Grow via a temporary pointer." }, { pattern: /contacts\s*=\s*tmp/, message: "Transfer ownership only after successful realloc." }, { pattern: /fscanf\s*\(file,\s*"%19s %19s"/, message: "Load bounded fields from the saved file." }, { pattern: /free\s*\(contacts\)/, message: "Release the owned dynamic array." }, { pattern: /remove\s*\(path\)/, message: "Remove the test persistence file." }], "The dynamic array grows through a temporary, persists both contacts, validates each reload, removes the file, and frees its owned block."),
    activity("debug", "debug-contact-list-bound", "Debug the missing final contact", "The loaded contact list prints only its first entry because the loop stops at count minus one. Fix the bound without reading beyond the array.", ["The list contains exactly count contacts.", "Visit indices from zero while i is less than count.", "Keep the array accesses inside the loop."], `#include <stdio.h>
#include <string.h>

struct Contact { char name[16]; };

int main(void) {
    const struct Contact contacts[3] = {{"Ada"}, {"Lin"}, {"Mira"}};
    size_t count = 3;
    for (size_t i = 0; i < count - 1; i++) {
        puts(contacts[i].name);
    }
    return 0;
}`, `#include <stdio.h>
#include <string.h>

struct Contact { char name[16]; };

int main(void) {
    const struct Contact contacts[3] = {{"Ada"}, {"Lin"}, {"Mira"}};
    size_t count = 3;
    for (size_t i = 0; i < count; i++) {
        puts(contacts[i].name);
    }
    return 0;
}`, "Ada\nLin\nMira", ["The current exclusive bound is one too small.", "Use i < count to visit all records.", "Do not use i <= count, which would exceed the array."], [{ pattern: /for\s*\(size_t\s+i\s*=\s*0;\s*i\s*<\s*count;\s*i\+\+\)/, message: "Visit every contact using the exclusive count bound." }, { pattern: /puts\(contacts\[i\]\.name\)/, message: "Print each valid contact name." }], "The corrected loop displays all three contacts while staying within the array bounds."),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Losing the only pointer when realloc fails.
- Parsing unbounded names or printing a partially read record.
- Forgetting to close, remove the temporary file, or free the list on a failure path.

**Summary**
- A contact is a struct; a dynamic list tracks length, capacity, and one owner.
- Persist bounded records and validate every loaded field.
- Close streams, remove test files, and free the list exactly once.`),
    choice("review", "Lesson review", { prompt: "Why store realloc's result in a temporary pointer?", options: [
      { value: "ownership", label: "If growth fails, the original allocation pointer remains available to free", feedback: "Correct: assigning directly can lose the only pointer to the still-owned block." },
      { value: "speed", label: "It makes realloc always succeed", feedback: "A temporary does not change allocation success; it preserves ownership on failure." },
      { value: "size", label: "It updates the contact count automatically", feedback: "Capacity and count remain explicit bookkeeping values." }
    ], correct: "ownership", explanation: "On realloc failure the original block is still allocated; retaining the original pointer lets the owner clean it up safely." })
  ],
  commonMistakes: [
    { mistake: "Assigning realloc directly to the sole pointer", fix: "Use a temporary, check it, then transfer ownership." },
    { mistake: "Assuming a successful open means a valid contact record", fix: "Bound each field and check the complete parse before using it." },
    { mistake: "Freeing only on the success path", fix: "Make one owner responsible for freeing after every post-allocation exit." }
  ],
  summary: ["A contact book combines structs, owned dynamic storage, and persistence.", "Validate bounded records before adding them to the live list.", "Close every stream, remove test files, and free each allocation exactly once."]
};