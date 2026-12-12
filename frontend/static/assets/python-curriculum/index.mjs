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
  objective: "Build a short Python program that introduces a learner in a clear, readable terminal layout using only the Module 1 concepts: print(), strings, comments, syntax, and indentation.",
  scenario: "A college club wants a simple introduction card for each new learner. Your program will display a heading, profile details, a learning goal, a short list of languages the learner wants to study, and an encouraging closing line. Use sample details if you do not want to share personal information.",
  requirements: [
    "Save the program as personal_introduction.py.",
    "Display a heading containing MY INTRODUCTION.",
    "Display non-empty Name:, Course:, and College: lines.",
    "Display a non-empty My Goal: line.",
    "Include at least two meaningful comments on separate lines.",
    "Display a Favourite subject: line.",
    "Display Languages I want to learn: and at least three languages separated by commas using print(..., sep=\", \").",
    "End with an encouraging message.",
    "Use at least two readable separator lines made from = or - characters."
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
  rubric: [
    { area: "Program runs without Python errors", points: 20 },
    { area: "Every required line is present and non-empty", points: 25 },
    { area: "print() is used correctly, including sep for the language list", points: 15 },
    { area: "Comments are meaningful and explain the code", points: 15 },
    { area: "Layout is readable: separators, order, spelling, punctuation", points: 15 },
    { area: "Personalisation and independent problem-solving", points: 10 }
  ],
  noSolutionNote: "No complete solution is provided. The guided steps give requirements, hints, and validation; the learner must construct the program."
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
- [ ] Project rubric reviewed
- [ ] Final code tested successfully

## Completion standard

You are ready for Module 2 when you can explain the core ideas in your own words, run a Python file independently, display information with print(), document your code with useful comments, and recognise common syntax and indentation errors.`;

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
  if (lesson.sortOrder === 1) {
    lines.push("## Module outcomes");
    lines.push("");
    for (const outcome of MODULE_OUTCOMES) lines.push(`- ${outcome}`);
    lines.push("");
    lines.push("------------------------------------------------------------------------");
    lines.push("");
  }

  lines.push(`# Lesson ${lesson.sortOrder} -- ${lesson.title}`);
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
    lines.push("## Assessment rubric -- 100 points");
    lines.push("");
    lines.push("| Assessment area | Points |");
    lines.push("| --- | --- |");
    for (const row of FINAL_PROJECT_BRIEF.rubric) {
      lines.push(`| ${row.area} | ${row.points} |`);
    }
    lines.push("| **Total** | **100** |");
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

  return lines.join("\n");
}