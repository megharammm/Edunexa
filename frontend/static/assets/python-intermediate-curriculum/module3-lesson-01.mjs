// Python Intermediate - Module 3, Lesson 1: Reading and Writing Text Files
//
// Format mirrors Module 1 and Module 2: the same helpers, step kinds and
// field names, wired into the same generator.
//
// Exercises run in the sandbox, which provides an in-memory filesystem.
// open(), read(), write() and the other text-file methods behave exactly as
// they do with real files; paths are plain strings here.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Reading and Writing Text Files",
  minutes: 30,
  objectives: [
    "Open a text file in write mode, write lines, and close it safely with a with block.",
    "Reopen a file in read mode and read its whole content or line by line.",
    "Explain why the mode letters r, w, a and x behave differently.",
    "Use seek() and tell() to revisit a file deliberately instead of by accident."
  ],
  prerequisites: [
    "Python Intermediate Module 2: classes, methods and instance state.",
    "Python Basics: strings, lists, loops and functions."
  ],
  steps: [
    read("hook", "A notebook that survives the program", `
Everything a program keeps only in variables disappears when the program ends. A journal app, a scores file, a saved game - all of them need storage outside memory.

Text files are the simplest form of storage: a sequence of characters on disk. Python gives you three operations to build everything from: **open** a file, **read** or **write** text, and **close** it when you are done. This lesson uses all three, plus the \`with\` block that closes files for you automatically.
`),
    read("what", "Opening a file: path, mode and handle", `
\`open(path, mode)\` does two jobs: it finds or creates the file, and it returns a **file object** (a handle) that the rest of your program uses.

The mode decides what the handle may do:

- \`"r"\` - read-only. The file must already exist, or Python raises \`FileNotFoundError\`.
- \`"w"\` - write-only. Creates the file if needed; if it exists, its old content is erased first.
- \`"a"\` - append. Creates the file if needed; writes always go to the end, preserving old content.
- \`"x"\` - exclusive creation. Fails with \`FileExistsError\` if the file is already there.

A plus sign (\`"r+"\`, \`"w+"\`) makes the handle readable and writable at once.

\`\`\`python
log = open("journal.txt", "w")   # create or empty the file
log.write("Dear diary\\n")        # write returns the number of characters written
log.close()                       # flush buffers and release the file
\`\`\`

Until a buffer is flushed by \`close()\` (or by leaving a \`with\` block), written text may not reach the disk. If the program crashes first, the lost text is lost for real - that is why closing promptly matters.
`),
    read("with-blocks", "The with block: close even when things go wrong", `
Writing \`close()\` by hand is easy to forget, and a forgotten close can lose data. The \`with\` statement removes the forgetting:

\`\`\`python
with open("journal.txt", "a") as log:
    log.write("Another entry\\n")
# the file is closed here, automatically
\`\`\`

When the block ends - normally, by \`return\`, or by an exception - Python calls the file's \`__exit__\` method, which closes it. Lesson 5 shows how to write this protocol yourself.

Reading comes in three flavours:

- \`read()\` - the whole remaining content as one string.
- \`readline()\` - the next line, including its trailing newline if present.
- \`readlines()\` - every remaining line as a list.
- Iterating (\`for line in file:\`) yields one line at a time without loading the whole file into a list first.

Each read advances a hidden cursor. \`tell()\` reports the cursor position in characters; \`seek(0)\` moves it back to the start so the file can be read again. The guided exercise uses exactly that round-trip: write a journal, close it, reopen it, and read it back.
`),
    code("guided-journal", "Write a journal, then read it back", {
      prompt: "Write two journal lines to notes.txt with a with block, then reopen the file and print its full content.",
      instructions: [
        "Open notes.txt in write mode inside a with block.",
        "Write the two lines, each ending with a newline.",
        "Reopen in read mode and print read() output with end=\"\" so the file's own newlines show.",
        "Print a final marker line so the console output ends cleanly."
      ],
      starterCode: `with open("notes.txt", "w") as journal:
    # Write: Day one - collections started.
    # Write: Day two - files joined in.
    pass

with open("notes.txt") as journal:
    print(journal.read(), end="")
print("done")
`,
      expectedOutput: "Day one - collections started.\nDay two - files joined in.\ndone",
      expectedBehaviour: "The console shows the two journal lines exactly as written, followed by done.",
      hints: [
        "journal.write(\"Day one - collections started.\\n\")",
        "Every line you write needs its own \\n, or the lines run together.",
        "read() returns the whole file, so print it with end=\"\" to avoid an extra blank line."
      ],
      solution: {
        code: `with open("notes.txt", "w") as journal:
    journal.write("Day one - collections started.\\n")
    journal.write("Day two - files joined in.\\n")

with open("notes.txt") as journal:
    print(journal.read(), end="")
print("done")
`,
        explanation: "The with block closes the file after writing, so the second open sees the complete content."
      },
      support: {
        simpler: "write() puts text into the file. read() takes text back out. The with block closes the file between the two.",
        example: "with open(\"todo.txt\", \"w\") as todo:\n    todo.write(\"milk\\n\")\n\nwith open(\"todo.txt\") as todo:\n    print(todo.read(), end=\"\")\n# milk",
        steps: "1. Open with mode \"w\" and write both lines.\n2. Leave the with block so the file closes.\n3. Reopen in read mode and print read() with end=\"\"."
      },
      check: {
        exactOutput: "Day one - collections started.\nDay two - files joined in.\ndone",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /open\s*\(\s*"notes\.txt"\s*,\s*"w"\s*\)/, message: "Open notes.txt in write mode first." },
          { pattern: /\.write\s*\(/, message: "Write the journal lines with write()." },
          { pattern: /\.read\s*\(\s*\)/, message: "Read the content back with read()." }
        ],
        sourceForbids: [],
        failure: "The console should show both journal lines and then done."
      },
      explanation: "Closing before reopening matters: the with block flushes and closes, so the reader sees everything the writer wrote."
    }),
    code("independent-name-list", "A name list that survives a restart", {
      prompt: "Write the names Omar, Priya and Sam to names.txt, one per line, with writelines(). Then read the lines back with readlines() and print each name on its own line, followed by the count.",
      instructions: [
        "Build a list of the three names, each ending with a newline.",
        "Write them with writelines() inside a with block.",
        "Reopen and use readlines(); strip trailing newlines with rstrip when printing.",
        "Print the number of lines read as the last line."
      ],
      starterCode: `names = ["Omar\\n", "Priya\\n", "Sam\\n"]

with open("names.txt", "w") as f:
    # Write all three names with writelines().
    pass

with open("names.txt") as f:
    lines = f.readlines()
    # Print each stripped line, then the count.
    pass
`,
      expectedOutput: "Omar\nPriya\nSam\n3",
      expectedBehaviour: "Each name prints on its own line, then the count 3.",
      hints: [
        "f.writelines(names) writes every string in the list.",
        "readlines() keeps the newline on each line; line.rstrip() removes it for printing.",
        "len(lines) is your count."
      ],
      solution: {
        code: `names = ["Omar\\n", "Priya\\n", "Sam\\n"]

with open("names.txt", "w") as f:
    f.writelines(names)

with open("names.txt") as f:
    lines = f.readlines()
    for line in lines:
        print(line.rstrip())
    print(len(lines))
`,
        explanation: "writelines() writes list items one after another; readlines() returns them with their newlines still attached."
      },
      support: {
        simpler: "writelines takes a whole list at once. readlines gives a whole list back.",
        example: "with open(\"tags.txt\", \"w\") as f:\n    f.writelines([\"red\\n\", \"blue\\n\"])\n\nwith open(\"tags.txt\") as f:\n    print(len(f.readlines()))   # 2",
        steps: "1. writelines(names) inside the with block.\n2. lines = f.readlines() after reopening.\n3. Print each line stripped, then len(lines)."
      },
      check: {
        exactOutput: "Omar\nPriya\nSam\n3",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /\.writelines\s*\(/, message: "Write the names with writelines()." },
          { pattern: /\.readlines\s*\(\s*\)/, message: "Read the names back with readlines()." }
        ],
        sourceForbids: [],
        failure: "The console should show Omar, Priya, Sam, then 3."
      },
      explanation: "Round-tripping through a file turns a temporary list into storage that outlives the program."
    }),
    debug("debug-read-before-create", "Reading a file that does not exist yet", {
      prompt: "This program crashes before printing done. Fix the mode so the file is created, written, and the program finishes.",
      instructions: [
        "Read the FileNotFoundError: it names the file and the operation.",
        "Mode \"r\" requires an existing file; this program is the first to touch notes.txt.",
        "Change only the mode letter."
      ],
      starterCode: `with open("notes.txt", "r") as journal:
    journal.write("Day one - collections started.\\n")

print("done")
`,
      expectedOutput: "done",
      expectedBehaviour: "The file is created and written, and the program prints done.",
      hints: [
        "FileNotFoundError: 'notes.txt' - read mode cannot create files.",
        "Writing needs mode \"w\" (create or empty) or \"a\" (append).",
        "open(\"notes.txt\", \"w\")"
      ],
      solution: {
        code: `with open("notes.txt", "w") as journal:
    journal.write("Day one - collections started.\\n")

print("done")
`,
        explanation: "Write and append modes create the file; read mode requires it to exist already."
      },
      support: {
        simpler: "Mode r means read: the file must be there. Mode w means write: Python makes the file if needed.",
        steps: "1. Notice the error happens at open, before write.\n2. Change \"r\" to \"w\".\n3. Run again."
      },
      check: {
        exactOutput: "done",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /open\s*\(\s*"notes\.txt"\s*,\s*"w"\s*\)/, message: "Open notes.txt in write mode so it is created." }
        ],
        sourceForbids: [
          { pattern: /open\s*\(\s*"notes\.txt"\s*,\s*"r"\s*\)/, message: "Read mode fails because the file does not exist yet." }
        ],
        failure: "The program should create the file and print done."
      },
      explanation: "The mode letter is part of the contract: r reads existing files, w and a create new ones."
    }),
    choice("check", "Quick check", {
      prompt: "A file already contains three lines. Which mode appends a fourth line without deleting the first three?",
      options: [
        { value: "a", label: "\"a\" (append)", feedback: "Correct - append writes at the end, preserving existing content." },
        { value: "w", label: "\"w\" (write)", feedback: "Write mode empties the file first, so lines 1-3 would be lost." },
        { value: "r", label: "\"r\" (read)", feedback: "Read mode cannot write at all." },
        { value: "x", label: "\"x\" (exclusive)", feedback: "Exclusive mode fails because the file already exists." }
      ],
      correct: "a",
      explanation: "Append mode positions every write at the end of the file. Write mode truncates; exclusive mode refuses existing files."
    }),
    summary("recap", "Common mistakes and lesson summary", `
- Opening with \`"r"\` to write, or \`"w"\` to read: the mode letter decides both permission and creation.
- Forgetting that \`"w"\` erases existing content before writing the first character.
- Not closing the file (or skipping the \`with\` block), so buffered text never reaches disk.
- Reading after writing with the same handle in \`"w"\` mode: rewinding is not enough, the mode forbids reading; reopen in \`"r"\` or use \`"w+"\`.
- Printing \`readlines()\` items with their newlines still attached, producing blank lines between outputs.
`),
    choice("review", "Lesson review", {
      prompt: "Why does \`with open(...) as f:\` guarantee the file is closed even when an exception escapes the block?",
      options: [
        { value: "context", label: "The with statement calls the file's __exit__ when the block ends, however it ends.", feedback: "Correct - leaving the block by any path runs the exit step, which closes the file." },
        { value: "gc", label: "Python deletes the variable, and deletion closes files.", feedback: "Rebinding or deleting a name does not reliably close anything; the guarantee comes from __exit__." },
        { value: "flush", label: "write() closes the file after every call.", feedback: "Writes may sit in a buffer; only close (explicit or via __exit__) flushes for sure." },
        { value: "os", label: "The operating system closes files when the process ends.", feedback: "That happens too late, and not if the process exits normally later; buffered data could already be lost." }
      ],
      correct: "context",
      explanation: "The with protocol (__enter__/__exit__) is exactly what Lesson 5 builds by hand."
    })
  ],
  commonMistakes: [
    { mistake: "Using mode \"r\" for a file the program creates itself.", fix: "Read mode raises FileNotFoundError on missing files; use \"w\" or \"a\" to create." },
    { mistake: "Assuming \"w\" appends like \"a\" does.", fix: "\"w\" truncates the file to zero length before writing; \"a\" preserves content." },
    { mistake: "Writing buffered text and exiting without close.", fix: "Use a with block so __exit__ closes and flushes on every exit path." },
    { mistake: "Printing readlines() output directly.", fix: "Lines keep their \\n; strip with rstrip() (or rstrip(\"\\n\")) before printing." }
  ],
  summary: [
    "open(path, mode) returns a handle; the mode controls reading, writing, creation and truncation.",
    "The with block closes the file on every exit path via __exit__.",
    "read(), readline(), readlines() and iteration all advance one shared cursor; tell()/seek() inspect and move it.",
    "Write modes create files; read mode requires them to exist."
  ]
};