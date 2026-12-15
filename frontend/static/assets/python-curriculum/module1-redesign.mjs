// Module 1 learning-experience redesign.
//
// The original ten lesson files stay on disk as the source material. This file
// composes seven manageable lessons from them, so every explanation, example,
// hint and solution is preserved by reference instead of being retyped.
//
// Mapping (old -> new):
//   L1              -> Lesson 1  Understanding Programming and Algorithms
//   L2 + L3 + L4    -> Lesson 2  Introduction to Python and Its Applications
//   L5 + L6 + L7    -> Lesson 3  Installing and Running Python
//   L8 + L9         -> Lesson 4  Print, Comments and Clean Output
//   L8 + L10 (part) -> Lesson 5  Variables, Values and Comparisons
//   L10 (part)      -> Lesson 6  Indentation, Decisions and Errors
//   new practice    -> Lesson 7  Putting It All Together

import { choice, code, debug, read, summary } from "./helpers.mjs";
import { lesson as lesson01 } from "./lesson-01.mjs";
import { lesson as lesson02 } from "./lesson-02.mjs";
import { lesson as lesson03 } from "./lesson-03.mjs";
import { lesson as lesson04 } from "./lesson-04.mjs";
import { lesson as lesson05 } from "./lesson-05.mjs";
import { lesson as lesson06 } from "./lesson-06.mjs";
import { lesson as lesson07 } from "./lesson-07.mjs";
import { lesson as lesson08 } from "./lesson-08.mjs";
import { lesson as lesson09 } from "./lesson-09.mjs";
import { lesson as lesson10 } from "./lesson-10.mjs";

const step = (lesson, id) => {
  const found = lesson.steps.find((entry) => entry.id === id);
  if (!found) throw new Error(`Missing step ${id} in lesson ${lesson.sortOrder}`);
  return found;
};
const take = (lesson, ids) => ids.map((id) => step(lesson, id));
const unique = (values) => [...new Set(values)];
const mergeMistakes = (...lessons) => {
  const seen = new Set();
  const merged = [];
  for (const mistake of lessons.flatMap((lesson) => lesson.commonMistakes)) {
    const key = mistake.mistake.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(mistake);
    }
  }
  return merged;
};
const mergeSummaries = (...lessons) => unique(lessons.flatMap((lesson) => lesson.summary));

// ---------------------------------------------------------------------------
// Beginner confusion recovery.
//
// Each entry powers three extra help actions on a step: a simpler explanation,
// a different worked example, and a step-by-step walkthrough. They are written
// per lesson because the same source step (for example lesson07 "guided") is
// reused in more than one place.
// ---------------------------------------------------------------------------
const SUPPORT = {
  2: {
    guided: {
      simpler: "print() is the instruction that shows text on the screen. Whatever you put inside the quotes is shown exactly as written.",
      example: 'print("Hello")\n# Console: Hello',
      steps: "1. Type print.\n2. Open a bracket: (\n3. Write the message inside matching quotes.\n4. Close the bracket: )\n5. Run the program and read the Console."
    },
    debug: {
      simpler: "Python matches names exactly. print and Print are two different names, and only print exists.",
      example: 'print("Hi")   # works\nPrint("Hi")   # NameError: Print is not defined',
      steps: "1. Read the error: the name Print is not defined.\n2. Find Print on the reported line.\n3. Change only the capital P to a lowercase p.\n4. Run again."
    }
  },
  3: {
    guided: {
      simpler: "Each print() call starts a new line. Two calls produce two lines, in the order you write them.",
      example: 'print("HELLO")\nprint("World")\n# HELLO\n# World',
      steps: "1. First print: the heading text exactly as shown.\n2. Second print: the Name line exactly as shown.\n3. Run and compare both lines, including capitals."
    },
    debug: {
      simpler: "A function call needs both brackets. print(\"Profile saved\" has an opening bracket but no closing one, so Python reaches the end of the line still waiting.",
      example: 'print("Saved")   # complete call\nprint("Saved"    # SyntaxError',
      steps: "1. Find the line named in the error.\n2. Count the ( and the ).\n3. Add the missing ).\n4. Run the program again."
    }
  },
  4: {
    "guided-sep": {
      simpler: "sep is the character print puts between values. It is not part of any value.",
      example: 'print("A", "B", sep="-")\n# A-B',
      steps: "1. Put the three values in one print() call.\n2. Add sep= after them.\n3. Put the exact separator character inside the quotes.\n4. Run and compare."
    },
    "debug-sep": {
      simpler: "The output A B C means print used its default separator, a space. The values are already right; the separator is not.",
      example: 'sep=" "  ->  A B C\nsep="-"  ->  A-B-C',
      steps: "1. Compare the expected line with the actual line.\n2. Notice that only the character between values differs.\n3. Change the value inside sep, nothing else.\n4. Run again."
    },
    guided: {
      simpler: "A comment is a note for people. Python skips the whole line, so a comment never appears in the Console.",
      example: '# Show a welcome message\nprint("Hello!")\n# Console: Hello!',
      steps: "1. Start the first line with #.\n2. Explain why the greeting exists, in your own words.\n3. Put the print() call on the next line.\n4. Run and check the comment is invisible."
    },
    "debug-comment": {
      simpler: "// starts a comment in some languages, but Python uses #. Python tries to run // as code, which fails.",
      example: '# This is a Python comment\nprint("Hi")',
      steps: "1. Look at the first line.\n2. Replace // with #.\n3. Keep the explanation words.\n4. Run again."
    },
    independent: {
      simpler: "Only print() lines change the Console. Comments explain the code to a human and are invisible when the program runs.",
      example: '# Heading for the report\nprint("REPORT")\n# Learner details\nprint("Name: Sam")',
      steps: "1. Print the heading.\n2. Above the name line, add a comment about the learner.\n3. Print the name and goal lines.\n4. Compare all three lines exactly."
    }
  },
  5: {
    "guided-variables": {
      simpler: "A variable is a labelled box. language = \"Python\" puts text in the box, and print(language) reads the box.",
      example: 'city = "Delhi"\nprint(city)\n# Delhi',
      steps: "1. Write language = \"Python\" with quotes.\n2. Write year = 1991 without quotes.\n3. Print language.\n4. Print year."
    },
    "debug-variable": {
      simpler: "Quotes turn a name into text. print(\"name\") shows the word name; print(name) shows the value stored in the variable.",
      example: 'colour = "blue"\nprint("colour")  # colour\nprint(colour)    # blue',
      steps: "1. Find the print line.\n2. Check whether its argument has quotes.\n3. Remove the quotes.\n4. Run again."
    }
  },
  6: {
    guided: {
      simpler: "The colon means a block starts here. The next line must be pushed right by four spaces so Python knows it belongs to the if.",
      example: 'if 10 > 5:\n    print("bigger")\n# bigger',
      steps: "1. score = 80.\n2. Write if score >= 50: with the colon.\n3. On the next line, four spaces then print(\"Pass\").\n4. Run and check the output is exactly Pass."
    },
    "debug-indent": {
      simpler: "Python uses the leading spaces to decide which lines are inside the if. A line at the left edge is outside the block.",
      example: 'if True:\n    print("inside")\nprint("outside")',
      steps: "1. Read the IndentationError.\n2. Find the line directly after the colon.\n3. Add four spaces at its start.\n4. Run again."
    }
  },
  7: {
    "guided-mixed": {
      simpler: "A variable stores a value once, print can show it whenever you need it, and sep controls the text between values.",
      example: 'city = "Pune"\nprint("City", city, sep=": ")\n# City: Pune',
      steps: "1. course = \"Python Basics\".\n2. Print the heading.\n3. Print the label and the variable with sep=\": \".\n4. Run and compare both lines."
    },
    "debug-mixed": {
      simpler: "There are two separate problems here: an unclosed quote swallows the next line, and a colon needs an indented line after it.",
      example: 'word = "Hi"\nif True:\n    print(word)',
      steps: "1. Close the first quote pair.\n2. Run; read the next error.\n3. Indent the Done line by four spaces.\n4. Run again."
    },
    "independent-mixed": {
      simpler: "Build it in pieces: variables first, then the heading, then each labelled line, then the condition and its indented print.",
      example: 'name = "Sam"\nprint("Name", name, sep=": ")',
      steps: "1. Create subject and score.\n2. Print the heading.\n3. Print the two labelled lines with sep.\n4. Add if score >= 60: with an indented print."
    }
  }
};

// Attaches support content without mutating the shared source lesson objects.
const applySupport = (lesson) => {
  const support = SUPPORT[lesson.sortOrder];
  if (!support) return lesson;
  return {
    ...lesson,
    steps: lesson.steps.map((entry) => (support[entry.id] ? { ...entry, support: support[entry.id] } : entry))
  };
};



// ---------------------------------------------------------------------------
// Lesson 1 - the original zero-knowledge opening, with the two long English
// algorithm tasks turned into a precision check and an ordering activity.
// ---------------------------------------------------------------------------
const lessonOne = {
  sortOrder: 1,
  title: "Understanding Programming and Algorithms",
  minutes: 26,
  objectives: lesson01.objectives,
  steps: [
    ...take(lesson01, ["hook", "what", "algorithm"]),
    choice("marks-algorithm", "Trace an algorithm with marks", {
      prompt: "Follow this algorithm:\n1. Start with the marks 70, 82 and 64.\n2. Add all three marks together.\n3. Divide the total by 3.\n4. Display the result.\n\nWhat is displayed?",
      options: [
        { value: "72", label: "72", feedback: "Correct. 70 + 82 + 64 = 216, and 216 / 3 = 72." },
        { value: "216", label: "216", feedback: "216 is the total after step 2. The algorithm then divides by 3." },
        { value: "70", label: "70", feedback: "70 is only the first mark. The algorithm uses all three marks." },
        { value: "264", label: "264", feedback: "That total is not the sum of these three marks. Add 70 + 82 first, then add 64." }
      ],
      correct: "72",
      explanation: "The algorithm adds every mark, then divides by how many marks there are. Both the order and the count matter."
    }),
    ...take(lesson01, ["execution", "check-algorithm", "predict"]),
    choice("guided-alarm-choice", "Guided activity: make the alarm algorithm precise", {
      prompt: "A phone alarm must choose a time, save it, compare the current time with the saved time, and ring. Which step list is the most precise algorithm?",
      options: [
        { value: "precise", label: "1. Ask the user for an alarm time.\n2. Save the time.\n3. Every minute, compare the current time with the saved time.\n4. If they match, ring the alarm.", feedback: "Correct. Every step is an observable action, and the decision has an explicit condition." },
        { value: "vague", label: "1. Get a time.\n2. Remember it.\n3. Ring when it is time.", feedback: "This hides the comparison and the condition. A machine needs to know exactly when and how to check." },
        { value: "missing-save", label: "1. Ask for a time.\n2. Compare with the current time.\n3. Ring.", feedback: "The chosen time is never saved, so there is nothing to compare against." },
        { value: "missing-compare", label: "1. Ask for a time.\n2. Save it.\n3. Ring at some point.", feedback: "Saving is not enough; the algorithm must say what triggers the ring." }
      ],
      correct: "precise",
      explanation: "A precise algorithm names the input, the stored value, the repeated comparison, and the condition that causes the action."
    }),
    step(lesson01, "debug"),
    choice("independent-task-choice", "Independent practice: sequence a daily task", {
      prompt: "Which five-step algorithm for making tea is complete and in a sensible order?",
      options: [
        { value: "ordered", label: "1. Fill the kettle with water.\n2. Boil the water.\n3. Put a tea bag in a cup.\n4. Pour the water into the cup.\n5. Wait three minutes, then remove the tea bag.", feedback: "Correct. Each step is observable, and the order respects what depends on what." },
        { value: "boil-first", label: "1. Boil the water.\n2. Fill the kettle.\n3. Pour the water.\n4. Wait.\n5. Add a tea bag.", feedback: "You cannot boil water before the kettle has water, and the tea bag should be in the cup before pouring." },
        { value: "missing-wait", label: "1. Fill the kettle.\n2. Boil.\n3. Add a tea bag.\n4. Pour water into the cup.", feedback: "The tea needs time to brew; the waiting condition is missing." },
        { value: "vague", label: "1. Make tea.\n2. Enjoy it.", feedback: "These steps describe the goal, not the actions, and a machine cannot follow them." }
      ],
      correct: "ordered",
      explanation: "An algorithm is a plan someone else could follow literally: each step starts with an action, and the steps are ordered by dependency."
    }),
    step(lesson01, "recap"),
    step(lesson01, "review")
  ],
  commonMistakes: lesson01.commonMistakes,
  summary: lesson01.summary
};

// ---------------------------------------------------------------------------
// Lesson 2 - Python itself, where it is used, and how languages trade off.
// ---------------------------------------------------------------------------
const lessonTwo = {
  sortOrder: 2,
  title: "Introduction to Python and Its Applications",
  minutes: 32,
  objectives: unique([...lesson02.objectives, ...lesson03.objectives, ...lesson04.objectives]),
  steps: [
    ...take(lesson02, ["hook", "what", "syntax", "check-parts", "predict", "guided", "debug"]),
    ...take(lesson03, ["overview", "fit", "check-area"]),
    ...take(lesson04, ["translation", "check-translation", "independent-language"]),
    choice("applications-scenario", "Choose a realistic Python use case", {
      prompt: "A student wants to build a project that reads a college attendance CSV, finds subjects below 75%, and emails a weekly report. Which description of Python's role is most accurate?",
      options: [
        { value: "backend-script", label: "A Python script reads and processes the file, and a scheduling or email service delivers the report.", feedback: "Correct. Python does the data work and coordinates the service; it is not the browser UI." },
        { value: "browser-ui", label: "Python draws the buttons and animations in the browser.", feedback: "Browser buttons and animations are usually HTML, CSS and JavaScript. Python usually runs on the server or as a script." },
        { value: "database-only", label: "Python is only the database that stores the attendance rows.", feedback: "The database stores rows; Python reads and processes them." },
        { value: "magic", label: "Python automatically knows which subjects are below 75% without any instructions.", feedback: "Python follows explicit instructions. You must write the comparison and the report logic." }
      ],
      correct: "backend-script",
      explanation: "Python is strong for reading files, cleaning data, applying rules and coordinating other services. The browser interface is a separate layer."
    }),
    step(lesson02, "recap"),
    step(lesson02, "review")
  ],
  commonMistakes: mergeMistakes(lesson02, lesson03, lesson04),
  summary: mergeSummaries(lesson02, lesson03, lesson04)
};

// ---------------------------------------------------------------------------
// Lesson 3 - installing, editing, running and understanding a first program.
// ---------------------------------------------------------------------------
const lessonThree = {
  sortOrder: 3,
  title: "Installing and Running Python",
  minutes: 40,
  objectives: unique([...lesson05.objectives, ...lesson06.objectives, ...lesson07.objectives]),
  steps: [
    // Run a program first, then explain installation. A beginner should feel the
    // result before meeting installers, PATH and interpreter selection.
    ...take(lesson05, ["hook"]),
    ...take(lesson07, ["anatomy", "guided", "debug", "workflow"]),
    ...take(lesson05, ["what-install", "steps", "terminal", "check-path", "predict-version", "guided-version", "guided-run", "debug-store"]),
    ...take(lesson06, ["setup", "check-roles", "debug-interpreter"]),
    step(lesson05, "recap"),
    step(lesson05, "review")
  ],
  commonMistakes: mergeMistakes(lesson05, lesson06, lesson07),
  summary: mergeSummaries(lesson05, lesson06, lesson07)
};

// ---------------------------------------------------------------------------
// Lesson 4 - output control and comments.
// ---------------------------------------------------------------------------
const lessonFour = {
  sortOrder: 4,
  title: "Print, Comments and Clean Output",
  minutes: 32,
  objectives: unique([...lesson08.objectives, ...lesson09.objectives]),
  steps: [
    ...take(lesson08, ["hook", "function", "values", "sep", "end", "check-values", "predict-end", "guided-sep", "debug-sep"]),
    ...take(lesson09, ["quality", "guided", "debug-comment", "independent"]),
    step(lesson08, "recap"),
    step(lesson08, "review")
  ],
  commonMistakes: mergeMistakes(lesson08, lesson09),
  summary: mergeSummaries(lesson08, lesson09)
};

// ---------------------------------------------------------------------------
// Lesson 5 - variables, values and comparisons.
// ---------------------------------------------------------------------------
const lessonFive = {
  sortOrder: 5,
  title: "Variables, Values and Comparisons",
  minutes: 24,
  objectives: [
    ...lesson10.objectives.slice(0, 3),
    lesson08.objectives[1]
  ],
  steps: [
    ...take(lesson10, ["syntax", "variables", "booleans"]),
    step(lesson08, "values"),
    choice("check-value-types", "Number or text?", {
      prompt: "Which statement about print(50) and print(\"50\") is accurate?",
      options: [
        { value: "same-display", label: "They display the same characters but hold different types: a number and text.", feedback: "Correct. 50 is a number; \"50\" is a string. Both print as 50." },
        { value: "identical", label: "They are completely identical values.", feedback: "The display is identical, but the type is not. Text stays inside quotes in source." },
        { value: "error", label: "print(50) is an error because numbers need quotes.", feedback: "Numbers do not need quotes; print(50) is valid." },
        { value: "concat", label: "print(\"50\") returns a number after printing.", feedback: "Quotes make text. print never changes the value's type." }
      ],
      correct: "same-display",
      explanation: "Quotes decide whether a value is text. Both display as 50, but only \"50\" is a string."
    }),
    choice("predict-variable", "Predict the output", {
      prompt: "What does this program display?\n\nscore = 75\nscore = 80\nprint(score)",
      options: [
        { value: "80", label: "80", feedback: "Correct. The second assignment replaces the first value." },
        { value: "75", label: "75", feedback: "The second assignment happens before print, so the old value is replaced." },
        { value: "both", label: "75\n80", feedback: "A variable holds one value at a time; only the latest value is printed." },
        { value: "score", label: "score", feedback: "print(score) displays the value, not the variable's name." }
      ],
      correct: "80",
      explanation: "Assignment stores a value in a name. Reassigning the same name replaces the stored value, and print() shows the current one."
    }),
    code("guided-variables", "Guided coding: store and display values", {
      prompt: "Create a variable named language with the text Python and a variable named year with the number 1991. Print each variable on its own line.",
      instructions: [
        "Assign the text \"Python\" to language.",
        "Assign the number 1991 to year (no quotes).",
        "Use two print() calls, one per variable."
      ],
      starterCode: "# Create both variables, then print them\n",
      expectedOutput: "Python\n1991",
      expectedBehaviour: "The console shows Python on the first line and 1991 on the second.",
      check: {
        exactOutput: "Python\n1991",
        sourceRequires: [
          { pattern: /\blanguage\s*=\s*["']Python["']/, message: "Assign the text Python to language: language = \"Python\"." },
          { pattern: /\byear\s*=\s*1991\b/, message: "Assign 1991 as a number: year = 1991." },
          { pattern: /print\s*\(\s*language\s*\)/, message: "Print the language variable." },
          { pattern: /print\s*\(\s*year\s*\)/, message: "Print the year variable." }
        ],
        failure: "The output should be exactly two lines: Python then 1991. Check the values and the print calls."
      },
      explanation: "Text values need quotes; numbers do not. print(variable) displays the value stored in the name.",
      hints: [
        "Text goes inside quotes: \"Python\".",
        "1991 is a number, so write it without quotes.",
        "Print the variables, not the words language and year."
      ],
      solution: {
        code: 'language = "Python"\nyear = 1991\nprint(language)\nprint(year)',
        explanation: "Each assignment stores a value, and each print() reads a variable back out."
      }
    }),
    debug("debug-variable", "Debug: the wrong value appears", {
      prompt: "This program should display Asha, but it displays the word name. Fix the mistake.",
      instructions: [
        "Read the program before running it.",
        "Decide whether print should receive the variable or text.",
        "Run the fixed program and compare the output."
      ],
      starterCode: 'name = "Asha"\nprint("name")\n',
      expectedOutput: "Asha",
      expectedBehaviour: "The console shows Asha with no quotes.",
      check: {
        exactOutput: "Asha",
        sourceForbids: [
          { pattern: /print\s*\(\s*["']name["']\s*\)/, message: "Quotes turn name into text. Print the variable itself: print(name)." }
        ],
        failure: "The output should be Asha. Print the variable, not the quoted word."
      },
      explanation: "print(\"name\") displays the text name; print(name) displays the value stored in the variable.",
      hints: [
        "Look at the quotes inside print().",
        "The variable is already named name.",
        "Remove the quotes so print reads the variable."
      ],
      solution: {
        code: 'name = "Asha"\nprint(name)',
        explanation: "Without quotes, Python looks up the variable and prints its stored value."
      }
    }),
    summary("recap", "Common mistakes and lesson summary", "Variables hold one value at a time. Check that text has quotes, numbers do not, and a comparison (==) is not an assignment (=)."),
    choice("review", "Lesson review", {
      prompt: "Which statement about variables and values is accurate?",
      options: [
        { value: "replace", label: "Assigning to an existing variable replaces its value.", feedback: "Correct. A name holds the most recently assigned value." },
        { value: "quotes-same", label: "print(50) and print(\"50\") display exactly the same kind of value.", feedback: "They display the same characters, but 50 is a number and \"50\" is text." },
        { value: "true-lower", label: "true and false are the correct Python Boolean spellings.", feedback: "Python uses True and False with capital first letters." },
        { value: "compare-assign", label: "= and == mean the same thing in Python.", feedback: "= assigns a value; == compares two values and produces True or False." }
      ],
      correct: "replace",
      explanation: "Variables store values, assignment replaces them, and = (assignment) is different from == (comparison)."
    })
  ],
  commonMistakes: mergeMistakes(lesson08, lesson10).slice(0, 6),
  summary: unique([...lesson08.summary.slice(0, 3), ...lesson10.summary.slice(0, 3)])
};

// ---------------------------------------------------------------------------
// Lesson 6 - indentation, decisions and reading errors.
// ---------------------------------------------------------------------------
const lessonSix = {
  sortOrder: 6,
  title: "Indentation, Decisions and Errors",
  minutes: 26,
  objectives: [
    lesson10.objectives[0],
    lesson10.objectives[3],
    lesson10.objectives[5],
    lesson10.objectives[6]
  ],
  steps: [
    ...take(lesson10, ["indentation", "errors", "check-syntax", "predict-indent", "guided", "debug-indent"]),
    choice("independent-explain-choice", "Independent practice: explain indentation", {
      prompt: "Which explanation of indentation is the most accurate?",
      options: [
        { value: "block", label: "Indentation shows which lines belong to the same block; inconsistent spaces can raise an IndentationError.", feedback: "Correct. Python uses whitespace to group statements, so the level must be consistent." },
        { value: "decoration", label: "Indentation is only decoration; Python ignores it when deciding what runs.", feedback: "Python does not ignore it. Indentation changes program structure and meaning." },
        { value: "braces", label: "Python requires curly braces around every block, like Java.", feedback: "Python uses indentation instead of braces for blocks." },
        { value: "tabs-fine", label: "Mixing tabs and spaces is fine as long as the code looks aligned in the editor.", feedback: "Mixed tabs and spaces can look aligned but produce an IndentationError or TabError." }
      ],
      correct: "block",
      explanation: "A colon opens a block, and the indented lines after it belong to that block. The indentation level must match exactly."
    }),
    step(lesson10, "recap"),
    step(lesson10, "review")
  ],
  commonMistakes: lesson10.commonMistakes,
  summary: lesson10.summary
};

// ---------------------------------------------------------------------------
// Lesson 7 - mixed practice that pulls Module 1 together.
// ---------------------------------------------------------------------------
const lessonSeven = {
  sortOrder: 7,
  title: "Putting It All Together",
  minutes: 28,
  objectives: [
    "Combine print(), comments, variables, conditions and indentation in one program.",
    "Read a short program and predict its exact output.",
    "Diagnose a mixed syntax and indentation error from the console message.",
    "Build a small program independently and compare it with exact expected output."
  ],
  steps: [
    read("putting-it-together", "What this practice combines", `
You have now met the core of Module 1: precise algorithms, Python's parts, the tools that run code, print(), comments, variables, values and indentation. This lesson mixes them on purpose. Each task uses a small piece you have already seen, and the final tasks combine several at once.

Work slowly. Run the program after every change, read the first line of any error, and compare your output with the expected output character by character.
`),
    choice("predict-mixed", "Predict the output", {
      prompt: "What does this program display?\n\nname = \"Asha\"\nscore = 82\nprint(\"Student:\", name, sep=\" \")\nif score >= 60:\n    print(\"Result: Pass\")\nprint(\"Done\")",
      options: [
        { value: "all", label: "Student: Asha\nResult: Pass\nDone", feedback: "Correct. sep puts one space between values, the if block runs, and Done is outside it." },
        { value: "no-space", label: "Student:Asha\nResult: Pass\nDone", feedback: "sep=\" \" controls the separator, so there is a space after the colon." },
        { value: "skip", label: "Student: Asha\nDone", feedback: "82 >= 60 is true, so the indented line in the if block also runs." },
        { value: "order", label: "Result: Pass\nStudent: Asha\nDone", feedback: "Statements run top to bottom, so the Student line appears first." }
      ],
      correct: "all",
      explanation: "print() joins its values with sep, the if condition is true so its block runs, and the last print is outside the block."
    }),
    code("guided-mixed", "Guided coding: a course card", {
      prompt: "Store the course name in a variable, then print a two-line card. Use exactly this output:\nCOURSE CARD\nCourse: Python Basics",
      instructions: [
        "Create a variable named course with the value \"Python Basics\".",
        "Print the heading COURSE CARD.",
        "Print the label and the variable with sep=\": \"."
      ],
      starterCode: "# Store the course name, then print the card\n",
      expectedOutput: "COURSE CARD\nCourse: Python Basics",
      expectedBehaviour: "The console shows the heading and one Course line.",
      check: {
        exactOutput: "COURSE CARD\nCourse: Python Basics",
        sourceRequires: [
          { pattern: /\bcourse\s*=\s*["']Python Basics["']/, message: "Store the text in a variable: course = \"Python Basics\"." },
          { pattern: /print\s*\(\s*["']Course["']\s*,\s*course\s*,\s*sep\s*=\s*["']: ["']\s*\)/, message: "Print the label and the variable with sep=\": \"." }
        ],
        failure: "The output should be exactly the heading and Course: Python Basics. Check the variable name and the separator."
      },
      explanation: "A variable keeps the value in one place, and sep controls what appears between the label and the value.",
      hints: [
        "Assign the text before printing: course = \"Python Basics\".",
        "Pass the label without the colon: \"Course\".",
        "sep=\": \" adds the colon and a space between the values."
      ],
      solution: {
        code: 'course = "Python Basics"\nprint("COURSE CARD")\nprint("Course", course, sep=": ")',
        explanation: "The variable is printed by name, and sep joins the label and value exactly as required."
      }
    }),
    debug("debug-mixed", "Debug: a broken quote and a missing indent", {
      prompt: "This program should print Hello and then Done, but it stops with an error. Fix every mistake.",
      instructions: [
        "Read the first error line and fix one problem at a time.",
        "Check that the text has matching quotes.",
        "Check that the line after a colon is indented."
      ],
      starterCode: 'greeting = "Hello\nprint(greeting)\nif True:\nprint("Done")\n',
      expectedOutput: "Hello\nDone",
      expectedBehaviour: "The program runs without an error and prints two lines.",
      check: {
        exactOutput: "Hello\nDone",
        sourceRequires: [
          { pattern: /greeting\s*=\s*["']Hello["']/, message: "Close the text with a matching quote: greeting = \"Hello\"." },
          { pattern: /if True:\s*\r?\n[ \t]+print\s*\(\s*["']Done["']\s*\)/, message: "Indent the Done line so it belongs to the if block." }
        ],
        failure: "The output should be Hello then Done. Check the quote on the first line and the indentation after if True:."
      },
      explanation: "An unclosed string swallows the next line, and a colon requires an indented block. Fixing one error may reveal the next.",
      hints: [
        "The first line opens a quote but never closes it.",
        "After if True: the next line must start with four spaces.",
        "Run again after each fix; the second error appears once the first is gone."
      ],
      solution: {
        code: 'greeting = "Hello"\nprint(greeting)\nif True:\n    print("Done")',
        explanation: "The quote is closed and the print inside the if block is indented by four spaces."
      }
    }),
    choice("diagnose-error", "Diagnose the error", {
      prompt: "A student runs:\n\nif 5 > 3:\nprint(\"Yes\")\n\nand sees: IndentationError: expected an indented block. What is the best fix?",
      options: [
        { value: "indent", label: "Indent print(\"Yes\") by four spaces.", feedback: "Correct. A colon opens a block, and the block must be indented." },
        { value: "condition", label: "Change 5 > 3 to 5 >= 3.", feedback: "The condition is already true; the problem is the missing indentation." },
        { value: "paren", label: "Add a closing parenthesis.", feedback: "The parentheses are balanced; the error is about the block." },
        { value: "capital", label: "Rename print to Print.", feedback: "Print is not a Python function. The indentation is the reported problem." }
      ],
      correct: "indent",
      explanation: "The message names the missing indented block, so the fix is to indent the line that belongs inside the if."
    }),
    code("independent-mixed", "Independent practice: a study card", {
      prompt: "Build a study card. Store a subject and a score in variables, print a heading, print the subject and score with sep=\": \", and print Pass when the score is at least 60. Use exactly:\nSTUDY CARD\nSubject: Python\nScore: 82\nPass",
      instructions: [
        "Create subject and score variables.",
        "Print STUDY CARD.",
        "Print the subject and score lines using sep=\": \".",
        "Use an if statement for the final Pass line."
      ],
      starterCode: "# Build the study card\n",
      expectedOutput: "STUDY CARD\nSubject: Python\nScore: 82\nPass",
      expectedBehaviour: "The console shows the heading, two labelled values and Pass.",
      check: {
        exactOutput: "STUDY CARD\nSubject: Python\nScore: 82\nPass",
        sourceRequires: [
          { pattern: /\bsubject\s*=\s*["']Python["']/, message: "Store the subject: subject = \"Python\"." },
          { pattern: /\bscore\s*=\s*82\b/, message: "Store the score as a number: score = 82." },
          { pattern: /print\s*\(\s*["']Subject["']\s*,\s*subject\s*,\s*sep\s*=\s*["']: ["']\s*\)/, message: "Print the Subject line as print(\"Subject\", subject, sep=\": \")." },
          { pattern: /print\s*\(\s*["']Score["']\s*,\s*score\s*,\s*sep\s*=\s*["']: ["']\s*\)/, message: "Print the Score line as print(\"Score\", score, sep=\": \")." },
          { pattern: /if\s+score\s*>=\s*60\s*:/, message: "Use if score >= 60: for the Pass line." }
        ],
        failure: "Compare with the exact four lines. Check the variable values, the separator, the colon and the indentation."
      },
      explanation: "This program combines variables, print() with sep, a condition and an indented block.",
      hints: [
        "Start with subject = \"Python\" and score = 82.",
        "The labelled lines share one shape: print(\"Subject\", subject, sep=\": \").",
        "The Pass line belongs inside if score >= 60:, so indent it."
      ],
      solution: {
        code: 'subject = "Python"\nscore = 82\nprint("STUDY CARD")\nprint("Subject", subject, sep=": ")\nprint("Score", score, sep=": ")\nif score >= 60:\n    print("Pass")',
        explanation: "Variables hold the values, sep formats the labels, and the if block prints Pass only when the condition holds."
      }
    }),
    summary("recap", "Common mistakes and lesson summary", "Before the review, check that you can explain each line of your last program: what is stored, what is displayed, and which lines belong to a block."),
    choice("review", "Lesson review", {
      prompt: "Which habit is most likely to prevent a beginner bug?",
      options: [
        { value: "small", label: "Run the program after one small change and read the first error line.", feedback: "Correct. Small changes and one error at a time make cause and effect visible." },
        { value: "all-at-once", label: "Write the whole program, then fix every error at once.", feedback: "Fixing many errors together makes it hard to know which change helped or broke something." },
        { value: "ignore-line", label: "Ignore the line number in the error message.", feedback: "The line number is one of the most useful clues Python gives you." },
        { value: "looks-neat", label: "Assume the code is correct because it looks neat.", feedback: "Formatting is not correctness. Run it and compare the output." }
      ],
      correct: "small",
      explanation: "Incremental changes plus reading the first error is the fastest reliable debugging loop."
    })
  ],
  commonMistakes: [
    { mistake: "Trying to fix several errors at once.", fix: "Fix the first reported error, rerun, then read the next message." },
    { mistake: "Forgetting quotes around text.", fix: "Strings need matching quotes; numbers do not." },
    { mistake: "Treating indentation as cosmetic.", fix: "Indentation decides which lines belong to a block." },
    { mistake: "Printing a quoted variable name.", fix: "print(name) shows the value; print(\"name\") shows the word." }
  ],
  summary: [
    "Module 1 programs combine precise steps, print(), comments, variables and indentation.",
    "Predict output before running, then compare expected and actual line by line.",
    "Read the first error line and the reported line number before changing code.",
    "Fix one thing at a time and rerun after each change.",
    "A program that runs is not automatically correct; check it against the required output."
  ]
};

export const PYTHON_MODULE_ONE_LESSONS = [
  lessonOne,
  lessonTwo,
  lessonThree,
  lessonFour,
  lessonFive,
  lessonSix,
  lessonSeven
].map(applySupport);
