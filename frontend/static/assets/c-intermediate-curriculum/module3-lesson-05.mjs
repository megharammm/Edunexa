import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";
function activity(kind, id, title, prompt, instructions, starterCode, solutionCode, expectedOutput, hints, sourceRequires, explanation) {
  const makeStep = kind === "debug" ? debug : code;
  return makeStep(id, title, { prompt, instructions, starterCode, expectedOutput, expectedBehaviour: explanation, hints,
    solution: { code: solutionCode, explanation }, support: { simpler: "Trace the record from the format string through the checked read and cleanup.", example: solutionCode, steps: hints.join(" ") },
    check: { exactOutput: expectedOutput, exampleOutput: "", outputPattern: "", patternMessage: "", minOutputLines: 0, minComments: 0, minPrintCalls: 1, sourceRequires, sourceForbids: [], failure: explanation }, explanation });
}
export const lesson = {
  sortOrder: 5,
  title: "Module 3 Assessment",
  minutes: 40,
  objectives: ["Combine checked file streams with bounded formatted records.", "Use a parenthesized function-like macro without side-effecting arguments.", "Select a deterministic build configuration with conditional compilation.", "Diagnose an incorrect formatted read without using unvalidated fields."],
  prerequisites: ["C Intermediate Module 3 Lessons 1-4: File I/O, formatted I/O, macros, and conditional compilation."],
  steps: [
    read("assessment-map", "Three tools, one small data flow", `
This module connected three stages: the preprocessor configures source, formatted I/O moves structured values through a file, and the stream API manages the file lifetime. A correct program must keep all three contracts aligned.

The assessment uses short deterministic records, a fixed filename in the current directory, and no stdin. Every solution checks its operations, closes any opened stream, and removes its test file.`),
    read("assessment-formats", "Keep the record contract visible", `
For a record such as name followed by score, use one consistent order in fprintf and fscanf. A bounded %s conversion protects the destination array; the conversion count protects later code from partially initialized fields. Validate the score range before treating the record as valid application data.

Do not use unchecked input merely because the exercise created the file itself. Checking each boundary is the habit being assessed.`),
    read("assessment-preprocess", "Configuration is decided before execution", `
A numeric #if can choose one implementation or message at compile time. Function-like macros can help with simple expressions only when parameters are parenthesized and arguments are safe to evaluate repeatedly. An ordinary inline function is the better choice when those conditions do not hold.

The code tasks combine these rules in small programs rather than introducing a new runner feature. Each expected result is fixed and each file operation is local to the exercise.`),
    activity("code", "guided-assessment-record", "Save and verify a configured record", "Use the configured label macro while writing a name and score, then read both fields back and print the record.", ["Set RECORD_LABEL to a string literal and use it as the name passed to fprintf.", "Write the score with %d, close, then reopen for reading.", "Require two fscanf assignments, close and remove the file."], `#include <stdio.h>

#define RECORD_LABEL "Nia"

int main(void) {
    const char *path = "c_intermediate_m3_assessment.txt";
    char name[16];
    int score = 0;
    FILE *file = fopen(path, "w");
    if (file == NULL) return 1;
    /* TODO: write RECORD_LABEL and score 91, then close. */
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

#define RECORD_LABEL "Nia"

int main(void) {
    const char *path = "c_intermediate_m3_assessment.txt";
    char name[16];
    int score = 0;
    FILE *file = fopen(path, "w");
    if (file == NULL) return 1;
    int write_ok = fprintf(file, "%s %d\\n", RECORD_LABEL, 91) >= 0;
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
}`, "Nia 91", ["The macro expands to a string literal that matches %s.", "Check both fprintf and fclose, even when the write fails.", "Only print fields after fscanf reports two conversions."], [{ pattern: /#define\s+RECORD_LABEL\s+"Nia"/, message: "Configure the record label." }, { pattern: /fprintf\s*\(file,\s*"%s %d/, message: "Write a formatted name and score." }, { pattern: /fscanf\s*\(file,\s*"%15s %d"/, message: "Read a bounded name and score." }, { pattern: /remove\s*\(path\)/, message: "Remove the test record." }], "The configured label is written and parsed with matching formats; the stream and temporary file are cleaned up."),
    activity("code", "independent-assessment-config", "Select a compiled assessment mode", "Use a numeric build configuration and a safe doubled-score macro to print the score only in the enabled mode.", ["Define ENABLE_SCORE as 1.", "Define DOUBLE_SCORE with parenthesized parameters and replacement.", "Use #if to select the print branch."], `#include <stdio.h>

#define ENABLE_SCORE 1
/* TODO: define DOUBLE_SCORE(value). */

int main(void) {
#if ENABLE_SCORE
    printf("%d\\n", DOUBLE_SCORE(21));
#else
    puts("disabled");
#endif
    return 0;
}`, `#include <stdio.h>

#define ENABLE_SCORE 1
#define DOUBLE_SCORE(value) ((value) * 2)

int main(void) {
#if ENABLE_SCORE
    printf("%d\\n", DOUBLE_SCORE(21));
#else
    puts("disabled");
#endif
    return 0;
}`, "42", ["The numeric configuration is tested with #if.", "Wrap the macro argument and complete multiplication.", "The constant argument cannot trigger repeated side effects."], [{ pattern: /#define\s+ENABLE_SCORE\s+1/, message: "Enable the assessment output." }, { pattern: /#define\s+DOUBLE_SCORE\s*\(\s*value\s*\)\s+\(\(value\)\s*\*\s*2\)/, message: "Define a parenthesized doubling macro." }, { pattern: /#if\s+ENABLE_SCORE/, message: "Use numeric conditional compilation." }], "The preprocessor includes the enabled branch and the macro doubles the constant score."),
    activity("debug", "debug-assessment-count", "Debug an unchecked conversion", "The record is valid, but the code prints fields even if fscanf could not assign both. Add the required conversion-count guard before using either field.", ["Check the return value from fscanf.", "Require exactly two assignments.", "On failure, close and remove before returning."], `#include <stdio.h>

int main(void) {
    const char *path = "c_intermediate_m3_debug.txt";
    char name[16] = "?";
    int score = 0;
    FILE *file = fopen(path, "w");
    if (file == NULL) return 1;
    int write_ok = fprintf(file, "%s %d\\n", "Omar", 84) >= 0;
    int close_ok = fclose(file) == 0;
    if (!write_ok || !close_ok) { (void)remove(path); return 1; }
    file = fopen(path, "r");
    if (file == NULL) { (void)remove(path); return 1; }
    (void)fscanf(file, "%15s %d", name, &score);
    if (fclose(file) != 0) { (void)remove(path); return 1; }
    (void)remove(path);
    printf("%s %d\\n", name, score);
    return 0;
}`, `#include <stdio.h>

int main(void) {
    const char *path = "c_intermediate_m3_debug.txt";
    char name[16] = "?";
    int score = 0;
    FILE *file = fopen(path, "w");
    if (file == NULL) return 1;
    int write_ok = fprintf(file, "%s %d\\n", "Omar", 84) >= 0;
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
}`, "Omar 84", ["fscanf returns the number of fields assigned.", "Two fields are required before either value is trusted.", "Keep the failure cleanup path paired with the opened stream."], [{ pattern: /if\s*\(fscanf\(file,\s*"%15s %d",\s*name,\s*&score\)\s*!=\s*2\)/, message: "Reject an incomplete record before using the fields." }, { pattern: /remove\s*\(path\)/, message: "Remove the test file on completion and parse failure." }, { pattern: /fclose\s*\(file\)/, message: "Close the input stream." }], "The program now rejects incomplete formatted input and only prints values after both conversions succeeded."),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Assuming a formatted file can never be malformed.
- Letting writer and reader disagree on field order or width.
- Combining macro substitutions with side effects or unchecked stream results.

**Summary**
- A safe record flow checks open, write, parse count, close, and cleanup.
- Formats and destination types must agree exactly.
- Preprocessor configuration and expression macros have different jobs.`),
    choice("review", "Lesson review", { prompt: "When may a parsed name and score be used?", options: [
      { value: "two", label: "After fscanf reports exactly two successful assignments", feedback: "Correct: both fields must have been assigned before use." },
      { value: "opened", label: "As soon as fopen succeeds", feedback: "Opening a stream does not parse the record." },
      { value: "always", label: "Even when fscanf returns EOF", feedback: "EOF means no required fields were assigned." }
    ], correct: "two", explanation: "The return value from fscanf describes how many conversions succeeded; require the complete record before using its fields." })
  ],
  commonMistakes: [
    { mistake: "Trusting file contents without validating conversions", fix: "Require the exact conversion count before using values." },
    { mistake: "Leaving a file or stream open on a failure path", fix: "Pair each successful open with one close and remove partial test files." },
    { mistake: "Treating a macro like a type-checked function", fix: "Use simple arguments and prefer inline functions for complex behavior." }
  ],
  summary: ["Check each formatted I/O boundary.", "Use fixed, bounded records and validate conversions.", "Preprocessor macros need safe boundaries and safe arguments."]
};