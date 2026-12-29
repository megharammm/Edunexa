// Java Intermediate - Module 2, Lesson 4: Reading and Writing Files
//
// Format mirrors Python Basics V2 (../python-curriculum/helpers.mjs).
// Java content targets Java 21 (LTS). Execution stays gated on the
// approved Java runner; every snippet creates its own temp file, so
// nothing depends on pre-existing external files.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Reading and Writing Files",
  minutes: 25,
  objectives: [
    "Create a safe working file with Files.createTempFile and refer to it with a Path.",
    "Write whole small contents with Files.writeString and many lines with a Files.newBufferedWriter.",
    "Read small files with Files.readAllLines and stream larger ones with Files.newBufferedReader.",
    "Explain why a buffered writer must be closed (flushed) before the file is read back."
  ],
  prerequisites: [
    "Module 2 Lesson 3: try-with-resources and AutoCloseable.",
    "Module 2 Lessons 1-2: catching the checked IOException specifically."
  ],
  steps: [
    read("hook", "Path is where, Files is how", `
Modern Java file code has two moving parts. A \`Path\` says *where* a file is; the static \`Files\` utilities say *how* to work with it. The older \`java.io.File\` class is mostly kept for compatibility - new code uses \`Path\`:

\`\`\`java
import java.nio.file.*;

Path path = Files.createTempFile("notes", ".txt");
Files.writeString(path, "alpha\\nbeta\\n");
\`\`\`

\`Files.createTempFile(prefix, suffix)\` is the safe way to practice: the JVM picks a unique, private location in the temp directory, so snippets never collide and never depend on a file that may not exist (or may exist on someone else's machine with different contents). When the work is done, \`Files.deleteIfExists(path)\` removes it.

Every one of these calls declares the checked \`IOException\`, so each is either caught specifically or declared - Lesson 2's rule, on real files now.
`),
    read("pattern", "Writing: one shot, or buffered line by line", `
Two writing styles cover almost everything:

\`\`\`java
// Whole contents at once - ideal for small text.
Files.writeString(path, "alpha\\nbeta\\n");

// Many lines through a buffer - and the writer MUST be closed to flush.
try (BufferedWriter writer = Files.newBufferedWriter(path)) {
    writer.write("Ada");
    writer.newLine();
    writer.write("Grace");
    writer.newLine();
}
\`\`\`

\`Files.writeString\` creates the file if needed and truncates it if it exists. The buffered version is faster for many writes, but buffering means the bytes sit in memory until the writer flushes - which closing does. Solutions in this lesson always close the writer (via try-with-resources) *before* anything reads the file back; today's debugging step shows what happens when you don't.
`),
    read("apply", "Reading: all at once, or one line at a time", `
Reading mirrors writing:

\`\`\`java
List<String> lines = Files.readAllLines(path);   // whole small file
for (String line : lines) {
    System.out.println(line);
}
\`\`\`

\`\`\`java
try (BufferedReader reader = Files.newBufferedReader(path)) {  // streaming
    String line;
    while ((line = reader.readLine()) != null) {
        System.out.println(line);
    }
}
\`\`\`

Use \`readAllLines\`/\`readString\` when the file is small and you want random access to the lines afterwards. Use \`newBufferedReader\` when the file may be large or when you only need one pass - it reads a line at a time and never holds the whole file in memory. Either way, the reader is a \`Closeable\` declared in a try-with-resources header (Lesson 3), and cleanup ends with \`Files.deleteIfExists(path)\` for temp files.
`),
    code("guided-4", "Create a temp file, write three lines, read them back", {
      prompt: "Complete the skeleton: create a temp file, write exactly the three lines alpha, beta, gamma (each ending with a newline) using Files.writeString, read the lines back with Files.readAllLines, print `lines=3` followed by each line, and delete the temp file in the finally block.",
      instructions: [
        "Keep the createTempFile call and the catch (IOException) block as given.",
        "Write with Files.writeString(path, \"alpha\\nbeta\\ngamma\\n\") - in the editor this is one text block with newline escapes.",
        "In the finally block, delete the file with Files.deleteIfExists(path), guarded so a null path or a second IOException cannot break the program."
      ],
      starterCode: `import java.io.IOException;
import java.nio.file.*;

public class FileDemo {
    public static void main(String[] args) {
        Path path = null;
        try {
            path = Files.createTempFile("notes", ".txt");
            // TODO: Files.writeString(path, ...) with the three lines.
            // TODO: read all lines; print "lines=" + count, then each line.
        } catch (IOException e) {
            System.out.println("io error");
        } finally {
            // TODO: delete the temp file if it was created.
        }
    }
}`,
      expectedOutput: "lines=3\nalpha\nbeta\ngamma",
      expectedBehaviour: "The snippet creates its own temp file, writes three lines, reads them back, prints the count and lines, then deletes the temp file.",
      hints: [
        "writeString takes the whole contents as one String: \"alpha\\nbeta\\ngamma\\n\".",
        "readAllLines returns a List<String>; its size() is the count.",
        "finally runs even on the io error path, so deletion belongs there - with its own try/catch for IOException."
      ],
      solution: {
        code: `import java.io.IOException;
import java.nio.file.*;
import java.util.List;

public class FileDemo {
    public static void main(String[] args) {
        Path path = null;
        try {
            path = Files.createTempFile("notes", ".txt");
            Files.writeString(path, "alpha\\nbeta\\ngamma\\n");
            List<String> lines = Files.readAllLines(path);
            System.out.println("lines=" + lines.size());
            for (String line : lines) {
                System.out.println(line);
            }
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
        explanation: "The temp file is created and filled inside the snippet, read back with one Files call, and deleted in finally. Nothing outside the program is assumed to exist."
      },
      support: {
        simpler: "Create, writeString, readAllLines, print, delete - in that order.",
        example: `Files.writeString(path, "alpha\\nbeta\\ngamma\\n");
List<String> lines = Files.readAllLines(path);`,
        steps: "1. Write the three lines with writeString.\n2. Read with readAllLines and print count + lines.\n3. Delete in finally. Run: lines=3, alpha, beta, gamma."
      },
      check: {
        exactOutput: "lines=3\nalpha\nbeta\ngamma",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 4,
        minComments: 0,
        minPrintCalls: 3,
        sourceRequires: [
          { pattern: /Files\.createTempFile/, message: "Create the working file with Files.createTempFile." },
          { pattern: /Files\.writeString/, message: "Write the three lines with Files.writeString." },
          { pattern: /Files\.readAllLines/, message: "Read the lines back with Files.readAllLines." },
          { pattern: /Files\.deleteIfExists/, message: "Delete the temp file when finished." }
        ],
        sourceForbids: [
          { pattern: /new\s+File\s*\(/, message: "Use Path and Files, not the legacy java.io.File." }
        ],
        failure: "Output must be lines=3 followed by alpha, beta, gamma, from a temp file the snippet creates itself."
      },
      explanation: "Path + Files gives location and operations separately; createTempFile makes the snippet self-contained, and finally cleanup leaves no temp file behind."
    }),
    code("independent-4", "Buffered names in, friendly lines out", {
      prompt: "Using the skeleton: create a temp file, write the names Ada and Grace with a try-with-resources BufferedWriter (write + newLine for each), then read them back with a try-with-resources BufferedReader, printing `hello Ada` / `hello Grace` per line and finally `count=2`. Keep the finally cleanup.",
      instructions: [
        "The writer's try block must close before the reader starts: keep the two try-with-resources blocks separate and sequential.",
        "readLine() returns null at end of file; loop while the line is not null.",
        "Print the count after the reading loop, using a counter incremented per line."
      ],
      starterCode: `import java.io.*;
import java.nio.file.*;

public class FileDemo {
    public static void main(String[] args) {
        Path path = null;
        try {
            path = Files.createTempFile("names", ".txt");

            // TODO: try-with-resources BufferedWriter; write Ada and
            // Grace, each followed by newLine().

            // TODO: try-with-resources BufferedReader; print
            // "hello " + line per line and count the lines.

            // TODO: print "count=" + the count.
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
      expectedOutput: "hello Ada\nhello Grace\ncount=2",
      expectedBehaviour: "Both names round-trip through the temp file via a closed BufferedWriter and a BufferedReader; the temp file is deleted afterwards.",
      hints: [
        "Sequential try-with-resources blocks: writer closes (flushes) before reader opens.",
        "newLine() writes the platform line separator after each name.",
        "Increment the counter inside the readLine loop, print it after the loop."
      ],
      solution: {
        code: `import java.io.*;
import java.nio.file.*;

public class FileDemo {
    public static void main(String[] args) {
        Path path = null;
        try {
            path = Files.createTempFile("names", ".txt");
            try (BufferedWriter writer = Files.newBufferedWriter(path)) {
                writer.write("Ada");
                writer.newLine();
                writer.write("Grace");
                writer.newLine();
            }
            int count = 0;
            try (BufferedReader reader = Files.newBufferedReader(path)) {
                String line;
                while ((line = reader.readLine()) != null) {
                    System.out.println("hello " + line);
                    count++;
                }
            }
            System.out.println("count=" + count);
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
        explanation: "Two sequential try-with-resources blocks give the ordering guarantee the lesson is about: the writer is closed and flushed before the reader opens the same path."
      },
      support: {
        simpler: "Close the writer first, then read. Order is the whole exercise.",
        example: `try (BufferedWriter writer = Files.newBufferedWriter(path)) {
    writer.write("Ada");
    writer.newLine();
}`,
        steps: "1. Write Ada/Grace in a try-with-resources writer block.\n2. Read lines in a separate try-with-resources reader block.\n3. Run: hello Ada, hello Grace, count=2."
      },
      check: {
        exactOutput: "hello Ada\nhello Grace\ncount=2",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 3,
        minComments: 0,
        minPrintCalls: 3,
        sourceRequires: [
          { pattern: /Files\.createTempFile/, message: "Create the temp file inside the snippet." },
          { pattern: /try\s*\(\s*BufferedWriter/, message: "Write through a try-with-resources BufferedWriter." },
          { pattern: /try\s*\(\s*BufferedReader/, message: "Read through a try-with-resources BufferedReader." },
          { pattern: /newLine\s*\(/, message: "Terminate each written line with newLine()." }
        ],
        sourceForbids: [
          { pattern: /new\s+File\s*\(/, message: "Use Path and Files, not java.io.File." }
        ],
        failure: "Output must be hello Ada, hello Grace, count=2 - names round-tripped through a temp file."
      },
      explanation: "Buffered writers only deliver their bytes on close/flush, so the sequential blocks matter: writer fully closed, then reader opened, then cleanup in finally."
    }),
    debug("debug-4", "Read before the writer closed: the empty file", {
      prompt: "This program writes two lines, then reads the file back - but prints `lines=0`. The data was written through a BufferedWriter that is still open when the read happens. Restructure so the writer is closed (try-with-resources) before readAllLines runs, and keep the contents printing.",
      instructions: [
        "Find where the writer is created as a plain variable and where readAllLines is called.",
        "Move the writes into a try-with-resources block so the writer closes first.",
        "Read afterwards; the output must become lines=2, first, second."
      ],
      starterCode: `import java.io.*;
import java.nio.file.*;
import java.util.List;

public class FileDemo {
    public static void main(String[] args) {
        Path path = null;
        try {
            path = Files.createTempFile("notes", ".txt");
            BufferedWriter writer = Files.newBufferedWriter(path);
            writer.write("first");
            writer.newLine();
            writer.write("second");
            writer.newLine();
            // The writer is still open: its buffer has not been flushed.
            List<String> lines = Files.readAllLines(path);
            System.out.println("lines=" + lines.size());
            for (String line : lines) {
                System.out.println(line);
            }
            writer.close();
            Files.deleteIfExists(path);
        } catch (IOException e) {
            System.out.println("io error");
        }
    }
}`,
      expectedOutput: "lines=2\nfirst\nsecond",
      expectedBehaviour: "The writer closes (flushing both lines) before the read, so readAllLines sees first and second.",
      hints: [
        "A BufferedWriter holds bytes in a buffer until flush or close.",
        "readAllLines on a not-yet-flushed file legally sees zero lines - no exception, just empty.",
        "try-with-resources around the writes makes close happen before the read."
      ],
      solution: {
        code: `import java.io.*;
import java.nio.file.*;
import java.util.List;

public class FileDemo {
    public static void main(String[] args) {
        Path path = null;
        try {
            path = Files.createTempFile("notes", ".txt");
            try (BufferedWriter writer = Files.newBufferedWriter(path)) {
                writer.write("first");
                writer.newLine();
                writer.write("second");
                writer.newLine();
            }
            List<String> lines = Files.readAllLines(path);
            System.out.println("lines=" + lines.size());
            for (String line : lines) {
                System.out.println(line);
            }
            Files.deleteIfExists(path);
        } catch (IOException e) {
            System.out.println("io error");
        }
    }
}`,
        explanation: "The original code read the file while the writer's buffer still held both lines, so the file on disk was empty. Closing the writer first via try-with-resources flushes the buffer, and the subsequent read sees the real contents."
      },
      support: {
        simpler: "Close before you read: finished writing, then start reading.",
        example: `try (BufferedWriter writer = Files.newBufferedWriter(path)) {
    writer.write("first");
    writer.newLine();
}
List<String> lines = Files.readAllLines(path);`,
        steps: "1. Wrap the writes in try-with-resources.\n2. Read after that block.\n3. Run: lines=2, first, second."
      },
      check: {
        exactOutput: "lines=2\nfirst\nsecond",
        sourceRequires: [
          { pattern: /try\s*\(\s*BufferedWriter/, message: "Close the writer with try-with-resources before reading." },
          { pattern: /Files\.readAllLines/, message: "Read the file back after the writer has closed." },
          { pattern: /Files\.createTempFile/, message: "Keep using a self-created temp file." }
        ],
        sourceForbids: [],
        failure: "Output must be lines=2 followed by first and second - the read must happen after the writer closes."
      },
      explanation: "Buffering trades speed for a flush obligation: until close, written bytes may exist only in memory. Ordering writer-close before reader-open removes the whole class of empty-read bugs."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Reading a file back while its BufferedWriter is still open, so the buffer has not flushed and the file looks empty.
- Depending on a pre-existing file at a fixed path instead of creating a temp file inside the snippet.
- Using the legacy \`java.io.File\` API (and string paths) instead of \`Path\` plus \`Files\`.
- Forgetting temp-file cleanup, or reading an entire huge file with \`readAllLines\` when line-by-line streaming was needed.

**Summary**

- \`Path\` locates, \`Files\` operates; \`createTempFile\` makes practice snippets self-contained.
- Small contents: \`writeString\`/\`readAllLines\`. Many lines: buffered writer/reader in try-with-resources.
- A buffered writer delivers its bytes on close - always close it before reading the file back.
`),
    choice("review", "Lesson review", {
      prompt: "A program writes two lines with a BufferedWriter, then immediately calls Files.readAllLines(path) and gets an empty list. Why?",
      options: [
        { value: "unflushed", label: "The writer is still open, so its buffered lines have not been flushed to the file", feedback: "Correct - buffered data reaches the disk on flush/close, and close had not happened yet." },
        { value: "temp", label: "Temp files cannot be read back in the same program", feedback: "Temp files read back fine once the writer has closed and flushed." },
        { value: "path", label: "readAllLines needs a String path instead of a Path", feedback: "readAllLines takes a Path directly; the path is not the problem." },
        { value: "exception", label: "A silent IOException must have swallowed the read", feedback: "No exception occurred - the file on disk was genuinely empty at read time." }
      ],
      correct: "unflushed",
      explanation: "Buffering delays bytes until flush/close. Closing the writer before reading makes the contents visible to readAllLines."
    })
  ],
  commonMistakes: [
    { mistake: "Reading before closing/flushing the BufferedWriter", fix: "Close the writer with try-with-resources, then open the reader." },
    { mistake: "Hard-coding an external file path", fix: "Create temp files with Files.createTempFile and delete them with Files.deleteIfExists." },
    { mistake: "Using java.io.File and String paths", fix: "Use java.nio.file.Path with the static Files utilities." },
    { mistake: "readAllLines for every job", fix: "Stream with Files.newBufferedReader when one pass over lines is enough." }
  ],
  summary: [
    "Create temp files with Files.createTempFile; nothing may be assumed to pre-exist.",
    "writeString/readAllLines for small contents; buffered readers/writers in try-with-resources for line-by-line work.",
    "Close (flush) the writer before reading the file back."
  ]
};