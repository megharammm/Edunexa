import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";
function activity(kind, id, title, prompt, instructions, starterCode, solutionCode, expectedOutput, hints, sourceRequires, explanation) {
  const makeStep = kind === "debug" ? debug : code;
  return makeStep(id, title, { prompt, instructions, starterCode, expectedOutput, expectedBehaviour: explanation, hints,
    solution: { code: solutionCode, explanation }, support: { simpler: "Check each conversion count, then close and remove the file.", example: solutionCode, steps: hints.join(" ") },
    check: { exactOutput: expectedOutput, exampleOutput: "", outputPattern: "", patternMessage: "", minOutputLines: 0, minComments: 0, minPrintCalls: 1, sourceRequires, sourceForbids: [], failure: explanation }, explanation });
}
export const lesson = {
  sortOrder: 2,
  title: "Formatted I/O",
  minutes: 30,
  objectives: ["Format records with fprintf and parse them with fscanf.", "Check the exact number of successful conversions returned by fscanf.", "Use width limits for string fields and close/remove temporary files."],
  prerequisites: ["C Intermediate Module 3 Lesson 1: checked file streams; C Basic: format specifiers and strings."],
  steps: [
    read("format-write", "fprintf writes a record", `
fprintf takes a stream, a format string, and matching values. Its conversions must match the argument types: %s needs a character string and %d needs an int. Its return value is negative when output fails.

Formatted output makes compact records easy to inspect, but the format is a contract. A wrong conversion can produce incorrect output or undefined behavior, so keep formats and argument types together.`),
    read("format-read", "fscanf reports what it actually read", `
fscanf returns the number of assignments it completed (or EOF before any assignment). Compare that result with the number of required fields; do not use partially filled variables after a failed parse.

A %s conversion needs a width one smaller than its destination array, leaving room for the null byte. For example, %15s fits a 16-byte array. Whitespace in a scanf format matches any amount of input whitespace, which is useful for simple records but not a robust general-purpose text format.`),
    read("round-trip", "A successful write is not proof of a safe parse", `
A round trip means the writer and reader agree on field order and types. It does not make arbitrary input trustworthy: validate ranges and reject extra or malformed data before using values. scanf-style parsing is best for small, deliberately simple formats.

For larger user-facing files, fgets plus explicit parsing gives more control over line length and error reporting. These lessons use fixed test records, never stdin, and remove their temporary files.`),
    activity("code", "guided-formatted-record", "Round-trip a score record", "Write Ada and her score as one formatted record, then read both fields back and print them.", ["Use fprintf with %s and %d in matching order.", "Close the writer before opening the file for reading.", "Require two fscanf assignments and use a bounded string width."], `#include <stdio.h>

int main(void) {
    const char *path = "c_intermediate_formatted.txt";
    char name[16];
    int score = 0;
    FILE *file = fopen(path, "w");
    if (file == NULL) return 1;
    /* TODO: fprintf Ada and 90, then close. */
    file = fopen(path, "r");
    if (file == NULL) { (void)remove(path); return 1; }
    if (fscanf(file, "%15s %d", name, &score) != 2) {
        (void)fclose(file); (void)remove(path); return 1;
    }
    if (fclose(file) != 0) { (void)remove(path); return 1; }
    (void)remove(path);
    printf("%s %d\\n", name, score);
    return 0;
}`, `#include <stdio.h>

int main(void) {
    const char *path = "c_intermediate_formatted.txt";
    char name[16];
    int score = 0;
    FILE *file = fopen(path, "w");
    if (file == NULL) return 1;
    int write_ok = fprintf(file, "%s %d\\n", "Ada", 90) >= 0;
    int close_ok = fclose(file) == 0;
    if (!write_ok || !close_ok) { (void)remove(path); return 1; }
    file = fopen(path, "r");
    if (file == NULL) { (void)remove(path); return 1; }
    if (fscanf(file, "%15s %d", name, &score) != 2) {
        (void)fclose(file); (void)remove(path); return 1;
    }
    if (fclose(file) != 0) { (void)remove(path); return 1; }
    (void)remove(path);
    printf("%s %d\\n", name, score);
    return 0;
}`, "Ada 90", ["fprintf returns a negative value if writing fails.", "%15s leaves room for the terminator in char name[16].", "Both conversions must succeed, so check for 2."], [{ pattern: /fprintf\s*\(file,\s*"%s %d/, message: "Write a name and int with matching conversions." }, { pattern: /fscanf\s*\(file,\s*"%15s %d"/, message: "Read the bounded name and score." }, { pattern: /fscanf\(file,[\s\S]*?\)\s*!=\s*2/, message: "Require two parsed fields." }, { pattern: /remove\s*\(path\)/, message: "Remove the test record." }], "The record uses matching formats in both directions, checks both conversions, and removes the file."),
    activity("code", "independent-two-records", "Parse and total two records", "Read two name-score records from the file and print their total score.", ["Write two deterministic records with fprintf.", "Read each record only when fscanf returns exactly two.", "Close and remove the temporary file before printing the total."], `#include <stdio.h>

int main(void) {
    const char *path = "c_intermediate_scores.txt";
    char name[16];
    int score = 0;
    int total = 0;
    FILE *file = fopen(path, "w");
    if (file == NULL) return 1;
    /* TODO: write Ada 90 and Lin 80, then close. */
    file = fopen(path, "r");
    if (file == NULL) { (void)remove(path); return 1; }
    for (int i = 0; i < 2; i++) {
        if (fscanf(file, "%15s %d", name, &score) != 2) {
            (void)fclose(file); (void)remove(path); return 1;
        }
        total += score;
    }
    if (fclose(file) != 0) { (void)remove(path); return 1; }
    (void)remove(path);
    printf("%d\\n", total);
    return 0;
}`, `#include <stdio.h>

int main(void) {
    const char *path = "c_intermediate_scores.txt";
    char name[16];
    int score = 0;
    int total = 0;
    FILE *file = fopen(path, "w");
    if (file == NULL) return 1;
    int write_ok = fprintf(file, "%s %d\\n%s %d\\n", "Ada", 90, "Lin", 80) >= 0;
    int close_ok = fclose(file) == 0;
    if (!write_ok || !close_ok) { (void)remove(path); return 1; }
    file = fopen(path, "r");
    if (file == NULL) { (void)remove(path); return 1; }
    for (int i = 0; i < 2; i++) {
        if (fscanf(file, "%15s %d", name, &score) != 2) {
            (void)fclose(file); (void)remove(path); return 1;
        }
        total += score;
    }
    if (fclose(file) != 0) { (void)remove(path); return 1; }
    (void)remove(path);
    printf("%d\\n", total);
    return 0;
}`, "170", ["A conversion count of 2 means both name and score were assigned.", "Resetting score is unnecessary after a complete parse, but it starts defined.", "Add each validated score to total only after both fields were read."], [{ pattern: /fprintf\s*\(file,\s*"%s %d/, message: "Write both formatted records." }, { pattern: /fscanf\s*\(file,\s*"%15s %d"/, message: "Parse each bounded name and score." }, { pattern: /total\s*\+=\s*score/, message: "Add validated scores." }, { pattern: /remove\s*\(path\)/, message: "Remove the temporary file." }], "Two complete records are parsed with width-limited strings; only successfully parsed scores contribute to the total."),
    activity("debug", "debug-format-order", "Debug the mismatched field order", "The record stores a name followed by a score, but the reader asks for an integer first. Correct the format so both fields parse.", ["Compare the writer's order with the fscanf conversions.", "Keep the destination types aligned with the conversions.", "Require two assignments, then close and remove the file."], `#include <stdio.h>

int main(void) {
    const char *path = "c_intermediate_bad_format.txt";
    char name[16];
    int score = 0;
    FILE *file = fopen(path, "w");
    if (file == NULL) return 1;
    int write_ok = fprintf(file, "%s %d\\n", "Mira", 73) >= 0;
    int close_ok = fclose(file) == 0;
    if (!write_ok || !close_ok) { (void)remove(path); return 1; }
    file = fopen(path, "r");
    if (file == NULL) { (void)remove(path); return 1; }
    if (fscanf(file, "%d %15s", &score, name) != 2) {
        (void)fclose(file); (void)remove(path); return 1;
    }
    if (fclose(file) != 0) { (void)remove(path); return 1; }
    (void)remove(path);
    printf("%s %d\\n", name, score);
    return 0;
}`, `#include <stdio.h>

int main(void) {
    const char *path = "c_intermediate_bad_format.txt";
    char name[16];
    int score = 0;
    FILE *file = fopen(path, "w");
    if (file == NULL) return 1;
    int write_ok = fprintf(file, "%s %d\\n", "Mira", 73) >= 0;
    int close_ok = fclose(file) == 0;
    if (!write_ok || !close_ok) { (void)remove(path); return 1; }
    file = fopen(path, "r");
    if (file == NULL) { (void)remove(path); return 1; }
    if (fscanf(file, "%15s %d", name, &score) != 2) {
        (void)fclose(file); (void)remove(path); return 1;
    }
    if (fclose(file) != 0) { (void)remove(path); return 1; }
    (void)remove(path);
    printf("%s %d\\n", name, score);
    return 0;
}`, "Mira 73", ["The writer stores a string token first, so the reader must use %s first.", "Each conversion must match the address type passed to fscanf.", "The bounded %15s conversion fits the 16-byte destination."], [{ pattern: /fscanf\s*\(file,\s*"%15s %d",\s*name,\s*&score\)/, message: "Read fields in the same order and with matching types." }, { pattern: /fscanf\(file,[\s\S]*?\)\s*!=\s*2/, message: "Reject incomplete records." }, { pattern: /remove\s*\(path\)/, message: "Remove the record file." }], "The reader now expects the same name-then-score order as the writer, with type-correct destinations."),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Mismatching a format conversion and its argument type.
- Treating fscanf success as all-or-nothing without checking its conversion count.
- Using %s without a width that leaves space for the null terminator.

**Summary**
- fprintf formats output; fscanf returns the number of assignments made.
- Keep field order and types aligned in both directions.
- Limit string widths and validate parsed values before use.`),
    choice("review", "Lesson review", { prompt: "For char name[16], what is the largest safe %s field width in fscanf?", options: [
      { value: "15", label: "%15s", feedback: "Correct: one byte remains for the terminating null character." },
      { value: "16", label: "%16s", feedback: "That can fill all 16 bytes and leave no terminator." },
      { value: "none", label: "Plain %s because fscanf knows the array size", feedback: "The format string does not carry the destination array capacity." }
    ], correct: "15", explanation: "A width of 15 limits input characters to the 16-byte destination's capacity minus one terminator byte." })
  ],
  commonMistakes: [
    { mistake: "Format and argument types disagree", fix: "Match each conversion to its exact argument type." },
    { mistake: "Ignoring fscanf's assignment count", fix: "Compare the return value with the number of required fields." },
    { mistake: "Unbounded %s conversion", fix: "Set a width one less than the destination array size." }
  ],
  summary: ["Formatted I/O formats are type contracts.", "Check fscanf's conversion count before using fields.", "Bound every string conversion and validate the record."]
};