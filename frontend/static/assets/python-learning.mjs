export const PYTHON_COURSE_SLUG = "python-programming-basic";
export const PROJECT_LESSON_SORT_ORDER = 10;
export const PROJECT_STORAGE_VERSION = 1;
export const MAX_STUDENT_CODE_LENGTH = 20000;

export const PROJECT_INITIAL_CODE = "# Personal Introduction Generator\n";

export const PROJECT_STEPS = [
  {
    title: "Give your program a title",
    objective: "Use print() to turn a text value into visible output.",
    instructions: [
      "Start with a clear heading for your introduction.",
      "Write a print() statement that displays the words MY INTRODUCTION.",
      "Run your code and check the console before checking your solution."
    ],
    expected: "The console contains a line with MY INTRODUCTION.",
    hint: "The print() function displays its argument. Put your heading inside matching quotation marks.",
    success: "Your heading now appears in the console."
  },
  {
    title: "Introduce yourself",
    objective: "Use several print() statements to display related text.",
    instructions: [
      "Keep the heading from the previous step.",
      "Add separate Name:, Course:, and College: lines.",
      "Choose sample details if you prefer; do not enter private information."
    ],
    expected: "The output has non-empty Name:, Course:, and College: lines.",
    hint: "A label followed by a colon makes each profile detail easy to scan.",
    success: "Your profile now identifies the learner, course, and college."
  },
  {
    title: "Set a programming goal",
    objective: "Choose text that describes a goal and display it clearly.",
    instructions: [
      "Add a line labelled My Goal:.",
      "Write a programming goal after the label.",
      "Use your own words rather than copying the example from the lesson."
    ],
    expected: "The output contains a non-empty My Goal: line.",
    hint: "Treat the label and the goal as one string argument to print().",
    success: "Your program now shares a programming goal."
  },
  {
    title: "Comment on your code",
    objective: "Use comments to explain why parts of a program are there.",
    instructions: [
      "Add at least two useful comments on separate lines.",
      "Explain the purpose of the heading or the profile details.",
      "Comments begin with # and do not appear in the console output."
    ],
    expected: "The source contains two non-empty comment lines.",
    hint: "A comment should help a reader understand a section, not repeat the code word for word.",
    success: "Your comments explain two parts of the program."
  },
  {
    title: "Add your personal touch",
    objective: "Extend an output using print() separators.",
    instructions: [
      "Add a Favourite subject: line with a value you choose.",
      "Print Languages I want to learn: on its own line.",
      "On the next line, use print()'s sep argument to display at least three languages separated by commas."
    ],
    expected: "Both custom details appear, followed by at least three comma-separated languages.",
    hint: "The sep argument controls what print() places between multiple values.",
    success: "Your profile includes custom details and a comma-separated language list."
  },
  {
    title: "Write a motivating close",
    objective: "Choose a final message and keep the output in a readable order.",
    instructions: [
      "End with a short, encouraging message for another beginner.",
      "Keep your earlier heading, details, goal, comments, and custom details.",
      "Run the program to make sure the close appears after the profile."
    ],
    expected: "The output ends with an encouraging line.",
    hint: "Try starting the sentence with “Keep”, “You can”, or “Every”.",
    success: "Your introduction ends with an encouraging message."
  },
  {
    title: "Polish and test the project",
    objective: "Review syntax, order, and formatting in a complete program.",
    instructions: [
      "Add two clear separator lines around your heading.",
      "Run the complete introduction and fix any Python errors.",
      "Check every earlier requirement; this final check runs them all again."
    ],
    expected: "The final output contains all required details and two readable separators.",
    hint: "A separator can be made with repeated characters inside a printed string. Check quotes and parentheses on each line.",
    success: "All project requirements pass. You built and tested the introduction yourself."
  }
];

export const PYTHON_PRACTICES = [
  {
    id: "algorithm-order",
    lessonOrder: 1,
    title: "Check your algorithm",
    kind: "choice",
    prompt: "After reading two prices and adding them, what should the program do next?",
    options: [
      { value: "restart", label: "Read the first price again" },
      { value: "display", label: "Display the total" },
      { value: "stop", label: "Stop without showing the result" }
    ],
    answer: "display",
    hint: "An algorithm should finish by showing the result the user needs.",
    explanation: "Correct. The final step displays the total, so the result is useful."
  },
  {
    id: "python-language",
    lessonOrder: 2,
    title: "Python or editor?",
    kind: "choice",
    prompt: "Which statement correctly describes Python and a .py file?",
    options: [
      { value: "editor", label: "Python is the editor; .py files are web pages." },
      { value: "language", label: "Python is a programming language; .py is a common source-file extension." },
      { value: "browser", label: "Python is a browser setting; .py is an image format." }
    ],
    answer: "language",
    hint: "Separate the language you write from the file that stores its source code.",
    explanation: "Right. Python is the language, and a .py file commonly stores Python source code."
  },
  {
    id: "python-use",
    lessonOrder: 3,
    title: "Choose a practical use",
    kind: "choice",
    prompt: "Which task is a good example of Python automation?",
    options: [
      { value: "rename", label: "Rename hundreds of files using a consistent rule" },
      { value: "monitor", label: "Physically replace a broken computer monitor" },
      { value: "paint", label: "Paint a wall without using a computer" }
    ],
    answer: "rename",
    hint: "Automation is useful when a repeated digital task follows clear rules.",
    explanation: "Exactly. A program can apply the same naming rule to many files."
  },
  {
    id: "language-choice",
    lessonOrder: 4,
    title: "Compare languages fairly",
    kind: "choice",
    prompt: "Which comparison is most accurate for a beginner?",
    options: [
      { value: "always", label: "Python is always faster and better than every other language." },
      { value: "tradeoffs", label: "Languages have different strengths; the best choice depends on the task." },
      { value: "same", label: "Every programming language has identical syntax and tools." }
    ],
    answer: "tradeoffs",
    hint: "Think about the task, performance needs, libraries, and the team using the language.",
    explanation: "Correct. No language is best for every problem; compare the requirements."
  },
  {
    id: "verify-install",
    lessonOrder: 5,
    title: "Verify the installation",
    kind: "text",
    prompt: "Type one command from the lesson that checks whether Python is available.",
    acceptedAnswers: ["python --version", "py --version"],
    hint: "Use the command prompt or terminal command that prints the installed Python version.",
    explanation: "That command asks the Python launcher to report its installed version."
  },
  {
    id: "editor-interpreter",
    lessonOrder: 6,
    title: "Editor or interpreter?",
    kind: "choice",
    prompt: "What is the Python interpreter responsible for?",
    options: [
      { value: "edit", label: "Changing the colour theme of VS Code" },
      { value: "run", label: "Executing the Python instructions in a source file" },
      { value: "store", label: "Storing every course lesson in the project folder" }
    ],
    answer: "run",
    hint: "VS Code helps you edit; another tool runs the instructions.",
    explanation: "Yes. VS Code is the editor, and the Python interpreter executes the program."
  },
  {
    id: "first-print",
    lessonOrder: 7,
    title: "Write your first output",
    kind: "code",
    prompt: "Write Python code that prints exactly: Hello, Python!",
    starterCode: "# Write a print() statement below\n",
    hint: "Use the lowercase print function and put the message inside quotes.",
    explanation: "Nice work. Your Python program now sends a message to standard output.",
    check(source, output) {
      return output.trim() === "Hello, Python!";
    },
    failure: "The console should contain exactly “Hello, Python!”. Check the spelling and your print() call."
  },
  {
    id: "print-separator",
    lessonOrder: 8,
    title: "Predict the separator",
    kind: "choice",
    prompt: "What does print(\"A\", \"B\", \"C\", sep=\":\") display?",
    options: [
      { value: "spaces", label: "A B C" },
      { value: "colon", label: "A:B:C" },
      { value: "comma", label: "A, B, C" }
    ],
    answer: "colon",
    hint: "The sep value is inserted between each pair of printed values.",
    explanation: "Correct. The separator is a colon, so the output is A:B:C."
  },
  {
    id: "comment-practice",
    lessonOrder: 9,
    title: "Add a useful comment",
    kind: "code",
    prompt: "Write a comment explaining the greeting, then print exactly: Welcome to Python!",
    starterCode: "# Explain what the greeting is for\n",
    hint: "Start the explanation with #. Then write a separate print() statement.",
    explanation: "Your comment helps a reader understand the program without appearing in its output.",
    check(source, output) {
      const comments = source.split(/\r?\n/).filter((line) => /^\s*#\s*\S/.test(line));
      const ownComment = comments.some(
        (line) => line.trim() !== "# Explain what the greeting is for"
      );
      return ownComment && output.trim() === "Welcome to Python!";
    },
    failure: "Add a non-empty # comment and make the output exactly “Welcome to Python!”."
  },
  {
    id: "syntax-practice",
    lessonOrder: 10,
    title: "Fix the capitalization",
    kind: "code",
    prompt: "Correct the starter code so that it prints exactly: Hello",
    starterCode: "Print(\"Hello\")\n",
    hint: "Python is case-sensitive. Check the capitalization of the built-in function.",
    explanation: "Correct. Python names are case-sensitive, so print must start with a lowercase p.",
    check(source, output) {
      return output.trim() === "Hello" && /\bprint\s*\(/.test(source);
    },
    failure: "The starter uses the wrong capitalization. Correct it and run the code again."
  }
];

function outputLines(output) {
  return String(output || "").replace(/\r\n?/g, "\n").split("\n");
}

function hasField(lines, label) {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return lines.some((line) => new RegExp(`^${escaped}:\\s*\\S`).test(line.trim()));
}

function nonEmptyComments(source) {
  return String(source || "").split(/\r?\n/).filter((line) => /^\s*#\s*\S/.test(line));
}

function usesCommaSeparatorForLanguages(source, languageLine) {
  const languages = languageLine.split(",").map((language) => language.trim()).filter(Boolean);
  const printCalls = String(source || "").matchAll(/\bprint\s*\(([^)]*)\)/g);
  for (const [, argumentsSource] of printCalls) {
    if (!/\bsep\s*=\s*["']\s*,\s*["']/.test(argumentsSource)) continue;
    if (languages.every((language) => (
      argumentsSource.includes(`"${language}"`)
      || argumentsSource.includes(`'${language}'`)
    ))) return true;
  }
  return false;
}

const PROJECT_REQUIREMENTS = [
  {
    test(source, lines) {
      return lines.some((line) => /MY INTRODUCTION/i.test(line));
    },
    feedback: "Your output needs a heading containing “MY INTRODUCTION”. Add a print() statement for it."
  },
  {
    test(source, lines) {
      return ["Name", "Course", "College"].every((label) => hasField(lines, label));
    },
    feedback: "Add non-empty Name:, Course:, and College: lines to your output."
  },
  {
    test(source, lines) {
      return hasField(lines, "My Goal");
    },
    feedback: "Add a non-empty My Goal: line that describes a programming goal."
  },
  {
    test(source) {
      return nonEmptyComments(source).length >= 2;
    },
    feedback: "Add at least two non-empty comments on separate lines, starting with #."
  },
  {
    test(source, lines) {
      const languageLabel = lines.some((line) => line.trim() === "Languages I want to learn:");
      const languageList = lines.find((line) => (
        !line.startsWith("Languages I want to learn:")
        && line.split(",").filter((language) => language.trim()).length >= 3
      ));
      return Boolean(languageList && usesCommaSeparatorForLanguages(source, languageList))
        && hasField(lines, "Favourite subject")
        && languageLabel;
    },
    feedback: "Add a Favourite subject: line and print at least three languages using sep=\", \"."
  },
  {
    test(source, lines) {
      const nonEmpty = lines.map((line) => line.trim()).filter(Boolean);
      return /^(?:I am|You can|Keep|Every)\b.+!$/i.test(nonEmpty[nonEmpty.length - 1] || "");
    },
    feedback: "Finish with an encouraging message, such as a sentence beginning “Keep”, “You can”, or “Every”."
  },
  {
    test(source, lines) {
      const headingIndex = lines.findIndex((line) => line.includes("MY INTRODUCTION"));
      if (headingIndex < 0) return false;
      const isSeparator = (line) => /^[=-]{8,}$/.test(line.trim());
      return lines.slice(0, headingIndex).some(isSeparator)
        && lines.slice(headingIndex + 1).some(isSeparator);
    },
    feedback: "Put a separator line of eight or more = or - characters before and after your MY INTRODUCTION heading."
  }
];

export function validateProjectStep(stepIndex, source, output, error = "") {
  if (!Number.isInteger(stepIndex) || stepIndex < 0 || stepIndex >= PROJECT_STEPS.length) {
    throw new RangeError("Project step index is out of range.");
  }
  if (error) {
    return {
      passed: false,
      feedback: `Python could not complete this check: ${error}`
    };
  }

  const lines = outputLines(output);
  for (let index = 0; index <= stepIndex; index += 1) {
    if (!PROJECT_REQUIREMENTS[index].test(source, lines)) {
      return { passed: false, feedback: PROJECT_REQUIREMENTS[index].feedback };
    }
  }
  return {
    passed: true,
    feedback: `Step ${stepIndex + 1} passed. ${PROJECT_STEPS[stepIndex].success}`
  };
}

export function validatePractice(practice, { answer = "", source = "", output = "", error = "" } = {}) {
  if (practice.kind === "choice") {
    return answer === practice.answer
      ? { passed: true, feedback: practice.explanation }
      : { passed: false, feedback: "Not quite. Review the hint and try again." };
  }

  if (practice.kind === "text") {
    const normalized = String(answer).trim().toLowerCase();
    return practice.acceptedAnswers.includes(normalized)
      ? { passed: true, feedback: practice.explanation }
      : { passed: false, feedback: "That command does not match the lesson. Check the spelling and try again." };
  }

  if (practice.kind === "code") {
    if (error) {
      return { passed: false, feedback: `Python reported an error: ${error}` };
    }
    return practice.check(source, output)
      ? { passed: true, feedback: practice.explanation }
      : { passed: false, feedback: practice.failure };
  }

  throw new TypeError(`Unsupported practice kind: ${practice.kind}`);
}

export function getPythonPractice(lessonOrder) {
  return PYTHON_PRACTICES.find((practice) => practice.lessonOrder === lessonOrder) || null;
}

export function isPythonProjectLesson(course, module, lesson) {
  return course?.slug === PYTHON_COURSE_SLUG
    && module?.sort_order === 1
    && lesson?.sort_order === PROJECT_LESSON_SORT_ORDER
    && String(lesson.content || "").includes("# Final Project -- Personal Introduction Generator");
}

export function getPythonProjectLesson(course, module) {
  if (
    course?.slug !== PYTHON_COURSE_SLUG
    || module?.sort_order !== 1
    || !Array.isArray(module.lessons)
  ) return null;
  return module.lessons.find((lesson) => isPythonProjectLesson(course, module, lesson)) || null;
}

export function stripEmbeddedPythonProject(content) {
  const source = String(content || "");
  const projectHeading = /^# Final Project -- Personal Introduction Generator\s*$/m.exec(source);
  if (!projectHeading) return source;

  const projectContentStart = projectHeading.index + projectHeading[0].length;
  const nextSection = /^# Module 1 -- Final Revision\s*$/m.exec(source.slice(projectContentStart));
  const revision = nextSection
    ? source.slice(projectContentStart + nextSection.index)
      .trimStart()
      .replace(
        /^-\s+\[ \]\s+(?:Personal Introduction Generator completed|Project rubric reviewed|Final code tested successfully)\s*\r?\n/gm,
        ""
      )
    : "";
  return [
    source.slice(0, projectHeading.index).trimEnd(),
    revision
  ].filter(Boolean).join("\n\n");
}

export function projectStorageKey(userId, lessonId) {
  if (!userId || !lessonId) {
    throw new Error("A signed-in student and project lesson are required to store progress.");
  }
  return `edunexa:python-project:v${PROJECT_STORAGE_VERSION}:${userId}:${lessonId}`;
}

export function createProjectProgress() {
  return {
    version: PROJECT_STORAGE_VERSION,
    activeStep: 0,
    draft: PROJECT_INITIAL_CODE,
    completedCode: []
  };
}

export function loadProjectProgress(storage, userId, lessonId) {
  const raw = storage.getItem(projectStorageKey(userId, lessonId));
  if (raw === null) return createProjectProgress();

  let saved;
  try {
    saved = JSON.parse(raw);
  } catch {
    throw new Error("Saved project progress is unreadable. Reset it to start again.");
  }

  const validCompletedCode = Array.isArray(saved?.completedCode)
    && saved.completedCode.length <= PROJECT_STEPS.length
    && saved.completedCode.every((code) => typeof code === "string" && code.length <= MAX_STUDENT_CODE_LENGTH);
  const validActiveStep = Number.isInteger(saved?.activeStep)
    && saved.activeStep >= 0
    && saved.activeStep < PROJECT_STEPS.length
    && Array.isArray(saved?.completedCode)
    && saved.activeStep <= saved.completedCode.length;
  if (
    saved?.version !== PROJECT_STORAGE_VERSION
    || !validCompletedCode
    || !validActiveStep
    || typeof saved?.draft !== "string"
    || saved.draft.length > MAX_STUDENT_CODE_LENGTH
  ) {
    throw new Error("Saved project progress is invalid. Reset it to start again.");
  }
  return saved;
}

export function isProjectComplete(progress) {
  return Array.isArray(progress?.completedCode)
    && progress.completedCode.length === PROJECT_STEPS.length;
}

export function projectCompletedInStorage(storage, userId, lessonId) {
  try {
    return isProjectComplete(loadProjectProgress(storage, userId, lessonId));
  } catch {
    return false;
  }
}

export function saveProjectProgress(storage, userId, lessonId, progress) {
  if (
    progress?.version !== PROJECT_STORAGE_VERSION
    || !Array.isArray(progress.completedCode)
    || progress.completedCode.length > PROJECT_STEPS.length
    || !Number.isInteger(progress.activeStep)
    || progress.activeStep < 0
    || progress.activeStep >= PROJECT_STEPS.length
    || progress.activeStep > progress.completedCode.length
    || typeof progress.draft !== "string"
    || progress.draft.length > MAX_STUDENT_CODE_LENGTH
    || progress.completedCode.some((code) => typeof code !== "string" || code.length > MAX_STUDENT_CODE_LENGTH)
  ) {
    throw new Error("Project progress cannot be saved because its data is invalid.");
  }
  storage.setItem(projectStorageKey(userId, lessonId), JSON.stringify(progress));
}
