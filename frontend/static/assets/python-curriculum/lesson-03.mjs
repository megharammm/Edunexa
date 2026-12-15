import { choice, read, summary, text } from "./helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Real-World Applications of Python",
  minutes: 24,
  objectives: [
    "Match real tasks to common Python application areas.",
    "Explain why Python is useful for web backends, data work, automation, AI, science, and education.",
    "Distinguish the part Python plays from the parts played by libraries, browsers, and other services.",
    "Choose a realistic Python use case for a student project."
  ],
  steps: [
    read("hook", "Python is probably already around you", `
A music app recommends a song. A college office produces an attendance report. A research team analyses thousands of readings. A small business renames hundreds of invoice files. A website remembers your login. These are different problems, but Python may be involved behind the scenes in any of them.

The important word is **behind the scenes**. Python is rarely the button you tap or the animation you see. It is often the worker that receives a request, processes data, talks to a database, or produces a file. Understanding where Python fits helps you choose it for the right reasons instead of treating it as a magic answer for every project.
`),
    read("overview", "Six application areas worth knowing", `
**Web development.** Frameworks such as Django and Flask let Python receive requests from a browser, apply rules, read or write database records, and send a response. If you submit a college form and the server stores it, a backend language may be doing that work. Python is common on the server side, not inside the browser's visual layer.

**Data analysis.** Libraries such as pandas and NumPy help clean, transform, summarise, and visualise data. A college might analyse attendance, a shop might study sales, and a sports team might measure player performance. The value comes from asking a clear question and checking the data, not from the library alone.

**Artificial intelligence and machine learning.** Python is widely used to prepare data, train models, evaluate results, and connect models to applications. A model can classify an image or predict a value after learning patterns from examples. Python is the tool used to build and run the workflow; it does not make the result automatically correct or fair.

**Automation.** A short script can rename files, combine spreadsheets, generate reports, download public data, or check a folder for new files. Automation is a good fit when a digital task is repetitive and follows clear rules.

**Scientific computing and education.** Researchers use Python for simulations, calculations, and data processing. Teachers and students use it because the syntax is readable and the same language can grow from a first print statement to a real analysis.

**Scripting and glue code.** Python is often used to connect other tools: read a file, call a service, transform the result, and save it. This "glue" role is less glamorous than AI, but it is extremely common in real workplaces.
`),
    read("fit", "Where Python fits, and where it does not", `
A web application usually has several layers. The **frontend** runs in the browser and handles layout, buttons, and immediate interaction. The **backend** runs on a server and handles accounts, permissions, data storage, and business rules. Python is commonly a backend language. It does not replace HTML, CSS, or JavaScript in the browser.

A data project usually involves a **source** (a file, database, or API), a **pipeline** (cleaning and transformation), an **analysis** (statistics or a model), and a **presentation** (a chart, report, or dashboard). Python can handle several of these stages, but the quality of the answer still depends on the data and the question.

An AI project is not "write Python, get intelligence". It usually involves collecting examples, cleaning them, choosing a model, training or using the model, measuring performance, and monitoring the result. Python is the workshop; the data and the evaluation are the raw materials and the quality check.

Python is not the best choice for every task. A browser interface needs JavaScript or WebAssembly. A tiny embedded device may need C or C++. A performance-critical game engine may use C++ with a scripting layer. A mobile app may use Kotlin or Swift. Choosing Python should be a reasoned decision, not a habit.
`),
    read("examples", "Three examples with expected results", `
These examples are illustrations, not full programs. They show the shape of the work.

**Example 1: A study reminder.** A script reads a list of assignment deadlines and prints the ones due this week.

\`\`\`example-output
Due this week:
- Maths assignment: Friday
- Python practice: Saturday
\`\`\`

The Python part is the comparison and formatting. The dates could come from a file or a database.

**Example 2: A file cleanup.** A script renames every photo in a folder from \`IMG_1042.jpg\` to \`trip-2026-1042.jpg\`. The rule is predictable, so automation removes hours of repetitive clicking.

**Example 3: A simple web backend.** A student submits a form. The backend checks that the fields are present, stores the record, and sends back a success message. Python may handle the checking and storage; the browser still needs HTML, CSS, and JavaScript to display the form.

Notice the pattern: Python is valuable when there is a **repeatable process**, **data to handle**, or **rules to apply**. The application area changes, but the need for clear inputs, processing, and outputs stays the same.
`),
    choice("check-area", "Knowledge check: match the task", {
      prompt: "A library wants to rename 4,000 scanned book files using one consistent naming rule. Which Python application area fits best?",
      options: [
        { value: "automation", label: "Automation, because a script can apply the naming rule to every file", feedback: "Correct. The task is repetitive and follows a clear rule, which is ideal for a short script." },
        { value: "ai", label: "Artificial intelligence, because the script must learn naming patterns", feedback: "AI could classify books, but this task applies a fixed rule. No learning from examples is needed." },
        { value: "frontend", label: "Frontend development, because file names are shown on screens", feedback: "Showing names is a display task. Renaming thousands of files on disk is scripting work, not interface work." },
        { value: "science", label: "Scientific computing, because scanned books are research material", feedback: "The topic of the files does not decide the area. A repeated file operation with a clear rule is automation." }
      ],
      correct: "automation",
      explanation: "Automation fits when a digital task is repetitive, rule-based, and too large to be worth doing by hand."
    }),
    choice("predict", "Predict the best fit: analysing marks", {
      prompt: "A college has a spreadsheet of daily attendance marks and wants the average attendance for each subject, with subjects below 75% highlighted. Which description fits this task best?",
      options: [
        { value: "data", label: "Data analysis: clean the records, calculate averages, and highlight weak subjects", feedback: "Correct. The task starts from existing data and ends with a summary that answers a specific question." },
        { value: "rename", label: "Automation only: rename the spreadsheet file so it is easier to find", feedback: "Renaming the file does not calculate averages or highlight weak subjects. The work here is analysis of the contents." },
        { value: "frontend", label: "Frontend development: build buttons so teachers can click each subject", feedback: "Buttons might display a result later, but the core task is calculating and summarising the marks. That is data work." },
        { value: "vision", label: "Image recognition: train a model to read the spreadsheet from a photo", feedback: "The data already exists in a spreadsheet. There is no image to recognise, and no model needs to be trained." }
      ],
      correct: "data",
      explanation: "When the input is data and the output is a summary or decision, the application area is data analysis, whatever tool displays the result."
    }),
    text("guided-scenario", "Guided scenario: the attendance report", {
      prompt: "A college office receives one attendance spreadsheet every week and needs a short report naming the subjects below 75% attendance. In two or three sentences, describe the input, the processing, and the output, and explain why this task suits Python automation.",
      placeholder: "Input: ... Processing: ... Output: ...",
      minLength: 70,
      validateAnswer(value) {
        const hasInput = /\b(?:spreadsheet|data|records?|attendance|marks|file|register)\b/i.test(value);
        const hasProcess = /\b(?:calculate|compute|average|percentage|compare|filter|clean|sort|total|percent)\b/i.test(value);
        const hasOutput = /\b(?:report|list|show|display|print|warning|output|highlight|names?)\b/i.test(value);
        const hasReason = /\b(?:every week|weekly|repeat|regular|routine|automat\w*|by hand|manually|time-consuming|time consuming)\b/i.test(value);
        if (!hasInput || !hasProcess || !hasOutput) {
          return { passed: false, feedback: "Name all three parts explicitly: what data comes in, what Python does with it, and what result comes out." };
        }
        if (!hasReason) {
          return { passed: false, feedback: "Add why this suits automation: the same check happens again and again, on a regular schedule, instead of being repeated by hand." };
        }
        if (value.length < 70) {
          return { passed: false, feedback: "Add a little more detail so each part of the scenario is clear." };
        }
        return true;
      },
      explanation: "A scenario answer is strong when it names the input data, the processing steps, the visible output, and the reason a script fits the task.",
      wrongFeedback: "Describe the information the program receives, the operation it performs, the result it produces, and why repetition makes Python a good fit.",
      hints: [
        "Start with what arrives every week: the spreadsheet of attendance records.",
        "Say what Python computes from those records, such as each subject's percentage.",
        "Finish with the report and one sentence on why repeating this by hand is wasteful."
      ],
      solution: {
        answer: "The input is the weekly attendance spreadsheet. Python reads the records, calculates each subject's percentage, and filters the subjects below 75%. The output is a short report listing those subjects. This suits automation because the same check repeats every week instead of being done by hand.",
        explanation: "The input is the spreadsheet data, the processing is percentage calculation and filtering, the output is the report, and the weekly repetition is why a script fits."
      }
    }),
    choice("debug-claim", "Debug the claim", {
      prompt: "A student says: 'I will use Python to build the buttons and animations inside the browser.' What is the most useful correction?",
      options: [
        { value: "frontend", label: "Browser interaction is built with browser technology; Python usually serves the backend", feedback: "Correct. The correction separates the browser layer, which handles clicks and animation, from the server layer." },
        { value: "impossible", label: "Python cannot be used anywhere on the web, so the whole plan is impossible", feedback: "That goes too far. Python is widely used for web backends and APIs; only the browser-layer claim is wrong." },
        { value: "rename", label: "Python can build buttons if the page files are renamed by a script first", feedback: "Renaming files does not create browser interaction. Buttons and animation are handled by client-side technology." },
        { value: "ai", label: "Python only belongs to AI projects, which is why the claim fails", feedback: "Python is general-purpose and common on the web. The issue is the specific browser layer, not the field of AI." }
      ],
      correct: "frontend",
      explanation: "Python can generate pages and serve APIs, but the browser's interactive layer is normally handled by JavaScript or a browser framework."
    }),
    text("independent-idea", "Independent practice: choose a real problem", {
      prompt: "Name one problem from your own college, home, or hobby that Python could help with. In two or three sentences, explain the input, the processing, and the output.",
      placeholder: "A problem I could solve with Python is ...",
      minLength: 50,
      validateAnswer(value) {
        const hasInput = /\b(?:input|read|receive|collect|enter|file|form|data|list|number|name|records?|spreadsheet)\b/.test(value);
        const hasProcess = /\b(?:sort|calculate|check|compare|clean|analyse|analyze|summar|filter|rename|generate|count|average|total)\b/.test(value);
        const hasOutput = /\b(?:output|show|display|report|print|save|file|chart|message|result|list|warning)\b/.test(value);
        if (!hasInput || !hasProcess || !hasOutput) {
          return { passed: false, feedback: "Make the input, processing, and output explicit. What goes in, what does Python do with it, and what comes out?" };
        }
        if (value.length < 50) {
          return { passed: false, feedback: "Add a little more detail so the problem and the result are clear." };
        }
        return true;
      },
      explanation: "A useful project idea has a clear source of information, a repeatable operation, and a result someone can use.",
      wrongFeedback: "Describe the information the program receives, the operation it performs, and the result it produces.",
      hints: [
        "Start with a task you or someone you know repeats.",
        "Name the information involved: marks, attendance, files, expenses, or notes.",
        "Finish by saying what the program should show or save."
      ],
      solution: {
        answer: "In my college, I collect attendance data from each subject, calculate each student's percentage, and print a warning list for students below 75%.",
        explanation: "The input is the attendance data, the processing is the percentage calculation and filtering, and the output is the warning list."
      }
    }),    summary("recap", "Common mistakes and lesson summary", "Review the common mistakes before the final check. The biggest misconception is that Python is only for one field, usually AI."),
    choice("review", "Lesson review", {
      prompt: "Which pairing is most accurate?",
      options: [
        { value: "web-backend", label: "Python for a web backend; JavaScript for browser interaction", feedback: "Correct. This separates server-side work from client-side work." },
        { value: "python-browser", label: "Python for every browser animation; no other language needed", feedback: "Browser animation is normally client-side work handled by browser technologies." },
        { value: "ai-only", label: "Python only for AI; data analysis uses a different language", feedback: "Python is widely used for data analysis as well as AI." },
        { value: "games", label: "Python for every browser animation; no server work is needed", feedback: "Animations run in the browser, but accounts and stored data still need server-side work. Python commonly handles that layer." }
      ],
      correct: "web-backend",
      explanation: "Different layers use different tools. Python is often the backend and data language; the browser still needs client-side technology."
    })
  ],
  commonMistakes: [
    { mistake: "Assuming Python is only for AI.", fix: "Python is general-purpose: web backends, data, automation, science, education, and more." },
    { mistake: "Confusing a library with the language.", fix: "pandas, NumPy, Django, and Flask are tools written in or for Python; they are not Python itself." },
    { mistake: "Thinking Python replaces HTML, CSS, and JavaScript.", fix: "Python can serve a page, but the browser still renders and interacts with it using browser technologies." },
    { mistake: "Choosing Python because it is popular rather than because it fits.", fix: "State the task, performance needs, platform, and libraries before choosing a language." },
    { mistake: "Expecting an AI model to be correct because it is written in Python.", fix: "Model quality depends on data, design, evaluation, and monitoring as well as code." }
  ],
  summary: [
    "Python is used in web backends, data analysis, AI/ML, automation, scientific computing, education, and scripting.",
    "Python is often behind the scenes rather than the visible browser interface.",
    "A data or AI project involves data, processing, evaluation, and presentation, not just code.",
    "Automation fits repetitive digital tasks with clear rules.",
    "The application area should guide the tool choice, not the other way around."
  ]
};