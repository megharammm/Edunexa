import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

function activity(kind, id, title, prompt, instructions, starterCode, solutionCode, expectedOutput, hints, sourceRequires, explanation) {
  const makeStep = kind === "debug" ? debug : code;
  return makeStep(id, title, {
    prompt,
    instructions,
    starterCode,
    expectedOutput,
    expectedBehaviour: explanation,
    hints,
    solution: { code: solutionCode, explanation },
    support: { simpler: "Make one small change, preserve the checked cleanup path, then run the program.", example: solutionCode, steps: hints.join(" ") },
    check: {
      exactOutput: expectedOutput,
      exampleOutput: "",
      outputPattern: "",
      patternMessage: "",
      minOutputLines: 0,
      minComments: 0,
      minPrintCalls: 1,
      sourceRequires,
      sourceForbids: [],
      failure: explanation
    },
    explanation
  });
}

export const lesson = {
  sortOrder: 1,
  title: "File I/O",
  minutes: 30,
  objectives: [
    "Open a stream in a mode that matches whether the program reads or writes.",
    "Read bounded lines with fgets and inspect the result before using it.",
    "Check file operations and close streams on every opened-file path."
  ],
  prerequisites: ["C Intermediate Module 2: structs and ownership; C Basic: arrays, strings, and functions."],
  steps: [
    read("streams", "A file is a stream with an owner", `
C programs use FILE pointers to communicate with files. fopen returns either a usable stream or NULL, so check it before calling another stdio function. The mode matters: "r" reads an existing file, "w" creates or truncates for writing, and "a" appends.

After a successful open, the code owns the stream until fclose. Check write and close results when output matters. Close exactly once, including error paths, and remove a temporary file when the exercise is finished.`),
    read("lines", "Read one bounded line at a time", `
fgets(buffer, sizeof buffer, file) reads at most one less than the buffer capacity and adds a terminating null byte. It returns NULL at end-of-file or on an error, so check the return before examining the buffer. A line may be longer than the buffer; robust programs detect a missing newline and decide whether to reject or drain the remainder.

Do not use gets: it has no capacity argument. For a fixed-format record, choose a buffer large enough for the known record and validate that the complete line arrived.`),
    read("cleanup", "Errors do not cancel cleanup", `
A file operation can fail even after fopen succeeds. Keep cleanup visible: if an operation fails, close the open stream, remove any partial output, and report a deterministic status. fclose itself can report a delayed write error, so its return value is worth checking.

These exercises use one fixed filename in the current directory, no keyboard input, and remove the file before exiting. Real applications usually take a path from a trusted configuration and preserve user data rather than deleting it.`),
    activity("code", "guided-write-line", "Write and read back a line", "Complete the round trip: write the fixed line to a file, reopen it, and print the line without its newline.", ["Open the file for writing and check the result.", "Write with fputs, close, then reopen for reading.", "Use fgets, close the stream, remove the fixed file, and print the text."], `#include <stdio.h>
#include <string.h>

int main(void) {
    const char *path = "c_intermediate_file_io.txt";
    char line[32];
    FILE *file = fopen(path, "w");
    if (file == NULL) return 1;
    /* TODO: write "hello" and close the stream. */
    file = fopen(path, "r");
    if (file == NULL) { (void)remove(path); return 1; }
    if (fgets(line, sizeof line, file) == NULL) {
        (void)fclose(file); (void)remove(path); return 1;
    }
    if (fclose(file) != 0) { (void)remove(path); return 1; }
    line[strcspn(line, "\\n")] = 0;
    (void)remove(path);
    puts(line);
    return 0;
}`, `#include <stdio.h>
#include <string.h>

int main(void) {
    const char *path = "c_intermediate_file_io.txt";
    char line[32];
    FILE *file = fopen(path, "w");
    if (file == NULL) return 1;
    int write_ok = fputs("hello\\n", file) != EOF;
    int close_ok = fclose(file) == 0;
    if (!write_ok || !close_ok) {
        (void)remove(path);
        return 1;
    }
    file = fopen(path, "r");
    if (file == NULL) { (void)remove(path); return 1; }
    if (fgets(line, sizeof line, file) == NULL) {
        (void)fclose(file); (void)remove(path); return 1;
    }
    if (fclose(file) != 0) { (void)remove(path); return 1; }
    line[strcspn(line, "\\n")] = 0;
    (void)remove(path);
    puts(line);
    return 0;
}`, "hello", ["fputs reports failure with EOF.", "Close the writer before reopening the same path for reading.", "strcspn finds the line ending without reading beyond the buffer."], [{ pattern: /fopen\s*\(\s*path\s*,\s*\"w\"\s*\)/, message: "Open the fixed path for writing." }, { pattern: /fgets\s*\(line\s*,\s*sizeof\s+line\s*,\s*file\s*\)/, message: "Read into the bounded line buffer." }, { pattern: /remove\s*\(path\)/, message: "Remove the temporary file." }], "The writer and reader are checked and closed, fgets bounds the read, and the temporary file is removed."),
    activity("code", "independent-read-lines", "Read two lines safely", "Write two short lines, rewind by reopening, and count the lines read with fgets.", ["Use a fixed two-line file and check both writes.", "Count only successful fgets calls.", "Close and remove the file on completion."], `#include <stdio.h>

int main(void) {
    const char *path = "c_intermediate_lines.txt";
    int count = 0;
    char line[24];
    FILE *file = fopen(path, "w");
    if (file == NULL) return 1;
    /* TODO: write alpha and beta, then close. */
    file = fopen(path, "r");
    if (file == NULL) { (void)remove(path); return 1; }
    while (fgets(line, sizeof line, file) != NULL) count++;
    if (ferror(file)) { (void)fclose(file); (void)remove(path); return 1; }
    if (fclose(file) != 0) { (void)remove(path); return 1; }
    (void)remove(path);
    printf("%d\\n", count);
    return 0;
}`, `#include <stdio.h>

int main(void) {
    const char *path = "c_intermediate_lines.txt";
    int count = 0;
    char line[24];
    FILE *file = fopen(path, "w");
    if (file == NULL) return 1;
    int write_ok = fputs("alpha\\nbeta\\n", file) != EOF;
    int close_ok = fclose(file) == 0;
    if (!write_ok || !close_ok) {
        (void)remove(path);
        return 1;
    }
    file = fopen(path, "r");
    if (file == NULL) { (void)remove(path); return 1; }
    while (fgets(line, sizeof line, file) != NULL) count++;
    if (ferror(file)) { (void)fclose(file); (void)remove(path); return 1; }
    if (fclose(file) != 0) { (void)remove(path); return 1; }
    (void)remove(path);
    printf("%d\\n", count);
    return 0;
}`, "2", ["fgets returns once for each successful line read.", "Check ferror after the loop to distinguish an I/O error from normal EOF.", "The file is reopened, so the read starts at the beginning."], [{ pattern: /fgets\s*\(line\s*,\s*sizeof\s+line\s*,\s*file\s*\)/, message: "Count successful bounded fgets calls." }, { pattern: /ferror\s*\(file\)/, message: "Check for a read error after the loop." }, { pattern: /remove\s*\(path\)/, message: "Remove the test file." }], "Two complete lines are read into a bounded buffer, checked for stream errors, and the file is removed."),
    activity("debug", "debug-line-count", "Debug the line counter", "The program prints one even though the file has two lines. Correct the loop so it counts every line without reading outside its buffer.", ["The loop currently stops after the first successful read.", "Continue until fgets returns NULL.", "Inspect ferror, close once, and remove the fixed file."], `#include <stdio.h>

int main(void) {
    const char *path = "c_intermediate_debug_file.txt";
    char line[20];
    int count = 0;
    FILE *file = fopen(path, "w");
    if (file == NULL) return 1;
    int write_ok = fputs("one\\ntwo\\n", file) != EOF;
    int close_ok = fclose(file) == 0;
    if (!write_ok || !close_ok) {
        (void)remove(path); return 1;
    }
    file = fopen(path, "r");
    if (file == NULL) { (void)remove(path); return 1; }
    while (fgets(line, sizeof line, file) != NULL && count < 1) count++;
    if (ferror(file)) { (void)fclose(file); (void)remove(path); return 1; }
    if (fclose(file) != 0) { (void)remove(path); return 1; }
    (void)remove(path);
    printf("%d\\n", count);
    return 0;
}`, `#include <stdio.h>

int main(void) {
    const char *path = "c_intermediate_debug_file.txt";
    char line[20];
    int count = 0;
    FILE *file = fopen(path, "w");
    if (file == NULL) return 1;
    int write_ok = fputs("one\\ntwo\\n", file) != EOF;
    int close_ok = fclose(file) == 0;
    if (!write_ok || !close_ok) {
        (void)remove(path); return 1;
    }
    file = fopen(path, "r");
    if (file == NULL) { (void)remove(path); return 1; }
    while (fgets(line, sizeof line, file) != NULL) count++;
    if (ferror(file)) { (void)fclose(file); (void)remove(path); return 1; }
    if (fclose(file) != 0) { (void)remove(path); return 1; }
    (void)remove(path);
    printf("%d\\n", count);
    return 0;
}`, "2", ["The count < 1 condition stops after one successful line.", "Read until fgets returns NULL instead of limiting the count.", "Check ferror before closing the stream."], [{ pattern: /while\s*\(fgets\s*\(line\s*,\s*sizeof\s+line\s*,\s*file\s*\)/, message: "Read while the stream is open." }, { pattern: /ferror\s*\(file\)/, message: "Check the read result." }, { pattern: /remove\s*\(path\)/, message: "Remove the temporary file." }], "The read stream stays open through the fgets loop, is checked, closed once, and removed."),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Using a FILE pointer without checking fopen for NULL.
- Reading with an unbounded function or using a buffer before fgets succeeds.
- Closing too early, forgetting fclose, or leaving a temporary file behind.

**Summary**
- Pick a file mode deliberately and check every open.
- fgets is bounded; check its return value and ferror.
- Close each opened stream once and clean up the temporary file.`),
    choice("review", "Lesson review", {
      prompt: "What is the safe first action after fopen returns a FILE pointer?",
      options: [
        { value: "check", label: "Check for NULL, then use the stream only when open succeeded", feedback: "Correct: fopen failure returns NULL." },
        { value: "read", label: "Call fgets immediately and inspect the buffer later", feedback: "A failed open leaves no valid stream to read." },
        { value: "close", label: "Close it before checking whether it is NULL", feedback: "Passing NULL to fclose is invalid." }
      ],
      correct: "check",
      explanation: "Every file operation starts with a checked fopen result; only a non-NULL stream may be used or closed."
    })
  ],
  commonMistakes: [
    { mistake: "Assuming fopen always succeeds", fix: "Check for NULL before using the stream." },
    { mistake: "Treating fgets as an unlimited line reader", fix: "Pass the actual buffer capacity and handle incomplete lines." },
    { mistake: "Forgetting file cleanup", fix: "Close each stream once and remove exercise files." }
  ],
  summary: ["Check fopen and stream operations.", "Use fgets with a known capacity.", "Close streams and remove temporary files."]
};