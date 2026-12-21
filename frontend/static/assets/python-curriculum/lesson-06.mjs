import { choice, read, summary, text } from "./helpers.mjs";

export const lesson = {
  sortOrder: 6,
  title: "Setting Up VS Code",
  minutes: 26,
  objectives: [
    "Explain the roles of VS Code, the Python extension, and the Python interpreter.",
    "Install the Python extension and select the correct interpreter.",
    "Create a project folder, open it in VS Code, and run a Python file from the integrated terminal.",
    "Diagnose common editor and interpreter selection problems."
  ],
  steps: [
    read("hook", "A workshop, not an engine", `
A carpenter's workshop is organised: tools have places, the workbench is clear, and the lighting is good. The workshop does not saw the wood by itself, but it makes careful work easier.

VS Code is a workshop for code. It gives you a file explorer, an editor, a terminal, syntax highlighting, and extensions. It does **not** contain the Python interpreter. When you press Run, VS Code asks an interpreter to execute the file. If the interpreter is missing or the wrong one is selected, even correct code can fail.

Setting up VS Code well means three things: a project folder, the Python extension, and the correct interpreter. Everything else is comfort.
`),
    read("what", "What VS Code is and is not", `
**Visual Studio Code** is a free code editor made by Microsoft. It runs on Windows, macOS, and Linux. It is not the same product as Visual Studio, which is a larger IDE.

VS Code provides:

- a **file explorer** for opening a project folder;
- an **editor** with syntax highlighting and autocomplete;
- an **integrated terminal** for running commands;
- **extensions** that add language support and tools;
- **settings** that can be stored per user or per project.

The **Python extension** adds Python-specific support: running and debugging, IntelliSense, linting, formatting, testing, and environment selection. It is the bridge between the editor and the interpreter.

The **Python interpreter** is a separate program installed on your computer. It executes your code. VS Code can show you a list of interpreters and remember which one belongs to a project, but it cannot execute Python without one.

A **workspace** is the folder you open in VS Code. Open the folder that contains your project files, not your entire hard drive. A focused workspace makes the file explorer, terminal, and search results much easier to understand.
`),
    read("setup", "Set up the editor in the right order", `
Follow this order. It prevents most beginner confusion.

1. **Install Python first.** Verify it in a terminal with \`python --version\` or \`py --version\`. If this fails, fix the installation before configuring the editor.
2. **Install VS Code.** Use the official download for your operating system.
3. **Install the Python extension.** Open the Extensions view, search for **Python** by Microsoft, and install it. Avoid installing several unrelated Python extensions at once.
4. **Create a project folder.** For example, \`python-basics\`. Put your \`.py\` files inside it.
5. **Open the folder in VS Code.** Use File > Open Folder. The folder name should appear in the Explorer.
6. **Select the interpreter.** Open the Command Palette (Ctrl+Shift+P on Windows/Linux, Cmd+Shift+P on macOS), run **Python: Select Interpreter**, and choose the Python 3 installation you verified. The status bar usually shows the selected version.
7. **Open the integrated terminal.** Use Terminal > New Terminal. The terminal should start in the project folder.
8. **Run the file.** In the terminal, type \`py hello.py\` on Windows or \`python3 hello.py\` on macOS/Linux. You can also use the Run button once the extension and interpreter are configured.

A correct run looks like this:

\`\`\`terminal
PS C:\\Users\\You\\python-basics> py hello.py
Hello, VS Code!
\`\`\`

The prompt shows the folder, the command runs the file, and the program output appears on the next line. If the prompt is in a different folder, use \`cd\` before running the file.

Useful but optional settings:

- **Auto Save** reduces the chance of running an old version of the file.
- **Format On Save** can keep indentation consistent once a formatter is configured.
- **Word Wrap** helps with long lines but can hide the visual structure of code.
- **A clear terminal** makes output easier to read.

Do not spend hours installing themes and extensions before writing your first program. A simple, working setup is better than a complicated one you do not understand.
`),
    read("workflow", "A repeatable workflow", `
A reliable workflow is more valuable than a lucky Run button.

1. Open the project folder.
2. Create or open a \`.py\` file.
3. Write a small change.
4. Save the file.
5. Run it in the integrated terminal.
6. Read the output and any error message.
7. Fix one problem at a time.
8. Run again.

If you use the Run button, check which file and interpreter it is using. The button may run the active file, not the file you think is active. The integrated terminal makes the command explicit: you can see the interpreter, the file name, and the working folder.

When an error appears, do not immediately change random lines. Read the last line of the error first. It usually names the error type and a short explanation. Then read the line number and the code around it. VS Code underlines some problems, but the terminal is the source of truth for execution.
`),
    choice("check-roles", "Knowledge check: who runs the code?", {
      prompt: "You have installed VS Code and the Python extension, but no Python interpreter. What happens when you try to run a file?",
      options: [
        { value: "fails", label: "The run fails because the extension needs an interpreter to execute Python.", feedback: "Correct. The extension adds support; the interpreter performs execution." },
        { value: "runs", label: "The file runs because VS Code includes Python.", feedback: "VS Code does not bundle the Python interpreter by default." },
        { value: "converts", label: "VS Code converts the file into a browser page and runs it there.", feedback: "That is not how Python execution works in VS Code." },
        { value: "silent-install", label: "The Run button silently downloads and installs Python on its own.", feedback: "The extension never installs the interpreter silently. Python must be installed and then selected." }
      ],
      correct: "fails",
      explanation: "VS Code is the editor. The Python extension integrates with an interpreter; without one, there is nothing to execute the code."
    }),
    choice("predict", "Predict the problem", {
      prompt: "A student selects an old Python installation in VS Code. The code uses a feature that only exists in a newer version. What is the most likely result?",
      options: [
        { value: "old-interpreter", label: "The selected old interpreter may report an error or behave differently.", feedback: "Correct. The interpreter version determines which language features are available." },
        { value: "editor-updates", label: "VS Code automatically upgrades the selected interpreter.", feedback: "VS Code does not silently upgrade the interpreter you selected." },
        { value: "code-fixes", label: "The code rewrites itself to use older syntax.", feedback: "Code does not rewrite itself; you must change it or select a suitable interpreter." },
        { value: "just-slower", label: "The program simply runs more slowly, with no errors of any kind.", feedback: "Missing features usually cause visible errors, not just slower running. The older interpreter may not know the newer syntax." }
      ],
      correct: "old-interpreter",
      explanation: "The interpreter is the execution environment. Selecting the wrong version can produce version-specific errors even when the code is valid elsewhere."
    }),
    text("guided-extension", "Guided activity: name the extension", {
      prompt: "Which VS Code extension provides Python language support, running, debugging, and interpreter selection?",
      placeholder: "The ... extension",
      accepted: ["python", "python extension", "microsoft python", "python by microsoft"],
      answerSummary: "The Python extension (published by Microsoft)",
      explanation: "The official Python extension adds language support and connects VS Code to an interpreter. Install it from the Extensions view.",
      wrongFeedback: "Name the extension that is simply called Python. It is published by Microsoft and is separate from the Python interpreter.",
      hints: [
        "It has the same name as the language.",
        "It is published by Microsoft.",
        "Search for Python in the Extensions view."
      ],
      solution: {
        answer: "Python extension",
        explanation: "The full name is the Python extension by Microsoft. After installation, use Python: Select Interpreter to connect the extension to the interpreter you installed."
      }
    }),
    choice("debug-interpreter", "Debug: the Run button fails", {
      prompt: "The terminal works when the student types py hello.py, but the VS Code Run button reports that no Python interpreter is selected. What is the best fix?",
      options: [
        { value: "select", label: "Run Python: Select Interpreter and choose the same Python installation that works in the terminal.", feedback: "Correct. The Run button uses the interpreter selected for the workspace." },
        { value: "reinstall", label: "Reinstall VS Code and delete the project folder.", feedback: "That is unnecessary and destructive. Select the interpreter first." },
        { value: "rename", label: "Rename hello.py to main.txt so VS Code can find it.", feedback: "Renaming to .txt removes Python file support. The issue is interpreter selection." },
        { value: "move", label: "Move hello.py to the Desktop and run it from there instead.", feedback: "The file location is not the problem. The terminal run already proves the file and interpreter work." }
      ],
      correct: "select",
      explanation: "The terminal may use the PATH command while the editor uses its own selected interpreter. Point both at the same installation."
    }),
    text("independent-checklist", "Independent practice: write a setup checklist", {
      prompt: "List, in order, the four most important steps to get from a fresh computer to running a Python file in VS Code. Include installing Python, installing VS Code, selecting the interpreter, and running the file.",
      placeholder: "1. ...",
      minLength: 70,
      validateAnswer(value) {
        const python = /\bpython\b/i.test(value);
        const vscode = /\bvs ?code|visual studio code\b/i.test(value);
        const interpreter = /\binterpreter|select interpreter\b/i.test(value);
        const run = /\brun|terminal|py |python3? /i.test(value);
        const ordered = /1[.)]/.test(value) && /4[.)]/.test(value);
        if (!python || !vscode || !interpreter || !run) {
          return { passed: false, feedback: "Include all four stages: install Python, install VS Code, select the interpreter, and run a file." };
        }
        if (!ordered) {
          return { passed: false, feedback: "Number the steps from 1 to 4 so the order is explicit." };
        }
        return true;
      },
      explanation: "Install the runtime first, then the editor, then connect them by selecting the interpreter, then run a file from the project folder.",
      wrongFeedback: "Your checklist should include the runtime, the editor, the connection between them, and an actual run.",
      hints: [
        "The interpreter must exist before the editor can use it.",
        "The Python extension is installed inside VS Code.",
        "Selecting the interpreter connects the editor to the runtime."
      ],
      solution: {
        answer: "1. Install Python and verify it in a terminal. 2. Install VS Code and the Python extension. 3. Open the project folder and select the Python interpreter. 4. Open the integrated terminal and run the file, for example py hello.py.",
        explanation: "This order separates installation, editing, configuration, and execution, so each failure has a clear place to investigate."
      }
    }),
    summary("recap", "Common mistakes and lesson summary", "Review the setup mistakes below. Most VS Code confusion comes from mixing up the editor, the extension, and the interpreter."),
    choice("review", "Lesson review", {
      prompt: "Which statement best describes the relationship between VS Code and Python?",
      options: [
        { value: "editor-runtime", label: "VS Code is the editor; the Python interpreter executes the code; the extension connects them.", feedback: "Correct. Each piece has a separate job." },
        { value: "same", label: "VS Code and Python are the same program.", feedback: "They are separate programs with separate installation and update cycles." },
        { value: "extension-runtime", label: "The Python extension executes the code without an interpreter.", feedback: "The extension provides support and launches the interpreter; it is not the interpreter itself." },
        { value: "reversed", label: "VS Code is the interpreter, and Python is the editor you type in.", feedback: "That reverses the roles. VS Code edits the file; the Python interpreter executes it." }
      ],
      correct: "editor-runtime",
      explanation: "Editor, extension, and interpreter are layers. Knowing which layer owns a problem makes troubleshooting much faster."
    })
  ],
  commonMistakes: [
    { mistake: "Installing the Python extension before installing Python.", fix: "Install and verify the interpreter first; then add editor support." },
    { mistake: "Opening a single file instead of the project folder.", fix: "Open the folder so the Explorer, terminal, and interpreter settings share a workspace." },
    { mistake: "Selecting a different interpreter than the one verified in the terminal.", fix: "Use Python: Select Interpreter and choose the same installation." },
    { mistake: "Running the wrong file from the Run button.", fix: "Check the active file or use the integrated terminal with an explicit file name." },
    { mistake: "Changing code before reading the error message.", fix: "Read the error type, message, and line number; fix one cause at a time." },
    { mistake: "Spending more time on themes and extensions than on code.", fix: "Keep the setup simple until the basic write-save-run loop feels natural." }
  ],
  summary: [
    "VS Code is an editor and workspace, not the Python interpreter.",
    "The Python extension adds language support and connects VS Code to an interpreter.",
    "Open the project folder, select the interpreter, and run files from the integrated terminal.",
    "The selected interpreter determines which Python version and packages run.",
    "A simple, repeatable write-save-run-debug workflow beats a complicated setup.",
    "Read error messages before changing code."
  ]
};