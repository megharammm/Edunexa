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
import { lesson as module2Lesson01 } from "./module2-lesson-01.mjs";
import { lesson as module2Lesson02 } from "./module2-lesson-02.mjs";
import { lesson as module2Lesson03 } from "./module2-lesson-03.mjs";
import { lesson as module2Lesson04 } from "./module2-lesson-04.mjs";
import { lesson as module2Lesson05 } from "./module2-lesson-05.mjs";
import { lesson as module3Lesson01 } from "./module3-lesson-01.mjs";
import { lesson as module3Lesson02 } from "./module3-lesson-02.mjs";
import { lesson as module3Lesson03 } from "./module3-lesson-03.mjs";
import { lesson as module3Lesson04 } from "./module3-lesson-04.mjs";
import { lesson as module3Lesson05 } from "./module3-lesson-05.mjs";
import { lesson as module3Lesson06 } from "./module3-lesson-06.mjs";
import { lesson as module3Lesson07 } from "./module3-lesson-07.mjs";
import { lesson as module3Lesson08 } from "./module3-lesson-08.mjs";
export const PYTHON_MODULE_ONE_COURSE_SLUG = "python-programming-basic";
export const PYTHON_MODULE_ONE_SORT_ORDER = 1;

export const PYTHON_MODULE_ONE_LESSONS = [
  lesson01,
  lesson02,
  lesson03,
  lesson04,
  lesson05,
  lesson06,
  lesson07,
  lesson08,
  lesson09,
  lesson10
];

export const PYTHON_MODULE_TWO_SORT_ORDER = 2;
export const PYTHON_MODULE_THREE_SORT_ORDER = 3;

export const PYTHON_MODULE_TWO_LESSONS = [
  module2Lesson01,
  module2Lesson02,
  module2Lesson03,
  module2Lesson04,
  module2Lesson05
];

export const PYTHON_MODULE_THREE_LESSONS = [
  module3Lesson01,
  module3Lesson02,
  module3Lesson03,
  module3Lesson04,
  module3Lesson05,
  module3Lesson06,
  module3Lesson07,
  module3Lesson08
];

export const PYTHON_BEGINNER_LESSONS = [
  ...PYTHON_MODULE_ONE_LESSONS,
  ...PYTHON_MODULE_TWO_LESSONS,
  ...PYTHON_MODULE_THREE_LESSONS
];

export const PYTHON_BEGINNER_COURSE_SLUG = PYTHON_MODULE_ONE_COURSE_SLUG;
export const MODULE_OUTCOMES = [
  "Explain what programming is, how algorithms relate to programs, and why precise instructions matter.",
  "Describe Python, its interpreter, its source files, and the kinds of work it is used for.",
  "Compare programming languages at a beginner level and choose a language based on the task rather than hype.",
  "Install Python and verify the installation from a terminal.",
  "Set up VS Code, select the Python interpreter, and run a Python file from an integrated terminal.",
  "Write, save, and run a first Python program using print() and comments.",
  "Use print() with multiple values, sep, and end, and predict the output of a short program.",
  "Explain Python syntax, case sensitivity, and indentation, and fix common beginner errors."
];

export const FINAL_PROJECT_BRIEF = {
  title: "Personal Introduction Generator",
  objective: "Build a short Python program that introduces a learner in a clear, readable terminal layout. Use only the Module 1 ideas: print(), strings, comments, and indentation.",
  scenario: "A college club wants a simple introduction card for each new learner. Your program will display a heading, profile details, a learning goal, a short language list, and an encouraging closing line. Use sample details if you do not want to share personal information.",
  sampleOutput: [
    "====================",
    "MY INTRODUCTION",
    "--------------------",
    "Name: Asha",
    "Course: Python Beginner",
    "College: Green Valley College",
    "My Goal: Build a small study planner",
    "Favourite subject: Mathematics",
    "Languages I want to learn:",
    "Python, JavaScript, SQL",
    "You can build your first program too!"
  ].join("\n"),
  requirements: [
    "Write your program in the workspace file named personal_introduction.py.",
    "Display a heading containing MY INTRODUCTION.",
    "Display one line each for Name:, Course:, and College:, with a value after each colon.",
    "Display a My Goal: line with a value.",
    "Include at least two comments on separate lines. Each comment starts with # and has text after it.",
    "Display a Favourite subject: line with a value.",
    "Display Languages I want to learn: on its own line, then print at least three languages on the next line using print(..., sep=\", \").",
    "End with an encouraging message on the last line. End the message with ! or .",
    "Put one separator line directly above the MY INTRODUCTION line and one directly below it. A separator is at least 8 characters made only from = or -."
  ],
  milestones: [
    "Give your program a title.",
    "Introduce yourself with Name, Course, and College.",
    "Set a programming goal.",
    "Comment on your code.",
    "Add your personal touch with a subject and a language list.",
    "Write a motivating close.",
    "Polish, test, and re-check every requirement."
  ],
  selfReview: [
    "My program runs without Python errors.",
    "My heading, profile lines, goal, subject, language label, and closing message are present and not empty.",
    "I used print() correctly, including sep=\", \" for the language list.",
    "My two comments explain what the code does; they are not just single words.",
    "My separators are at least 8 = or - characters and sit directly above and below the heading.",
    "My output is in a readable order and I checked my spelling.",
    "I used my own sample details or values I am comfortable sharing."
  ],
  noSolutionNote: "This project is not automatically graded. Use the self-review checklist yourself. The sample output shows the expected shape of the finished program; it is not code to copy. No complete solution is provided."
};

export const MODULE_REVISION = `## Key concepts

1. Programming is the process of writing precise instructions that a computer can execute.
2. An algorithm is an ordered plan; a program expresses that plan in a programming language.
3. Python is a high-level, general-purpose, interpreted language with readable syntax and a large library ecosystem.
4. Python is used in web development, data analysis, AI and machine learning, automation, scientific computing, and education.
5. Languages make different trade-offs. Choose based on the task, performance, libraries, platform, team, and maintainability.
6. Python source files normally use the .py extension and are run by the Python interpreter.
7. VS Code is an editor; the interpreter executes the program. The integrated terminal is where you run the file.
8. print() displays values. It accepts multiple values and the optional sep and end arguments.
9. A comment begins with # and is ignored by Python. Good comments explain purpose, not obvious code.
10. Python is case-sensitive and uses indentation to define blocks. Four spaces is the standard indentation level.

## Module completion checklist

- [ ] Lesson 1 -- What is Programming?
- [ ] Lesson 2 -- Introduction to Python
- [ ] Lesson 3 -- Real-World Applications of Python
- [ ] Lesson 4 -- Understanding Programming Languages
- [ ] Lesson 5 -- Installing Python
- [ ] Lesson 6 -- Setting Up VS Code
- [ ] Lesson 7 -- Writing Your First Python Program
- [ ] Lesson 8 -- Understanding print()
- [ ] Lesson 9 -- Comments in Python
- [ ] Lesson 10 -- Python Syntax and Indentation
- [ ] Personal Introduction Generator completed
- [ ] Project self-review checklist completed
- [ ] Final code tested successfully

## Completion standard

You are ready for Module 2 when you can explain the core ideas in your own words, run a Python file independently, display information with print(), document your code with useful comments, and recognise common syntax and indentation errors.`;

export const MODULE_TWO_OUTCOMES = [
  "Compare values with ==, !=, <, <=, > and >= and combine tests with and, or and not.",
  "Write if, elif and else chains in threshold order and test the exact boundary values.",
  "Repeat known counts with for loops over range(), including downwards steps.",
  "Build totals with accumulator variables updated by += inside loops.",
  "Use while loops with guaranteed progress, and break and continue deliberately.",
  "Choose between for and while based on whether the repetition count is known in advance."
];

export const MODULE_THREE_OUTCOMES = [
  "Define functions with def and parameters, and call them with arguments.",
  "Return values to callers and distinguish returning from printing inside a function.",
  "Use default parameter values, keyword arguments and an understanding of local scope.",
  "Store ordered data in lists and access, slice and update items by index.",
  "Store keyed records in dictionaries and read them with indexing and get().",
  "Iterate collections to accumulate totals, averages and occurrence counts."
];

export const MODULE_TWO_PROJECT_BRIEF = {
  title: "Study Session Tracker",
  objective: "Build a small Python program that tracks a study session: it reports sessions completed and the best score, announces the result, lists each session, counts down, and totals the even numbers from 1 to 10. Use only Module 2 ideas: comparisons, if/elif/else, for and while loops, break-free accumulation and continue.",
  scenario: "A study club wants a one-page session summary printed at the end of every meeting. Your program shows a heading, the sessions completed, the best score and its result band, one line per session, a 3-2-1 countdown, the even-number total, and an encouraging closing line. Use the sample details below unless you prefer your own values with the same labels.",
  sampleOutput: [
    "STUDY SESSION TRACKER",
    "Sessions completed: 4",
    "Best score: 82",
    "Result: Pass",
    "Session 1 complete",
    "Session 2 complete",
    "Session 3 complete",
    "Session 4 complete",
    "Countdown: 3",
    "Countdown: 2",
    "Countdown: 1",
    "Even total: 30",
    "Keep going!"
  ].join("\n"),
  requirements: [
    "Write your program in the workspace file named study_session_tracker.py.",
    "Display the heading STUDY SESSION TRACKER exactly as shown.",
    "Display Sessions completed: 4 and Best score: 82 with values after each colon.",
    "Decide the Result: line with an if/elif/else chain: Excellent at 90 or above, Pass at 60 or above, otherwise Retry. A best score of 82 shows Result: Pass.",
    "Print Session 1 complete, Session 2 complete, Session 3 complete and Session 4 complete using a for loop over range().",
    "Print Countdown: 3, Countdown: 2 and Countdown: 1 using a while loop that decreases its variable each pass.",
    "Print Even total: 30 by looping from 1 to 10, skipping odd numbers with continue, and accumulating the evens.",
    "End with one encouraging line such as Keep going! as the last line of output.",
    "Do not add extra output lines beyond the sample shape; the checker compares the required lines in order."
  ],
  milestones: [
    "Give the tracker its heading and session facts.",
    "Add the best score decision with if, elif and else.",
    "Report each session with a for loop over range().",
    "Count down from 3 with a while loop.",
    "Total the even numbers, skipping odds with continue.",
    "Polish: surround the heading with separators and recheck the whole program."
  ],
  selfReview: [
    "My program runs without Python errors and finishes every loop.",
    "The heading, Sessions completed, Best score and Result lines are present with values.",
    "The Result branch uses if/elif/else in threshold order (90 before 60).",
    "The four session lines come from one for loop, not four copied print() calls.",
    "The countdown decreases its variable inside the while block, so the loop ends at 0.",
    "The even total skips odd numbers with continue and accumulates only evens.",
    "My output lines appear in the sample order and my closing line ends with ! or ."
  ],
  noSolutionNote: "This project is checked automatically step by step, and every step rechecks the earlier requirements. Hints guide you one step at a time; no complete solution is provided. The sample output shows the expected shape of the finished program; it is not code to copy."
};

export const BEGINNER_FINAL_PROJECT_BRIEF = {
  title: "Study Progress Tracker",
  objective: "Build the comprehensive Python Beginner final program: a study progress report that greets a learner through a function, stores the learner record in a dictionary, keeps subject scores in a list, grades and totals them through helper functions, and finishes with a one-line summary. Use only Beginner ideas from Modules 1 to 3: print and comments, comparisons and branches, for and while loops, functions with return values, lists and dictionaries.",
  scenario: "A college club tracks each learner's subject scores in a simple terminal report. Your program prints a headed report: a personal greeting, the course from the learner record, the score list and attempt count, the latest grade, the total and average, how many subjects passed, a summary sentence, and an encouraging close. Use the sample learner (Asha, Python Beginner) and scores below unless you change every value consistently.",
  sampleOutput: [
    "====================",
    "STUDY PROGRESS TRACKER",
    "--------------------",
    "Welcome, Asha!",
    "Course: Python Beginner",
    "Scores: [70, 82, 65, 90]",
    "Attempts: 4",
    "Latest grade: Excellent",
    "Total: 307",
    "Average: 76.75",
    "Passed subjects: 4",
    "Passed 4 of 4 subjects",
    "Keep practising - you are improving!"
  ].join("\n"),
  requirements: [
    "Write your program in the workspace file named study_progress_tracker.py.",
    "Define a greeting function that returns Welcome, NAME! for a learner name, and print its result for Asha.",
    "Store the learner in a dictionary with name, course and goal keys, and print the Course: line by reading the dictionary.",
    "Keep the scores [70, 82, 65, 90] in a list; print the Scores: line and Attempts: 4 using len().",
    "Define a grade function returning Excellent at 90 or above, Pass at 60 or above and Retry below, and print Latest grade: for the last score.",
    "Define a total function that loops over a list and returns its sum; print Total: 307 and Average: 76.75 using round(..., 2).",
    "Define a passed-count function that counts scores of at least 60; print Passed subjects: 4.",
    "Define a summary function returning Passed X of Y subjects and print it before the closing line.",
    "Surround the STUDY PROGRESS TRACKER heading with separator lines of at least 8 = or - characters, directly above and below it, and end with an encouraging line ending in ! or ."
  ],
  milestones: [
    "Give the tracker a greeting function and heading.",
    "Store the learner record in a dictionary.",
    "Keep the scores in a list and report them.",
    "Grade the latest score with a function.",
    "Total and average the scores with a function.",
    "Count the passed subjects with a function.",
    "Summarise, separate and polish the report."
  ],
  selfReview: [
    "My program runs without Python errors and every function returns a value to its caller.",
    "The greeting, course, scores, attempts, latest grade, total, average and passed lines match the sample labels.",
    "The grade, total and passed-count helpers each contain a real loop or branch, not hard-coded answers.",
    "The learner record is a dictionary and the scores are a list; I read values back out of both.",
    "Separators sit directly above and below the heading, and my closing line ends with ! or .",
    "I changed at least one sample value mentally and checked my program would still behave sensibly."
  ],
  noSolutionNote: "This comprehensive final project is checked automatically step by step, and every step rechecks the earlier requirements. Use the hints one at a time. The sample output shows the expected shape of the finished program; it is not code to copy, and no complete solution is provided."
};

export const MODULE_TWO_REVISION = `## Key concepts

1. Comparisons (==, !=, <, <=, >, >=) produce True or False; >= and <= include the boundary value.
2. and needs both sides True, or needs one True side, and not flips a value.
3. if/elif/else chains run exactly one branch, tested from the most specific threshold down.
4. A for loop over range() repeats a known number of times; the range stop value is excluded.
5. Accumulators are created before the loop, updated with += inside it, and printed after it.
6. A while loop rechecks its condition every pass and must update the tested value inside the block.
7. break exits a loop at once; continue skips to the next pass (update first in while loops).

## Module completion checklist

- [ ] Lesson 1 -- Conditions and Truth Values
- [ ] Lesson 2 -- Decisions with if, elif and else
- [ ] Lesson 3 -- Loops and Repeated Work
- [ ] Lesson 4 -- While Loops, break and continue
- [ ] Lesson 5 -- Module 2 Assessment and Project
- [ ] Study Session Tracker project completed
- [ ] Final project code tested successfully

## Completion standard

You are ready for Module 3 when you can predict branch and loop output before running it, choose for versus while correctly, guarantee that every loop makes progress, and debug range bounds and loop updates from wrong output.`;

export const BEGINNER_REVISION = `## Key concepts

1. Functions are defined with def, parameters and an indented body, and run only when called.
2. return sends a usable value back to the caller; printing inside a function gives the caller None.
3. Default parameter values serve omitted arguments; keyword arguments label values by name.
4. Names created inside a function are local to the call and never rewrite the caller's variables.
5. Lists keep order and are addressed by index (0 first, -1 last); len() counts items and slices copy ranges.
6. Dictionaries map keys to values; [] raises KeyError for missing keys while get(key, default) is safe.
7. Iterating a list folds items into accumulators; iterating a dictionary visits keys, and items() yields pairs.
8. counts[k] = counts.get(k, 0) + 1 is the standard occurrence-counting pattern.

## Beginner completion checklist

- [ ] Module 1 -- Introduction to Python and Programming (10 lessons and Personal Introduction Generator)
- [ ] Module 2 -- Conditions and Loops (5 lessons and Study Session Tracker)
- [ ] Module 3 -- Functions and Collections (8 lessons and Study Progress Tracker)
- [ ] All three module assessments completed
- [ ] Comprehensive final project code tested successfully

## Completion standard

You have completed Python Beginner when you can write a program that separates decisions (functions), stored data (lists and dictionaries) and display (caller print statements), predict its output before running it, and debug boundary, indexing and return-placement errors from evidence. The Intermediate course builds on this foundation with modules, exceptions, files and classes.`;

export function getPythonGuidedLessonInModule(moduleSortOrder, sortOrder) {
  const lessons = moduleSortOrder === 2
    ? PYTHON_MODULE_TWO_LESSONS
    : moduleSortOrder === 3
      ? PYTHON_MODULE_THREE_LESSONS
      : PYTHON_MODULE_ONE_LESSONS;
  return lessons.find((lesson) => lesson.sortOrder === sortOrder) || null;
}

function appendProjectMarkdown(lines, brief, heading, revisionHeading, revision) {
  lines.push("------------------------------------------------------------------------");
  lines.push("");
  lines.push(heading);
  lines.push("");
  lines.push("## Objective");
  lines.push("");
  lines.push(brief.objective);
  lines.push("");
  lines.push("## Scenario");
  lines.push("");
  lines.push(brief.scenario);
  lines.push("");
  lines.push("## Requirements");
  lines.push("");
  brief.requirements.forEach((requirement, index) => {
    lines.push(`${index + 1}. ${requirement}`);
  });
  lines.push("");
  lines.push("## Guided milestones");
  lines.push("");
  brief.milestones.forEach((milestone, index) => {
    lines.push(`${index + 1}. ${milestone}`);
  });
  lines.push("");
  lines.push("## Sample output");
  lines.push("");
  lines.push("This shows the expected shape of the finished program. It is an example, not code to copy.");
  lines.push("");
  lines.push("```text");
  lines.push(brief.sampleOutput);
  lines.push("```");
  lines.push("");
  lines.push("## Self-review checklist -- not automatically graded");
  lines.push("");
  lines.push("Use this checklist to review your own work. No points are calculated.");
  lines.push("");
  brief.selfReview.forEach((item) => {
    lines.push("- [ ] " + item);
  });
  lines.push("");
  lines.push("## Important");
  lines.push("");
  lines.push(brief.noSolutionNote);
  lines.push("");
  lines.push("------------------------------------------------------------------------");
  lines.push("");
  lines.push(revisionHeading);
  lines.push("");
  lines.push(revision);
  lines.push("");
}
export function getPythonGuidedLesson(sortOrder) {
  return PYTHON_MODULE_ONE_LESSONS.find((lesson) => lesson.sortOrder === sortOrder) || null;
}

function stepHeading(step, index) {
  return `### Step ${index + 1}: ${step.title}`;
}

function activityMarkdown(step) {
  const lines = [];
  if (step.kind === "read") {
    if (step.body) lines.push(step.body.trim());
    if (step.aside?.body) {
      lines.push(`> ${step.aside.title || "Remember"}: ${step.aside.body}`);
    }
    return lines.filter(Boolean).join("\n\n");
  }

  if (step.body) lines.push(step.body.trim());
  if (step.prompt) lines.push(`**Task:** ${step.prompt}`);

  if (step.kind === "choice") {
    lines.push("Choose one answer:");
    for (const option of step.options) {
      lines.push(`- ${option.label}`);
    }
    lines.push(`**Correct answer:** ${step.options.find((option) => option.value === step.correct)?.label || step.correct}`);
    lines.push(`**Why:** ${step.explanation}`);
  } else if (step.kind === "text") {
    if (step.placeholder) lines.push(`Write your answer in the box (${step.placeholder}).`);
    lines.push(`**Expected answer:** ${step.answerSummary || step.accepted?.[0] || "See the explanation."}`);
    lines.push(`**Why:** ${step.explanation}`);
  } else if (step.kind === "code" || step.kind === "debug") {
    if (step.instructions?.length) {
      lines.push("**Your task:**");
      for (const instruction of step.instructions) lines.push(`- ${instruction}`);
    }
    if (step.starterCode) {
      lines.push("**Starter code:**\n\n```python\n" + step.starterCode.replace(/\n$/, "") + "\n```");
    }
    if (step.expectedOutput !== undefined) {
      lines.push("**Expected output:**\n\n```text\n" + String(step.expectedOutput).replace(/\n$/, "") + "\n```");
    }
    if (step.expectedBehaviour) lines.push(`**Expected behaviour:** ${step.expectedBehaviour}`);
    if (step.explanation) lines.push(`**Why this works:** ${step.explanation}`);
  }

  if (step.hints?.length) {
    lines.push("#### Hints");
    for (const hint of step.hints) lines.push(`- ${hint}`);
  }

  if (step.solution) {
    lines.push("#### Solution");
    if (step.solution.code) {
      lines.push("```python\n" + step.solution.code.replace(/\n$/, "") + "\n```");
    }
    if (step.solution.answer) lines.push(`**Answer:** ${step.solution.answer}`);
    if (step.solution.explanation) lines.push(step.solution.explanation);
  }

  return lines.filter(Boolean).join("\n\n");
}

export function lessonToMarkdown(lesson) {
  const lines = [];
  const moduleSort = lesson.moduleSortOrder ?? 1;
  if (lesson.sortOrder === 1) {
    const outcomes = moduleSort === 2 ? MODULE_TWO_OUTCOMES : moduleSort === 3 ? MODULE_THREE_OUTCOMES : MODULE_OUTCOMES;
    lines.push("## Module outcomes");
    lines.push("");
    for (const outcome of outcomes) lines.push(`- ${outcome}`);
    lines.push("");
    lines.push("------------------------------------------------------------------------");
    lines.push("");
  }

  lines.push(moduleSort === 1 ? `# Lesson ${lesson.sortOrder} -- ${lesson.title}` : `# Module ${moduleSort} Lesson ${lesson.sortOrder} -- ${lesson.title}`);
  lines.push("");
  lines.push("## Learning objectives");
  lines.push("");
  for (const objective of lesson.objectives) lines.push(`- ${objective}`);
  lines.push("");

  lesson.steps.forEach((step, index) => {
    lines.push(stepHeading(step, index));
    lines.push("");
    lines.push(activityMarkdown(step));
    lines.push("");
  });

  lines.push("## Common mistakes and how to fix them");
  lines.push("");
  for (const mistake of lesson.commonMistakes) {
    lines.push(`- **${mistake.mistake}** ${mistake.fix}`);
  }
  lines.push("");

  lines.push("## Lesson summary");
  lines.push("");
  for (const point of lesson.summary) lines.push(`- ${point}`);
  lines.push("");

  if (lesson.sortOrder === 10) {
    lines.push("------------------------------------------------------------------------");
    lines.push("");
    lines.push("# Final Project -- Personal Introduction Generator");
    lines.push("");
    lines.push("## Objective");
    lines.push("");
    lines.push(FINAL_PROJECT_BRIEF.objective);
    lines.push("");
    lines.push("## Scenario");
    lines.push("");
    lines.push(FINAL_PROJECT_BRIEF.scenario);
    lines.push("");
    lines.push("## Requirements");
    lines.push("");
    FINAL_PROJECT_BRIEF.requirements.forEach((requirement, index) => {
      lines.push(`${index + 1}. ${requirement}`);
    });
    lines.push("");
    lines.push("## Guided milestones");
    lines.push("");
    FINAL_PROJECT_BRIEF.milestones.forEach((milestone, index) => {
      lines.push(`${index + 1}. ${milestone}`);
    });
    lines.push("");
    lines.push("## Sample output");
    lines.push("");
    lines.push("This shows the expected shape of the finished program. It is an example, not code to copy.");
    lines.push("");
    lines.push("```text");
    lines.push(FINAL_PROJECT_BRIEF.sampleOutput);
    lines.push("```");
    lines.push("");
    lines.push("## Self-review checklist -- not automatically graded");
    lines.push("");
    lines.push("Use this checklist to review your own work. No points are calculated.");
    lines.push("");
    FINAL_PROJECT_BRIEF.selfReview.forEach((item) => {
      lines.push("- [ ] " + item);
    });
    lines.push("");
    lines.push("## Important");
    lines.push("");
    lines.push(FINAL_PROJECT_BRIEF.noSolutionNote);
    lines.push("");
    lines.push("------------------------------------------------------------------------");
    lines.push("");
    lines.push("# Module 1 -- Final Revision");
    lines.push("");
    lines.push(MODULE_REVISION);
    lines.push("");
  }

  if (moduleSort === 2 && lesson.sortOrder === 5) {
    appendProjectMarkdown(lines, MODULE_TWO_PROJECT_BRIEF, "# Module 2 Project -- Study Session Tracker", "# Module 2 -- Final Revision", MODULE_TWO_REVISION);
  } else if (moduleSort === 3 && lesson.sortOrder === 8) {
    appendProjectMarkdown(lines, BEGINNER_FINAL_PROJECT_BRIEF, "# Final Project -- Study Progress Tracker", "# Python Beginner -- Final Revision", BEGINNER_REVISION);
  }

  return lines.join("\n");
}