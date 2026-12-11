-- Python Beginner Module 1 content import.
-- Data-only; the transaction leaves the course and all ten lessons unpublished.
-- Data-only transaction; no schema, auth, RLS, enrollment, or progress-table changes.
-- Reuses the existing course/module and the two zero-progress lesson IDs.
BEGIN;

DO $preflight$
DECLARE
  v_course_published boolean;
  v_module_title text;
  v_lesson_count integer;
BEGIN
  SELECT c.is_published INTO v_course_published
  FROM public.courses c
  WHERE c.id = 'f7b751ab-1b73-4db8-bcf2-8fa16812de07'::uuid
    AND c.slug = 'python-programming-basic';
  IF NOT FOUND OR v_course_published IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Expected existing unpublished Python Beginner course';
  END IF;

  SELECT m.title INTO v_module_title
  FROM public.course_modules m
  WHERE m.id = '07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid
    AND m.course_id = 'f7b751ab-1b73-4db8-bcf2-8fa16812de07'::uuid
    AND m.sort_order = 1;
  IF NOT FOUND OR v_module_title NOT IN ('Python Syntax and Values', 'Introduction to Python and Programming') THEN
    RAISE EXCEPTION 'Unexpected Module 1 identity or title';
  END IF;

  SELECT count(*) INTO v_lesson_count
  FROM public.lessons l
  WHERE l.module_id = '07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid;
  IF v_lesson_count NOT IN (2, 10) THEN
    RAISE EXCEPTION 'Unexpected Module 1 lesson count: %', v_lesson_count;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.lessons l
    WHERE l.id = '94ac78c9-e099-40fd-8f96-b866863c5669'::uuid
      AND l.module_id = '07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid
      AND l.sort_order = 1
      AND l.title IN ('Run Python and Work with Names', 'Introduction to Programming')
      AND NOT l.is_published
  ) OR NOT EXISTS (
    SELECT 1 FROM public.lessons l
    WHERE l.id = 'cf10e8f3-19d7-47a2-9096-7113cb327831'::uuid
      AND l.module_id = '07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid
      AND l.sort_order = 2
      AND l.title IN ('Built-in Types and Conversions', 'Introduction to Python')
      AND NOT l.is_published
  ) THEN
    RAISE EXCEPTION 'Existing Module 1 lesson rows do not match the approved preflight';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.lesson_progress lp
    WHERE lp.lesson_id IN (
      '94ac78c9-e099-40fd-8f96-b866863c5669'::uuid,
      'cf10e8f3-19d7-47a2-9096-7113cb327831'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'Progress appeared after preflight; refusing to repurpose lesson IDs';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.lessons l
    WHERE l.module_id = '07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid
      AND l.sort_order BETWEEN 3 AND 10
      AND l.title NOT IN ('Real-World Applications of Python', 'Python vs Other Programming Languages', 'Installing Python', 'Setting Up VS Code for Python', 'Writing Your First Python Program', 'Understanding the `print()` Function', 'Comments in Python', 'Python Syntax and Indentation')
  ) THEN
    RAISE EXCEPTION 'Unexpected non-curriculum lesson occupies Module 1 orders 3-10';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.lessons l
    WHERE l.module_id = '07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid
      AND l.is_published
  ) THEN
    RAISE EXCEPTION 'Module 1 contains a published lesson; refusing to change publication state';
  END IF;
END;
$preflight$;

UPDATE public.course_modules
SET title = 'Introduction to Python and Programming',
    description = 'Explain programming and Python, identify common uses, install Python and VS Code, run .py files, use print(), write comments, and recognize basic syntax and indentation rules.'
WHERE id = '07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid
  AND course_id = 'f7b751ab-1b73-4db8-bcf2-8fa16812de07'::uuid;

UPDATE public.lessons
SET title = 'Introduction to Programming',
    content = $edunexa_lesson_01$
## Module outcomes

By the end of this module, students can explain programming and Python,
identify common Python applications, compare languages at a beginner
level, install Python, configure VS Code, create and run `.py` files,
use `print()`, write comments, and recognise basic syntax and
indentation rules.

------------------------------------------------------------------------

# Lesson 1 -- Introduction to Programming

### Objectives

Explain programming, programs, algorithms, and the basic problem-solving
process.

### Explanation

A computer performs tasks by following instructions. **Programming** is
the process of creating those instructions. A **program** is a set of
instructions that a computer can execute.

An **algorithm** is an ordered set of steps for solving a problem. For
example, an algorithm for calculating the total price of two items
is: 1. Read the first price. 2. Read the second price. 3. Add the
prices. 4. Display the total.

The algorithm is the plan; a program expresses the plan in a programming
language.

Programming languages such as Python, Java, C, C++, and JavaScript
provide rules for writing instructions computers can process.

### Programming workflow

1.  Understand the problem.
2.  Plan the solution.
3.  Write code.
4.  Run the program.
5.  Test the result.
6.  Fix errors and test again.

### Guided activity

Write an algorithm in plain English for setting an alarm: choose a time,
save it, compare the current time with the alarm time, alert the user
when they match, and stop when dismissed.

### Exercise

1.  What is programming?
2.  What is a program?
3.  What is an algorithm?
4.  Put these steps in order: test, understand, code, plan, run.
5.  Name three programming languages.

**Hint:** An algorithm is a plan; a program is executable instructions.

### Solutions

1.  Creating instructions that tell a computer how to perform tasks.
2.  A set of instructions a computer can execute.
3.  An ordered set of steps for solving a problem.
4.  Understand → plan → code → run → test.
5.  Any three of Python, Java, C, C++, JavaScript.

### Common mistakes

-   Assuming computers understand vague requests; instructions must be
    precise.
-   Confusing an algorithm with a programming language.
-   Skipping testing; a program can run and still produce the wrong
    result.

### Summary

Programming creates instructions for computers. Algorithms plan
solutions, and programs express those plans in a language the computer
can execute.

$edunexa_lesson_01$,
    sort_order = 1,
    is_published = false
WHERE id = '94ac78c9-e099-40fd-8f96-b866863c5669'::uuid
  AND module_id = '07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid;

UPDATE public.lessons
SET title = 'Introduction to Python',
    content = $edunexa_lesson_02$
# Lesson 2 -- Introduction to Python

### Objectives

Define Python, identify its characteristics, explain the interpreter's
role, and recognise Python files.

### Explanation

**Python** is a high-level, general-purpose programming language created
by Guido van Rossum and first released in 1991. A high-level language
lets people express instructions in a readable form without writing raw
machine instructions.

Python is popular because its syntax is readable, it is useful for many
kinds of projects, it has a large collection of libraries, it runs on
major operating systems, and it has a large learning and developer
community.

Python is commonly described as an interpreted language. You write
source code and run it with the Python interpreter, which executes the
program and reports errors it encounters.

Python source files normally end in `.py`, such as `hello.py` or
`personal_introduction.py`.

### Example

``` python
print("Hello, Python!")
```

Expected output:

``` text
Hello, Python!
```

### Guided activity

Identify the parts of the example: `print` is a built-in function,
parentheses contain its argument, quotation marks identify text, and the
file can be saved with a `.py` extension.

### Exercise

1.  What is Python?
2.  Who created Python?
3.  What extension do Python source files normally use?
4.  What does the interpreter do?
5.  Give one reason Python is popular.

**Hint:** Think about readability, `.py`, and running source code.

### Solutions

1.  A high-level, general-purpose programming language.
2.  Guido van Rossum.
3.  `.py`.
4.  Runs Python code and reports errors.
5.  Readability, broad applications, libraries, cross-platform support,
    or community.

### Common mistakes

-   Thinking Python is only for beginners.
-   Confusing the language with the interpreter application.
-   Forgetting the `.py` extension.

### Summary

Python is a readable, general-purpose language. Programs are commonly
saved as `.py` files and run with the Python interpreter.

$edunexa_lesson_02$,
    sort_order = 2,
    is_published = false
WHERE id = 'cf10e8f3-19d7-47a2-9096-7113cb327831'::uuid
  AND module_id = '07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid;

INSERT INTO public.lessons (module_id, title, content, sort_order, is_published)
VALUES
  ('07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid,
   'Real-World Applications of Python',
   $edunexa_lesson_03$
# Lesson 3 -- Real-World Applications of Python

### Objectives

Identify common application areas and match real tasks to them.

### Explanation

**Web development:** Python frameworks such as Django and Flask help
build server-side web applications. An online learning platform might
use a Python backend to manage course data and student accounts.

**Data analysis:** Libraries help clean, analyse, and visualise
information. A college might analyse attendance records.

**AI and machine learning:** Python tools are widely used to train and
use models, for example to classify images or make predictions. Python
is a tool for building AI; code does not become intelligent
automatically.

**Automation:** Scripts can rename files, organise spreadsheets,
generate reports, or check folders for new files.

**Scientific computing and education:** Researchers use Python for
calculations and simulations. Students use it to learn programming.

Python can also support desktop utilities, simple games, and networking
tools. It is not automatically the best language for every task;
requirements matter.

### Guided activity

For each example, name the area: a script renames 100 files; a model
identifies pictures; a website manages course enrolments; a report
analyses exam results.

### Exercise

Match: A attendance analysis, B bulk file renaming, C course website
backend, D image recognition. Areas: 1 automation, 2 web development, 3
data analysis, 4 AI/ML. Also give one educational use of Python.

**Hint:** Attendance is data; repetitive file operations are automation.

### Solutions

A--3, B--1, C--2, D--4. Python can teach programming or analyse student
performance.

### Common mistakes

-   Assuming Python is only for AI.
-   Confusing a library with the language.
-   Assuming every project should use Python.

### Summary

Python is used in web development, data analysis, AI/ML, automation,
science, education, and other fields.

$edunexa_lesson_03$,
   3, false),
  ('07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid,
   'Python vs Other Programming Languages',
   $edunexa_lesson_04$
# Lesson 4 -- Python vs Other Programming Languages

### Objectives

Compare Python, Java, C, and JavaScript and understand that language
choice depends on the project.

### Comparison

  -----------------------------------------------------------------------
  Language                Characteristics         Common uses
  ----------------------- ----------------------- -----------------------
  Python                  Readable syntax; broad  Automation, data, AI,
                          library ecosystem       web backends, education

  Java                    Statically typed; Java  Enterprise systems,
                          platform                backend services,
                                                  Android-related
                                                  development

  C                       More direct control     Operating systems,
                          over memory and         embedded systems,
                          hardware                performance-sensitive
                                                  components

  JavaScript              Central to interactive  Browser applications,
                          web development         web servers, full-stack
                                                  web
  -----------------------------------------------------------------------

This is a simplified comparison; each language supports more than the
listed uses.

Python can make small programs concise and quick to develop. However,
fewer lines do not automatically mean faster execution. C is often
useful when low-level control or performance is important. JavaScript is
essential in browser-based interactive development.

Choose based on the problem, performance needs, libraries, platform,
team skills, and maintainability. No language is best for every project.

### Exercise

1.  Which language is commonly used for interactive browser
    applications?
2.  Which language offers relatively direct memory and hardware control?
3.  Give two Python uses.
4.  Is Python always faster than C?
5.  Name two factors for choosing a language.

**Hint:** Use the comparison table; avoid treating common uses as
exclusive uses.

### Solutions

1.  JavaScript.
2.  C.  
3.  Any two: automation, data analysis, AI/ML, web backends, science,
    education.
4.  No. Performance depends on task and implementation; C is often
    faster for low-level work.
5.  Requirements, performance, libraries, platform, team skills,
    maintainability.

### Common mistakes

-   Calling one language universally best.
-   Confusing readability with runtime speed.
-   Assuming a language has only one use.

### Summary

Languages have different strengths. Choose based on project requirements
rather than popularity alone.

$edunexa_lesson_04$,
   4, false),
  ('07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid,
   'Installing Python',
   $edunexa_lesson_05$
# Lesson 5 -- Installing Python

### Objectives

Download Python safely, install it on Windows, verify the installation,
and understand PATH.

### Steps

1.  Visit the official page: https://www.python.org/downloads/
2.  Download a current stable Python 3 Windows installer.
3.  Run the installer.
4.  Select **Add python.exe to PATH** if offered.
5.  Choose the recommended installation option and finish.
6.  Open a new Command Prompt or Windows Terminal.

PATH helps the terminal find the Python executable by command name.

### Verify

Run:

``` bash
python --version
```

On Windows, if that command is not recognised, try:

``` bash
py --version
```

A successful command displays a version such as `Python 3.x.x`.

To open the interactive interpreter:

``` bash
python
```

At the `>>>` prompt, type:

``` python
print("Python is ready!")
```

Expected output:

``` text
Python is ready!
```

Leave the interpreter with:

``` python
exit()
```

### Troubleshooting

-   If `python` is not recognised, try `py --version` and review PATH.
-   If Microsoft Store opens, try the `py` launcher or review Windows
    app execution aliases.
-   Open a new terminal after installation so it can pick up PATH
    changes.
-   Download only from the official Python website.

### Guided activity

Install Python, verify its version, open the interpreter, print a
readiness message, and exit.

### Exercise

1.  What is the official downloads page?
2.  Why is PATH useful?
3.  Give a version-check command.
4.  What does `>>>` mean?
5.  What can you try if `python` is not recognised on Windows?

**Hint:** Windows often provides the `py` launcher.

### Solutions

1.  https://www.python.org/downloads/
2.  It helps the terminal locate Python.
3.  `python --version` or `py --version`.
4.  The interactive Python prompt.
5.  Try `py --version`; check installation and PATH.

### Common mistakes

-   Downloading from unofficial sites.
-   Not opening a fresh terminal.
-   Typing Python statements directly into the normal shell.
-   Assuming installation succeeded without checking.

### Summary

Install Python from python.org and verify it using a version command.
The interactive prompt lets you try Python statements immediately.

$edunexa_lesson_05$,
   5, false),
  ('07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid,
   'Setting Up VS Code for Python',
   $edunexa_lesson_06$
# Lesson 6 -- Setting Up VS Code for Python

### Objectives

Install VS Code and its Python extension, open a project folder, create
a file, and select an interpreter.

### Explanation and setup

Visual Studio Code (VS Code) is a source-code editor. It helps write and
organise code, use extensions, inspect errors, and work with a terminal.
VS Code is not the Python interpreter; Python must be installed
separately.

1.  Download VS Code from https://code.visualstudio.com/.
2.  Install and open it.
3.  Open Extensions using `Ctrl+Shift+X`.
4.  Search for **Python** and install the extension published by
    Microsoft.
5.  Create a folder named `python-beginner`.
6.  In VS Code choose **File → Open Folder** and open that folder.
7.  Create a file named `hello.py`.
8.  Enter and save:

``` python
print("Hello from VS Code!")
```

9.  Open the Command Palette with `Ctrl+Shift+P`.
10. Select **Python: Select Interpreter** and choose your installed
    Python.
11. Run the file using the Run button or the integrated terminal:

``` bash
python hello.py
```

On Windows, you can also try:

``` bash
py hello.py
```

Expected output:

``` text
Hello from VS Code!
```

### Exercise

1.  Is VS Code the interpreter?
2.  Which publisher's Python extension should you install?
3.  What shortcut opens Extensions?
4.  Why select an interpreter?
5.  Give a command to run `hello.py`.

**Hint:** VS Code edits; Python executes.

### Solutions

1.  No, it is an editor.
2.  Microsoft.
3.  `Ctrl+Shift+X`.
4.  To tell VS Code which Python installation to use.
5.  `python hello.py` or `py hello.py`.

### Common mistakes

-   Installing VS Code but not Python.
-   Installing an unrelated extension.
-   Not selecting an interpreter.
-   Saving the file without `.py`.

### Summary

Install Python and VS Code separately, add Microsoft's Python extension,
open a project folder, select an interpreter, and run a Python file.

$edunexa_lesson_06$,
   6, false),
  ('07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid,
   'Writing Your First Python Program',
   $edunexa_lesson_07$
# Lesson 7 -- Writing Your First Python Program

### Objectives

Create a `.py` file, write a statement, run it, and interpret output.

### Explanation

Source code is the human-readable set of instructions written in a
programming language. Create `first_program.py` in your project folder
and enter:

``` python
print("Hello, World!")
```

Save the file. In the integrated terminal, run:

``` bash
python first_program.py
```

or on Windows:

``` bash
py first_program.py
```

Expected output:

``` text
Hello, World!
```

Now change the file:

``` python
print("Welcome to EduNexa!")
print("I am learning Python.")
```

Expected output:

``` text
Welcome to EduNexa!
I am learning Python.
```

Statements run from top to bottom. A **bug** is a mistake in a program.
An **error message** explains a problem Python encountered.

Incorrect:

``` python
print("Hello, World!"
```

Correct:

``` python
print("Hello, World!")
```

### Guided activity

Create `about_me.py`. Display your name or nickname, your course or
study area, and one skill you want to learn. Use a separate `print()`
statement for each.

### Exercise

1.  What extension should the file use?
2.  What command runs it?
3.  What happens when two print statements are on separate lines?
4.  What is missing in `print("Good morning!"`?
5.  Write a program that displays `I can write Python code!`.

**Hint:** Match every opening parenthesis with a closing parenthesis.

### Solutions

1.  `.py`.
2.  `python first_program.py` or `py first_program.py`.
3.  Both execute in order and normally display on separate lines.
4.  A closing `)`.
5.  

``` python
print("I can write Python code!")
```

Output:

``` text
I can write Python code!
```

### Common mistakes

-   Forgetting to save.
-   Running the wrong filename.
-   Missing quotation marks or parentheses.
-   Typing a shell command after the `>>>` Python prompt.

### Summary

Save Python source code in `.py` files and run it with the interpreter.
Statements execute in order. Read error messages and correct mistakes.

$edunexa_lesson_07$,
   7, false),
  ('07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid,
   'Understanding the `print()` Function',
   $edunexa_lesson_08$
# Lesson 8 -- Understanding the `print()` Function

### Objectives

Use `print()` to display text and numbers, display multiple values, and
understand `sep` and `end`.

### Explanation

A **function** is reusable code that performs a task. `print()` is a
built-in Python function that displays information.

Text:

``` python
print("Hello, student!")
print('Learning Python')
```

Output:

``` text
Hello, student!
Learning Python
```

Strings are text enclosed in matching single or double quotation marks.

Numbers:

``` python
print(25)
print(3.14)
```

Output:

``` text
25
3.14
```

Compare `print(25)` with `print("25")`: the first passes a number; the
second passes text.

Multiple values:

``` python
print("Age:", 20)
print("Python", "Java", "C")
```

Output:

``` text
Age: 20
Python Java C
```

By default, `print()` separates values with a space and ends with a
newline.

The `sep` parameter changes the separator:

``` python
print("2026", "12", "11", sep="-")
```

Output:

``` text
2026-12-11
```

The `end` parameter changes what is printed at the end:

``` python
print("Hello", end=" ")
print("there!")
```

Output:

``` text
Hello there!
```

Pattern:

``` python
print("*")
print("**")
print("***")
```

Output:

``` text
*
**
***
```

### Guided activity

Create `print_practice.py`:

``` python
print("Name:", "Ananya")
print("Favourite subject:", "Computer Science")
print("Lucky number:", 7)
print("Python", "Java", "C", sep=", ")
```

Expected output:

``` text
Name: Ananya
Favourite subject: Computer Science
Lucky number: 7
Python, Java, C
```

### Exercise

1.  What does `print()` do?
2.  Display `Python is interesting`.
3.  What is the difference between `print(50)` and `print("50")`?
4.  What does `sep` control?
5.  What does `end` control?
6.  Predict: `print("A", "B", "C", sep=":")`
7.  Predict:

``` python
print("Good", end=" ")
print("morning")
```

**Hints:** `sep` controls the space between values; `end` controls what
follows the output. The default ending is a newline.

### Solutions

1.  Displays information, usually in the terminal.
2.  `print("Python is interesting")`
3.  A number versus a string.
4.  The separator between multiple values.
5.  The ending after the printed content.
6.  `A:B:C`
7.  `Good morning`

### Common mistakes

-   Writing `print(Hello)` instead of `print("Hello")`.
-   Quoting a number unintentionally.
-   Expecting `sep` to matter with only one value.
-   Forgetting that `end` changes where the next output appears.

### Summary

`print()` displays information. It accepts strings and numbers, multiple
values, and optional `sep` and `end` parameters.

$edunexa_lesson_08$,
   8, false),
  ('07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid,
   'Comments in Python',
   $edunexa_lesson_09$
# Lesson 9 -- Comments in Python

### Objectives

Write single-line and inline comments and explain why comments help
maintain code.

### Explanation

A **comment** is text for people reading source code. Python ignores
comments during normal execution. A single-line comment begins with `#`.

``` python
# Display a welcome message
print("Welcome to Python!")
```

Output:

``` text
Welcome to Python!
```

An inline comment appears after a statement:

``` python
print("Hello")  # Display a greeting
```

Output:

``` text
Hello
```

Comments can explain a section:

``` python
# Student information
# This program displays a sample profile.
print("Name: Ravi")
print("Course: CSE")
```

Output:

``` text
Name: Ravi
Course: CSE
```

Good comment:

``` python
# Display the profile heading before the student details.
print("STUDENT PROFILE")
```

Poor comment:

``` python
# Print STUDENT PROFILE
print("STUDENT PROFILE")
```

The second comment merely repeats the code. Comments should explain
purpose or context.

**Important:** Triple-quoted text such as `"""documentation text"""` is
a string literal, not an ordinary single-line comment. Triple-quoted
strings are commonly used as docstrings for modules, functions, and
classes.

### Guided activity

Create `comments_practice.py`:

``` python
# My first profile program

# Display the student's name
print("Name: Meera")

# Display the learning goal
print("Goal: Learn Python")
```

Run it and confirm that comments do not appear in the output.

### Exercise

1.  Which symbol begins a Python single-line comment?
2.  Are comments displayed when a program runs?
3.  Add a comment above `print("I am learning")`.
4.  What is an inline comment?
5.  Why should comments add useful information?

**Hint:** Comments are for source-code readers and begin with `#`.

### Solutions

1.  `#`.
2.  No.
3.  

``` python
# Display my learning status
print("I am learning")
```

4.  A comment on the same line after a statement.
5.  They explain purpose or context; obvious repetition adds noise.

### Common mistakes

-   Using `//` for comments; Python uses `#`.
-   Expecting comments to appear in output.
-   Writing comments that repeat obvious code.
-   Treating triple-quoted strings as identical to comments.

### Summary

Use `#` for single-line comments. Write comments that explain why code
exists or clarify context.

$edunexa_lesson_09$,
   9, false),
  ('07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid,
   'Python Syntax and Indentation',
   $edunexa_lesson_10$
# Lesson 10 -- Python Syntax and Indentation

### Objectives

Explain syntax, identify common syntax errors, and understand
indentation and code blocks.

### Explanation

**Syntax** is the set of rules for writing valid statements in a
programming language.

Valid:

``` python
print("Hello")
```

Invalid because the closing parenthesis is missing:

``` python
print("Hello"
```

Python is **case-sensitive**. `print()` is the built-in function;
`Print()` is a different name and will not call it.

**Indentation** means spaces at the beginning of a line. Python uses
indentation to identify blocks:

``` python
if True:
    print("This line is inside the if block")

print("This line is outside the if block")
```

Output:

``` text
This line is inside the if block
This line is outside the if block
```

The standard convention is four spaces for each indentation level.

Correct:

``` python
if True:
    print("First line")
    print("Second line")
```

Incorrect, because indentation is inconsistent:

``` python
if True:
    print("First line")
  print("Second line")
```

Some statements that begin a block end with a colon:

``` python
if True:
    print("Inside the block")
```

### Common syntax corrections

Missing quotation mark:

``` python
# Incorrect: print("Welcome)
print("Welcome")
```

Missing parenthesis:

``` python
# Incorrect: print("Welcome"
print("Welcome")
```

Wrong capitalisation:

``` python
# Incorrect: Print("Welcome")
print("Welcome")
```

Missing colon:

``` python
# Incorrect:
# if True
#     print("Hello")

if True:
    print("Hello")
```

### Guided activity -- Find and fix the errors

Correct:

``` python
Print("Welcome to Python"
if True
  print("I am practising syntax")
```

One corrected version:

``` python
print("Welcome to Python")

if True:
    print("I am practising syntax")
```

Output:

``` text
Welcome to Python
I am practising syntax
```

### Exercise

1.  What does syntax mean?
2.  Is Python case-sensitive?
3.  What is indentation?
4.  How many spaces are commonly used per indentation level?
5.  What symbol ends an `if` header?
6.  Correct `Print("Hello")`.
7.  Find the indentation problem:

``` python
if True:
    print("One")
  print("Two")
```

**Hints:** Check capitalisation, matching punctuation, colon, and
consistent indentation.

### Solutions

1.  Rules for writing valid code.
2.  Yes.
3.  Spaces at the beginning of a line that identify its block level.
4.  Four spaces.
5.  A colon `:`.
6.  `print("Hello")`.
7.  The second line is inconsistently indented. If it belongs to the
    same block:

``` python
if True:
    print("One")
    print("Two")
```

Output:

``` text
One
Two
```

### Common mistakes

-   Using `Print` instead of `print`.
-   Missing closing punctuation.
-   Forgetting a colon after a block header.
-   Mixing tabs and spaces or using inconsistent indentation.
-   Thinking indentation is decoration; in Python it defines blocks.

### Summary

Python syntax defines valid code. Python is case-sensitive and uses
indentation to define blocks. Match punctuation, add required colons,
and use consistent four-space indentation.

------------------------------------------------------------------------

------------------------------------------------------------------------

# Final Project -- Personal Introduction Generator

## Objective

Create a Python program that displays a neat personal introduction in
the terminal. It practises `.py` files, `print()`, text, multiple
statements, comments, syntax, and formatting.

## Scenario

Create a simple learner profile for EduNexa. Use your own information or
sample information. Do not include private details such as passwords,
phone numbers, or home addresses.

## Requirements

1.  Save the program as `personal_introduction.py`.
2.  Display a clear heading.
3.  Display a name, course, and college.
4.  Display a programming goal.
5.  Display a motivational closing message.
6.  Include at least two meaningful comments.
7.  Use readable spacing and correct syntax.

## Guided steps

1.  Open your Python project folder in VS Code.
2.  Create `personal_introduction.py`.
3.  Add a comment describing the program.
4.  Print a heading.
5.  Print each profile detail.
6.  Add a closing message.
7.  Save and run the file.
8.  Compare output with the expected result.
9.  Personalise the sample values.

## Starter code

``` python
# Personal Introduction Generator
# This program displays a learner's introduction.

print("==============================")
print("       MY INTRODUCTION")
print("==============================")

# Display learner details
print("Name: Your Name")
print("Course: Your Course")
print("College: Your College")

# Display a learning goal
print("My Goal: To become a skilled programmer")

print("------------------------------")
print("I am learning Python with EduNexa!")
```

Expected output:

``` text
==============================
       MY INTRODUCTION
==============================
Name: Your Name
Course: Your Course
College: Your College
My Goal: To become a skilled programmer
------------------------------
I am learning Python with EduNexa!
```

## Customisation challenges

-   Add a favourite subject.
-   Add a second learning goal.
-   Improve the design with blank lines and separators.
-   Display three programming languages separated by commas:

``` python
print("Python", "Java", "C", sep=", ")
```

Output:

``` text
Python, Java, C
```

## Complete sample solution

``` python
# Personal Introduction Generator
# A beginner project using print statements and comments.

print("================================")
print("       MY INTRODUCTION")
print("================================")

# Personal details
print("Name: Ananya")
print("Course: B.Tech Computer Science")
print("College: EduNexa Sample College")

# Learning interests
print("Favourite subject: Programming")
print("Goal: Become a Python developer")
print("Languages I want to learn:", end=" ")
print("Python", "Java", "C", sep=", ")

# Closing message
print("--------------------------------")
print("Every expert was once a beginner!")
print("Thank you for reading my introduction.")
```

Expected output:

``` text
================================
       MY INTRODUCTION
================================
Name: Ananya
Course: B.Tech Computer Science
College: EduNexa Sample College
Favourite subject: Programming
Goal: Become a Python developer
Languages I want to learn: Python, Java, C
--------------------------------
Every expert was once a beginner!
Thank you for reading my introduction.
```

## Assessment rubric -- 100 points

  Assessment area                           Points
  -------------------------------------- ---------
  Program runs successfully                     20
  Correct use of `print()`                      20
  Clear and readable output formatting          20
  Meaningful comments                           15
  Correct syntax and punctuation                15
  Personalisation and creativity                10
  **Total**                                **100**

### Performance guidance

-   **90--100:** Excellent -- all requirements met; output is well
    presented.
-   **75--89:** Very good -- works with minor improvements needed.
-   **60--74:** Good -- main requirements met, but errors or formatting
    issues remain.
-   **Below 60:** Needs practice -- review relevant lessons and improve
    the program.

## Project completion checklist

-   [ ] Created `personal_introduction.py`.
-   [ ] Ran the program successfully.
-   [ ] Displayed a heading.
-   [ ] Included a chosen or sample name.
-   [ ] Included course and college.
-   [ ] Included a learning goal.
-   [ ] Used meaningful comments.
-   [ ] Used `print()` correctly.
-   [ ] Checked spelling, punctuation, and indentation.
-   [ ] Tried at least one customisation challenge.
-   [ ] Reviewed the assessment rubric.

------------------------------------------------------------------------

# Module 1 -- Final Revision

## Key concepts

1.  Programming creates instructions for computers.
2.  An algorithm is an ordered plan for solving a problem.
3.  Python is a high-level, general-purpose programming language.
4.  Python is used in web development, data analysis, AI, automation,
    and other fields.
5.  Python source files normally use `.py`.
6.  Python must be installed to run local Python programs.
7.  VS Code is an editor; the interpreter executes Python code.
8.  `print()` displays information.
9.  `#` begins a single-line comment.
10. Python is case-sensitive and uses indentation to define blocks.

## Module completion checklist

-   [ ] Lesson 1 -- Introduction to Programming
-   [ ] Lesson 2 -- Introduction to Python
-   [ ] Lesson 3 -- Real-World Applications of Python
-   [ ] Lesson 4 -- Python vs Other Programming Languages
-   [ ] Lesson 5 -- Installing Python
-   [ ] Lesson 6 -- Setting Up VS Code for Python
-   [ ] Lesson 7 -- Writing Your First Python Program
-   [ ] Lesson 8 -- Understanding the `print()` Function
-   [ ] Lesson 9 -- Comments in Python
-   [ ] Lesson 10 -- Python Syntax and Indentation
-   [ ] Personal Introduction Generator completed
-   [ ] Project rubric reviewed
-   [ ] Final code tested successfully

## Completion standard

You are ready to move forward when you can explain basic programming
ideas, run a Python file independently, display information with
`print()`, add comments, and recognise basic syntax and indentation
errors.

**Congratulations on completing EduNexa Python Beginner -- Module 1!**
$edunexa_lesson_10$,
   10, false)
ON CONFLICT (module_id, sort_order) DO UPDATE
SET title = EXCLUDED.title,
    content = EXCLUDED.content,
    is_published = false;

DO $verify$
BEGIN
  IF (SELECT count(*) FROM public.lessons
      WHERE module_id = '07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid) <> 10 THEN
    RAISE EXCEPTION 'Expected exactly 10 Module 1 curriculum lessons';
  END IF;
  IF EXISTS (SELECT 1 FROM public.lessons
      WHERE module_id = '07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid
        AND is_published) THEN
    RAISE EXCEPTION 'Module 1 lessons must remain unpublished';
  END IF;
  IF (SELECT is_published FROM public.courses
      WHERE id = 'f7b751ab-1b73-4db8-bcf2-8fa16812de07'::uuid) THEN
    RAISE EXCEPTION 'Course must remain unpublished';
  END IF;
END;
$verify$;

COMMIT;
