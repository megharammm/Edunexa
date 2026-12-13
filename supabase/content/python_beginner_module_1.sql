-- Python Beginner Module 1 content import.
-- GENERATED FILE: edit the curriculum in frontend/static/assets/python-curriculum/
-- and run scripts/build-python-module-sql.mjs instead of editing this file by hand.
-- Data-only; the transaction leaves the course and all ten lessons unpublished.
-- No schema, auth, RLS, enrollment, or progress-table changes.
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
      AND l.title IN ('Run Python and Work with Names', 'Introduction to Programming', 'What is Programming?')
      AND NOT l.is_published
  ) OR NOT EXISTS (
    SELECT 1 FROM public.lessons l
    WHERE l.id = 'cf10e8f3-19d7-47a2-9096-7113cb327831'::uuid
      AND l.module_id = '07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid
      AND l.sort_order = 2
      AND l.title IN ('Built-in Types and Conversions', 'Introduction to Python', 'Introduction to Python')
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
      AND l.title NOT IN (
        'Real-World Applications of Python',
        'Python vs Other Programming Languages',
        'Understanding Programming Languages',
        'Installing Python',
        'Setting Up VS Code for Python',
        'Setting Up VS Code',
        'Writing Your First Python Program',
        'Understanding the print() Function',
        'Understanding the `print()` Function',
        'Comments in Python',
        'Python Syntax and Indentation'
      )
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
    description = 'Explain programming and Python, identify common uses, install Python and VS Code, run .py files, use print(), write comments, and recognise basic syntax and indentation rules.'
WHERE id = '07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid
  AND course_id = 'f7b751ab-1b73-4db8-bcf2-8fa16812de07'::uuid;

UPDATE public.lessons
SET title = 'What is Programming?',
    content = $edunexa_lesson_01$
## Module outcomes

- Explain what programming is, how algorithms relate to programs, and why precise instructions matter.
- Describe Python, its interpreter, its source files, and the kinds of work it is used for.
- Compare programming languages at a beginner level and choose a language based on the task rather than hype.
- Install Python and verify the installation from a terminal.
- Set up VS Code, select the Python interpreter, and run a Python file from an integrated terminal.
- Write, save, and run a first Python program using print() and comments.
- Use print() with multiple values, sep, and end, and predict the output of a short program.
- Explain Python syntax, case sensitivity, and indentation, and fix common beginner errors.

------------------------------------------------------------------------

# Lesson 1 -- What is Programming?

## Learning objectives

- Explain what programming is and why computers need precise instructions.
- Distinguish an algorithm from a program and describe how the two work together.
- Trace a simple task through input, processing, and output.
- Recognise ambiguous instructions and rewrite them as clear steps.

### Step 1: A machine that follows instructions

Imagine that you order food through an app. You tap a restaurant, choose a dish, pay, and a few minutes later the app shows an order number. Nobody typed those screens by hand for you in that moment. A set of instructions, written by people, reacted to your taps and produced the result.

Now imagine explaining that same process to someone who takes every word literally. "Bring me dinner" is not enough. Which restaurant? Which dish? How much money is allowed? Where should it be delivered? A computer is like that literal helper: it can do extraordinary things, but it does exactly what its instructions say, not what we meant to say.

That gap between **what we mean** and **what we actually wrote** is where programming begins.

### Step 2: What programming really is

**Programming** is the process of writing a sequence of instructions that a computer can carry out. The instructions are written in a programming language, saved as **source code**, and then executed by a computer.

A **program** is the finished set of instructions. It may be one line or millions of lines. When the program runs, the computer reads the instructions in order and performs the actions they describe.

A useful way to remember the flow is **input, process, output**:

- **Input** is information that goes into the program. It might be a tap, a typed name, a file, or a number.
- **Processing** is the work the program does with that information: comparing, adding, sorting, checking, or choosing.
- **Output** is the result the program produces: text on a screen, a saved file, a sound, or a message sent to another system.

A calculator is a small example. The numbers you type are input. The calculation is processing. The answer on the screen is output. A food-delivery app is a much larger example, but the same three ideas are present.

Programming is not only for scientists or people who are "good at maths". It is a way of turning a repeatable process into instructions that a machine can run quickly and reliably.

### Step 3: Algorithms: the plan before the program

Before writing code, experienced programmers plan. The plan is called an **algorithm**: an ordered set of steps for solving a problem.

An algorithm for adding two prices might be:

1. Read the first price.
2. Read the second price.
3. Add the two prices.
4. Display the total.

The algorithm does not depend on Python, Java, or any other language. It is the logic of the solution. A **program** expresses that logic in a form a computer can execute.

This distinction matters because a program can run without errors and still be wrong. If the algorithm says to subtract instead of add, Python will happily subtract. The computer is not judging whether the plan makes sense; it is following the plan.

Precision is the price of admission. "If the total is high, show a warning" is not precise enough. How high? Higher than what? What should the warning say? What if the total is exactly the limit? A computer needs every branch and every value defined.

### Step 4: What happens when a program runs

A computer's processor does not read English, and it does not read Python directly. It executes very small machine instructions: load a value, compare two values, jump to another instruction, store a result.

When you run a Python program, a program called the **Python interpreter** reads your source code and translates it into actions the computer can perform. You can think of the interpreter as a careful translator sitting between your readable code and the machine.

At a beginner level, three things happen:

1. **The interpreter reads your code.** It checks the grammar, called **syntax**, and reports an error if a rule is broken.
2. **It carries out the instructions in order.** Values are stored in the computer's memory, and the processor performs the requested operations.
3. **It produces output and reports problems.** Output may appear in a terminal. If something goes wrong, the interpreter shows an error message with clues about where and why.

If you use a tool that compiles code instead of interpreting it, the translation happens earlier. The important idea is the same: people write readable instructions, and a translation step turns them into machine work.

Here is the same task at three levels:

**Plain English:** Add two prices and show the total.

**Algorithm:**

1. Read the first price.
2. Read the second price.
3. Add them.
4. Display the total.

**Python-like pseudocode:**

```text
120 + 80
```

Expected output:

```text
200
```

This is not yet a runnable Python program: it only shows the calculation from the algorithm. In the next lesson you will learn how `print()` displays a value you write. The important point is the journey: a plain-English goal becomes an algorithm, and the algorithm becomes a program.

### Step 5: Knowledge check: what comes first?

**Task:** You are asked to build a program that calculates a student's average marks. What should you do before writing code?

Choose one answer:

- Write an algorithm that lists the inputs, the calculation, and the output.

- Choose colours for the result screen.

- Start typing Python and hope the structure becomes clear.

- Ask a classmate to guess the steps from the program name alone.

**Correct answer:** Write an algorithm that lists the inputs, the calculation, and the output.

**Why:** An algorithm clarifies the inputs, the processing, and the output before syntax gets in the way.

### Step 6: Predict the result

**Task:** Follow this algorithm: start with 5, add 3, multiply the result by 2, then display the final value. What is displayed?

Choose one answer:

- 16

- 11

- 13

- 8

**Correct answer:** 16

**Why:** Order matters. The algorithm adds 3 to 5 to get 8, then doubles 8 to get 16.

### Step 7: Guided activity: write an alarm algorithm

**Task:** Write a precise algorithm, in plain English, for a phone alarm. Include choosing a time, saving it, comparing the current time with the alarm time, alerting the user, and stopping when dismissed.

Write your answer in the box (1. ...).

**Expected answer:** See the explanation.

**Why:** A complete alarm algorithm names the input (the chosen time), the stored value, the repeated comparison, the alert, and the stopping condition.

#### Hints

- Start by naming the time the user chooses.

- The phone must keep checking whether the current time matches the saved time.

- Do not forget what happens after the user dismisses the alert.

#### Solution

**Answer:** 1. Ask the user to choose an alarm time. 2. Save that time. 3. Repeatedly compare the current time with the saved time. 4. When they match, sound the alert. 5. Stop the alert when the user dismisses it.

The plan is precise because it states what is saved, what is compared, what happens on a match, and how the process ends.

### Step 8: Debug the instructions

**Task:** A recipe step says: 'Cook the pasta until it is ready.' Why is this a poor instruction for a beginner or a machine?

Choose one answer:

- It does not define how long, at what heat, or how to recognise 'ready'.

- It contains too many numbers.

- It is not written in Python.

- It contains several numbers that contradict each other.

**Correct answer:** It does not define how long, at what heat, or how to recognise 'ready'.

**Why:** Precise instructions replace vague words like 'ready' with observable conditions: a time, a temperature, or a clear test.

### Step 9: Independent practice: make a daily task precise

**Task:** Choose one everyday task: making tea, packing a bag, or submitting a college assignment. Write a five-step algorithm for it. Each step must describe an action another person could perform.

Write your answer in the box (1. ...).

**Expected answer:** See the explanation.

**Why:** A useful algorithm is ordered, specific, and testable. It names the actions and any conditions needed to decide what happens next.

#### Hints

- Use one line per step.

- Start each step with a verb: fill, place, check, wait, submit.

- Add a condition where a decision is needed, such as 'if the water is boiling'.

#### Solution

**Answer:** 1. Fill the kettle with water.
2. Boil the water.
3. Put a tea bag in a cup.
4. Pour the boiled water into the cup.
5. Wait three minutes, then remove the tea bag.

This plan has five ordered, observable steps. It names the actions and the waiting condition instead of saying 'make tea properly'.

### Step 10: Common mistakes and lesson summary

Review the mistakes below before the final knowledge check. They are the ones beginners make most often when they first think about programming.

### Step 11: Lesson review

**Task:** Which statement best explains the relationship between an algorithm and a program?

Choose one answer:

- They are the same thing with different names.

- An algorithm is the plan; a program expresses that plan in a form a computer can execute.

- A program always comes first, and an algorithm is created only after it runs.

- An algorithm is written only after the program has been debugged and finished.

**Correct answer:** An algorithm is the plan; a program expresses that plan in a form a computer can execute.

**Why:** Algorithms describe the logic. Programs turn that logic into executable instructions and add the details the machine needs.

## Common mistakes and how to fix them

- **Confusing an algorithm with a programming language.** An algorithm is a plan; a language is one way to express the plan.
- **Assuming the computer understands intent.** Write every required action and condition explicitly.
- **Skipping the plan and typing immediately.** Write a short algorithm first, especially when the task has more than two steps.
- **Testing only the happy path.** Try inputs that are zero, empty, unusually large, or in the wrong order.
- **Treating a running program as a correct program.** Compare the output with the intended result; syntax errors and logic errors are different.

## Lesson summary

- Programming is the process of writing precise instructions for a computer.
- A program is an executable set of instructions; an algorithm is the ordered plan behind it.
- Most programs can be understood as input, processing, and output.
- The interpreter or compiler translates readable code into machine actions.
- Precision matters: vague steps produce unpredictable results.
- Programmers plan, write, run, test, and fix rather than getting everything right on the first attempt.
$edunexa_lesson_01$,
    sort_order = 1,
    is_published = false
WHERE id = '94ac78c9-e099-40fd-8f96-b866863c5669'::uuid
  AND module_id = '07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid;

UPDATE public.lessons
SET title = 'Introduction to Python',
    content = $edunexa_lesson_02$
# Lesson 2 -- Introduction to Python

## Learning objectives

- Describe Python as a high-level, general-purpose, interpreted programming language.
- Explain the roles of source code, the Python interpreter, and a .py file.
- Identify the parts of a print() statement: function name, parentheses, argument, and quotes.
- Predict the output of statements that mix text and numbers.

### Step 1: Why Python feels readable

Programmers often say Python "reads like English". That is not because Python is simple in every way, but because its creators deliberately reduced visual noise. Where another language might require several lines of setup, Python often lets one clear line do the job.

That readability is one reason Python is used in classrooms, research labs, startups, and large companies. It is also a reason beginners can focus on the logic of a problem instead of fighting punctuation for hours.

But readable does not mean magic. Python still follows exact rules. In this lesson you will learn what Python is, what runs your code, and how to recognise the pieces of a Python statement.

### Step 2: What Python is

**Python** is a high-level, general-purpose programming language created by Guido van Rossum and first released in 1991. Each of those words matters:

- **High-level** means Python hides most machine details. You write readable instructions instead of managing processor registers and memory addresses directly.
- **General-purpose** means Python is not limited to one kind of program. It is used for websites, data analysis, automation, artificial intelligence, scientific computing, education, and more.
- **Programming language** means it has grammar, vocabulary, and rules for expressing instructions.

Python is commonly described as an **interpreted language**. You write source code in a file, and the Python interpreter reads and executes it. The interpreter is a program installed on your computer. It is separate from the code editor you use to write the file.

A Python source file normally ends with **.py**, for example `hello.py`, `calculator.py`, or `personal_introduction.py`. The extension helps people and tools recognise the file as Python source code.

Python is popular for several practical reasons: readable syntax, a large standard library, thousands of third-party packages, cross-platform support, and a large community. Popularity is not the same as "best for every task", but it makes Python a strong first language and a useful tool for many real projects.

### Step 3: The parts of a Python statement

A **statement** is one instruction in a program. This is a statement:

```python
print("Hello, Python!")
```

Read it from the inside out:

- `print` is the **function name**. It is a built-in function that displays values.
- The **parentheses** `( )` mark the values you are giving to the function. Programming calls these values **arguments**.
- The **quotation marks** turn the text into a **string**. A string is a sequence of characters treated as text.
- `Hello, Python!` is the string's content. The quotes are not displayed; they only tell Python where the text starts and ends.

Python needs both the opening and closing parenthesis, and both quotation marks must match. Single quotes also work:

```python
print('Hello, Python!')
```

Both statements display the same text. Choose one style and be consistent. The examples in this course mostly use double quotes.

Python is **case-sensitive**. `print` is not the same name as `Print`. The lowercase version is the built-in function. This is a common first error because capitalisation feels cosmetic in English; in Python it changes the name.

### Step 4: Three small programs, three outputs

Start with the smallest useful program:

```python
print("Hello, Python!")
```

Expected output:

```text
Hello, Python!
```

Now add a second statement. Python executes statements from top to bottom:

```python
print("Hello, Python!")
print("I am learning to program.")
```

Expected output:

```text
Hello, Python!
I am learning to program.
```

A third example mixes text and a number:

```python
print("I have", 2, "questions.")
```

Expected output:

```text
I have 2 questions.
```

Notice that the number `2` is not in quotes. It is a number value, not text. `print()` can display both. By default, it puts a space between multiple values and starts a new line after the output.

If you run code and nothing appears, check that you actually called `print()`, that the parentheses are present, and that you ran the file rather than only saving it.

### Step 5: Knowledge check: name the parts

**Task:** In the statement print("Welcome"), what is the role of the quotation marks?

Choose one answer:

- They mark Welcome as a string of text.

- They turn the line into a comment.

- They group the parentheses together.

- They are printed along with the words Welcome.

**Correct answer:** They mark Welcome as a string of text.

**Why:** A string is text inside matching single or double quotes. The quotes tell Python where the text begins and ends.

### Step 6: Predict the output

**Task:** What does this program display?

print("Python")
print("is", "fun")

Choose one answer:

- Python
is fun

- Python is fun

- "Python"
"is", "fun"

- "is fun"
Python

**Correct answer:** Python
is fun

**Why:** Two print() calls produce two lines. The default separator between values is a space, and the default ending is a newline.

### Step 7: Guided coding: your first statement

**Task:** Write a program that displays exactly: Python is readable

**Your task:**

- Use the print() function.

- Put the message inside matching quotation marks.

- Run the code, then check your solution.

**Starter code:**

```python
# Write your first Python statement below
```

**Expected output:**

```text
Python is readable
```

**Expected behaviour:** The console contains one line: Python is readable

**Why this works:** print() displays its argument. The string is the text inside the quotes, so the output is exactly Python is readable.

#### Hints

- Start with the lowercase word print.

- Put the message inside the parentheses.

- The message must be inside matching quotes: "Python is readable".

#### Solution

```python
print("Python is readable")
```

The function name is print, the parentheses contain one string argument, and the quotes are matched.

### Step 8: Debug: fix the capital letter

**Task:** The starter code is supposed to display Python is readable but Python reports an error. Find and fix the mistake.

**Your task:**

- Read the error message in the console.

- Look carefully at the spelling and capitalisation of the function name.

- Run the corrected program and check the output.

**Starter code:**

```python
Print("Python is readable")
```

**Expected output:**

```text
Python is readable
```

**Expected behaviour:** The console contains Python is readable and no error.

**Why this works:** Python treats print and Print as different names. Only print refers to the built-in function.

#### Hints

- The error mentions a name that is not defined.

- Python cares about uppercase and lowercase letters.

- Change only the capital P to a lowercase p.

#### Solution

```python
print("Python is readable")
```

Changing Print to print calls the built-in function and removes the error.

### Step 9: Independent practice: one call, two values

**Task:** Write one print() statement that displays exactly: Course: Python Basics
Use two values in the call: the label "Course:" and the text "Python Basics".

**Your task:**

- Use a single print() statement with two values separated by a comma.

- Put both values in matching quotation marks.

- print() will place one space between the two values.

**Starter code:**

```python
# Display the course label and value
```

**Expected output:**

```text
Course: Python Basics
```

**Expected behaviour:** The console contains one line: Course: Python Basics.

**Why this works:** One print() call displays both values. Between two values print() uses a single space by default, giving Course: Python Basics.

#### Hints

- Write one print() statement.

- Pass two string values separated by a comma.

- The second value is "Python Basics" with a capital B.

#### Solution

```python
print("Course:", "Python Basics")
```

The two string arguments are displayed in order with one space between them.

### Step 10: Common mistakes and lesson summary

Read the common mistakes before the final review. Most early Python errors come from small punctuation or capitalisation differences, not from a lack of intelligence.

### Step 11: Lesson review

**Task:** Which statement about Python is accurate?

Choose one answer:

- Python source code is read and executed by the Python interpreter.

- Python can only run after it is converted into a .exe file.

- Python source files must use the .python extension.

- Python strings must be written without any quotation marks.

**Correct answer:** Python source code is read and executed by the Python interpreter.

**Why:** Python is commonly interpreted: the interpreter reads source code and executes it, reporting syntax or runtime errors along the way.

## Common mistakes and how to fix them

- **Writing Print with a capital P.** Use print; Python is case-sensitive.
- **Forgetting a closing parenthesis or quotation mark.** Check that every opening symbol has a matching closing symbol.
- **Putting text outside quotation marks.** Wrap text in matching single or double quotes; numbers can appear without quotes.
- **Saving the file without running it.** Run the file with the Python interpreter and read the console output.
- **Believing Python is only for AI or only for beginners.** Python is general-purpose and used across many fields and experience levels.

## Lesson summary

- Python is a high-level, general-purpose, interpreted programming language.
- Source files normally use the .py extension.
- The Python interpreter executes source code and reports errors.
- A statement is one instruction; print() is a built-in function that displays values.
- Strings are text inside matching quotes; the quotes themselves are not printed.
- Python executes statements from top to bottom and is case-sensitive.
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

## Learning objectives

- Match real tasks to common Python application areas.
- Explain why Python is useful for web backends, data work, automation, AI, science, and education.
- Distinguish the part Python plays from the parts played by libraries, browsers, and other services.
- Choose a realistic Python use case for a student project.

### Step 1: Python is probably already around you

A music app recommends a song. A college office produces an attendance report. A research team analyses thousands of readings. A small business renames hundreds of invoice files. A website remembers your login. These are different problems, but Python may be involved behind the scenes in any of them.

The important word is **behind the scenes**. Python is rarely the button you tap or the animation you see. It is often the worker that receives a request, processes data, talks to a database, or produces a file. Understanding where Python fits helps you choose it for the right reasons instead of treating it as a magic answer for every project.

### Step 2: Six application areas worth knowing

**Web development.** Frameworks such as Django and Flask let Python receive requests from a browser, apply rules, read or write database records, and send a response. If you submit a college form and the server stores it, a backend language may be doing that work. Python is common on the server side, not inside the browser's visual layer.

**Data analysis.** Libraries such as pandas and NumPy help clean, transform, summarise, and visualise data. A college might analyse attendance, a shop might study sales, and a sports team might measure player performance. The value comes from asking a clear question and checking the data, not from the library alone.

**Artificial intelligence and machine learning.** Python is widely used to prepare data, train models, evaluate results, and connect models to applications. A model can classify an image or predict a value after learning patterns from examples. Python is the tool used to build and run the workflow; it does not make the result automatically correct or fair.

**Automation.** A short script can rename files, combine spreadsheets, generate reports, download public data, or check a folder for new files. Automation is a good fit when a digital task is repetitive and follows clear rules.

**Scientific computing and education.** Researchers use Python for simulations, calculations, and data processing. Teachers and students use it because the syntax is readable and the same language can grow from a first print statement to a real analysis.

**Scripting and glue code.** Python is often used to connect other tools: read a file, call a service, transform the result, and save it. This "glue" role is less glamorous than AI, but it is extremely common in real workplaces.

### Step 3: Where Python fits, and where it does not

A web application usually has several layers. The **frontend** runs in the browser and handles layout, buttons, and immediate interaction. The **backend** runs on a server and handles accounts, permissions, data storage, and business rules. Python is commonly a backend language. It does not replace HTML, CSS, or JavaScript in the browser.

A data project usually involves a **source** (a file, database, or API), a **pipeline** (cleaning and transformation), an **analysis** (statistics or a model), and a **presentation** (a chart, report, or dashboard). Python can handle several of these stages, but the quality of the answer still depends on the data and the question.

An AI project is not "write Python, get intelligence". It usually involves collecting examples, cleaning them, choosing a model, training or using the model, measuring performance, and monitoring the result. Python is the workshop; the data and the evaluation are the raw materials and the quality check.

Python is not the best choice for every task. A browser interface needs JavaScript or WebAssembly. A tiny embedded device may need C or C++. A performance-critical game engine may use C++ with a scripting layer. A mobile app may use Kotlin or Swift. Choosing Python should be a reasoned decision, not a habit.

### Step 4: Three examples with expected results

These examples are illustrations, not full programs. They show the shape of the work.

**Example 1: A study reminder.** A script reads a list of assignment deadlines and prints the ones due this week.

```text
Due this week:
- Maths assignment: Friday
- Python practice: Saturday
```

The Python part is the comparison and formatting. The dates could come from a file or a database.

**Example 2: A file cleanup.** A script renames every photo in a folder from `IMG_1042.jpg` to `trip-2026-1042.jpg`. The rule is predictable, so automation removes hours of repetitive clicking.

**Example 3: A simple web backend.** A student submits a form. The backend checks that the fields are present, stores the record, and sends back a success message. Python may handle the checking and storage; the browser still needs HTML, CSS, and JavaScript to display the form.

Notice the pattern: Python is valuable when there is a **repeatable process**, **data to handle**, or **rules to apply**. The application area changes, but the need for clear inputs, processing, and outputs stays the same.

### Step 5: Knowledge check: match the task

**Task:** A library wants to rename 4,000 scanned book files using one consistent naming rule. Which Python application area fits best?

Choose one answer:

- Automation, because a script can apply the naming rule to every file

- Artificial intelligence, because the script must learn naming patterns

- Frontend development, because file names are shown on screens

- Scientific computing, because scanned books are research material

**Correct answer:** Automation, because a script can apply the naming rule to every file

**Why:** Automation fits when a digital task is repetitive, rule-based, and too large to be worth doing by hand.

### Step 6: Predict the best fit: analysing marks

**Task:** A college has a spreadsheet of daily attendance marks and wants the average attendance for each subject, with subjects below 75% highlighted. Which description fits this task best?

Choose one answer:

- Data analysis: clean the records, calculate averages, and highlight weak subjects

- Automation only: rename the spreadsheet file so it is easier to find

- Frontend development: build buttons so teachers can click each subject

- Image recognition: train a model to read the spreadsheet from a photo

**Correct answer:** Data analysis: clean the records, calculate averages, and highlight weak subjects

**Why:** When the input is data and the output is a summary or decision, the application area is data analysis, whatever tool displays the result.

### Step 7: Guided scenario: the attendance report

**Task:** A college office receives one attendance spreadsheet every week and needs a short report naming the subjects below 75% attendance. In two or three sentences, describe the input, the processing, and the output, and explain why this task suits Python automation.

Write your answer in the box (Input: ... Processing: ... Output: ...).

**Expected answer:** See the explanation.

**Why:** A scenario answer is strong when it names the input data, the processing steps, the visible output, and the reason a script fits the task.

#### Hints

- Start with what arrives every week: the spreadsheet of attendance records.

- Say what Python computes from those records, such as each subject's percentage.

- Finish with the report and one sentence on why repeating this by hand is wasteful.

#### Solution

**Answer:** The input is the weekly attendance spreadsheet. Python reads the records, calculates each subject's percentage, and filters the subjects below 75%. The output is a short report listing those subjects. This suits automation because the same check repeats every week instead of being done by hand.

The input is the spreadsheet data, the processing is percentage calculation and filtering, the output is the report, and the weekly repetition is why a script fits.

### Step 8: Debug the claim

**Task:** A student says: 'I will use Python to build the buttons and animations inside the browser.' What is the most useful correction?

Choose one answer:

- Browser interaction is built with browser technology; Python usually serves the backend

- Python cannot be used anywhere on the web, so the whole plan is impossible

- Python can build buttons if the page files are renamed by a script first

- Python only belongs to AI projects, which is why the claim fails

**Correct answer:** Browser interaction is built with browser technology; Python usually serves the backend

**Why:** Python can generate pages and serve APIs, but the browser's interactive layer is normally handled by JavaScript or a browser framework.

### Step 9: Independent practice: choose a real problem

**Task:** Name one problem from your own college, home, or hobby that Python could help with. In two or three sentences, explain the input, the processing, and the output.

Write your answer in the box (A problem I could solve with Python is ...).

**Expected answer:** See the explanation.

**Why:** A useful project idea has a clear source of information, a repeatable operation, and a result someone can use.

#### Hints

- Start with a task you or someone you know repeats.

- Name the information involved: marks, attendance, files, expenses, or notes.

- Finish by saying what the program should show or save.

#### Solution

**Answer:** In my college, I collect attendance data from each subject, calculate each student's percentage, and print a warning list for students below 75%.

The input is the attendance data, the processing is the percentage calculation and filtering, and the output is the warning list.

### Step 10: Common mistakes and lesson summary

Review the common mistakes before the final check. The biggest misconception is that Python is only for one field, usually AI.

### Step 11: Lesson review

**Task:** Which pairing is most accurate?

Choose one answer:

- Python for a web backend; JavaScript for browser interaction

- Python for every browser animation; no other language needed

- Python only for AI; data analysis uses a different language

- Python for every browser animation; no server work is needed

**Correct answer:** Python for a web backend; JavaScript for browser interaction

**Why:** Different layers use different tools. Python is often the backend and data language; the browser still needs client-side technology.

## Common mistakes and how to fix them

- **Assuming Python is only for AI.** Python is general-purpose: web backends, data, automation, science, education, and more.
- **Confusing a library with the language.** pandas, NumPy, Django, and Flask are tools written in or for Python; they are not Python itself.
- **Thinking Python replaces HTML, CSS, and JavaScript.** Python can serve a page, but the browser still renders and interacts with it using browser technologies.
- **Choosing Python because it is popular rather than because it fits.** State the task, performance needs, platform, and libraries before choosing a language.
- **Expecting an AI model to be correct because it is written in Python.** Model quality depends on data, design, evaluation, and monitoring as well as code.

## Lesson summary

- Python is used in web backends, data analysis, AI/ML, automation, scientific computing, education, and scripting.
- Python is often behind the scenes rather than the visible browser interface.
- A data or AI project involves data, processing, evaluation, and presentation, not just code.
- Automation fits repetitive digital tasks with clear rules.
- The application area should guide the tool choice, not the other way around.
$edunexa_lesson_03$,
   3, false),
  ('07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid,
   'Understanding Programming Languages',
   $edunexa_lesson_04$
# Lesson 4 -- Understanding Programming Languages

## Learning objectives

- Explain what a programming language provides beyond individual instructions.
- Distinguish high-level from low-level languages and compiled from interpreted execution.
- Compare Python, Java, C, and JavaScript using trade-offs rather than slogans.
- Choose a language for a scenario and justify the choice.

### Step 1: The same idea, different clothes

The sentence "display a greeting" can be expressed in many human languages: Namaste, Hello, Bonjour, Hola. The meaning is similar, but the grammar and the audience differ.

Programming languages work in a similar way. Python, Java, C, and JavaScript can all display a greeting, but they require different syntax, different tools, and different levels of machine detail. None of them is "English with a compiler". Each is a formal language with rules, a community, and a set of problems it handles well.

Learning one language teaches you patterns that transfer. Learning a second language makes those patterns visible, because you stop confusing "how Python does it" with "how programming must work".

### Step 2: What a programming language actually provides

A programming language gives you more than a list of commands. It provides:

- **Syntax:** the grammar for writing valid code.
- **Semantics:** the meaning of each construct. For example, what does addition do to two strings?
- **Types:** rules for values such as numbers, text, and collections.
- **Abstractions:** ways to group instructions, such as functions, classes, and modules.
- **A standard library:** built-in tools for files, dates, networking, and more.
- **An ecosystem:** third-party packages, frameworks, documentation, and people who can help.
- **A runtime or toolchain:** the interpreter, compiler, virtual machine, or browser that executes the code.

A **high-level language** hides machine details so you can work with readable concepts. Python and JavaScript are high-level. A **low-level language** exposes more of the machine, such as memory addresses and processor instructions. C is lower-level than Python, though it is still far above raw machine code.

Lower-level does not automatically mean "better". It means more control and more responsibility. Higher-level does not automatically mean "slower" either; modern runtimes are complex, and performance depends on the task.

### Step 3: How code becomes action: compilers and interpreters

A processor executes machine instructions. A programming language is not machine code, so something must translate it.

A **compiler** translates source code into another form, often machine code or bytecode, before the program runs. If compilation succeeds, the resulting program can often start without the compiler present. Errors are reported during compilation, and some errors may only appear at runtime.

An **interpreter** reads source code and executes it, usually translating and running it step by step. Python is commonly described as interpreted. In practice, Python first compiles source code to an internal **bytecode**, then a virtual machine executes that bytecode. This is why you may see a `.pyc` file or a `__pycache__` folder: Python has cached a compiled form.

Some languages use both approaches. Java compiles to bytecode and runs it on the Java Virtual Machine. JavaScript engines use just-in-time compilation, translating hot code while the program runs. The labels are useful starting points, not absolute walls.

For a beginner, the practical differences are:

1. **How you run the program.** Python usually runs a file directly; C usually needs a compile step.
2. **When errors appear.** Some problems are caught before running; others only appear with specific inputs.
3. **What must be installed.** A Python program needs Python; a compiled C program may run without a C compiler.
4. **How performance is achieved.** Interpreted code often has overhead, while compiled code can be optimised for the machine.

### Step 4: A fair comparison of four languages

Here is the same greeting in four languages. The point is not to memorise the syntax; it is to notice how much surrounding structure each language requires.

**Python**

```python
print("Hello, world!")
```

```text
Hello, world!
```

**JavaScript**

```javascript
console.log("Hello, world!");
```

```text
Hello, world!
```

**Java**

```java
public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, world!");
    }
}
```

```text
Hello, world!
```

**C**

```c
#include <stdio.h>

int main(void) {
    printf("Hello, world!\n");
    return 0;
}
```

```text
Hello, world!
```

Python is concise and readable. JavaScript is essential for browser interaction. Java is common in large enterprise systems and Android-related development, with a strong type system. C gives direct control over memory and hardware, which is valuable in operating systems, embedded devices, and performance-sensitive components.

A simplified comparison:

| Language | Common strengths | Common costs |
| --- | --- | --- |
| Python | Readable, fast to develop, strong data/AI ecosystem | Slower for some CPU-heavy work; dynamic typing can hide errors |
| Java | Strong tooling, explicit types, large enterprise ecosystem | More boilerplate; JVM startup and memory overhead |
| C | Direct control, small runtime, predictable performance | Manual memory management; more room for dangerous mistakes |
| JavaScript | Runs in every modern browser; huge web ecosystem | Browser and runtime quirks; dynamic typing |

Every row is incomplete. Python can be fast with optimised libraries; JavaScript can run servers; Java can run on small devices; C can be used for application code. The table describes common strengths, not absolute limits.

### Step 5: Knowledge check: translation

**Task:** What is the main difference between a compiler and an interpreter?

Choose one answer:

- A compiler translates before execution; an interpreter translates and executes as the program runs.

- A compiler always produces a better program.

- An interpreter cannot report errors before running a line.

- A compiler checks every possible input before the program ever runs.

**Correct answer:** A compiler translates before execution; an interpreter translates and executes as the program runs.

**Why:** Compilation and interpretation are strategies for turning source into action. They can be combined, as in Java bytecode or JavaScript JIT compilation.

### Step 6: Predict the best fit

**Task:** A team is building a small program that must run directly on a microcontroller with very little memory and must control hardware pins. Which language is the most natural starting point?

Choose one answer:

- C

- Python

- JavaScript

- Java

**Correct answer:** C

**Why:** Choose based on constraints. C's low-level control and small runtime fit the hardware and memory limits in this scenario.

### Step 7: Guided scenario: browser reactions, stored records

**Task:** A student club app must react instantly when a member taps a button in the browser, and it must also save those sign-ups on a server so nobody loses them. Recommend a sensible language/tool split for the browser part and the server part, and give one reason for each choice.

Write your answer in the box (For instant browser reactions I would use ... because ...).

**Expected answer:** See the explanation.

**Why:** A strong answer splits the work by layer: browser technology for instant interaction, and a server language with storage for saved records, each with a fit-based reason.

#### Hints

- Think about which part runs inside the browser when a button is tapped.

- Think about which part must keep the sign-ups safely after the page closes.

- One sentence per layer is enough: choice first, then because.

#### Solution

**Answer:** For instant browser reactions I would use JavaScript, because the browser runs it directly for clicks and animations. For saving sign-ups I would use a Python backend on the server, because Python web frameworks make stored records and simple rules quick to build and read.

JavaScript fits the browser layer because it runs there natively. A server backend such as Python fits the storage layer because frameworks handle records and rules away from the browser.

### Step 8: Independent practice: defend a choice

**Task:** A student wants to build a data-analysis project that reads a CSV file and produces charts. Choose Python, C, JavaScript, or Java. Give two reasons for your choice and one trade-off. Any of these languages can be defended when your reasons match the task and you name an honest cost.

Write your answer in the box (I would choose ... because ...).

**Expected answer:** See the explanation.

**Why:** For CSV analysis and charts, Python is a common strong fit because of its data libraries, but a C, JavaScript, or Java answer can also pass when it gives task-matching reasons and names a real trade-off.

#### Hints

- Start with the language name, then say what it makes easy for this task.

- A second reason can come from platform fit, performance, or tooling, not just libraries.

- Finish with a cost: every language gives something up for this kind of project.

#### Solution

**Answer:** I would choose Python because its data libraries handle CSV files and charts well, and its readable syntax makes the analysis easier to develop and maintain. A trade-off is that Python may be slower than C for very large or CPU-heavy computations.

The answer names a language, supports it with two different reasons (libraries and readability), and acknowledges a real limitation (speed on heavy workloads).

### Step 9: Debug the comparison

**Task:** A classmate says: 'Python is interpreted, so it never reports an error before running, and JavaScript only works inside browsers.' Which response is the most accurate correction?

Choose one answer:

- Python still parses the whole file and can report a SyntaxError before executing, and JavaScript also runs on servers through Node.js and other runtimes.

- Only the Python half is wrong; JavaScript really is limited to browsers.

- Only the JavaScript half is wrong; interpreted languages never check anything before running.

- Both halves of the claim are fully correct as written.

**Correct answer:** Python still parses the whole file and can report a SyntaxError before executing, and JavaScript also runs on servers through Node.js and other runtimes.

**Why:** Interpretation does not mean 'no pre-checks'. Python parses the file first, and JavaScript is used both in browsers and on servers.

### Step 10: Common mistakes and lesson summary

Review the common mistakes before the final check. Language debates often go wrong when people compare slogans instead of requirements.

### Step 11: Lesson review

**Task:** Which statement is the most accurate comparison?

Choose one answer:

- Languages make different trade-offs; the best choice depends on the task, constraints, and ecosystem.

- Python is always the fastest and best choice.

- All languages have identical syntax, so only the name changes.

- The newest language is always the best choice for every new project.

**Correct answer:** Languages make different trade-offs; the best choice depends on the task, constraints, and ecosystem.

**Why:** A fair comparison names strengths and costs and connects them to the problem being solved.

## Common mistakes and how to fix them

- **Saying one language is 'best' without naming the task.** State the requirements first: platform, performance, libraries, team, and maintainability.
- **Confusing a language with its runtime or framework.** Python is the language; the interpreter is the runtime; Django is a framework.
- **Assuming interpreted code is always slow and compiled code is always fast.** Performance depends on the workload, libraries, optimisations, and runtime.
- **Treating syntax differences as the whole comparison.** Also compare types, tooling, ecosystem, deployment, and error behaviour.
- **Believing a second language erases the first.** Concepts transfer; syntax changes. Learning more languages deepens your understanding.

## Lesson summary

- A language provides syntax, semantics, types, abstractions, a standard library, an ecosystem, and a runtime.
- High-level languages hide machine details; low-level languages expose more control and responsibility.
- Compilers translate before execution; interpreters translate and execute as the program runs; many systems combine both.
- Python favours readability and a broad ecosystem; Java favours explicit structure and enterprise tooling; C favours control; JavaScript is central to browsers.
- Choose a language by matching its strengths and costs to the problem.
$edunexa_lesson_04$,
   4, false),
  ('07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid,
   'Installing Python',
   $edunexa_lesson_05$
# Lesson 5 -- Installing Python

## Learning objectives

- Explain what the Python installation provides and why an editor alone is not enough.
- Install Python on Windows, macOS, or Linux using the appropriate installer or package manager.
- Verify the installation from a terminal and diagnose a failed command.
- Run a Python file from the correct folder using python or py.

### Step 1: The editor is not the engine

You can write a perfect recipe in a notebook, but the notebook does not cook the meal. In the same way, a code editor can hold a Python file, but the editor does not execute Python by itself. The **Python interpreter** is the program that reads and runs your code.

Many beginners install VS Code first, type a program, press a Run button, and see an error. Sometimes the code is fine; the interpreter is missing or not selected. Installing Python is therefore a real setup step, not a formality.

In this lesson you will install the interpreter, confirm that your terminal can find it, and run a file. You do not need to memorise every installer screen. You need to understand what the installer puts on your computer and how to check that it works.

### Step 2: What the Python installer provides

A typical Python installation includes:

- **The interpreter**, usually a command named `python` or `py` on Windows, and `python3` on macOS and Linux.
- **The standard library**, a large collection of modules for files, dates, maths, networking, and more.
- **pip**, the package installer used to add third-party libraries.
- **The Python launcher** on Windows, which can find installed Python versions.
- **Documentation and tools** such as the interactive shell and virtual-environment support.

The installer may also offer to add Python to your **PATH**. The PATH is a list of folders the terminal searches when you type a command. If Python's folder is on the PATH, typing `python` or `py` can find it. If it is not, the terminal may say the command is not recognised even though Python is installed somewhere on the computer.

On Windows, the official installer includes an option often labelled **Add Python to PATH**. Select it unless you have a specific reason not to. On macOS, the official installer or Homebrew can install Python. On Linux, the system package manager is common, but be careful: many Linux systems use Python internally, so avoid replacing the system Python. A separate version or a virtual environment is safer for projects.

### Step 3: Install and verify, step by step

The exact screens differ by operating system, but the sequence is similar.

**Windows**

1. Open the official Python downloads page and choose the current Python 3 installer for Windows.
2. Run the installer. Select **Add Python to PATH**, then install.
3. Open a new PowerShell or Command Prompt window. Existing terminals may not see the updated PATH.
4. Run one of these commands:

```text
python --version
```

or, if the launcher is installed:

```text
py --version
```

Expected output is a version number, for example:

```text
Python 3.14.0
```

Your version may be different. What matters is that a version appears and the command does not fail.

**macOS**

1. Install Python 3 from the official installer or with Homebrew (`brew install python`).
2. Open Terminal.
3. Run `python3 --version`. On macOS, the command `python` may refer to an older system tool or may not exist; `python3` is the safer check.
4. Run a file with `python3 hello.py`.

**Linux**

1. Check whether Python 3 is already installed: `python3 --version`.
2. If it is missing, use your distribution's package manager. On Debian or Ubuntu: `sudo apt install python3`.
3. Run a file with `python3 hello.py`.
4. Avoid replacing the system `python3`; use a virtual environment for project packages.

**Verify pip**

```text
python -m pip --version
```

On macOS or Linux, use `python3 -m pip --version`. This runs pip through the interpreter you selected, which is safer than assuming a separate `pip` command points to the right Python.

### Step 4: Reading terminal results

A terminal is a text interface for running commands. When you type a command, the shell finds the program, runs it, and prints the result. The **prompt** is the text before your cursor; it is not something you type.

A successful version check looks like this:

```text
$ python --version
Python 3.14.0
```

The `$` is a common prompt symbol in examples; on Windows PowerShell you may see something like `PS C:\Users\You>`. Do not type the prompt.

A failed command often looks like this:

```text
python : The term 'python' is not recognized as the name of a cmdlet, function, script file, or operable program.
```

That message means the shell could not find a program named `python` on its PATH. It does not prove that Python is absent. Try `py --version` on Windows, or reopen the terminal after installation. On macOS or Linux, try `python3 --version`.

When you run a file, the file must exist in the folder the terminal is currently using. The **working directory** is that current folder. Running `python hello.py` from the wrong folder produces an error such as "can't open file" even when the file exists somewhere else.

Useful commands:

```text
cd folder-name
dir
```

On macOS or Linux, use `ls` instead of `dir`. The `cd` command changes the working directory; the listing command shows what is in it.

### Step 5: Knowledge check: what does PATH do?

**Task:** You installed Python, but the terminal says the command is not recognised. What is the most likely explanation?

Choose one answer:

- The folder containing the Python command is not on the terminal's PATH.

- The computer's processor does not support Python.

- The Python code in the file has a syntax error.

- The file was saved with a .txt extension instead of .py.

**Correct answer:** The folder containing the Python command is not on the terminal's PATH.

**Why:** PATH is the terminal's search list. Reopen the terminal after installation, use the Windows launcher (py), or add the Python folder to PATH.

### Step 6: Predict the terminal result

**Task:** Python is installed correctly and PATH is set. You type python --version and press Enter. What should the terminal show?

Choose one answer:

- A line such as Python 3.14.0

- The VS Code window opens automatically.

- Nothing at all; version checks only work inside a .py file.

- An empty file opens in a text editor for typing.

**Correct answer:** A line such as Python 3.14.0

**Why:** The --version flag tells the Python interpreter to print its version and exit, which confirms the terminal can find and run Python.

### Step 7: Guided activity: verify Python

**Task:** Type one command that checks the installed Python version on your system. Use the Windows, macOS, or Linux form shown in the lesson.

Write your answer in the box (python ...).

**Expected answer:** python --version, py --version, or python3 --version

**Why:** Both commands ask a Python launcher to report its version. On macOS and Linux, python3 --version is the usual form.

#### Hints

- Start with python or py.

- The flag is two hyphens followed by the word version.

- A complete answer looks like: python --version.

#### Solution

**Answer:** python --version

The interpreter prints a version number such as Python 3.14.0. On Windows, py --version also works when the launcher is installed. If the command is not found, check PATH and reopen the terminal.

### Step 8: Guided activity: run a file

**Task:** You are in the folder that contains hello.py. Type the command that runs the file on your system.

Write your answer in the box (py ...).

**Expected answer:** py hello.py, python hello.py, or python3 hello.py

**Why:** The command names the interpreter first and the file second. The terminal's working directory must contain hello.py.

#### Hints

- Start with the interpreter command.

- Put a space after the command.

- Then write the file name, including .py: hello.py.

#### Solution

**Answer:** py hello.py

The launcher finds Python and passes hello.py to it. On systems where the py launcher is unavailable, python hello.py does the same job. If the file is in another folder, use cd to reach that folder first.

### Step 9: Debug: the Microsoft Store opens

**Task:** On Windows, typing python opens the Microsoft Store instead of running Python. What should you try first?

Choose one answer:

- Try py --version, then use py hello.py if the launcher is installed.

- Reinstall Windows immediately.

- Rename the file to python.py.

- The hello.py code must be rewritten without print statements.

**Correct answer:** Try py --version, then use py hello.py if the launcher is installed.

**Why:** Windows can register a Store alias for python. The py launcher often finds the real installation; after that, check PATH or the installed Python version.

### Step 10: Independent practice: diagnose a failed run

**Task:** A friend says: 'I installed Python and saved hello.py on my Desktop, but when I type python hello.py I get can't open file.' List two things they should check, in order.

Write your answer in the box (First, check ... Then check ...).

**Expected answer:** See the explanation.

**Why:** The most common causes are running from the wrong folder, misspelling the file name, or using an interpreter command that the terminal cannot find.

#### Hints

- The terminal only looks in its current folder unless you give a path.

- File names are case-sensitive on some systems and the extension must be .py.

- Confirm that python --version or py --version works before blaming the file.

#### Solution

**Answer:** First, use cd to move to the Desktop or the folder containing hello.py, and confirm the file is there. Then check the exact name and extension, and confirm that py --version or python --version works.

Each check isolates one layer: the working directory, the file name, and the interpreter command.

### Step 11: Common mistakes and lesson summary

Review the setup mistakes below. Most installation problems are PATH or working-directory problems, not broken code.

### Step 12: Lesson review

**Task:** Which sequence is correct for running hello.py on Windows?

Choose one answer:

- Open a terminal, cd to the folder containing hello.py, then run py hello.py.

- Open the file in an editor and press Save; saving runs the program.

- Double-click hello.py and assume the output appears in the editor.

- Type the Python code directly into PowerShell and press Enter.

**Correct answer:** Open a terminal, cd to the folder containing hello.py, then run py hello.py.

**Why:** Working directory plus a working interpreter command is the reliable path to running a Python file.

## Common mistakes and how to fix them

- **Installing VS Code and assuming Python is included.** Install the Python interpreter separately, then select it in the editor.
- **Not adding Python to PATH on Windows.** Select the PATH option in the installer or use the py launcher.
- **Using an old terminal after changing PATH.** Close and reopen the terminal so it receives the updated environment.
- **Running python hello.py from the wrong folder.** Use cd to reach the folder, then confirm the file is listed.
- **Replacing the system Python on Linux or macOS.** Use a separate installed version or a virtual environment; do not break system tools.
- **Assuming a version number must match a tutorial exactly.** A current Python 3 version is enough for this module; small version differences are normal.

## Lesson summary

- The Python interpreter is the program that runs Python code; an editor alone cannot execute it.
- The installer provides the interpreter, standard library, pip, and usually the Python launcher.
- PATH is the terminal's list of folders to search for commands.
- Verify with python --version, py --version, or python3 --version, depending on the system.
- Run a file from its folder with python hello.py, py hello.py, or python3 hello.py.
- A command-not-found message and a file-not-found message point to different problems.
$edunexa_lesson_05$,
   5, false),
  ('07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid,
   'Setting Up VS Code',
   $edunexa_lesson_06$
# Lesson 6 -- Setting Up VS Code

## Learning objectives

- Explain the roles of VS Code, the Python extension, and the Python interpreter.
- Install the Python extension and select the correct interpreter.
- Create a project folder, open it in VS Code, and run a Python file from the integrated terminal.
- Diagnose common editor and interpreter selection problems.

### Step 1: A workshop, not an engine

A carpenter's workshop is organised: tools have places, the workbench is clear, and the lighting is good. The workshop does not saw the wood by itself, but it makes careful work easier.

VS Code is a workshop for code. It gives you a file explorer, an editor, a terminal, syntax highlighting, and extensions. It does **not** contain the Python interpreter. When you press Run, VS Code asks an interpreter to execute the file. If the interpreter is missing or the wrong one is selected, even correct code can fail.

Setting up VS Code well means three things: a project folder, the Python extension, and the correct interpreter. Everything else is comfort.

### Step 2: What VS Code is and is not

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

### Step 3: Set up the editor in the right order

Follow this order. It prevents most beginner confusion.

1. **Install Python first.** Verify it in a terminal with `python --version` or `py --version`. If this fails, fix the installation before configuring the editor.
2. **Install VS Code.** Use the official download for your operating system.
3. **Install the Python extension.** Open the Extensions view, search for **Python** by Microsoft, and install it. Avoid installing several unrelated Python extensions at once.
4. **Create a project folder.** For example, `python-basics`. Put your `.py` files inside it.
5. **Open the folder in VS Code.** Use File > Open Folder. The folder name should appear in the Explorer.
6. **Select the interpreter.** Open the Command Palette (Ctrl+Shift+P on Windows/Linux, Cmd+Shift+P on macOS), run **Python: Select Interpreter**, and choose the Python 3 installation you verified. The status bar usually shows the selected version.
7. **Open the integrated terminal.** Use Terminal > New Terminal. The terminal should start in the project folder.
8. **Run the file.** In the terminal, type `py hello.py` on Windows or `python3 hello.py` on macOS/Linux. You can also use the Run button once the extension and interpreter are configured.

A correct run looks like this:

```text
PS C:\Users\You\python-basics> py hello.py
Hello, VS Code!
```

The prompt shows the folder, the command runs the file, and the program output appears on the next line. If the prompt is in a different folder, use `cd` before running the file.

Useful but optional settings:

- **Auto Save** reduces the chance of running an old version of the file.
- **Format On Save** can keep indentation consistent once a formatter is configured.
- **Word Wrap** helps with long lines but can hide the visual structure of code.
- **A clear terminal** makes output easier to read.

Do not spend hours installing themes and extensions before writing your first program. A simple, working setup is better than a complicated one you do not understand.

### Step 4: A repeatable workflow

A reliable workflow is more valuable than a lucky Run button.

1. Open the project folder.
2. Create or open a `.py` file.
3. Write a small change.
4. Save the file.
5. Run it in the integrated terminal.
6. Read the output and any error message.
7. Fix one problem at a time.
8. Run again.

If you use the Run button, check which file and interpreter it is using. The button may run the active file, not the file you think is active. The integrated terminal makes the command explicit: you can see the interpreter, the file name, and the working folder.

When an error appears, do not immediately change random lines. Read the last line of the error first. It usually names the error type and a short explanation. Then read the line number and the code around it. VS Code underlines some problems, but the terminal is the source of truth for execution.

### Step 5: Knowledge check: who runs the code?

**Task:** You have installed VS Code and the Python extension, but no Python interpreter. What happens when you try to run a file?

Choose one answer:

- The run fails because the extension needs an interpreter to execute Python.

- The file runs because VS Code includes Python.

- VS Code converts the file into a browser page and runs it there.

- The Run button silently downloads and installs Python on its own.

**Correct answer:** The run fails because the extension needs an interpreter to execute Python.

**Why:** VS Code is the editor. The Python extension integrates with an interpreter; without one, there is nothing to execute the code.

### Step 6: Predict the problem

**Task:** A student selects an old Python installation in VS Code. The code uses a feature that only exists in a newer version. What is the most likely result?

Choose one answer:

- The selected old interpreter may report an error or behave differently.

- VS Code automatically upgrades the selected interpreter.

- The code rewrites itself to use older syntax.

- The program simply runs more slowly, with no errors of any kind.

**Correct answer:** The selected old interpreter may report an error or behave differently.

**Why:** The interpreter is the execution environment. Selecting the wrong version can produce version-specific errors even when the code is valid elsewhere.

### Step 7: Guided activity: name the extension

**Task:** Which VS Code extension provides Python language support, running, debugging, and interpreter selection?

Write your answer in the box (The ... extension).

**Expected answer:** The Python extension (published by Microsoft)

**Why:** The official Python extension adds language support and connects VS Code to an interpreter. Install it from the Extensions view.

#### Hints

- It has the same name as the language.

- It is published by Microsoft.

- Search for Python in the Extensions view.

#### Solution

**Answer:** Python extension

The full name is the Python extension by Microsoft. After installation, use Python: Select Interpreter to connect the extension to the interpreter you installed.

### Step 8: Debug: the Run button fails

**Task:** The terminal works when the student types py hello.py, but the VS Code Run button reports that no Python interpreter is selected. What is the best fix?

Choose one answer:

- Run Python: Select Interpreter and choose the same Python installation that works in the terminal.

- Reinstall VS Code and delete the project folder.

- Rename hello.py to main.txt so VS Code can find it.

- Move hello.py to the Desktop and run it from there instead.

**Correct answer:** Run Python: Select Interpreter and choose the same Python installation that works in the terminal.

**Why:** The terminal may use the PATH command while the editor uses its own selected interpreter. Point both at the same installation.

### Step 9: Independent practice: write a setup checklist

**Task:** List, in order, the four most important steps to get from a fresh computer to running a Python file in VS Code. Include installing Python, installing VS Code, selecting the interpreter, and running the file.

Write your answer in the box (1. ...).

**Expected answer:** See the explanation.

**Why:** Install the runtime first, then the editor, then connect them by selecting the interpreter, then run a file from the project folder.

#### Hints

- The interpreter must exist before the editor can use it.

- The Python extension is installed inside VS Code.

- Selecting the interpreter connects the editor to the runtime.

#### Solution

**Answer:** 1. Install Python and verify it in a terminal. 2. Install VS Code and the Python extension. 3. Open the project folder and select the Python interpreter. 4. Open the integrated terminal and run the file, for example py hello.py.

This order separates installation, editing, configuration, and execution, so each failure has a clear place to investigate.

### Step 10: Common mistakes and lesson summary

Review the setup mistakes below. Most VS Code confusion comes from mixing up the editor, the extension, and the interpreter.

### Step 11: Lesson review

**Task:** Which statement best describes the relationship between VS Code and Python?

Choose one answer:

- VS Code is the editor; the Python interpreter executes the code; the extension connects them.

- VS Code and Python are the same program.

- The Python extension executes the code without an interpreter.

- VS Code is the interpreter, and Python is the editor you type in.

**Correct answer:** VS Code is the editor; the Python interpreter executes the code; the extension connects them.

**Why:** Editor, extension, and interpreter are layers. Knowing which layer owns a problem makes troubleshooting much faster.

## Common mistakes and how to fix them

- **Installing the Python extension before installing Python.** Install and verify the interpreter first; then add editor support.
- **Opening a single file instead of the project folder.** Open the folder so the Explorer, terminal, and interpreter settings share a workspace.
- **Selecting a different interpreter than the one verified in the terminal.** Use Python: Select Interpreter and choose the same installation.
- **Running the wrong file from the Run button.** Check the active file or use the integrated terminal with an explicit file name.
- **Changing code before reading the error message.** Read the error type, message, and line number; fix one cause at a time.
- **Spending more time on themes and extensions than on code.** Keep the setup simple until the basic write-save-run loop feels natural.

## Lesson summary

- VS Code is an editor and workspace, not the Python interpreter.
- The Python extension adds language support and connects VS Code to an interpreter.
- Open the project folder, select the interpreter, and run files from the integrated terminal.
- The selected interpreter determines which Python version and packages run.
- A simple, repeatable write-save-run-debug workflow beats a complicated setup.
- Read error messages before changing code.
$edunexa_lesson_06$,
   6, false),
  ('07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid,
   'Writing Your First Python Program',
   $edunexa_lesson_07$
# Lesson 7 -- Writing Your First Python Program

## Learning objectives

- Follow the complete write, save, run, inspect, and fix workflow for a .py file.
- Explain how statements execute in order and how output reaches the terminal.
- Recognise the parts of a complete print() statement and fix common syntax errors.
- Write a small multi-line program independently.

### Step 1: The first program is a conversation

The first program many people write is a greeting. It looks almost too simple:

```python
print("Welcome to EduNexa!")
```

But something important happens. You write text in a file, a different program reads it, a processor performs work, and characters appear in a terminal. For the first time, the machine is following **your** instructions.

The goal of this lesson is not to memorise a magic line. It is to understand the full loop: create a file, write a statement, save it, run it, read the output, and fix mistakes. Once that loop is reliable, every later program is an extension of it.

### Step 2: The anatomy of a Python program

A Python **source file** is a text file whose name ends in `.py`. It contains statements. A **statement** is one instruction, such as displaying text.

```python
print("Welcome to EduNexa!")
```

The parts:

- `print` is the function that displays values.
- `("Welcome to EduNexa!")` is the call: parentheses contain the argument.
- `"Welcome to EduNexa!"` is a string: text inside matching quotes.
- The newline at the end of the line separates this statement from the next one.

A program can contain several statements:

```python
print("Welcome to EduNexa!")
print("I am learning Python.")
print("This is my first program.")
```

Python executes them from top to bottom. The first line runs, then the second, then the third. Each `print()` ends with a newline by default, so each message appears on its own line.

The file name does not decide what the program does; the contents do. A file named `hello.py` is a convention, not a requirement. The `.py` extension is the important part for Python tooling.

### Step 3: Write, save, run, read, fix

Here is the complete beginner workflow.

1. **Create a project folder.** For example, `python-basics`.
2. **Create a file** inside it, for example `first_program.py`.
3. **Write a statement.** Start with one line so there is less to debug.
4. **Save the file.** Editors may show a dot or an unsaved marker until you save.
5. **Open a terminal in the project folder.**
6. **Run the file.** On Windows: `py first_program.py` or `python first_program.py`. On macOS/Linux: `python3 first_program.py`.
7. **Read the output.** If the program printed what you intended, change one thing and run it again.
8. **If there is an error, read it.** The last line names the error type; the line number points to the area to inspect.

Example:

```python
print("Welcome to EduNexa!")
```

```text
Welcome to EduNexa!
```

Now add a second statement:

```python
print("Welcome to EduNexa!")
print("Today I wrote my first program.")
```

```text
Welcome to EduNexa!
Today I wrote my first program.
```

A **bug** is a mistake in a program. A **syntax error** is a mistake in the grammar: a missing parenthesis, an unmatched quote, or a misspelled keyword. A **logic error** is a program that runs but produces the wrong result. The first kind stops execution; the second kind can be harder to notice because the program looks healthy.

If nothing appears, check that the file was saved, that you ran the correct file, and that the terminal is in the folder containing it.

### Step 4: Three progressively larger programs

**Program 1: one line.**

```python
print("Welcome to EduNexa!")
```

```text
Welcome to EduNexa!
```

**Program 2: multiple lines.**

```python
print("Welcome to EduNexa!")
print("I am learning Python.")
```

```text
Welcome to EduNexa!
I am learning Python.
```

**Program 3: a tiny profile.**

```python
print("STUDENT PROFILE")
print("Name: Asha")
print("Course: Computer Science")
print("Goal: Build something useful")
```

```text
STUDENT PROFILE
Name: Asha
Course: Computer Science
Goal: Build something useful
```

The third program is not more complex syntactically; it simply has more statements. The order is intentional: the heading appears before the details. If you moved the heading to the bottom, the program would still run, but the output would be less readable. Correctness includes the order and clarity of the output, not only the absence of errors.

An incorrect version:

```python
print("Welcome to EduNexa!"
```

Python reports a `SyntaxError` because the opening parenthesis has no closing partner. The fix is to add `)` at the end. Error messages are clues, not insults; they point to the first place the interpreter could not understand.

### Step 5: Knowledge check: execution order

**Task:** What does this program display?

print("First")
print("Second")
print("Third")

Choose one answer:

- First, then Second, then Third on separate lines.

- Third, then Second, then First.

- First Second Third on one line.

- FirstSecondThird on one line with no spaces.

**Correct answer:** First, then Second, then Third on separate lines.

**Why:** Execution order is the order of the statements. Each default print() call ends with a newline.

### Step 6: Predict the output

**Task:** What appears in the terminal after running this program?

print("A")
print("B")
print("C")

Choose one answer:

- A\nB\nC

- A-B-C

- "A"\n"B"\n"C"

- C B A

**Correct answer:** A\nB\nC

**Why:** Each print() call displays its string and ends with a newline.

### Step 7: Guided coding: your first file

**Task:** Write a program that displays exactly these two lines:
STUDENT PROFILE
Name: Asha

**Your task:**

- Use two print() statements, one per line.

- The heading comes first, exactly as shown in capitals.

- Run the program and compare the line order with the expected output.

**Starter code:**

```python
# Write a two-line profile program
```

**Expected output:**

```text
STUDENT PROFILE
Name: Asha
```

**Expected behaviour:** Two lines appear: the heading first, then the name line.

**Why this works:** The first call prints the heading and the second prints the name line. Statements run top to bottom, so the heading appears first.

#### Hints

- Start with the first print() statement for the heading.

- Put each message in matching quotes on its own line.

- The first string is all capitals: "STUDENT PROFILE".

#### Solution

```python
print("STUDENT PROFILE")
print("Name: Asha")
```

Two calls produce two lines in order: the heading, then the name.

### Step 8: Debug: the missing parenthesis

**Task:** This program should display Profile saved but Python stops with a SyntaxError. Find and fix the missing punctuation.

**Your task:**

- Read the error message in the console.

- Count the opening and closing parentheses.

- Run the fixed program and compare the output.

**Starter code:**

```python
print("Profile saved"
```

**Expected output:**

```text
Profile saved
```

**Expected behaviour:** The program runs without an error and displays Profile saved.

**Why this works:** Every opening parenthesis needs a closing parenthesis. The error points at the line where Python could not complete the call.

#### Hints

- The string ends with a quotation mark, but the call is not closed.

- Add a closing parenthesis at the end of the line.

- The fixed line is print("Profile saved").

#### Solution

```python
print("Profile saved")
```

The closing parenthesis completes the function call.

### Step 9: Independent practice: a three-line introduction

**Task:** Write a program that prints three lines: your name, your course, and one thing you want to build with Python. Use a separate print() statement for each line.

**Your task:**

- Use three print() statements.

- Use sample details if you do not want to share personal information.

- Each line should contain a label and a value, such as Name: Asha.

- Check that the console has exactly three non-empty lines.

**Starter code:**

```python
# Print your introduction
```

**Expected behaviour:** Three non-empty lines appear, one for each detail.

**Why this works:** Separate print() calls keep each detail on its own line. Labels make the output easier to read.

#### Hints

- Write three print() statements.

- Start each message with a label and a colon: Name: ...

- The exact content is yours; only the three-line structure is checked.

#### Solution

```python
print("Name: Asha")
print("Course: Computer Science")
print("I want to build: a study planner")
```

Each line has a label and a value, and the three calls produce three lines.

### Step 10: Common mistakes and lesson summary

Review the mistakes below. A program that runs is not automatically a program that communicates clearly.

### Step 11: Lesson review

**Task:** A program runs without an error but displays the heading after the details. What kind of problem is this?

Choose one answer:

- A logic or ordering problem: the program runs, but the output is not in the intended order.

- A syntax error, because every wrong order is a grammar error.

- An installation error, because Python cannot execute out-of-order files.

- A hardware error, because the file itself is stored in the wrong order.

**Correct answer:** A logic or ordering problem: the program runs, but the output is not in the intended order.

**Why:** A logic error produces a wrong or unclear result even though the program runs. Reordering the statements fixes it.

## Common mistakes and how to fix them

- **Forgetting to save before running.** Save the file and confirm the editor no longer shows an unsaved marker.
- **Running the wrong file or running from the wrong folder.** Check the command and the terminal prompt; use cd and list the folder if needed.
- **Missing a closing parenthesis or quotation mark.** Match every opening symbol with a closing symbol.
- **Typing a shell command inside a Python file.** Commands such as py hello.py belong in the terminal, not in the .py file.
- **Assuming a running program is correct.** Compare the output and order with the intended result.

## Lesson summary

- A Python source file normally ends in .py and contains statements.
- Python executes statements from top to bottom.
- print() displays its argument and ends with a newline by default.
- The write-save-run-read-fix loop is the basic development cycle.
- Syntax errors stop execution; logic errors produce a wrong or unclear result.
- Read the error type, message, and line number before changing code.
$edunexa_lesson_07$,
   7, false),
  ('07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid,
   'Understanding print()',
   $edunexa_lesson_08$
# Lesson 8 -- Understanding print()

## Learning objectives

- Explain what a function call, argument, and string are in the context of print().
- Distinguish text from numbers and predict how print() displays each.
- Use multiple values, sep, and end to control output.
- Diagnose quotation, separator, and newline mistakes.

### Step 1: Output is how a program speaks

A program can calculate the perfect answer and still be useless if nobody can see it. Output is the program's voice. In a terminal, `print()` is the simplest way to give the program a voice.

At first, `print()` looks like a single command: put text in the parentheses and it appears. Soon you will want more control. You will want a label and a value on the same line. You will want a date with hyphens instead of spaces. You will want two print calls to continue on one line. Those needs are exactly what multiple arguments, `sep`, and `end` solve.

This lesson turns `print()` from a magic word into a function you understand.

### Step 2: A function call is a request

A **function** is reusable code that performs a task. `print()` is a built-in function: it is already available when Python starts.

When you write:

```python
print("Hello")
```

you are making a **function call**. The name `print` identifies the function. The parentheses mark the call. The value inside the parentheses is an **argument**: information the function receives.

```text
print("Hello")
│     │
│     └── argument: the string "Hello"
└──────── function name
```

A function can receive more than one argument:

```python
print("Age:", 20)
```

Expected output:

```text
Age: 20
```

The two arguments are separated by a comma inside the call. By default, `print()` puts a space between them in the output.

A function may also accept **keyword arguments**, which name an option:

```python
print("A", "B", sep="-")
```

Here `sep` is a keyword argument. The equals sign assigns the value `"-"` to that option. The function uses it to decide what goes between the printed values.

### Step 3: Strings, numbers, and the quotes that matter

A **string** is text: a sequence of characters inside matching quotes. `"25"` is a string containing the characters 2 and 5. `25` is a number.

```python
print(25)
print("25")
```

Expected output:

```text
25
25
```

The output looks identical, but the values are different. The first is a number; the second is text. This difference matters later: a number can be used in calculations, while a string holds text. Choosing quotes deliberately decides which kind of value you have.

Quotes are syntax, not output. These two statements display the same thing:

```python
print("Hello")
print('Hello')
```

```text
Hello
Hello
```

Use matching quotes. A string that starts with a double quote and ends with a single quote is not closed correctly.

`print()` can display many kinds of values, including numbers, strings, and the results of expressions. In this module, focus on strings and numbers; later modules add collections and formatted output.

### Step 4: Multiple values and sep

When you pass several arguments, `print()` displays them in order. Its default separator is a single space.

```python
print("Python", "Java", "C")
```

```text
Python Java C
```

The `sep` keyword argument changes the separator:

```python
print("Python", "Java", "C", sep=", ")
```

```text
Python, Java, C
```

`sep=":"` produces `A:B:C`. `sep="\n"` puts each value on its own line, because \n is the newline character. `sep=""` joins the values with no space.

The separator only appears **between** values. It does not appear before the first value or after the last one. With one value, `sep` has no visible effect.

### Step 5: end and the newline

By default, each `print()` call ends with a **newline**. That is why two calls produce two lines.

```python
print("Hello")
print("World")
```

```text
Hello
World
```

The `end` keyword argument changes what is printed after the values:

```python
print("Hello", end=" ")
print("World")
```

```text
Hello World
```

The first call ends with a space instead of a newline, so the second call continues on the same line. `end=""` ends with nothing, joining the outputs directly.

A common mistake is to set `end` and then forget that the next `print()` will continue on the same line. That is not a bug by itself; it is a design choice. Use it when you want a sentence to continue, and use the default newline when each item should stand alone.

`sep` controls the gaps **inside** one call. `end` controls what happens **after** the call. Keeping those two ideas separate prevents many confusing outputs.

### Step 6: Knowledge check: number or text?

**Task:** What is the difference between print(50) and print("50")?

Choose one answer:

- The first prints a number; the second prints a string containing the characters 5 and 0.

- The first prints 50; the second prints the quote marks too.

- The second causes an error because numbers cannot be quoted.

- Neither statement prints anything until str() is called.

**Correct answer:** The first prints a number; the second prints a string containing the characters 5 and 0.

**Why:** The visible output is the same, but one value is numeric and the other is text. The distinction matters for operations and validation.

### Step 7: Predict the separator

**Task:** What does print("A", "B", "C", sep=":") display?

Choose one answer:

- A:B:C

- A B C

- A:B:C:

- A::B::C

**Correct answer:** A:B:C

**Why:** sep is placed between adjacent values: A, then :, then B, then :, then C.

### Step 8: Predict the ending

**Task:** What appears on the screen?

print("Good", end=" ")
print("morning")

Choose one answer:

- Good morning

- Good\nmorning

- Good, morning

- Goodmorning

**Correct answer:** Good morning

**Why:** end=" " replaces the default newline with a space, so the next print() continues on the same line.

### Step 9: Guided coding: control the separator

**Task:** Use one print() call with three values and sep=":" so the output is exactly A:B:C.

**Your task:**

- Pass the three values A, B, and C.

- Use sep=":" as a keyword argument.

- Do not print the colons as part of a single string; the task is to use the separator.

**Starter code:**

```python
# Use one print call with three values and a colon separator
```

**Expected output:**

```text
A:B:C
```

**Expected behaviour:** The console contains one line: A:B:C.

**Why this works:** print() places sep between each pair of values, producing A:B:C.

#### Hints

- Write one print() call with three string arguments.

- Add sep=":" after the values.

- The call looks like print("A", "B", "C", sep=":").

#### Solution

```python
print("A", "B", "C", sep=":")
```

The three values are printed in order with a colon between each pair.

### Step 10: Debug: the separator is ignored

**Task:** The program is supposed to print A-B-C, but it prints A B C. Find the mistake and fix it.

**Your task:**

- Look at the keyword argument after the values.

- The separator should be a hyphen, not the default space.

- Run the corrected program.

**Starter code:**

```python
print("A", "B", "C", sep=" ")
```

**Expected output:**

```text
A-B-C
```

**Expected behaviour:** The console contains A-B-C.

**Why this works:** The sep value determines the character between values. Changing it from a space to a hyphen fixes the output.

#### Hints

- The three values are already correct.

- Only the separator value needs to change.

- Replace the space inside sep with a hyphen.

#### Solution

```python
print("A", "B", "C", sep="-")
```

sep="-" inserts a hyphen between A, B, and C.

### Step 11: Independent practice: a mini profile

**Task:** Write a program that produces exactly these two lines:
Name: Asha
Languages: Python, Java, C
Use a label, the three language values, sep=", ", and end=" " so the label and the language list share one line.

**Your task:**

- Print the name line first.

- Print the label "Languages:" with end=" " so the next print continues on the same line.

- Then print the three languages with sep=", ".

- Check the exact punctuation and spacing.

**Starter code:**

```python
# Build the profile output
# Line 1: the name
# Line 2: the label with end, then the languages with sep
```

**Expected output:**

```text
Name: Asha
Languages: Python, Java, C
```

**Expected behaviour:** Two lines appear with the exact labels and comma-separated languages.

**Why this works:** The label call ends with a space instead of a newline, so the language call continues on the same line and uses a comma-space separator.

#### Hints

- Print the name line first.

- Print "Languages:" with end=" " so the next print stays on the same line.

- Then print the three languages with sep=", ".

#### Solution

```python
print("Name: Asha")
print("Languages:", end=" ")
print("Python", "Java", "C", sep=", ")
```

The label call ends with a space, the language call joins three values with a comma-space separator, and the final newline ends the second line.

### Step 12: Common mistakes and lesson summary

Review the common print() mistakes before the final check. Most are quotation or separator problems.

### Step 13: Lesson review

**Task:** Which statement correctly explains the difference between sep and end?

Choose one answer:

- sep controls what appears between values in one call; end controls what appears after the call.

- sep controls the ending; end controls the spacing between values.

- They are two names for the same setting.

- sep changes capitalisation; end changes how many values print.

**Correct answer:** sep controls what appears between values in one call; end controls what appears after the call.

**Why:** sep sits between arguments; end follows the final argument. Both have defaults: a space and a newline.

## Common mistakes and how to fix them

- **Writing print(Hello) without quotes.** Use print("Hello") for text; without quotes Python looks for a variable named Hello.
- **Quoting a number when you need a number.** Use print(25) for a number and print("25") for text; choose deliberately.
- **Expecting sep to add a trailing separator.** sep appears only between values, not after the last one.
- **Forgetting that end changes where the next print continues.** Use end=" " only when you want the next output on the same line.
- **Using mismatched quotes.** Start and end a string with the same quote character.

## Lesson summary

- print() is a built-in function that displays values.
- A function call uses parentheses; the values inside are arguments.
- Strings are text inside matching quotes; numbers are numeric values.
- Multiple arguments are separated by a space by default.
- sep changes the separator between values.
- end changes what is printed after the values; the default is a newline.
- The same visible output can come from different value types, so choose types deliberately.
$edunexa_lesson_08$,
   8, false),
  ('07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid,
   'Comments in Python',
   $edunexa_lesson_09$
# Lesson 9 -- Comments in Python

## Learning objectives

- Write single-line and inline comments using #.
- Explain why Python ignores comments during execution.
- Distinguish useful purpose comments from comments that merely repeat code.
- Use comments to document and temporarily disable code without changing output.

### Step 1: Code is read more often than it is written

You will read your own code again in a week, a month, or a year. You will also read code written by classmates, teachers, and colleagues. In those moments, the computer is not the main audience. A person is.

A **comment** is a note for the human reader. Python ignores it when the program runs. That sounds small, but comments are one of the main ways programmers leave context: why a value was chosen, why a workaround exists, what a section is responsible for, or what should be changed later.

Comments are not decoration, and more is not automatically better. A comment that repeats the code wastes attention. A comment that explains a decision saves it.

### Step 2: The syntax of a comment

A single-line comment begins with the hash symbol `#`. Everything after `#` on that line is ignored by Python.

```python
# Display a welcome message
print("Welcome to Python!")
```

```text
Welcome to Python!
```

The comment does not appear in the output. It is part of the source file, not part of the program's result.

A comment can also appear after a statement. This is called an **inline comment**:

```python
print("Hello")  # Display a greeting
```

```text
Hello
```

The two spaces before `#` are a readability convention, not a requirement. Python accepts `print("Hello")#Display a greeting`, but the space makes the code easier to scan.

A comment can explain a group of statements:

```python
# Student information
print("Name: Ravi")
print("Course: CSE")
```

```text
Name: Ravi
Course: CSE
```

Comments can also be used to temporarily disable a line while testing:

```python
# print("This line is paused")
print("This line still runs")
```

```text
This line still runs
```

Python has no block-comment syntax like some other languages. To comment several lines, put `#` at the start of each line. Editors usually have a shortcut for this.

### Step 3: Good comments explain purpose, not repetition

Compare these two comments:

```python
# Print STUDENT PROFILE
print("STUDENT PROFILE")
```

```python
# The heading comes first so the reader sees the section before the details
print("STUDENT PROFILE")
```

The first comment repeats what the code already says. The second explains a decision that is not obvious from the statement alone.

A useful comment might explain:

- **Why** a value or approach was chosen.
- **What** a non-obvious section is responsible for.
- **Which** assumption or limitation applies.
- **What** should be changed when a temporary workaround is removed.

A comment should not:

- narrate every line;
- contradict the code;
- contain old, disabled code without explanation;
- include passwords, API keys, or private student data;
- pretend the code is better than it is.

**Docstrings** are different. A triple-quoted string at the start of a module, function, or class can serve as documentation:

```python
def greet():
    """Display a greeting."""
    print("Hello")
```

A docstring is a string object, not a comment. Python can store and inspect it. For Module 1, focus on `#` comments; you will meet docstrings again when you learn functions.

### Step 4: Comments in a small program

Here is a program with a section comment, an inline comment, and a disabled line:

```python
# Display a learner profile
print("STUDENT PROFILE")

# The name is sample data, not a real student record
print("Name: Meera")

print("Course: CSE")  # Short label for the course

# print("Phone: private")  # Disabled until we have consent
print("Goal: Learn Python")
```

```text
STUDENT PROFILE
Name: Meera
Course: CSE
Goal: Learn Python
```

The output contains only the active `print()` statements. The comments explain context and show that a line is intentionally paused.

A debugging use:

```python
print("Step 1")
# print("Step 2")  # Temporarily disabled to isolate a problem
print("Step 3")
```

```text
Step 1
Step 3
```

Commenting out code is useful for a short experiment, but do not leave a graveyard of disabled lines in a finished program. Either restore the line, delete it, or explain why it is intentionally disabled.

A comment can also mark a section:

```python
# --- Profile details ---
print("Name: Ravi")
print("Course: CSE")

# --- Learning goal ---
print("Goal: Build a study planner")
```

Separators made of `-` or `=` are still comments. They help human readers scan a longer file.

### Step 5: Knowledge check: the comment symbol

**Task:** Which symbol begins a single-line comment in Python?

Choose one answer:

- #

- //

- --

- /* */

**Correct answer:** #

**Why:** Python uses # for single-line comments. There is no separate // comment syntax.

### Step 6: Predict the output

**Task:** What appears when this program runs?

# print("Hidden")
print("Visible")

Choose one answer:

- Visible

- Hidden\nVisible

- # print("Hidden")\nVisible

- Hidden Visible

**Correct answer:** Visible

**Why:** A comment is source-code text for humans. Python does not print it or execute it.

### Step 7: Guided coding: comment and print

**Task:** Write a comment that explains the greeting, then print exactly: Welcome to Python!

**Your task:**

- Start the first line with # and write a meaningful explanation.

- Put the print() statement on a separate line.

- Run the code and confirm the comment does not appear in the output.

**Expected output:**

```text
Welcome to Python!
```

**Expected behaviour:** The console shows only Welcome to Python!, with no comment text.

**Why this works:** The comment documents the greeting for a human reader; print() produces the visible output. A meaningful comment explains why the code exists in your own words, which makes the program faster to understand and safer to change later.

#### Hints

- The first line should begin with #.

- The comment should explain the purpose of the greeting, not just repeat the words.

- The print() call goes on its own line.

#### Solution

```python
# Display a friendly welcome for the learner
print("Welcome to Python!")
```

The comment explains the purpose; the print() call produces the output.

### Step 8: Debug: the comment marker is wrong

**Task:** This program is supposed to print only Learning Python, but it produces a SyntaxError. Fix the comment marker.

**Your task:**

- Read the error message.

- The first line uses a comment style from another language.

- Use Python's comment symbol and run the program.

**Starter code:**

```python
// This line should be a comment
print("Learning Python")
```

**Expected output:**

```text
Learning Python
```

**Expected behaviour:** The program runs and prints Learning Python without an error.

**Why this works:** The // characters are not a Python comment. Replacing them with # makes the line a comment.

#### Hints

- The error points at the first line.

- Python comments begin with a hash, not two slashes.

- Change // to # and keep the explanation.

#### Solution

```python
# This line should be a comment
print("Learning Python")
```

The # makes the first line a comment, so only the print() statement runs.

### Step 9: Independent practice: document a profile

**Task:** Write a program with at least two useful comments and three printed lines: a heading, a name line, and a goal line. The output must be exactly:
MY PROFILE
Name: Ravi
Goal: Learn Python

**Your task:**

- Use at least two comments that explain purpose or context.

- Print the three lines in the given order.

- Do not let comments appear in the console.

**Expected output:**

```text
MY PROFILE
Name: Ravi
Goal: Learn Python
```

**Expected behaviour:** Three lines appear, with comments present in the source but absent from the output.

**Why this works:** Comments explain the source without changing the output. Separate print() calls produce the three visible lines.

#### Hints

- Comment the profile section and the goal section separately.

- Each print() call should display one line.

- Check the exact capitalisation: MY PROFILE, Name, Goal.

#### Solution

```python
# Display the profile heading
print("MY PROFILE")

# Sample learner details
print("Name: Ravi")
print("Goal: Learn Python")
```

The comments document two sections; the three print() calls produce the visible profile.

### Step 10: Common mistakes and lesson summary

Review the comment mistakes below. The most common is using another language's comment syntax or expecting comments to appear in output.

### Step 11: Lesson review

**Task:** Which comment is most useful?

Choose one answer:

- # Heading first, so the reader sees it in context

- # Print the heading onto the screen now

- # Password for the lab portal is raghav2026

- # This statement prints the heading line

**Correct answer:** # Heading first, so the reader sees it in context

**Why:** Good comments explain purpose, assumptions, or decisions. They do not repeat obvious code or expose private data.

## Common mistakes and how to fix them

- **Using // or -- for a Python comment.** Python single-line comments begin with #.
- **Expecting comments to appear in the output.** Comments are ignored during execution; only print() output appears.
- **Writing comments that repeat the code word for word.** Explain why the code exists or what assumption it makes.
- **Leaving commented-out code without an explanation.** Restore, delete, or explain why the code is intentionally disabled.
- **Treating a triple-quoted docstring as identical to a comment.** A docstring is a string used for documentation; # is the ordinary comment syntax.
- **Putting private data in comments.** Never store passwords, keys, or personal information in source files.

## Lesson summary

- A comment is text for human readers; Python ignores it during execution.
- Single-line comments begin with #; inline comments follow a statement.
- Good comments explain purpose, decisions, or assumptions.
- Comments can temporarily disable code during debugging.
- Docstrings are strings used for documentation, not the same as # comments.
- Never put secrets or private data in comments.
$edunexa_lesson_09$,
   9, false),
  ('07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid,
   'Python Syntax and Indentation',
   $edunexa_lesson_10$
# Lesson 10 -- Python Syntax and Indentation

## Learning objectives

- Explain what syntax means and why Python rejects some statements before running them.
- Store a value in a variable using assignment and read it back with print().
- Use the Boolean values True and False and the comparison operators >, <, >=, <=, ==, and !=.
- Explain how a condition is evaluated and how a basic if statement chooses whether its indented block runs.
- Identify the punctuation that commonly causes syntax errors: quotes, parentheses, and colons.
- Explain how indentation defines blocks in Python and why inconsistent indentation fails.
- Read and fix a SyntaxError or IndentationError using the line number and message.

### Step 1: One missing character can stop everything

Imagine writing a bank transfer instruction that says "send 500 to account 1234" but leaving out the word "to". A human might guess what you meant. A computer will not. It checks the grammar first, and if the instruction cannot be parsed, it stops before moving any money.

Python behaves the same way. A single missing quotation mark, parenthesis, or colon can stop the whole program. That sounds strict, but it is also a safety feature: Python refuses to guess at an instruction it cannot understand.

This lesson is about the rules that make a Python statement valid — and the invisible rules of **indentation** that decide which lines belong together.

### Step 2: Syntax is the grammar of a programming language

**Syntax** is the set of rules for writing valid code. It covers spelling, punctuation, and the order of parts. A statement that follows the rules is syntactically valid; a statement that breaks them produces a **SyntaxError**.

This statement is valid:

```python
print("Hello")
```

These statements are not valid:

```python
print("Hello"
```

```python
print("Hello)
```

```python
Print("Hello")
```

The first is missing a closing parenthesis. The second has mismatched quotation marks. The third uses a capital P; Python is **case-sensitive**, so `Print` is a different name and is not defined.

Syntax is checked before the program runs. That is why a syntax error can appear even when the statement would never have been reached in a particular run. Python parses the whole file first, then executes it.

A useful habit is to read the error from the bottom up:

1. The last line names the error type, such as `SyntaxError`.
2. The message explains what Python expected.
3. The line number and caret point to where parsing failed.
4. The real mistake may be on the previous line, especially for a missing closing bracket.

### Step 3: Variables and assignment: storing a value

A **variable** is a named place in memory that stores a value. You create a variable with an **assignment** statement. The equals sign (`=`) means "store the value on the right in the name on the left":

```python
age = 20
print(age)
```

Expected output:

```text
20
```

Read the assignment from left to right: the name `age` is created, and the number `20` is stored in it. The `print(age)` statement then displays the stored value, `20` — not the word `age`. The name is a label for the value, like a name on a labelled box.

Variables can store text as well as numbers. Text still needs quotes, exactly as in Lesson 8:

```python
name = "Asha"
print(name)
```

Expected output:

```text
Asha
```

Assigning again replaces the old value. After `score = 75`, a later `score = 80` stores `80` instead. Variable names are case-sensitive too: `score` and `Score` are two different names.

### Step 4: True, False and comparisons

A **Boolean** value is one of two values: `True` or `False`. They are spelled with a capital first letter. `true` and `false` (all lowercase) are different names and do not mean the same thing — Python is case-sensitive here as well.

**Comparison operators** compare two values and produce a Boolean result:

| Operator | Meaning | Example |
| --- | --- | --- |
| `>` | greater than | `5 > 3` is `True` |
| `<` | less than | `5 < 3` is `False` |
| `>=` | greater than or equal to | `5 >= 5` is `True` |
| `<=` | less than or equal to | `4 <= 5` is `True` |
| `==` | equal to | `5 == 5` is `True` |
| `!=` | not equal to | `5 != 3` is `True` |

```python
print(5 > 3)
print(3 >= 5)
```

Expected output:

```text
True
False
```

The comparison `5 > 3` is worked out first and gives `True`; `print()` displays that Boolean value. A comparison is an expression whose result is always `True` or `False`.

An expression that Python evaluates to `True` or `False` and then acts on is called a **condition**. The next step uses conditions with `if` statements.

### Step 5: Indentation creates blocks

In many languages, curly braces or keywords mark the beginning and end of a block. Python uses **indentation**: the spaces at the start of a line.

A line that ends with a colon introduces a block. The indented lines after it belong to that block.
Python decides whether the block runs by evaluating a **condition**. An `if` statement writes the condition after the word `if`. Python evaluates it: if the result is `True`, the indented block runs; if the result is `False`, the block is skipped and execution continues with the first line after the block. In the example below, the condition is the literal value `True`, so the indented line runs.

```python
if True:
    print("This line is inside the block")

print("This line is outside the block")
```

Expected output:

```text
This line is inside the block
This line is outside the block
```

Both lines run here because the condition is `True`. The difference is structural: the indented line is controlled by the `if`; the unindented line is not.
If the condition were `False` instead of `True`, the indented line would be skipped completely and only the outside line would print. That is the whole decision an `if` statement makes: evaluate the condition, then either run the block or skip it.

The standard convention is **four spaces per indentation level**. Python 3 does not allow mixing tabs and spaces in a way that makes the indentation ambiguous. Choose spaces, configure your editor to insert four spaces when you press Tab, and stay consistent.

Correct:

```python
if True:
    print("First line")
    print("Second line")
```

Incorrect:

```python
if True:
    print("First line")
  print("Second line")
```

The second version raises `IndentationError` because the final line does not match the indentation of the block. It is not "slightly inside"; Python needs an exact, consistent level.

Indentation is not decoration. It changes the meaning of the program. Two lines with the same indentation are siblings in the same block. A line indented further is nested inside the block above it.

### Step 6: What happens when syntax or indentation is wrong

When Python reads a file, it first converts the text into a structure called a **parse tree**. If the text does not follow the grammar, parsing fails and no statements run. This is different from a **runtime error**, which happens while the program is executing.

Three common error types:

- **SyntaxError:** the grammar is broken. Examples: a missing closing parenthesis, an unclosed string, or a missing colon after `if`.
- **IndentationError:** the whitespace does not form valid blocks. Examples: an unexpected indent, a missing indent after a colon, or inconsistent indentation.
- **NameError:** the syntax is valid, but a name is used before it is defined. Example: `Print("Hello")`.

The difference matters when you debug:

| Error type | When it appears | What to inspect |
| --- | --- | --- |
| SyntaxError | Before execution | Quotes, parentheses, colons, keywords |
| IndentationError | Before execution | Spaces at the start of lines, tabs mixed with spaces |
| NameError | During execution | Spelling, capitalisation, whether a value was assigned |

A syntax error can hide later errors because Python stops parsing at the first problem. Fix one error, run again, and read the next message. Do not try to fix five errors at once.

The line number is a clue, not a verdict. For a missing closing parenthesis, Python may report the error at the end of the file because that is where it finally gave up looking. For an indentation problem, compare the reported line with the line above it.

If the error message mentions `unexpected indent`, the line is indented more than Python expects. If it mentions `expected an indented block`, the line after a colon is not indented at all. If it mentions `unindent does not match any outer indentation level`, the spaces do not line up with any surrounding block.

### Step 7: Knowledge check: valid or invalid?

**Task:** Which statement is valid Python?

Choose one answer:

- print("Hello")

- Print("Hello")

- print("Hello)

- print("Hello"

**Correct answer:** print("Hello")

**Why:** Valid syntax requires the exact function name, matching quotes, and balanced parentheses.

### Step 8: Predict the output

**Task:** What does this program display?

score = 75
if score >= 50:
    print("Pass")
print("Done")

Choose one answer:

- Pass
Done

- Pass

- An IndentationError, because print("Done") is not indented.

- Done
Pass

**Correct answer:** Pass
Done

**Why:** score is 75, which is greater than or equal to 50, so the block runs. The final print is outside the block and runs afterwards.

### Step 9: Guided coding: use an indented block

**Task:** Write a program that assigns 80 to a variable named score, then uses an if statement to print exactly Pass when score is at least 50.

**Your task:**

- Create a variable named score and assign it the number 80.

- Write an if statement that compares score with 50 using >=.

- End the if line with a colon.

- Indent the print("Pass") line by four spaces.

- Run the code, then check your solution.

**Starter code:**

```python
# Assign a score, then print Pass when it is at least 50
```

**Expected output:**

```text
Pass
```

**Expected behaviour:** The console shows one line: Pass.

**Why this works:** The assignment stores 80 in score. The if condition is true, so Python executes the indented print() statement and displays Pass.

#### Hints

- The first line creates the variable: score = 80.

- The if line must end with a colon.

- The print statement is inside the if block, so it starts with four spaces.

#### Solution

```python
score = 80
if score >= 50:
    print("Pass")
```

The colon opens the block, and the four-space indentation places print("Pass") inside it. Because 80 >= 50 is true, the line runs.

### Step 10: Debug: repair the indentation

**Task:** This program should print Yes, but Python reports an IndentationError. Fix the indentation and run it again.

**Your task:**

- Read the error message in the console.

- The print statement belongs inside the if block.

- Indent the print line by four spaces and keep the if line unchanged.

**Starter code:**

```python
if 5 > 3:
print("Yes")
```

**Expected output:**

```text
Yes
```

**Expected behaviour:** The program runs without an error and displays Yes.

**Why this works:** A colon introduces a block, and the block must be indented. Adding four spaces before print() fixes the IndentationError.

#### Hints

- The if line ends with a colon, so Python expects an indented block.

- The print line currently starts at the left edge, at the same level as if.

- Add four spaces before print("Yes").

#### Solution

```python
if 5 > 3:
    print("Yes")
```

The four-space indent makes print() part of the if block. Since 5 > 3 is true, Yes appears.

### Step 11: Independent practice: explain indentation

**Task:** In your own words, explain why indentation matters in Python and what can go wrong when it is inconsistent. Use at least two complete sentences.

Write your answer in the box (Indentation matters because ...).

**Expected answer:** See the explanation.

**Why:** Indentation is Python's block structure. Consistent spaces group statements; inconsistent or missing indentation produces an IndentationError before the program runs.

#### Hints

- Start with what a block is: a group of statements that belong together.

- Explain that Python uses spaces at the start of a line, not braces.

- Finish with the consequence of inconsistent indentation.

#### Solution

**Answer:** Indentation matters because Python uses spaces at the start of a line to show which statements belong to the same block. If the indentation is inconsistent or missing, Python cannot tell how the lines are grouped and raises an IndentationError before running the program.

A strong answer names the purpose (grouping), the mechanism (spaces), and the failure mode (IndentationError).

### Step 12: Common mistakes and lesson summary

Review the mistakes below before the final check. Most syntax errors are punctuation problems; most indentation errors are spacing problems.

### Step 13: Lesson review

**Task:** A program contains this code:

if True:
    print("One")
  print("Two")

What is the most likely result?

Choose one answer:

- An IndentationError, because the second print line does not match a valid block level.

- The program runs and prints One and Two.

- A SyntaxError caused by the word True.

- The program prints Two only.

**Correct answer:** An IndentationError, because the second print line does not match a valid block level.

**Why:** Python requires indentation that matches an existing block level. The two-space line is neither inside the four-space block nor at the outer level, so Python raises an IndentationError.

## Common mistakes and how to fix them

- **Using Print instead of print.** Python is case-sensitive; the built-in function is print, all lowercase.
- **Forgetting a closing parenthesis or quotation mark.** Check that every opening symbol has a matching closing symbol on the same statement.
- **Leaving out the colon after an if statement.** An if line ends with a colon; the indented lines that follow form its block.
- **Indenting the first line of a block unevenly.** Use four spaces per level and keep every line in the same block aligned.
- **Mixing tabs and spaces.** Configure the editor to insert spaces and use them consistently.
- **Changing many lines at once after one error.** Fix the first reported error, run again, and read the next message.

## Lesson summary

- Syntax is the grammar of a programming language; Python checks it before running the program.
- SyntaxError usually means broken punctuation or a misspelled keyword.
- Python is case-sensitive: print and Print are different names.
- Indentation defines blocks. A colon introduces a block, and the block is indented.
- Four spaces per level is the standard convention; do not mix tabs and spaces.
- IndentationError means the whitespace does not form a valid block.
- NameError means the syntax is valid but a name is not defined.
- Read the error type, message, and line number before editing; fix one problem at a time.
- Your next step is the separate Personal Introduction Generator project in the course outline.

------------------------------------------------------------------------

# Final Project -- Personal Introduction Generator

## Objective

Build a short Python program that introduces a learner in a clear, readable terminal layout. Use only the Module 1 ideas: print(), strings, comments, and indentation.

## Scenario

A college club wants a simple introduction card for each new learner. Your program will display a heading, profile details, a learning goal, a short language list, and an encouraging closing line. Use sample details if you do not want to share personal information.

## Requirements

1. Write your program in the workspace file named personal_introduction.py.
2. Display a heading containing MY INTRODUCTION.
3. Display one line each for Name:, Course:, and College:, with a value after each colon.
4. Display a My Goal: line with a value.
5. Include at least two comments on separate lines. Each comment starts with # and has text after it.
6. Display a Favourite subject: line with a value.
7. Display Languages I want to learn: on its own line, then print at least three languages on the next line using print(..., sep=", ").
8. End with an encouraging message on the last line. End the message with ! or .
9. Put one separator line directly above the MY INTRODUCTION line and one directly below it. A separator is at least 8 characters made only from = or -.

## Guided milestones

1. Give your program a title.
2. Introduce yourself with Name, Course, and College.
3. Set a programming goal.
4. Comment on your code.
5. Add your personal touch with a subject and a language list.
6. Write a motivating close.
7. Polish, test, and re-check every requirement.

## Sample output

This shows the expected shape of the finished program. It is an example, not code to copy.

```text
====================
MY INTRODUCTION
--------------------
Name: Asha
Course: Python Beginner
College: Green Valley College
My Goal: Build a small study planner
Favourite subject: Mathematics
Languages I want to learn:
Python, JavaScript, SQL
You can build your first program too!
```

## Self-review checklist -- not automatically graded

Use this checklist to review your own work. No points are calculated.

- [ ] My program runs without Python errors.
- [ ] My heading, profile lines, goal, subject, language label, and closing message are present and not empty.
- [ ] I used print() correctly, including sep=", " for the language list.
- [ ] My two comments explain what the code does; they are not just single words.
- [ ] My separators are at least 8 = or - characters and sit directly above and below the heading.
- [ ] My output is in a readable order and I checked my spelling.
- [ ] I used my own sample details or values I am comfortable sharing.

## Important

This project is not automatically graded. Use the self-review checklist yourself. The sample output shows the expected shape of the finished program; it is not code to copy. No complete solution is provided.

------------------------------------------------------------------------

# Module 1 -- Final Revision

## Key concepts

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

You are ready for Module 2 when you can explain the core ideas in your own words, run a Python file independently, display information with print(), document your code with useful comments, and recognise common syntax and indentation errors.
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
        AND (is_published OR sort_order NOT BETWEEN 1 AND 10)) THEN
    RAISE EXCEPTION 'Module 1 must stay unpublished with orders 1-10';
  END IF;

  IF (SELECT count(DISTINCT title) FROM public.lessons
      WHERE module_id = '07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid) <> 10 THEN
    RAISE EXCEPTION 'Module 1 lesson titles must be unique';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.lessons
    WHERE module_id = '07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid
      AND sort_order = 10
      AND content LIKE '%# Final Project -- Personal Introduction Generator%'
  ) THEN
    RAISE EXCEPTION 'Lesson 10 is missing the separate final-project marker';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.lessons
    WHERE module_id = '07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid
      AND sort_order = 10
      AND content LIKE '%Complete sample%solution%'
  ) THEN
    RAISE EXCEPTION 'Lesson 10 must not contain a complete project solution';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.lessons
    WHERE module_id = '07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid
      AND length(content) < 1500
  ) THEN
    RAISE EXCEPTION 'A Module 1 lesson is missing its full teaching content';
  END IF;
END;
$verify$;

COMMIT;
