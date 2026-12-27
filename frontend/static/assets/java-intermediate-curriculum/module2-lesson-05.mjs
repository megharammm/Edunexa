// Java Intermediate - Module 2, Lesson 5: Module 2 Assessment
//
// Format mirrors Python Basics V2 (../python-curriculum/helpers.mjs).
// Java content targets Java 21 (LTS). Execution stays gated on the
// approved Java runner; every snippet creates its own temp files and
// deletes them, so nothing depends on pre-existing external files.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "Module 2 Assessment",
  minutes: 35,
  objectives: [
    "Load lines from a temp file with a try-with-resources BufferedReader and validate each line separately.",
    "Catch NumberFormatException per line so one bad record is counted without losing the valid ones.",
    "Save only validated records with a try-with-resources BufferedWriter and read them back to verify.",
    "Report a summary (sum, saved, invalid) in exact output and clean up every temp file."
  ],
  prerequisites: [
    "Module 2 Lesson 1: catching specific exception types with visible handlers.",
    "Module 2 Lesson 2: checked vs unchecked - IOException caught at the boundary, validation failures thrown deliberately.",
    "Module 2 Lesson 3: try-with-resources for readers, writers and AutoCloseable.",
    "Module 2 Lesson 4: Path, Files.createTempFile, writeString, readAllLines, buffered IO, deleteIfExists."
  ],
  steps: [
    read("hook", "The assessment brief: load, validate, save", `
Module 2 comes together in one pipeline. A file of raw records arrives; each record is validated on its own; the good records are saved; and a summary proves what happened. Every piece is a Lesson 1-4 skill:

\`\`\`java
Path path = Files.createTempFile("scores", ".txt");
Files.writeString(path, "10\\n20\\nbad\\n5\\n");
// load + validate with a buffered reader, save with a buffered writer
Files.deleteIfExists(path);
\`\`\`

The brief has three hard rules. First, the snippet creates its own temp files - an assessment that depends on a file already on disk cannot be graded anywhere else. Second, each failure mode gets its *specific* catch: \`IOException\` for the file itself, \`NumberFormatException\`/\`IllegalArgumentException\` for a bad record. Third, the summary lines are exact: counts and sums, not vibes.
`),
    read("pattern", "One catch per failure mode, in the right scope", `
Scope is the whole design. The \`IOException\` catch wraps the file operations - it fires once, at the boundary, if the temp file cannot be created, read or written. The per-record catch sits *inside* the read loop, around just the parse/validate line:

\`\`\`java
try (BufferedReader reader = Files.newBufferedReader(path)) {
    String line;
    while ((line = reader.readLine()) != null) {
        try {
            sum += Integer.parseInt(line);
        } catch (NumberFormatException e) {
            invalid++;
        }
    }
}
\`\`\`

One subtlety matters for the debugging step: \`NumberFormatException\` *extends* \`IllegalArgumentException\`. So a single \`catch (IllegalArgumentException e)\` handles both a failed parse and a deliberate validation throw ("negative score"), while listing both types in one multi-catch would not compile - Java forbids multi-catching related types. Choose the one type that covers the failure modes you mean.
`),
    read("apply", "Verify like a grader", `
Before calling the pipeline done, check it the way an automated grader would:

1. **Exact summary.** Run and compare every line: \`sum=35\`, \`invalid=1\`. A valid record after the bad one (the \`5\`) proves the loop survived the failure instead of aborting.
2. **Round-trip.** What was saved must read back identically: write the valid names, close the writer (Lesson 4's flush rule), then \`readAllLines\` and print them.
3. **Cleanup.** Every temp path is deleted, ideally in \`finally\` so even the error path tidies up.
4. **No outside assumptions.** No \`Scanner\` on stdin, no fixed paths, no file that "should already be there".

If any check fails, the failing mode tells you which catch or which block order to fix - that mapping is the skill being assessed.
`),
    code("guided-5", "Load, validate and sum scores from a temp file", {
      prompt: "Complete the pipeline: create a temp file containing the lines 10, 20, bad, 5; read them with a try-with-resources BufferedReader; parse each line, adding valid values to sum and counting NumberFormatException failures as invalid; print `sum=35` then `invalid=1`; delete the temp file in finally.",
      instructions: [
        "Keep the outer catch (IOException) for file-level failures; it prints io error.",
        "Put the parseInt call in its own inner try/catch (NumberFormatException) inside the read loop.",
        "Print the two summary lines after the loop, sum first."
      ],
      starterCode: `import java.io.*;
import java.nio.file.*;

public class AssessmentDemo {
    public static void main(String[] args) {
        Path path = null;
        int sum = 0;
        int invalid = 0;
        try {
            path = Files.createTempFile("scores", ".txt");
            Files.writeString(path, "10\\n20\\nbad\\n5\\n");
            // TODO: try-with-resources BufferedReader over path.
            // TODO: per line, parseInt in an inner try; on
            // NumberFormatException increment invalid.
            // TODO: print "sum=" + sum and "invalid=" + invalid.
        } catch (IOException e) {
            System.out.println("io error");
        } finally {
            if (path != null) {
                try {
                    Files.deleteIfExists(path);
                } catch (IOException ignored) {
                }
            }
        }
    }
}`,
      expectedOutput: "sum=35\ninvalid=1",
      expectedBehaviour: "10, 20 and 5 sum to 35; bad is counted invalid without stopping the loop; the temp file is deleted.",
      hints: [
        "The inner try wraps only Integer.parseInt(line) and the sum update.",
        "NumberFormatException is thrown by parseInt for the line bad.",
        "The 5 after bad in the file proves the loop continued past the failure."
      ],
      solution: {
        code: `import java.io.*;
import java.nio.file.*;

public class AssessmentDemo {
    public static void main(String[] args) {
        Path path = null;
        int sum = 0;
        int invalid = 0;
        try {
            path = Files.createTempFile("scores", ".txt");
            Files.writeString(path, "10\\n20\\nbad\\n5\\n");
            try (BufferedReader reader = Files.newBufferedReader(path)) {
                String line;
                while ((line = reader.readLine()) != null) {
                    try {
                        sum += Integer.parseInt(line);
                    } catch (NumberFormatException e) {
                        invalid++;
                    }
                }
            }
            System.out.println("sum=" + sum);
            System.out.println("invalid=" + invalid);
        } catch (IOException e) {
            System.out.println("io error");
        } finally {
            if (path != null) {
                try {
                    Files.deleteIfExists(path);
                } catch (IOException ignored) {
                }
            }
        }
    }
}`,
        explanation: "File failure (IOException) is handled once at the boundary; record failure (NumberFormatException) is handled per line inside the loop, so valid records around the bad one still count."
      },
      support: {
        simpler: "Outer catch for the file, inner catch for the record.",
        example: `try {
    sum += Integer.parseInt(line);
} catch (NumberFormatException e) {
    invalid++;
}`,
        steps: "1. Write the temp file with writeString.\n2. Loop with BufferedReader; inner try/catch per line.\n3. Run: sum=35, invalid=1."
      },
      check: {
        exactOutput: "sum=35\ninvalid=1",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 3,
        sourceRequires: [
          { pattern: /Files\.createTempFile/, message: "Create the input temp file inside the snippet." },
          { pattern: /try\s*\(\s*BufferedReader/, message: "Load with a try-with-resources BufferedReader." },
          { pattern: /catch\s*\(\s*NumberFormatException/, message: "Count bad records with a per-line NumberFormatException catch." },
          { pattern: /catch\s*\(\s*IOException/, message: "Handle file-level failure with an IOException catch." },
          { pattern: /Files\.deleteIfExists/, message: "Clean up the temp file." }
        ],
        sourceForbids: [
          { pattern: /catch\s*\(\s*Exception/, message: "Use specific catches per failure mode, not blanket Exception." }
        ],
        failure: "Output must be sum=35 then invalid=1, from a self-created temp file."
      },
      explanation: "Nested scope is the assessment in miniature: IOException once for the file, NumberFormatException per record, summary printed from the accumulated counters."
    }),
    code("independent-5", "Validate names, save the good ones, read them back", {
      prompt: "Write requireName to throw IllegalArgumentException (\"name too short\") when the trimmed name has fewer than 3 characters, otherwise return the trimmed name. For {\"Ada\", \"Bo\", \"Grace\", \"\"}, save each valid name to a new temp file with a try-with-resources BufferedWriter, counting IllegalArgumentException failures as invalid. Then read the saved file back with Files.readAllLines and print `saved=2`, each saved name, and `invalid=2`. Delete the temp file.",
      instructions: [
        "requireName throws IllegalArgumentException; it needs no throws clause (unchecked).",
        "The writer must close before readAllLines runs - keep them in sequential blocks.",
        "Print saved= first, then the read-back names, then invalid=."
      ],
      starterCode: `import java.io.*;
import java.nio.file.*;
import java.util.List;

public class AssessmentDemo {
    static String requireName(String name) {
        String clean = name.trim();
        // TODO: if clean is shorter than 3 chars, throw
        // IllegalArgumentException("name too short").
        return clean;
    }

    public static void main(String[] args) {
        String[] names = {"Ada", "Bo", "Grace", ""};
        Path path = null;
        int saved = 0;
        int invalid = 0;
        try {
            path = Files.createTempFile("names", ".txt");
            // TODO: try-with-resources BufferedWriter; per name, try
            // requireName + write + saved++, catch IllegalArgumentException
            // and increment invalid.
            // TODO: print "saved=" + saved; readAllLines and print each;
            // print "invalid=" + invalid.
        } catch (IOException e) {
            System.out.println("io error");
        } finally {
            if (path != null) {
                try {
                    Files.deleteIfExists(path);
                } catch (IOException ignored) {
                }
            }
        }
    }
}`,
      expectedOutput: "saved=2\nAda\nGrace\ninvalid=2",
      expectedBehaviour: "Ada and Grace validate and round-trip through the temp file; Bo and the empty name are counted invalid; the temp file is deleted.",
      hints: [
        "trim() first, then compare clean.length() < 3.",
        "Bo (2 chars) and \"\" (0 chars) fail validation; Ada and Grace pass.",
        "Write inside the inner try so a rejected name never reaches the writer."
      ],
      solution: {
        code: `import java.io.*;
import java.nio.file.*;
import java.util.List;

public class AssessmentDemo {
    static String requireName(String name) {
        String clean = name.trim();
        if (clean.length() < 3) {
            throw new IllegalArgumentException("name too short");
        }
        return clean;
    }

    public static void main(String[] args) {
        String[] names = {"Ada", "Bo", "Grace", ""};
        Path path = null;
        int saved = 0;
        int invalid = 0;
        try {
            path = Files.createTempFile("names", ".txt");
            try (BufferedWriter writer = Files.newBufferedWriter(path)) {
                for (String name : names) {
                    try {
                        String clean = requireName(name);
                        writer.write(clean);
                        writer.newLine();
                        saved++;
                    } catch (IllegalArgumentException e) {
                        invalid++;
                    }
                }
            }
            System.out.println("saved=" + saved);
            List<String> lines = Files.readAllLines(path);
            for (String line : lines) {
                System.out.println(line);
            }
            System.out.println("invalid=" + invalid);
        } catch (IOException e) {
            System.out.println("io error");
        } finally {
            if (path != null) {
                try {
                    Files.deleteIfExists(path);
                } catch (IOException ignored) {
                }
            }
        }
    }
}`,
        explanation: "Validation throws the unchecked IllegalArgumentException where the bad value is detected; the per-record catch in the save loop counts it; the closed writer guarantees readAllLines sees exactly the saved names."
      },
      support: {
        simpler: "Validate first, write second - inside the same inner try.",
        example: `try {
    String clean = requireName(name);
    writer.write(clean);
    writer.newLine();
    saved++;
} catch (IllegalArgumentException e) {
    invalid++;
}`,
        steps: "1. Add the length check throw in requireName.\n2. Save valid names in try-with-resources; count rejects.\n3. Run: saved=2, Ada, Grace, invalid=2."
      },
      check: {
        exactOutput: "saved=2\nAda\nGrace\ninvalid=2",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 4,
        minComments: 0,
        minPrintCalls: 3,
        sourceRequires: [
          { pattern: /throw\s+new\s+IllegalArgumentException/, message: "Throw IllegalArgumentException for a too-short name." },
          { pattern: /try\s*\(\s*BufferedWriter/, message: "Save with a try-with-resources BufferedWriter." },
          { pattern: /Files\.readAllLines/, message: "Read the saved file back to verify." },
          { pattern: /catch\s*\(\s*IllegalArgumentException/, message: "Count rejected names with a specific catch." },
          { pattern: /Files\.deleteIfExists/, message: "Delete the temp file afterwards." }
        ],
        sourceForbids: [
          { pattern: /catch\s*\(\s*Exception/, message: "Catch IllegalArgumentException specifically." }
        ],
        failure: "Output must be saved=2, Ada, Grace, invalid=2."
      },
      explanation: "This is the full Module 2 stack on one small pipeline: deliberate unchecked validation, per-record catching, try-with-resources on save, read-back verification, specific IOException handling, and cleanup."
    }),
    debug("debug-5", "Negative scores slip the net - then crash it", {
      prompt: "The pipeline reads 8, -3, 4 from a temp file. Negative values should be rejected with the line `rejected: negative: -3`, counted invalid, and the final sum should be 12 with invalid=1. Instead the program crashes on -3 with an uncaught IllegalArgumentException. Fix the per-record catch so both failure modes are handled and printed.",
      instructions: [
        "See which exception validation throws, and which type the current catch names.",
        "Replace the per-record catch with one IllegalArgumentException catch that increments invalid and prints \"rejected: \" + e.getMessage().",
        "Keep the IOException boundary catch and the temp-file cleanup unchanged."
      ],
      starterCode: `import java.io.*;
import java.nio.file.*;

public class AssessmentDemo {
    public static void main(String[] args) {
        Path path = null;
        int sum = 0;
        int invalid = 0;
        try {
            path = Files.createTempFile("scores", ".txt");
            Files.writeString(path, "8\\n-3\\n4\\n");
            try (BufferedReader reader = Files.newBufferedReader(path)) {
                String line;
                while ((line = reader.readLine()) != null) {
                    try {
                        int value = Integer.parseInt(line);
                        if (value < 0) {
                            throw new IllegalArgumentException("negative: " + value);
                        }
                        sum += value;
                    } catch (NumberFormatException e) {
                        invalid++;
                    }
                }
            }
            System.out.println("sum=" + sum);
            System.out.println("invalid=" + invalid);
        } catch (IOException e) {
            System.out.println("io error");
        } finally {
            if (path != null) {
                try {
                    Files.deleteIfExists(path);
                } catch (IOException ignored) {
                }
            }
        }
    }
}`,
      expectedOutput: "rejected: negative: -3\nsum=12\ninvalid=1",
      expectedBehaviour: "The -3 record is rejected and reported, 8 and 4 sum to 12, invalid is 1, and the temp file is deleted.",
      hints: [
        "Validation throws IllegalArgumentException, which is the superclass of NumberFormatException - not the other way round.",
        "A catch for the subclass never sees a superclass instance thrown directly.",
        "One catch for IllegalArgumentException covers both the parse failure and the negative-value throw."
      ],
      solution: {
        code: `import java.io.*;
import java.nio.file.*;

public class AssessmentDemo {
    public static void main(String[] args) {
        Path path = null;
        int sum = 0;
        int invalid = 0;
        try {
            path = Files.createTempFile("scores", ".txt");
            Files.writeString(path, "8\\n-3\\n4\\n");
            try (BufferedReader reader = Files.newBufferedReader(path)) {
                String line;
                while ((line = reader.readLine()) != null) {
                    try {
                        int value = Integer.parseInt(line);
                        if (value < 0) {
                            throw new IllegalArgumentException("negative: " + value);
                        }
                        sum += value;
                    } catch (IllegalArgumentException e) {
                        invalid++;
                        System.out.println("rejected: " + e.getMessage());
                    }
                }
            }
            System.out.println("sum=" + sum);
            System.out.println("invalid=" + invalid);
        } catch (IOException e) {
            System.out.println("io error");
        } finally {
            if (path != null) {
                try {
                    Files.deleteIfExists(path);
                } catch (IOException ignored) {
                }
            }
        }
    }
}`,
        explanation: "The old catch listened for the subclass NumberFormatException, but validation threw the superclass IllegalArgumentException directly, so it sailed past. Catching the superclass handles both failure modes - and multi-catching the two related types would not compile."
      },
      support: {
        simpler: "Match the catch to the type actually thrown: the superclass covers the subclass too.",
        example: `} catch (IllegalArgumentException e) {
    invalid++;
    System.out.println("rejected: " + e.getMessage());
}`,
        steps: "1. Replace catch (NumberFormatException) with catch (IllegalArgumentException).\n2. Increment invalid and print rejected + message.\n3. Run: rejected line, sum=12, invalid=1."
      },
      check: {
        exactOutput: "rejected: negative: -3\nsum=12\ninvalid=1",
        sourceRequires: [
          { pattern: /catch\s*\(\s*IllegalArgumentException/, message: "Catch IllegalArgumentException so validation failures are handled per record." },
          { pattern: /Files\.createTempFile/, message: "Keep the self-created temp file." },
          { pattern: /try\s*\(\s*BufferedReader/, message: "Keep loading through try-with-resources." }
        ],
        sourceForbids: [
          { pattern: /catch\s*\(\s*NumberFormatException/, message: "The subclass-only catch cannot see validation throws; use the superclass." }
        ],
        failure: "Output must be rejected: negative: -3, sum=12, invalid=1 - no crash, no skipped reporting."
      },
      explanation: "Catch types are filters on the thrown object's class: a subclass filter never matches a superclass instance. Choosing the superclass catch is what makes one handler cover parse failures and validation failures alike."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- One blanket \`catch (Exception)\` around everything, so a bad record, a validation failure and a broken file all look identical.
- Catching only \`NumberFormatException\` while validation throws \`IllegalArgumentException\` - the subclass filter misses the superclass throw and the program crashes mid-file.
- Reading the saved file before the BufferedWriter closed, verifying an empty file.
- Depending on a pre-existing input file, reading from stdin, or leaving temp files behind.

**Summary**

- Structure the pipeline by scope: \`IOException\` at the file boundary, validation catches per record inside the loop.
- \`IllegalArgumentException\` covers both \`NumberFormatException\` (its subclass) and deliberate validation throws.
- Save with try-with-resources, close before read-back, print exact summary counts, delete temp files in \`finally\`.
`),
    choice("review", "Lesson review", {
      prompt: "A record loop must handle both parseInt failures and a deliberate \"negative value\" validation throw. Which single catch does the job?",
      options: [
        { value: "illegal", label: "catch (IllegalArgumentException e) - the superclass of NumberFormatException", feedback: "Correct - it catches parse failures and the validation throw alike." },
        { value: "number", label: "catch (NumberFormatException e) alone", feedback: "It never sees the directly thrown IllegalArgumentException; the program crashes on the first negative." },
        { value: "multi", label: "catch (NumberFormatException | IllegalArgumentException e)", feedback: "Multi-catching related types (subclass with superclass) is a compile error in Java." },
        { value: "io", label: "catch (IOException e) around the loop", feedback: "IOException is for file failures; it does not cover record validation at all." }
      ],
      correct: "illegal",
      explanation: "NumberFormatException extends IllegalArgumentException, so catching the superclass handles both failure modes; catching the subclass alone misses the validation throw."
    })
  ],
  commonMistakes: [
    { mistake: "One blanket catch (Exception) for the whole pipeline", fix: "IOException at the file boundary, validation catches per record inside the loop." },
    { mistake: "Catching NumberFormatException when validation throws IllegalArgumentException", fix: "Catch the superclass IllegalArgumentException, which covers both." },
    { mistake: "Multi-catching related types", fix: "Java forbids catch (A | B) when B extends A; catch B alone." },
    { mistake: "Depending on pre-existing files or stdin, leaving temp files behind", fix: "Create temp files in the snippet, verify by reading back, delete in finally." }
  ],
  summary: [
    "Load with try-with-resources, validate per record, save only what passed, print exact counts.",
    "IOException once at the boundary; IllegalArgumentException per record covers parse and validation failures.",
    "Every temp file is created by the snippet, read back for verification, and deleted in finally."
  ]
};