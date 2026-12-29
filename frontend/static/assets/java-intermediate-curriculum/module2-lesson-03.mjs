// Java Intermediate - Module 2, Lesson 3: try-with-Resources
//
// Format mirrors Python Basics V2 (../python-curriculum/helpers.mjs).
// Java content targets Java 21 (LTS). Execution stays gated on the
// approved Java runner; these snippets are single self-contained files.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "try-with-Resources",
  minutes: 25,
  objectives: [
    "Explain the AutoCloseable contract and why resources must be closed deterministically.",
    "Write a try-with-resources statement that declares the resource in its header.",
    "State that resources are closed automatically, in reverse order, even when an exception is thrown.",
    "Recognise and fix the bug of closing a resource inside the block and then using it."
  ],
  prerequisites: [
    "Module 2 Lessons 1-2: catching specific exceptions and the checked IOException.",
    "Module 1: classes survive as objects with methods; you can write a simple class with a method."
  ],
  steps: [
    read("hook", "Resources leak when closing is manual", `
Files, sockets and database connections are limited: a program that forgets to close them runs out of handles, locks its own files, and loses buffered data. Before Java 7, closing reliably meant boilerplate - and a bug whenever one path forgot:

\`\`\`java
BufferedReader reader = new BufferedReader(new StringReader(text));
try {
    System.out.println(reader.readLine());
} finally {
    reader.close();   // easy to forget, easy to get wrong on early returns
}
\`\`\`

Every early \`return\`, \`break\`, or exception between the open and the close is a chance to leak. try-with-resources removes the manual step entirely: if a resource is declared in the \`try\` header, the compiler guarantees \`close()\` runs when the block exits - normally or by exception.
`),
    read("pattern", "Declare it in the header, it closes itself", `
The syntax puts the resource where it opens:

\`\`\`java
try (BufferedReader reader = new BufferedReader(new StringReader("alpha\\nbeta"))) {
    System.out.println(reader.readLine());
} catch (IOException e) {
    System.out.println("io error");
}
\`\`\`

The contract behind it is an interface:

- \`AutoCloseable\` - one method, \`void close() throws Exception\`. Anything implementing it can live in a try-with-resources header.
- \`Closeable\` extends \`AutoCloseable\` and narrows \`close()\` to throw only \`IOException\`. That is why readers and writers, whose close can fail, use \`Closeable\`.

Rules that matter: declare several resources separated by semicolons and they close in **reverse order** of declaration; the variables are scoped to the try block; and if closing itself throws while another exception is in flight, the close failure is attached as a *suppressed* exception instead of replacing the real one.
`),
    read("apply", "In-memory readers are resources too", `
try-with-resources is often introduced with files, but the habit applies to any \`Closeable\` - including the fully in-memory \`StringReader\`, \`StringWriter\`, and the buffered wrappers around them that this lesson uses:

\`\`\`java
try (BufferedReader reader = new BufferedReader(new StringReader("one\\ntwo"))) {
    String line;
    while ((line = reader.readLine()) != null) {
        System.out.println(line);
    }
}
\`\`\`

Closing a \`BufferedReader\` also closes the reader underneath it, so wrapping is safe: one declaration in the header, one automatic close at the end, and no \`Reader\` left dangling underneath. The same pattern returns in Lesson 4, where the readers and writers wrap real files - the header idiom does not change at all.
`),
    code("guided-3", "Read two lines, let try-with-resources close the reader", {
      prompt: "Build a BufferedReader over a StringReader holding the two lines alpha and beta. Use try-with-resources so the reader closes automatically, print both lines with readLine(), and catch IOException by printing `io error`.",
      instructions: [
        "Declare the BufferedReader in the try-with-resources header, not before the try.",
        "Call readLine() twice and print each result.",
        "Catch IOException specifically and print io error. Do not call close() yourself."
      ],
      starterCode: `import java.io.*;

public class ResourceDemo {
    public static void main(String[] args) {
        // TODO: declare a BufferedReader over a StringReader holding
        // two lines, "alpha" then "beta", in a try-with-resources header.
        // TODO: print both lines with readLine().
        // TODO: catch IOException and print "io error".
    }
}`,
      expectedOutput: "alpha\nbeta",
      expectedBehaviour: "Both lines print in order; the BufferedReader is closed automatically when the try block ends.",
      hints: [
        "The header looks like: try (BufferedReader reader = new BufferedReader(new StringReader(...))) { ... }",
        "readLine() returns the line without its newline, one call per line.",
        "No manual close: leaving the block is what closes the reader."
      ],
      solution: {
        code: `import java.io.*;

public class ResourceDemo {
    public static void main(String[] args) {
        try (BufferedReader reader = new BufferedReader(new StringReader("alpha\\nbeta"))) {
            String first = reader.readLine();
            System.out.println(first);
            String second = reader.readLine();
            System.out.println(second);
        } catch (IOException e) {
            System.out.println("io error");
        }
    }
}`,
        explanation: "The reader is created in the header, so the compiler inserts the close when the block exits. Two readLine calls return alpha then beta, and there is no close call to forget."
      },
      support: {
        simpler: "Header creates the resource; block uses it; exit closes it.",
        example: `try (BufferedReader reader = new BufferedReader(new StringReader("alpha\\nbeta"))) {
    System.out.println(reader.readLine());
}`,
        steps: "1. Open the try-with-resources header over the StringReader.\n2. Read and print two lines.\n3. Run: alpha, then beta."
      },
      check: {
        exactOutput: "alpha\nbeta",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 3,
        sourceRequires: [
          { pattern: /try\s*\(\s*BufferedReader/, message: "Declare the BufferedReader in the try-with-resources header." },
          { pattern: /StringReader/, message: "Wrap a StringReader holding the two lines." },
          { pattern: /catch\s*\(\s*IOException/, message: "Catch IOException from readLine()." }
        ],
        sourceForbids: [
          { pattern: /\.close\s*\(/, message: "try-with-resources closes automatically; do not call close() yourself." }
        ],
        failure: "Output must be alpha then beta, read through a try-with-resources BufferedReader."
      },
      explanation: "Declaring the resource in the header turns closing into a language guarantee instead of a programmer promise, which is exactly the leak this construct exists to prevent."
    }),
    code("independent-3", "Write your own AutoCloseable", {
      prompt: "Make the nested Tracker class implement AutoCloseable, with a close() method that prints `closed`. In main, use try-with-resources with a Tracker and print `working` inside the block. Do not call close() yourself.",
      instructions: [
        "Tracker must implement AutoCloseable; its close() prints closed.",
        "Declare the Tracker in the try-with-resources header in main.",
        "Print working inside the block; leaving the block must print closed."
      ],
      starterCode: `public class ResourceDemo {
    static class Tracker {
        // TODO: implement AutoCloseable and add a close() method
        // that prints "closed".
    }

    public static void main(String[] args) {
        // TODO: use try-with-resources with a Tracker and print
        // "working" inside the block.
    }
}`,
      expectedOutput: "working\nclosed",
      expectedBehaviour: "working prints inside the block; the automatic close on exit prints closed afterwards.",
      hints: [
        "implements AutoCloseable obliges you to write public void close().",
        "The header variable exists only inside the try block.",
        "You never write tracker.close() - the block exit does it."
      ],
      solution: {
        code: `public class ResourceDemo {
    static class Tracker implements AutoCloseable {
        public void close() {
            System.out.println("closed");
        }
    }

    public static void main(String[] args) {
        try (Tracker tracker = new Tracker()) {
            System.out.println("working");
        }
    }
}`,
        explanation: "Any class implementing AutoCloseable can be declared in a try-with-resources header. Here close() runs the moment the block ends, so closed prints after working with no manual call."
      },
      support: {
        simpler: "AutoCloseable means: declare me in a header and I will be closed for you.",
        example: `static class Tracker implements AutoCloseable {
    public void close() {
        System.out.println("closed");
    }
}`,
        steps: "1. Add implements AutoCloseable and close().\n2. Open try (Tracker tracker = new Tracker()).\n3. Run: working, then closed."
      },
      check: {
        exactOutput: "working\nclosed",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /implements\s+AutoCloseable/, message: "Tracker must implement AutoCloseable." },
          { pattern: /void\s+close\s*\(/, message: "Implement close()." },
          { pattern: /try\s*\(\s*Tracker/, message: "Declare the Tracker in the try-with-resources header." }
        ],
        sourceForbids: [
          { pattern: /\.close\s*\(/, message: "Do not call close() manually; block exit closes it." }
        ],
        failure: "Output must be working then closed, with close() driven by try-with-resources."
      },
      explanation: "AutoCloseable is the whole contract: one close() method, and the language calls it at block exit - even if the block is left by an exception or a return."
    }),
    debug("debug-3", "Closed too early: the close() inside the block", {
      prompt: "This program uses try-with-resources but prints `error: Stream closed` instead of the two lines. Something inside the block closes the reader before it is read. Find it, remove it, and let try-with-resources own the closing.",
      instructions: [
        "Read the block top to bottom and ask what each line does to the reader.",
        "Remove the offending line; change nothing else about the structure.",
        "Verify both lines print and no error line appears."
      ],
      starterCode: `import java.io.*;

public class ResourceDemo {
    public static void main(String[] args) {
        try (BufferedReader reader = new BufferedReader(new StringReader("one\\ntwo"))) {
            reader.close();
            System.out.println(reader.readLine());
            System.out.println(reader.readLine());
        } catch (IOException e) {
            System.out.println("error: " + e.getMessage());
        }
    }
}`,
      expectedOutput: "one\ntwo",
      expectedBehaviour: "With the premature close removed, both lines read and print normally; try-with-resources still closes the reader at block exit.",
      hints: [
        "After a reader is closed, readLine() throws IOException: Stream closed.",
        "The manual close inside the block fights the automatic close in the header.",
        "Deleting one line fixes it - no new code is needed."
      ],
      solution: {
        code: `import java.io.*;

public class ResourceDemo {
    public static void main(String[] args) {
        try (BufferedReader reader = new BufferedReader(new StringReader("one\\ntwo"))) {
            System.out.println(reader.readLine());
            System.out.println(reader.readLine());
        } catch (IOException e) {
            System.out.println("error: " + e.getMessage());
        }
    }
}`,
        explanation: "The explicit close() inside the block shut the reader before the first read, so readLine threw Stream closed. With try-with-resources, closing is the header's job at block exit - manual closes inside only create this bug."
      },
      support: {
        simpler: "If the header owns closing, the body must never close early.",
        example: `try (BufferedReader reader = new BufferedReader(new StringReader("one\\ntwo"))) {
    System.out.println(reader.readLine());
}`,
        steps: "1. Spot reader.close() inside the block.\n2. Delete that line.\n3. Run: one, then two."
      },
      check: {
        exactOutput: "one\ntwo",
        sourceRequires: [
          { pattern: /try\s*\(\s*BufferedReader/, message: "Keep the BufferedReader declared in the try-with-resources header." },
          { pattern: /readLine\s*\(/, message: "Read both lines inside the block." }
        ],
        sourceForbids: [
          { pattern: /\.close\s*\(/, message: "Remove the manual close() inside the block; the header closes it." }
        ],
        failure: "Output must be one then two, with no Stream closed error."
      },
      explanation: "A resource closed early is as broken as one never closed. try-with-resources fixes both ends of the mistake: exactly one close, at exactly block exit."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Closing the resource manually inside the try-with-resources block, then reading from a closed stream.
- Declaring the resource *before* the try and closing it in a finally - back to the boilerplate and leak risk the construct replaced.
- Forgetting that the header variable is scoped to the block, then trying to use it afterwards.
- Treating \`StringReader\`/\`StringWriter\` as exempt from closing because they live in memory; buffered wrappers still hold resources worth releasing.

**Summary**

- \`AutoCloseable\` (\`close()\`) is the ticket into a try-with-resources header; \`Closeable\` narrows the thrown type to \`IOException\`.
- Resources declared in the header close automatically at block exit, in reverse order, even on exceptions.
- Never call \`close()\` manually inside a try-with-resources block that owns the resource.
`),
    choice("review", "Lesson review", {
      prompt: "In a try-with-resources block, when is close() called on the declared resource?",
      options: [
        { value: "exit", label: "Automatically when the try block exits, even if an exception was thrown", feedback: "Correct - that guarantee is the entire point of the construct." },
        { value: "endmain", label: "At the end of main, after the last statement", feedback: "Closing happens at try-block exit, not at program end." },
        { value: "manual", label: "Only when you call close() yourself inside the block", feedback: "Manual calls inside the block are the bug this lesson removes." },
        { value: "gc", label: "Whenever garbage collection gets around to it", feedback: "try-with-resources closes deterministically at block exit, unlike finalisation." }
      ],
      correct: "exit",
      explanation: "The compiler inserts the close at every exit from the try block - normal completion, exception, return or break alike."
    })
  ],
  commonMistakes: [
    { mistake: "Calling close() inside the block, then using the resource", fix: "Let the header own closing; never close early inside the body." },
    { mistake: "Resource declared before try, closed in finally", fix: "Declare it in the try-with-resources header so closing is guaranteed." },
    { mistake: "Using the header variable after the block", fix: "Header variables are scoped to the try block; move later code inside or copy the result out." },
    { mistake: "Assuming in-memory readers need no closing", fix: "StringReader/StringWriter and their buffered wrappers are Closeable - use try-with-resources for them too." }
  ],
  summary: [
    "try-with-resources declares the resource in the header and closes it automatically at block exit.",
    "Any AutoCloseable can be used; Closeable narrows close() to IOException.",
    "Multiple resources close in reverse declaration order, even when exceptions occur."
  ]
};