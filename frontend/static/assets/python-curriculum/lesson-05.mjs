import { choice, read, summary, text } from "./helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "Installing Python",
  minutes: 28,
  objectives: [
    "Explain what the Python installation provides and why an editor alone is not enough.",
    "Install Python on Windows, macOS, or Linux using the appropriate installer or package manager.",
    "Verify the installation from a terminal and diagnose a failed command.",
    "Run a Python file from the correct folder using python or py."
  ],
  steps: [
    read("hook", "The editor is not the engine", `
You can write a perfect recipe in a notebook, but the notebook does not cook the meal. In the same way, a code editor can hold a Python file, but the editor does not execute Python by itself. The **Python interpreter** is the program that reads and runs your code.

Many beginners install VS Code first, type a program, press a Run button, and see an error. Sometimes the code is fine; the interpreter is missing or not selected. Installing Python is therefore a real setup step, not a formality.

In this lesson you will first run a complete program in the browser workspace, so you can see the result immediately. Then you will install the interpreter, confirm that your terminal can find it, and run the same program as a file. You do not need to memorise every installer screen. You need to understand what the installer puts on your computer and how to check that it works.
`),
    read("what-install", "What the Python installer provides", `
A typical Python installation includes:

- **The interpreter**, usually a command named \`python\` or \`py\` on Windows, and \`python3\` on macOS and Linux.
- **The standard library**, a large collection of modules for files, dates, maths, networking, and more.
- **pip**, the package installer used to add third-party libraries.
- **The Python launcher** on Windows, which can find installed Python versions.
- **Documentation and tools** such as the interactive shell and virtual-environment support.

The installer may also offer to add Python to your **PATH**. The PATH is a list of folders the terminal searches when you type a command. If Python's folder is on the PATH, typing \`python\` or \`py\` can find it. If it is not, the terminal may say the command is not recognised even though Python is installed somewhere on the computer.

On Windows, the official installer includes an option often labelled **Add Python to PATH**. Select it unless you have a specific reason not to. On macOS, the official installer or Homebrew can install Python. On Linux, the system package manager is common, but be careful: many Linux systems use Python internally, so avoid replacing the system Python. A separate version or a virtual environment is safer for projects.
`),
    read("steps", "Install and verify, step by step", `
The exact screens differ by operating system, but the sequence is similar.

**Windows**

1. Open the official Python downloads page and choose the current Python 3 installer for Windows.
2. Run the installer. Select **Add Python to PATH**, then install.
3. Open a new PowerShell or Command Prompt window. Existing terminals may not see the updated PATH.
4. Run one of these commands:

\`\`\`shell
python --version
\`\`\`

or, if the launcher is installed:

\`\`\`shell
py --version
\`\`\`

Expected output is a version number, for example:

\`\`\`example-output
Python 3.14.0
\`\`\`

Your version may be different. What matters is that a version appears and the command does not fail.

**macOS**

1. Install Python 3 from the official installer or with Homebrew (\`brew install python\`).
2. Open Terminal.
3. Run \`python3 --version\`. On macOS, the command \`python\` may refer to an older system tool or may not exist; \`python3\` is the safer check.
4. Run a file with \`python3 hello.py\`.

**Linux**

1. Check whether Python 3 is already installed: \`python3 --version\`.
2. If it is missing, use your distribution's package manager. On Debian or Ubuntu: \`sudo apt install python3\`.
3. Run a file with \`python3 hello.py\`.
4. Avoid replacing the system \`python3\`; use a virtual environment for project packages.

**Verify pip**

\`\`\`shell
python -m pip --version
\`\`\`

On macOS or Linux, use \`python3 -m pip --version\`. This runs pip through the interpreter you selected, which is safer than assuming a separate \`pip\` command points to the right Python.
`),
    read("terminal", "Reading terminal results", `
A terminal is a text interface for running commands. When you type a command, the shell finds the program, runs it, and prints the result. The **prompt** is the text before your cursor; it is not something you type.

A successful version check looks like this:

\`\`\`terminal
$ python --version
Python 3.14.0
\`\`\`

The \`$\` is a common prompt symbol in examples; on Windows PowerShell you may see something like \`PS C:\\Users\\You>\`. Do not type the prompt.

A failed command often looks like this:

\`\`\`error
python : The term 'python' is not recognized as the name of a cmdlet, function, script file, or operable program.
\`\`\`

That message means the shell could not find a program named \`python\` on its PATH. It does not prove that Python is absent. Try \`py --version\` on Windows, or reopen the terminal after installation. On macOS or Linux, try \`python3 --version\`.

When you run a file, the file must exist in the folder the terminal is currently using. The **working directory** is that current folder. Running \`python hello.py\` from the wrong folder produces an error such as "can't open file" even when the file exists somewhere else.

Useful commands:

\`\`\`shell
cd folder-name
dir
\`\`\`

On macOS or Linux, use \`ls\` instead of \`dir\`. The \`cd\` command changes the working directory; the listing command shows what is in it.
`),
    choice("check-path", "Knowledge check: what does PATH do?", {
      prompt: "You installed Python, but the terminal says the command is not recognised. What is the most likely explanation?",
      options: [
        { value: "path", label: "The folder containing the Python command is not on the terminal's PATH.", feedback: "Correct. The shell searches PATH for commands; if Python's folder is missing, the name is not found." },
        { value: "cpu", label: "The computer's processor does not support Python.", feedback: "Python runs on ordinary processors; a command-not-found message is about finding the program, not CPU support." },
        { value: "code", label: "The Python code in the file has a syntax error.", feedback: "A syntax error appears after the interpreter runs. This message appears before your file is executed." },
        { value: "suffix", label: "The file was saved with a .txt extension instead of .py.", feedback: "A wrong extension is reported after Python starts. This message means the shell could not find any python command at all." }
      ],
      correct: "path",
      explanation: "PATH is the terminal's search list. Reopen the terminal after installation, use the Windows launcher (py), or add the Python folder to PATH."
    }),
    choice("predict-version", "Predict the terminal result", {
      prompt: "Python is installed correctly and PATH is set. You type python --version and press Enter. What should the terminal show?",
      options: [
        { value: "version", label: "A line such as Python 3.14.0", feedback: "Correct. The command asks the interpreter to report its version, so the output starts with Python followed by the version number." },
        { value: "editor", label: "The VS Code window opens automatically.", feedback: "A terminal command runs the named program. It does not open an editor unless you type the editor's command." },
        { value: "nothing", label: "Nothing at all; version checks only work inside a .py file.", feedback: "Version information is printed by the interpreter itself, so it appears in the terminal before any file is involved." },
        { value: "blank", label: "An empty file opens in a text editor for typing.", feedback: "The command runs the interpreter directly. It does not open a file or an editor." }
      ],
      correct: "version",
      explanation: "The --version flag tells the Python interpreter to print its version and exit, which confirms the terminal can find and run Python."
    }),
    text("guided-version", "Guided activity: verify Python", {
      prompt: "Type one command that checks the installed Python version on your system. Use the Windows, macOS, or Linux form shown in the lesson.",
      placeholder: "python ...",
      accepted: ["python --version", "py --version", "python3 --version"],
      answerSummary: "python --version, py --version, or python3 --version",
      explanation: "Both commands ask a Python launcher to report its version. On macOS and Linux, python3 --version is the usual form.",
      wrongFeedback: "Use a version flag with the Python command, for example python --version. The exact command matters, not the version number.",
      hints: [
        "Start with python or py.",
        "The flag is two hyphens followed by the word version.",
        "A complete answer looks like: python --version."
      ],
      solution: {
        answer: "python --version",
        explanation: "The interpreter prints a version number such as Python 3.14.0. On Windows, py --version also works when the launcher is installed. If the command is not found, check PATH and reopen the terminal."
      }
    }),
    text("guided-run", "Guided activity: run a file", {
      prompt: "You are in the folder that contains hello.py. Type the command that runs the file on your system.",
      placeholder: "py ...",
      accepted: ["py hello.py", "python hello.py", "python3 hello.py"],
      answerSummary: "py hello.py, python hello.py, or python3 hello.py",
      explanation: "The command names the interpreter first and the file second. The terminal's working directory must contain hello.py.",
      wrongFeedback: "The file name comes after the interpreter command, for example py hello.py. Check the space and the .py extension.",
      hints: [
        "Start with the interpreter command.",
        "Put a space after the command.",
        "Then write the file name, including .py: hello.py."
      ],
      solution: {
        answer: "py hello.py",
        explanation: "The launcher finds Python and passes hello.py to it. On systems where the py launcher is unavailable, python hello.py does the same job. If the file is in another folder, use cd to reach that folder first."
      }
    }),
    choice("debug-store", "Debug: the Microsoft Store opens", {
      prompt: "On Windows, typing python opens the Microsoft Store instead of running Python. What should you try first?",
      options: [
        { value: "py", label: "Try py --version, then use py hello.py if the launcher is installed.", feedback: "Correct. The Windows launcher is often available even when the python alias points to the Store." },
        { value: "reinstall", label: "Reinstall Windows immediately.", feedback: "That is far too drastic. Start with the launcher and PATH checks." },
        { value: "rename", label: "Rename the file to python.py.", feedback: "The file name is not the cause. The command alias is the issue." },
        { value: "rewrite", label: "The hello.py code must be rewritten without print statements.", feedback: "The code is not the problem. The python name is pointing at the Microsoft Store alias instead of the installed interpreter." }
      ],
      correct: "py",
      explanation: "Windows can register a Store alias for python. The py launcher often finds the real installation; after that, check PATH or the installed Python version."
    }),
    text("independent-fix", "Independent practice: diagnose a failed run", {
      prompt: "A friend says: 'I installed Python and saved hello.py on my Desktop, but when I type python hello.py I get can't open file.' List two things they should check, in order.",
      placeholder: "First, check ... Then check ...",
      minLength: 50,
      validateAnswer(value) {
        const directory = /\b(?:folder|directory|desktop|cd|working directory|path)\b/i.test(value);
        const name = /\b(?:file ?name|hello\.py|spelling|extension|\.py)\b/i.test(value);
        const interpreter = /\b(?:python|py|installed|version|path)\b/i.test(value);
        if (!directory || !name || !interpreter) {
          return { passed: false, feedback: "Cover three checks: the terminal's current folder, the exact file name, and whether the Python command itself works." };
        }
        if (value.length < 50) {
          return { passed: false, feedback: "Explain what to check and what a correct result would look like." };
        }
        return true;
      },
      explanation: "The most common causes are running from the wrong folder, misspelling the file name, or using an interpreter command that the terminal cannot find.",
      wrongFeedback: "Check the working directory, the exact file name and extension, and the interpreter command separately.",
      hints: [
        "The terminal only looks in its current folder unless you give a path.",
        "File names are case-sensitive on some systems and the extension must be .py.",
        "Confirm that python --version or py --version works before blaming the file."
      ],
      solution: {
        answer: "First, use cd to move to the Desktop or the folder containing hello.py, and confirm the file is there. Then check the exact name and extension, and confirm that py --version or python --version works.",
        explanation: "Each check isolates one layer: the working directory, the file name, and the interpreter command."
      }
    }),
    summary("recap", "Common mistakes and lesson summary", "Review the setup mistakes below. Most installation problems are PATH or working-directory problems, not broken code."),
    choice("review", "Lesson review", {
      prompt: "Which sequence is correct for running hello.py on Windows?",
      options: [
        { value: "cd-run", label: "Open a terminal, cd to the folder containing hello.py, then run py hello.py.", feedback: "Correct. The terminal must be in the right folder, and the interpreter command must be available." },
        { value: "run-editor", label: "Open the file in an editor and press Save; saving runs the program.", feedback: "Saving stores the file. It does not execute it." },
        { value: "double-click", label: "Double-click hello.py and assume the output appears in the editor.", feedback: "Double-clicking may run the file with an associated program, but the output may flash or go elsewhere. Use a terminal for reliable feedback." },
        { value: "shell-code", label: "Type the Python code directly into PowerShell and press Enter.", feedback: "PowerShell is not Python. The code belongs in hello.py, and the terminal runs the interpreter command that executes it." }
      ],
      correct: "cd-run",
      explanation: "Working directory plus a working interpreter command is the reliable path to running a Python file."
    })
  ],
  commonMistakes: [
    { mistake: "Installing VS Code and assuming Python is included.", fix: "Install the Python interpreter separately, then select it in the editor." },
    { mistake: "Not adding Python to PATH on Windows.", fix: "Select the PATH option in the installer or use the py launcher." },
    { mistake: "Using an old terminal after changing PATH.", fix: "Close and reopen the terminal so it receives the updated environment." },
    { mistake: "Running python hello.py from the wrong folder.", fix: "Use cd to reach the folder, then confirm the file is listed." },
    { mistake: "Replacing the system Python on Linux or macOS.", fix: "Use a separate installed version or a virtual environment; do not break system tools." },
    { mistake: "Assuming a version number must match a tutorial exactly.", fix: "A current Python 3 version is enough for this module; small version differences are normal." }
  ],
  summary: [
    "The Python interpreter is the program that runs Python code; an editor alone cannot execute it.",
    "The installer provides the interpreter, standard library, pip, and usually the Python launcher.",
    "PATH is the terminal's list of folders to search for commands.",
    "Verify with python --version, py --version, or python3 --version, depending on the system.",
    "Run a file from its folder with python hello.py, py hello.py, or python3 hello.py.",
    "A command-not-found message and a file-not-found message point to different problems."
  ]
};