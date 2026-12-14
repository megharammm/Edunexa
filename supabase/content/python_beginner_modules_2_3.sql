-- Python Beginner Modules 2 and 3 content import (generated).
-- Source: frontend/static/assets/python-curriculum/ via scripts/build-python-modules-2-3-sql.mjs
-- Upserts lessons by (module_id, sort_order): existing lesson IDs, publication
-- state and student progress are preserved. Module 3 grows from 5 to 8 lessons:
-- the assessment row moves from position 5 to 8 (same id) and three new rows
-- receive fixed ids. New rows start unpublished.
-- No schema, auth, RLS, enrollment, or progress-table changes.
-- Run this file in Supabase Dashboard > SQL Editor (idempotent).
BEGIN;

DO $preflight$
DECLARE
  v_course_count integer;
  v_module_count integer;
  v_m2 integer;
  v_m3 integer;
BEGIN
  SELECT count(*) INTO v_course_count
  FROM public.courses c
  WHERE c.slug = 'python-programming-basic';

  IF v_course_count <> 1 THEN
    RAISE EXCEPTION 'Expected exactly one course with slug python-programming-basic; found %', v_course_count;
  END IF;

  SELECT count(*) INTO v_module_count
  FROM public.course_modules m
  JOIN public.courses c ON c.id = m.course_id
  WHERE c.slug = 'python-programming-basic'
    AND m.sort_order IN (2, 3);

  IF v_module_count <> 2 THEN
    RAISE EXCEPTION 'Expected Module 2 and Module 3 rows for python-programming-basic; found % module(s)', v_module_count;
  END IF;

  SELECT count(*) INTO v_m2
  FROM public.lessons l
  JOIN public.course_modules m ON m.id = l.module_id
  JOIN public.courses c ON c.id = m.course_id
  WHERE c.slug = 'python-programming-basic' AND m.sort_order = 2;

  IF v_m2 <> 5 THEN
    RAISE EXCEPTION 'Expected exactly 5 Module 2 lessons before import; found %', v_m2;
  END IF;

  SELECT count(*) INTO v_m3
  FROM public.lessons l
  JOIN public.course_modules m ON m.id = l.module_id
  JOIN public.courses c ON c.id = m.course_id
  WHERE c.slug = 'python-programming-basic' AND m.sort_order = 3;

  IF v_m3 NOT IN (5, 8) THEN
    RAISE EXCEPTION 'Expected 5 or 8 Module 3 lessons before import; found %', v_m3;
  END IF;
END;
$preflight$;

-- Move the existing Module 3 assessment row from position 5 to position 8 so
-- its id and every student progress association survive the restructure.
DO $move$
DECLARE
  v_count integer;
  v_old_id uuid;
  v_old_title text;
BEGIN
  SELECT count(*) INTO v_count
  FROM public.lessons l
  JOIN public.course_modules m ON m.id = l.module_id
  JOIN public.courses c ON c.id = m.course_id
  WHERE c.slug = 'python-programming-basic' AND m.sort_order = 3;

  IF v_count = 5 THEN
    SELECT l.id, l.title INTO v_old_id, v_old_title
    FROM public.lessons l
    JOIN public.course_modules m ON m.id = l.module_id
    JOIN public.courses c ON c.id = m.course_id
    WHERE c.slug = 'python-programming-basic' AND m.sort_order = 3 AND l.sort_order = 5;

    IF v_old_title IS DISTINCT FROM 'Module 3 Assessment and Final Project' THEN
      RAISE EXCEPTION 'Refusing to move Module 3 lesson 5: unexpected title %', v_old_title;
    END IF;

    IF EXISTS (
      SELECT 1 FROM public.lessons l
      JOIN public.course_modules m ON m.id = l.module_id
      JOIN public.courses c ON c.id = m.course_id
      WHERE c.slug = 'python-programming-basic' AND m.sort_order = 3 AND l.sort_order = 8
    ) THEN
      RAISE EXCEPTION 'Module 3 lesson 8 already exists; refusing to overwrite it';
    END IF;

    UPDATE public.lessons SET sort_order = 8 WHERE id = v_old_id;
  END IF;
END;
$move$;

INSERT INTO public.lessons (module_id, title, content, sort_order, is_published)
SELECT m.id, v.title, v.content, v.sort_order, false
FROM public.course_modules m
JOIN public.courses c ON c.id = m.course_id AND c.slug = 'python-programming-basic'
CROSS JOIN (VALUES
    ('Conditions and Truth Values', $edunexa_m2_l01$
## Module outcomes

- Compare values with ==, !=, <, <=, > and >= and combine tests with and, or and not.
- Write if, elif and else chains in threshold order and test the exact boundary values.
- Repeat known counts with for loops over range(), including downwards steps.
- Build totals with accumulator variables updated by += inside loops.
- Use while loops with guaranteed progress, and break and continue deliberately.
- Choose between for and while based on whether the repetition count is known in advance.

------------------------------------------------------------------------

# Module 2 Lesson 1 -- Conditions and Truth Values

## Learning objectives

- Compare two values with ==, !=, <, <=, > and >= and predict whether each comparison is True or False.
- Combine comparisons with and, or and not, and predict the result of a combined condition.
- Explain truthiness: which values Python treats as False in a condition and which it treats as True.
- Choose an explicit comparison instead of relying on truthiness when the rule has a clear threshold.

### Step 1: Decisions are made from comparisons

Every app you use makes decisions from comparisons. A library app refuses a checkout when fines are unpaid. A bank warns you when the balance falls below a minimum. A game unlocks the next level only when your score reaches a threshold.

Notice the pattern: a value is compared with a rule. Is the fine amount greater than zero? Is the balance at least the minimum? Is the score greater than or equal to the level target? When you write programs, most interesting behaviour starts exactly here - comparing a value with a limit and acting on the answer.

In this lesson you will learn the six comparison operators, how to combine them with `and`, `or` and `not`, and how Python decides whether a single value counts as True or False when it is used in a condition.

### Step 2: Comparing values with six operators

A **comparison** asks a yes-or-no question about two values and produces a Boolean answer: `True` or `False`.

| Operator | Meaning | Example with score = 82 |
| --- | --- | --- |
| `==` | equal to | `score == 82` is `True` |
| `!=` | not equal to | `score != 60` is `True` |
| `<` | less than | `score < 60` is `False` |
| `<=` | less than or equal to | `score <= 82` is `True` |
| `>` | greater than | `score > 60` is `True` |
| `>=` | greater than or equal to | `score >= 60` is `True` |

```python
score = 82
print(score >= 60)
print(score == 100)
print(score < 60)
```

Expected output:

```text
True
False
False
```

Two warnings matter immediately. First, `=` assigns a value to a name, while `==` compares two values; they are different operators. Second, `>` excludes the boundary value but `>=` includes it, so `score >= 60` passes a student whose score is exactly 60 while `score > 60` does not. Pass marks, age limits and discount thresholds usually include the boundary, which is why `>=` and `<=` appear so often.

### Step 3: and, or, not and truthiness

Single comparisons answer single questions. Real rules usually ask two questions at once, so Python provides three Boolean operators:

- `and` is True only when **both** sides are True. Example: `score >= 60 and attendance >= 75` - a student passes only with enough marks **and** enough attendance.
- `or` is True when **at least one** side is True. Example: `is_member or balance >= 500` - free delivery applies to members **or** large orders.
- `not` flips a value: `not True` is `False` and `not False` is `True`. Example: `not is_member` asks whether the user is **not** a member.

```python
score = 82
attendance = 80
print(score >= 60 and attendance >= 75)
print(score >= 90 or attendance >= 95)
print(not score >= 90)
```

Expected output:

```text
True
False
True
```

Python also assigns every value a truth value for use in a condition. `False`, `None`, `0`, `0.0` and the empty string `""` count as False. Everything else - including `True`, any non-zero number and any non-empty string - counts as True. This is called **truthiness**. Truthiness is handy for "is there anything here?" questions, but when a rule names a real threshold, an explicit comparison such as `score >= 60` communicates the rule far better than `if score:`.

### Step 4: Knowledge check: choose the true comparison

**Task:** score is 82 and the pass mark is 60. Which expression evaluates to True?

Choose one answer:

- score >= 60

- score <= 60

- score == 60

- score = 60

**Correct answer:** score >= 60

**Why:** 82 >= 60 is True because 82 is greater than the pass mark. The boundary is included by >=, which matters when the score is exactly 60.

### Step 5: Predict: combining conditions

**Task:** What does this program print? x = 4 followed by print(x > 3 or x == 9).

Choose one answer:

- True

- False

- It raises an error

- None

**Correct answer:** True

**Why:** x > 3 is True. Because the operator is or, a single True side makes the combined condition True, even though x == 9 is False.

### Step 6: Guided coding: three comparisons

**Task:** The variables score and attendance are already written. Print three lines: whether the score reaches 60, whether the score is exactly 100, and whether the student passes with score at least 60 and attendance at least 75.

**Your task:**

- Keep the two starter variables unchanged.

- Print score >= 60 on the first line.

- Print score == 100 on the second line.

- Combine the pass tests with and on the third line.

**Starter code:**

```python
score = 82
attendance = 80
```

**Expected output:**

```text
True
False
True
```

**Expected behaviour:** Three lines appear: True, False, True.

**Why this works:** 82 >= 60 is True, 82 == 100 is False, and both pass tests hold, so the combined and condition is also True.

#### Hints

- Print one Boolean per line with three separate print() calls.

- The second line compares the score with exactly 100 using ==.

- Join the two pass tests with and on the third line.

#### Solution

```python
score = 82
attendance = 80
print(score >= 60)
print(score == 100)
print(score >= 60 and attendance >= 75)
```

Each print() shows one comparison. The final line uses and because the rule needs both conditions to be True.

### Step 7: Debug: the boundary student fails

**Task:** A score of exactly 60 must pass, but the program prints nothing for score = 60. Repair the comparison WITHOUT changing the score value.

**Your task:**

- Run the starter mentally: is 60 greater than 60?

- The pass rule includes the boundary value 60.

- Change the comparison so that 60 passes, then run the program.

**Starter code:**

```python
score = 60
if score > 60:
    print("Pass")
```

**Expected output:**

```text
Pass
```

**Expected behaviour:** The console shows Pass because a score of exactly 60 meets the pass mark.

**Why this works:** > excludes the boundary, so 60 > 60 is False and nothing prints. >= includes the boundary, so a score of exactly 60 passes.

#### Hints

- Compare 60 with 60 carefully: greater than is False when the values are equal.

- The rule is at least 60, which includes 60 itself.

- Change > to >= and leave the score assignment unchanged.

#### Solution

```python
score = 60
if score >= 60:
    print("Pass")
```

score >= 60 is True when score is exactly 60, so the indented print() runs.

### Step 8: Independent practice: membership discount

**Task:** Write a program using is_member = True and balance = 120. Print three lines: whether the customer qualifies with balance at least 100 and membership, whether the customer qualifies with balance over 200 or membership, and NOT membership.

**Your task:**

- Declare is_member as True and balance as 120.

- Print balance >= 100 and is_member on the first line.

- Print balance > 200 or is_member on the second line.

- Print not is_member on the third line.

**Starter code:**

```python
# Declare the two variables, then print the three answers
```

**Expected output:**

```text
True
True
False
```

**Expected behaviour:** Three lines appear: True, True, False.

**Why this works:** Both discount tests hold (membership alone satisfies the or), and not True flips the membership value to False.

#### Hints

- The first line needs both the balance test and membership.

- The second line needs at least one of its two tests to be True.

- The third line simply negates is_member with not.

#### Solution

```python
is_member = True
balance = 120
print(balance >= 100 and is_member)
print(balance > 200 or is_member)
print(not is_member)
```

The and line is True because both tests hold, the or line is True because membership holds, and not flips True to False.

### Step 9: Common mistakes and lesson summary

Review the mistakes below before the final check. Most beginner errors here are about boundaries (= vs ==, > vs >=) and about expecting and to behave like or.

### Step 10: Lesson review

**Task:** A discount applies when the total is at least 50, and the total is exactly 50. Which condition correctly gives the discount?

Choose one answer:

- total >= 50

- total > 50

- total < 50

- total = 50

**Correct answer:** total >= 50

**Why:** At least 50 includes 50 itself. >= is the operator that includes the boundary value.

## Common mistakes and how to fix them

- **Using = where == is needed.** One equals sign assigns a value; two equals signs compare values. Testing a condition always uses a comparison operator.
- **Forgetting that > excludes the boundary.** When the rule says at least, use >=. Test the exact boundary value (60, 50, 18) before trusting a condition.
- **Expecting one True side to satisfy and.** and needs every side to be True. or needs only one True side. Say the rule in words first, then choose the operator.
- **Relying on truthiness instead of the stated threshold.** if score: is True for any non-zero score, including 1. Write score >= 60 when 60 is the real rule.

## Lesson summary

- Comparisons (==, !=, <, <=, >, >=) produce True or False.
- >= and <= include the boundary value; > and < exclude it.
- and needs both sides True, or needs one True side, and not flips the value.
- 0, 0.0, "", None and False are falsy; most other values are truthy.
- Explicit comparisons communicate thresholds better than bare truthiness checks.
$edunexa_m2_l01$, 1),
    ('Decisions with if, elif and else', $edunexa_m2_l02$
# Module 2 Lesson 2 -- Decisions with if, elif and else

## Learning objectives

- Write if, elif and else blocks with correct indentation so exactly one branch runs.
- Order conditions from the most specific threshold to the most general so no branch is unreachable.
- Trace which branch runs for boundary values such as exactly 90, exactly 60 and just below 60.
- Use else for the remaining case and test every branch deliberately.

### Step 1: Programs choose between paths

A college declares results in bands: 90 and above is Excellent, 60 and above is Pass, and below 60 means Retry. A courier charges by weight bands: light parcels cost less, medium parcels more, and heavy parcels the most. In both cases the same shape repeats - test the highest band first, then the next, and let everything else fall into a final category.

That shape is exactly what `if`, `elif` and `else` express in Python. You test conditions from the top down, the first True condition wins, and its indented block runs. This lesson makes that structure precise: how to write it, how to order it, and how to test the exact boundary values where mistakes hide.

### Step 2: The if / elif / else structure

An `if` statement tests a condition. If the condition is True, Python runs the indented block under it and skips everything else in the chain. `elif` (else-if) adds another test that is checked only when every test above it was False. `else` catches whatever remains and needs no condition of its own.

```python
score = 82
if score >= 90:
    print("Excellent")
elif score >= 60:
    print("Pass")
else:
    print("Retry")
```

Expected output:

```text
Pass
```

Three rules keep this structure reliable. First, only **one** branch ever runs: Python stops at the first True condition. Second, the block under each heading must be indented consistently - four spaces is the standard. Third, `else` takes no condition and no colon exceptions: it always ends with `else:` and catches the remaining case.

Without `elif`, the same logic would need separate `if` statements, and separate `if` statements can run several branches at once. The chain guarantees a single outcome, which is what bands and tiers need.

### Step 3: Walkthrough: tracing boundary values

Order matters in a chain. The tests are checked from the top, so the most specific threshold must come first. Watch what happens with four different scores in the program from the previous step:

| score | First test >= 90 | Second test >= 60 | Branch that runs | Output |
| --- | --- | --- | --- | --- |
| 95 | True | not checked | first | Excellent |
| 90 | True | not checked | first | Excellent |
| 60 | False | True | second | Pass |
| 41 | False | False | else | Retry |

Two boundary lessons stand out. A score of exactly 90 is Excellent because `>= 90` includes 90. A score of exactly 60 is Pass for the same reason. Now imagine reversing the tests: `if score >= 60` first, then `elif score >= 90`. A score of 95 would print Pass and the Excellent branch could **never** run, because every score that reaches 90 already passed the first test. Programmers call that an unreachable branch, and testing boundary values (90, 89, 60, 59) is how you catch it before users do.

### Step 4: Knowledge check: the boundary value

**Task:** In the grade program (if >= 90 Excellent, elif >= 60 Pass, else Retry), what prints when score is exactly 90?

Choose one answer:

- Excellent

- Pass

- Retry

- Excellent and Pass both print

**Correct answer:** Excellent

**Why:** 90 >= 90 is True. The first True branch wins, so Excellent prints and the remaining tests are not checked.

### Step 5: Predict: first true branch wins

**Task:** What does this program print when x = 95? if x >= 60: print("A") elif x >= 90: print("B") else: print("C").

Choose one answer:

- A

- B

- C

- Nothing prints

**Correct answer:** A

**Why:** Tests run top-down and stop at the first True. Because x >= 60 comes first, it captures x = 95 and the >= 90 branch is unreachable.

### Step 6: Guided coding: choose the grade branch

**Task:** score is 82. Write the full if / elif / else chain so the program prints the grade label: Excellent at 90 or above, Pass at 60 or above, otherwise Retry.

**Your task:**

- Test score >= 90 first and print Excellent inside that block.

- Test score >= 60 with elif and print Pass inside that block.

- Finish with else and print Retry.

- Indent each print() one level under its heading.

**Starter code:**

```python
score = 82
```

**Expected output:**

```text
Pass
```

**Expected behaviour:** The console shows Pass, because 82 is at least 60 but below 90.

**Why this works:** 82 fails the >= 90 test, passes the >= 60 test, so the elif branch prints Pass and the else branch is skipped.

#### Hints

- Start with if and the highest threshold, 90.

- The middle band belongs in an elif with threshold 60.

- End with else for every score below 60, and indent each print().

#### Solution

```python
score = 82
if score >= 90:
    print("Excellent")
elif score >= 60:
    print("Pass")
else:
    print("Retry")
```

The first True test is >= 60, so the elif branch runs and prints Pass.

### Step 7: Debug: the chain never reaches Pass

**Task:** The program should print Pass for score = 82, but Python reports an error instead. Find the mistake and repair the program.

**Your task:**

- Run the starter and read the first line of the error message.

- Check how the middle heading of the chain is spelled.

- Fix the spelling and run the program again.

**Starter code:**

```python
score = 82
if score >= 90:
    print("Excellent")
elsif score >= 60:
    print("Pass")
else:
    print("Retry")
```

**Expected output:**

```text
Pass
```

**Expected behaviour:** The console shows Pass with no Python error.

**Why this works:** elsif is not a Python keyword. The chain heading must be elif, which attaches the test to the if statement above it.

#### Hints

- The first line of the error points near the middle heading.

- Python spells this heading with three letters after e: elif.

- Change elsif to elif and keep the thresholds unchanged.

#### Solution

```python
score = 82
if score >= 90:
    print("Excellent")
elif score >= 60:
    print("Pass")
else:
    print("Retry")
```

With elif spelled correctly, 82 fails the first test, passes the second, and the program prints Pass.

### Step 8: Independent practice: dressing advice

**Task:** Write a program with temperature = 18. Use an if / elif / else chain: at 30 or above print Stay hydrated, at 15 or above print Light jacket, otherwise print Warm coat.

**Your task:**

- Declare temperature as 18.

- Test temperature >= 30 first, then temperature >= 15 with elif.

- Use else for colder weather and indent every print().

**Starter code:**

```python
# Declare the temperature, then build the advice chain
```

**Expected output:**

```text
Light jacket
```

**Expected behaviour:** The console shows Light jacket, because 18 is below 30 but at least 15.

**Why this works:** 18 fails the >= 30 test and passes the >= 15 test, so the elif branch prints Light jacket.

#### Hints

- The highest threshold (30) belongs in the first if test.

- The 15 threshold belongs in the elif test below it.

- 18 reaches the second branch, so Light jacket is the expected line.

#### Solution

```python
temperature = 18
if temperature >= 30:
    print("Stay hydrated")
elif temperature >= 15:
    print("Light jacket")
else:
    print("Warm coat")
```

The chain tests 30 first, then 15. Temperature 18 satisfies the second test, so Light jacket prints.

### Step 9: Common mistakes and lesson summary

Review the mistakes below before the final check. Boundary values and test order cause most if/elif/else bugs, so test 90, 89, 60 and 59 deliberately.

### Step 10: Lesson review

**Task:** In the grade chain (>= 90, >= 60, else), which scores reach the else branch?

Choose one answer:

- Scores below 60 only

- Scores below 90

- A score of exactly 60

- No scores reach else

**Correct answer:** Scores below 60 only

**Why:** else has no condition of its own: it runs when all tests above fail. Here that means a score below 60.

## Common mistakes and how to fix them

- **Testing the general threshold before the specific one, making a branch unreachable.** Order tests from the highest threshold down. A score of 95 must meet the >= 90 test before the >= 60 test.
- **Spelling the middle heading elsif or else if.** Python uses the single keyword elif. else if is two keywords and will be reported as a syntax error.
- **Indenting the else block at the wrong level.** Every block in the chain indents one level (four spaces) under its heading, at the same level as the other blocks.
- **Testing only the happy path.** Try the boundary values themselves: 90, 89, 60 and 59. Boundaries are where >= and > behave differently.

## Lesson summary

- if runs its block when the condition is True; elif adds another test; else catches the rest.
- Exactly one branch in the chain runs - the first whose test is True.
- Test from the most specific threshold to the most general.
- >= includes the boundary value, so exactly 90 is Excellent and exactly 60 is Pass.
- Test boundary values (90, 89, 60, 59) to prove each branch works.
$edunexa_m2_l02$, 2),
    ('Loops and Repeated Work', $edunexa_m2_l03$
# Module 2 Lesson 3 -- Loops and Repeated Work

## Learning objectives

- Use a for loop over range() to repeat an indented block a known number of times.
- Explain why the range stop value is excluded and how a step changes the sequence.
- Trace the loop variable through each iteration, including the first and last values.
- Use an accumulator variable with += to total values produced inside a loop.

### Step 1: Why copy-pasting print lines stops working

Imagine a class register with 40 names. Writing 40 print() statements by hand is slow, error prone and miserable to change. A receipt printer faces the same problem in reverse: it must print the same block again and again, once per item.

Repetition is not handwriting the same line many times. It is describing the block once and telling Python how many times to run it. That instruction is a **loop**. In this lesson you will use the `for` loop with `range()` for repetition where the count is known in advance, and you will learn the accumulator pattern that turns repeated work into a total.

### Step 2: The for loop and range()

A `for` loop repeats its indented block once for each value in a sequence. With `range()` you generate that sequence of whole numbers:

```python
for value in range(1, 6):
    print(value)
```

Expected output:

```text
1
2
3
4
5
```

Read the heading carefully: `for value in range(1, 6):` means "put each value produced by range(1, 6) into the name `value`, one at a time, and run the block". The name `value` is the **loop variable**; it changes on every pass.

`range()` has three useful forms:

- `range(5)` produces 0, 1, 2, 3, 4 - it starts at 0 and **stops before** the stop value.
- `range(1, 6)` produces 1, 2, 3, 4, 5 - the stop value 6 is excluded, so the last printed value is 5.
- `range(10, 0, -1)` produces 10, 9 down to 1 - the third argument is the **step**, and a step of -1 counts downwards.

The excluded stop is the single most common beginner surprise: `range(1, 5)` gives four values (1 to 4), not five. Decide the last value you want, then add one to obtain the stop.

### Step 3: Accumulating a total inside a loop

Loops rarely just print. A common job is to build up a result pass by pass. The pattern uses an **accumulator**: a variable created before the loop, updated inside it, and printed after it ends.

```python
total = 0
for value in range(1, 5):
    total += value
print(total)
```

Expected output:

```text
10
```

Trace it pass by pass:

| Pass | Loop value | total before | total after += |
| --- | --- | --- | --- |
| 1 | 1 | 0 | 1 |
| 2 | 2 | 1 | 3 |
| 3 | 3 | 3 | 6 |
| 4 | 4 | 6 | 10 |

`total += value` is short writing for `total = total + value`. Two cautions: create the accumulator **before** the loop (starting it inside would reset it on every pass), and print it **after** the loop (printing inside shows every intermediate total instead of the final answer).

### Step 4: Knowledge check: what range produces

**Task:** Which sequence does range(3) produce?

Choose one answer:

- 0, 1, 2

- 1, 2, 3

- 1, 2

- 0 and 3 only

**Correct answer:** 0, 1, 2

**Why:** range(3) starts at 0 with step 1 and excludes the stop value 3, giving 0, 1, 2.

### Step 5: Predict: an accumulator loop

**Task:** What does this program print? total = 0; for value in range(1, 5): total += value; print(total).

Choose one answer:

- 10

- 15

- 4

- 1, 2, 3, 4 on separate lines

**Correct answer:** 10

**Why:** range(1, 5) yields 1, 2, 3, 4. Adding them into total gives 10, which prints once after the loop.

### Step 6: Guided coding: repeat with for and range

**Task:** Use a for loop over range(1, 5). On each pass, print the loop value multiplied by 10.

**Your task:**

- Write the heading for value in range(1, 5): with a colon.

- Indent one print(value * 10) line under the heading.

- Predict the four lines before you run the program.

**Starter code:**

```python
# Repeat four times: print each value times 10
```

**Expected output:**

```text
10
20
30
40
```

**Expected behaviour:** Four lines appear: 10, 20, 30, 40.

**Why this works:** range(1, 5) yields 1, 2, 3, 4. Each pass prints the value multiplied by 10, giving 10, 20, 30 and 40.

#### Hints

- The loop heading ends with a colon and the print() is indented under it.

- Multiply the loop variable by 10 inside the single print() call.

- range(1, 5) gives four passes: 1, 2, 3 and 4.

#### Solution

```python
for value in range(1, 5):
    print(value * 10)
```

Each of the four values from range(1, 5) is multiplied by 10 and printed on its own line.

### Step 7: Debug: the last number is missing

**Task:** The program must print the numbers 1 to 5, but the console shows only 1 to 4. Repair the range call WITHOUT adding another print statement.

**Your task:**

- Count how many values range(1, 5) actually produces.

- Remember that the stop value itself is excluded.

- Change the stop so that 5 is included in the sequence.

**Starter code:**

```python
for number in range(1, 5):
    print(number)
```

**Expected output:**

```text
1
2
3
4
5
```

**Expected behaviour:** Five lines appear: 1, 2, 3, 4, 5.

**Why this works:** range(1, 5) stops before 5, which is why 5 never prints. range(1, 6) includes 5 as its last value.

#### Hints

- range(1, 5) produces four values: 1, 2, 3 and 4.

- The last value you want (5) must be one less than the stop.

- Set the stop to 6 while keeping the single print() inside the loop.

#### Solution

```python
for number in range(1, 6):
    print(number)
```

range(1, 6) yields 1, 2, 3, 4 and 5 because the stop 6 is excluded, so all five numbers print.

### Step 8: Independent practice: countdown to launch

**Task:** Write a for loop that counts down from 3 to 1, printing each number, and then prints Go after the loop finishes.

**Your task:**

- Use range with start 3, stop 0 and step -1 so the count goes downwards.

- Print the loop variable inside the loop.

- Print Go once, after the loop, at the outer indentation level.

**Starter code:**

```python
# Count down from 3 to 1, then print Go
```

**Expected output:**

```text
3
2
1
Go
```

**Expected behaviour:** Four lines appear: 3, 2, 1, Go.

**Why this works:** range(3, 0, -1) yields 3, 2, 1. After the loop ends, the outer print() shows Go exactly once.

#### Hints

- A negative step counts downwards: start 3, stop 0, step -1.

- The stop 0 is excluded, so the last number printed is 1.

- print("Go") belongs after the loop, not indented inside it.

#### Solution

```python
for count in range(3, 0, -1):
    print(count)
print("Go")
```

The loop prints 3, 2 and 1. The final print() outside the loop runs once and shows Go.

### Step 9: Common mistakes and lesson summary

Review the mistakes below before the final check. Most for-loop bugs are off-by-one range bounds or results printed at the wrong indentation level.

### Step 10: Lesson review

**Task:** You must print a heading once for each of exactly 30 register entries. Which tool fits best?

Choose one answer:

- A for loop over range(30)

- 30 separate print() statements

- A single if statement

- One print() with 30 values and sep

**Correct answer:** A for loop over range(30)

**Why:** When the repetition count is known in advance, a for loop over range() is the direct tool: the block is written once and runs that many times.

## Common mistakes and how to fix them

- **Expecting range(1, 5) to include 5.** The stop value is always excluded. To print up to 5, use range(1, 6); to print up to n, use range(1, n + 1).
- **Forgetting the colon or the indentation after the for heading.** The heading ends with : and the repeated block is indented one level under it, exactly like an if block.
- **Creating the accumulator inside the loop.** total = 0 must come before the loop. Inside the loop it would reset to 0 on every pass.
- **Printing the accumulator inside the loop when only the final total is wanted.** Print intermediate values inside for tracing, but print the finished total after the loop at the outer level.

## Lesson summary

- A for loop runs its indented block once per value in a sequence.
- range(stop) starts at 0; range(start, stop) excludes the stop; a third argument sets the step.
- The loop variable takes each value in turn, from first to last.
- Accumulate with a variable created before the loop, updated with += inside it.
- Print the finished accumulator after the loop ends.
$edunexa_m2_l03$, 3),
    ('While Loops, break and continue', $edunexa_m2_l04$
# Module 2 Lesson 4 -- While Loops, break and continue

## Learning objectives

- Write a while loop that checks its condition before every pass and updates that condition inside the block.
- Explain how an infinite loop happens and guarantee progress toward the stopping condition.
- Use break to leave a loop immediately and continue to skip the rest of one pass.
- Choose while when the number of repetitions is not known in advance, and for when it is.

### Step 1: When you do not know how many tries it will take

An ATM lets a customer try a PIN up to three times. Sometimes the first try succeeds, sometimes the third does - the programmer does not know in advance how many attempts will happen. What is known is the rule: keep trying while attempts remain, and stop the moment the PIN is correct.

That is a different shape from the register with exactly 40 names. When the count is fixed, `for` fits. When repetition depends on a condition that changes during the loop - attempts used, balance remaining, a countdown reaching zero - Python provides the `while` loop. This lesson teaches while loops carefully, because their power comes with one famous danger: a loop that never stops.

### Step 2: The three parts of a while loop

A `while` loop repeats its indented block **while** its condition is True. The condition is checked before every pass, including the first:

```python
count = 0
while count < 3:
    print(count)
    count += 1
```

Expected output:

```text
0
1
2
```

Every working while loop has three parts. **Initialise** the variable before the loop (`count = 0`). **Test** it in the heading (`count < 3`). **Update** it inside the block (`count += 1`) so the condition moves toward False. Trace the passes: count is 0 (True, print 0, count becomes 1), then 1 (print 1, becomes 2), then 2 (print 2, becomes 3), then 3 (False - the loop ends). The loop stopped because the update changed the tested value.

If the update line is missing, or accidentally placed outside the indented block, count never changes, the condition stays True forever, and the loop is **infinite**: it prints without end until the workspace stops it. Before running any while loop, name the line that guarantees progress toward False.

### Step 3: break exits, continue skips ahead

Two keywords adjust a loop from inside. `break` leaves the loop immediately - nothing after it in the block runs, and no further condition checks happen. `continue` abandons the rest of the current pass and jumps straight back to the condition check for the next pass.

```python
n = 1
while n <= 6:
    if n % 2 == 1:
        n += 1
        continue
    print(n)
    n += 1
```

Expected output:

```text
2
4
6
```

Trace it: n = 1 is odd, so the block updates n to 2 and `continue` skips the print for that pass. n = 2 is even, reaches `print(n)` and prints 2, then updates to 3. The pattern prints only even numbers. Notice the safety detail: before `continue`, the code updates `n += 1`. In a while loop, skipping the update with `continue` would leave the condition unchanged and recreate an infinite loop. Rule of thumb: **update first, then continue** (or update in every path through the loop body).

### Step 4: Knowledge check: what prevents an infinite loop?

**Task:** In count = 0; while count < 3: print(count) - which missing line must be added inside the block to make the loop finish?

Choose one answer:

- count += 1 inside the indented block

- Another print(count) line

- count += 1 after the loop, unindented

- A colon after print(count)

**Correct answer:** count += 1 inside the indented block

**Why:** A while loop finishes only when its condition becomes False. count += 1 inside the block guarantees progress toward that moment.

### Step 5: Predict: break stops the loop

**Task:** What does this program print? n = 1; while n < 10: if n == 3: break; print(n); n += 1 (with the usual indentation).

Choose one answer:

- 1 and 2 on separate lines

- 1, 2 and 3

- Every number from 1 to 9

- Nothing prints

**Correct answer:** 1 and 2 on separate lines

**Why:** Passes print 1 and 2. When n becomes 3, break exits the loop before print(n), so the output ends at 2.

### Step 6: Guided coding: count down with while

**Task:** count starts at 3. Write a while loop that prints count and then decreases it by 1 each pass, stopping at 0.

**Your task:**

- Declare count = 3 before the loop.

- Test count > 0 in the while heading and end the heading with a colon.

- Print count, then decrease it with count -= 1 inside the same block.

**Starter code:**

```python
count = 3
```

**Expected output:**

```text
3
2
1
```

**Expected behaviour:** Three lines appear: 3, 2, 1.

**Why this works:** count starts at 3 and the loop runs while it is above 0. Each pass prints the value, then -= 1 brings it closer to the stop.

#### Hints

- The heading tests count > 0 and ends with a colon.

- Print first, then update count inside the same indented block.

- After printing 1, the update makes count 0 and the next test ends the loop.

#### Solution

```python
count = 3
while count > 0:
    print(count)
    count -= 1
```

The loop prints 3, 2 and 1. The -= 1 update guarantees progress, and at count = 0 the condition fails.

### Step 7: Debug: the loop that never ends

**Task:** This program should print 0, 1, 2 and stop, but instead it prints 0 forever and the workspace stops it. Find the real mistake - it is about indentation, not the numbers.

**Your task:**

- Ask which lines belong to the while block by looking at their indentation.

- Check whether count is ever changed by a line inside the block.

- Move the update line to the correct indentation level.

**Starter code:**

```python
count = 0
while count < 3:
    print(count)
count += 1
```

**Expected output:**

```text
0
1
2
```

**Expected behaviour:** Three lines appear: 0, 1, 2, and then the program ends.

**Why this works:** count += 1 is unindented, so it sits after the loop and never runs while the condition is being tested. Indented inside the block, it advances count on every pass.

#### Hints

- Lines inside a while block start with spaces; count += 1 currently starts at the edge.

- If count never changes inside the loop, the test count < 3 stays True forever.

- Indent count += 1 by one level so it runs after each print().

#### Solution

```python
count = 0
while count < 3:
    print(count)
    count += 1
```

Inside the block, count += 1 runs after every print(). After printing 2, count becomes 3 and the loop condition ends the loop.

### Step 8: Independent practice: print only the even numbers

**Task:** Starting from n = 1, use a while loop up to 6. Skip odd numbers with continue (updating n before continuing) so only 2, 4 and 6 print, one per line.

**Your task:**

- Test n <= 6 in the while heading.

- If n % 2 == 1, add 1 to n and then continue to the next pass.

- Otherwise print n and add 1 to n at the end of the block.

**Starter code:**

```python
n = 1
```

**Expected output:**

```text
2
4
6
```

**Expected behaviour:** Three lines appear: 2, 4, 6.

**Why this works:** Odd passes update n and continue past the print. Even passes print n, then update it, giving 2, 4 and 6.

#### Hints

- n % 2 == 1 detects the odd passes that must be skipped.

- Update n before continue so the condition keeps moving toward 6.

- Even values fall through to print(n) and then n += 1.

#### Solution

```python
n = 1
while n <= 6:
    if n % 2 == 1:
        n += 1
        continue
    print(n)
    n += 1
```

Odd n values are incremented and skipped with continue. Even values print, then increment, producing 2, 4 and 6.

### Step 9: Common mistakes and lesson summary

Review the mistakes below before the final check. Nearly every while-loop bug is a progress bug: some path through the body forgets to move the tested value toward its stopping condition.

### Step 10: Lesson review

**Task:** A login screen allows retries until the PIN is correct or three attempts are used - the number of tries is unknown. Which loop shape fits best?

Choose one answer:

- A while loop testing attempts and correctness

- A for loop over range(3) only

- A single if statement

- Repeating print() by hand

**Correct answer:** A while loop testing attempts and correctness

**Why:** When the number of passes depends on changing data, while is the right tool: the condition is rechecked before every pass.

## Common mistakes and how to fix them

- **Forgetting to update the tested variable inside the loop.** Every path through the body must move toward the stopping condition. Check the update line's indentation first.
- **continue skipping the update in a while loop.** Update the variable before continue, or update it at the top of the block so no path can skip it.
- **Using while True without a break.** while True only ends via break. Make sure the break condition is reachable on some pass.
- **Choosing while for a fixed count that range already expresses.** Exactly 30 passes with known bounds is a for loop over range(). Reserve while for condition-driven repetition.

## Lesson summary

- while repeats its block while the condition stays True, checking before every pass.
- Initialise before the loop and update inside it so progress toward False is guaranteed.
- break leaves the loop immediately; continue skips to the next condition check.
- In a while loop, update before continue or the loop may never progress.
- Use for for known counts and while for condition-driven repetition.
$edunexa_m2_l04$, 4),
    ('Module 2 Assessment and Project', $edunexa_m2_l05$
# Module 2 Lesson 5 -- Module 2 Assessment and Project

## Learning objectives

- Apply comparisons, if/elif/else chains and both loop types to unseen short programs.
- Combine conditions with and, or and not inside decisions that also use loops.
- Debug off-by-one range bounds and missing loop updates from the program output.
- Meet the readiness standard for the Module 2 project workspace that follows this assessment.

### Step 1: How this assessment works

This assessment checks whether you can use Module 2 ideas together on programs you have not seen before. There are no new concepts here - only comparisons, branches and loops combined, plus one debugging task.

Work through the steps in order. For each coding task, predict the output before you run it, run the program, and only then check your solution. In the debugging task, use the wrong output as evidence: work out which values the loop actually visited before changing anything.

After this assessment, the Module 2 project opens in the course outline. The project builds one small program step by step and reuses every idea assessed here, so treat any mistake you make today as a rehearsal for the project.

### Step 2: Worked example: a grade report with a loop

Here is a small program that combines a branch with an accumulator loop. Read it slowly and trace each line before looking at the output:

```python
score = 72
if score >= 90:
    print("Excellent")
elif score >= 60:
    print("Pass")
else:
    print("Retry")

passed_cells = 0
for cell in range(1, 6):
    if cell % 2 == 0:
        passed_cells += 1
print(passed_cells)
```

Expected output:

```text
Pass
2
```

Walkthrough: 72 fails the >= 90 test and passes >= 60, so Pass prints and the chain ends. The loop then visits 1, 2, 3, 4, 5. The condition `cell % 2 == 0` is True only for 2 and 4, so `passed_cells` counts up to 2. The final print sits **outside** both blocks (no indentation), so it runs once, after everything else. Notice how reading indentation predicts the order of the two output lines.

### Step 3: Predict: counting with a loop and a condition

**Task:** What does this program print? count = 0; for n in range(1, 8): if n % 2 == 0: count += 1; print(count) (with normal indentation).

Choose one answer:

- 3

- 4

- 0, 1, 2, 3 on four lines

- 7

**Correct answer:** 3

**Why:** range(1, 8) visits 1 to 7. The even values 2, 4 and 6 each add 1 to count, so the final print shows 3.

### Step 4: Assessment task A: the pass rule

**Task:** score is 58 and attendance is 80. Write the decision chain: print Pass when score is at least 60 AND attendance is at least 75; otherwise if the score alone is at least 60 print Improve attendance; otherwise print Study more.

**Your task:**

- Declare score = 58 and attendance = 80.

- Combine both tests with and in the first if heading.

- Use elif for the score-only test and else for the remaining case.

**Starter code:**

```python
# Declare the two values, then write the three-branch chain
```

**Expected output:**

```text
Study more
```

**Expected behaviour:** The console shows Study more, because 58 is below the pass score.

**Why this works:** 58 >= 60 is False, so the and branch fails; the elif test also fails, and else prints Study more.

#### Hints

- The first heading needs both score >= 60 and attendance >= 75 joined by and.

- The elif heading tests the score on its own.

- With score 58 both tests fail, so the else line is the expected output.

#### Solution

```python
score = 58
attendance = 80
if score >= 60 and attendance >= 75:
    print("Pass")
elif score >= 60:
    print("Improve attendance")
else:
    print("Study more")
```

The score is below 60, so neither the and branch nor the elif branch runs. else prints Study more.

### Step 5: Assessment debug: the missing 10

**Task:** The program must print the sum of the whole numbers from 1 to 10 inclusive, but it prints 45. Repair the range call.

**Your task:**

- Work out which values the starter loop actually adds: the printed 45 is your evidence.

- Remember that the range stop value is excluded from the sequence.

- Change the stop so that 10 is included, without touching the accumulator lines.

**Starter code:**

```python
total = 0
for value in range(1, 10):
    total += value
print(total)
```

**Expected output:**

```text
55
```

**Expected behaviour:** The console shows 55, the sum of 1 to 10.

**Why this works:** range(1, 10) adds 1 to 9, totalling 45. range(1, 11) also visits 10, giving the required total of 55.

#### Hints

- 1 + 2 + ... + 9 is 45, exactly what the starter prints, so 10 was never visited.

- The stop value is excluded: to include 10, the stop must be 11.

- Leave total = 0 and total += value exactly as they are.

#### Solution

```python
total = 0
for value in range(1, 11):
    total += value
print(total)
```

range(1, 11) yields 1 to 10 inclusive. The accumulator finishes at 55, which prints after the loop.

### Step 6: Assessment task B: sum the even numbers

**Task:** Use a for loop over 1 to 10 with continue to skip odd numbers. Accumulate the even values and print the total after the loop.

**Your task:**

- Start total at 0 before a for loop over range(1, 11).

- Inside the loop, continue whenever value % 2 == 1.

- Add the remaining (even) values to total and print total after the loop.

**Starter code:**

```python
# Accumulate the even numbers from 1 to 10
```

**Expected output:**

```text
30
```

**Expected behaviour:** The console shows 30, which is 2 + 4 + 6 + 8 + 10.

**Why this works:** Odd values continue past the accumulator line. The evens 2, 4, 6, 8 and 10 sum to 30.

#### Hints

- range(1, 11) visits every number from 1 to 10 inclusive.

- value % 2 == 1 identifies the odd values to skip with continue.

- Only even values reach total += value, and total prints after the loop.

#### Solution

```python
total = 0
for value in range(1, 11):
    if value % 2 == 1:
        continue
    total += value
print(total)
```

Odd values are skipped by continue. The even values 2, 4, 6, 8 and 10 accumulate to 30.

### Step 7: Common mistakes and module summary

Review the mistakes below before the final check and the project. If any item still feels shaky, revisit that lesson now - the project assumes all of Module 2 together.

### Step 8: Module 2 review: choosing the right tool

**Task:** A program must add up every even number from 1 to 500. Which structure fits this job most directly?

Choose one answer:

- A for loop over range(1, 501) with an even test inside

- A while True loop with no break

- A single if statement

- 500 handwritten print() statements

**Correct answer:** A for loop over range(1, 501) with an even test inside

**Why:** Known bounds (1 to 500) call for a for loop over range(). The even test inside selects which values enter the accumulator.

## Common mistakes and how to fix them

- **Guessing range bounds instead of deriving them from the required last value.** The stop is excluded, so the last required value plus one is the stop: up to 10 means range(1, 11).
- **Combining conditions with the wrong operator (or where and is required).** Read the rule aloud: both conditions needed means and; at least one means or.
- **Forgetting the update on a continue path in a while loop.** Trace every path through the body and confirm the tested variable changes on each one.
- **Printing intermediate accumulator values instead of the final total.** Accumulate inside the loop; print once after it, at the outer indentation level.

## Lesson summary

- Comparisons, and/or/not and truthiness express the rules a program tests.
- if/elif/else chains run exactly one branch, tested from the most specific threshold down.
- for loops over range() suit known counts; range excludes its stop value.
- while loops suit condition-driven repetition and must guarantee progress each pass.
- break exits a loop and continue skips to the next pass; accumulators turn passes into totals.

------------------------------------------------------------------------

# Module 2 Project -- Study Session Tracker

## Objective

Build a small Python program that tracks a study session: it reports sessions completed and the best score, announces the result, lists each session, counts down, and totals the even numbers from 1 to 10. Use only Module 2 ideas: comparisons, if/elif/else, for and while loops, break-free accumulation and continue.

## Scenario

A study club wants a one-page session summary printed at the end of every meeting. Your program shows a heading, the sessions completed, the best score and its result band, one line per session, a 3-2-1 countdown, the even-number total, and an encouraging closing line. Use the sample details below unless you prefer your own values with the same labels.

## Requirements

1. Write your program in the workspace file named study_session_tracker.py.
2. Display the heading STUDY SESSION TRACKER exactly as shown.
3. Display Sessions completed: 4 and Best score: 82 with values after each colon.
4. Decide the Result: line with an if/elif/else chain: Excellent at 90 or above, Pass at 60 or above, otherwise Retry. A best score of 82 shows Result: Pass.
5. Print Session 1 complete, Session 2 complete, Session 3 complete and Session 4 complete using a for loop over range().
6. Print Countdown: 3, Countdown: 2 and Countdown: 1 using a while loop that decreases its variable each pass.
7. Print Even total: 30 by looping from 1 to 10, skipping odd numbers with continue, and accumulating the evens.
8. End with one encouraging line such as Keep going! as the last line of output.
9. Do not add extra output lines beyond the sample shape; the checker compares the required lines in order.

## Guided milestones

1. Give the tracker its heading and session facts.
2. Add the best score decision with if, elif and else.
3. Report each session with a for loop over range().
4. Count down from 3 with a while loop.
5. Total the even numbers, skipping odds with continue.
6. Polish: surround the heading with separators and recheck the whole program.

## Sample output

This shows the expected shape of the finished program. It is an example, not code to copy.

```text
STUDY SESSION TRACKER
Sessions completed: 4
Best score: 82
Result: Pass
Session 1 complete
Session 2 complete
Session 3 complete
Session 4 complete
Countdown: 3
Countdown: 2
Countdown: 1
Even total: 30
Keep going!
```

## Self-review checklist -- not automatically graded

Use this checklist to review your own work. No points are calculated.

- [ ] My program runs without Python errors and finishes every loop.
- [ ] The heading, Sessions completed, Best score and Result lines are present with values.
- [ ] The Result branch uses if/elif/else in threshold order (90 before 60).
- [ ] The four session lines come from one for loop, not four copied print() calls.
- [ ] The countdown decreases its variable inside the while block, so the loop ends at 0.
- [ ] The even total skips odd numbers with continue and accumulates only evens.
- [ ] My output lines appear in the sample order and my closing line ends with ! or .

## Important

This project is checked automatically step by step, and every step rechecks the earlier requirements. Hints guide you one step at a time; no complete solution is provided. The sample output shows the expected shape of the finished program; it is not code to copy.

------------------------------------------------------------------------

# Module 2 -- Final Revision

## Key concepts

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

You are ready for Module 3 when you can predict branch and loop output before running it, choose for versus while correctly, guarantee that every loop makes progress, and debug range bounds and loop updates from wrong output.
$edunexa_m2_l05$, 5)
) AS v(title, content, sort_order)
WHERE m.sort_order = 2
ON CONFLICT (module_id, sort_order) DO UPDATE
SET title = EXCLUDED.title,
    content = EXCLUDED.content;

INSERT INTO public.lessons (module_id, title, content, sort_order, is_published)
SELECT m.id, v.title, v.content, v.sort_order, false
FROM public.course_modules m
JOIN public.courses c ON c.id = m.course_id AND c.slug = 'python-programming-basic'
CROSS JOIN (VALUES
    ('Functions and Return Values', $edunexa_m3_l01$
## Module outcomes

- Define functions with def and parameters, and call them with arguments.
- Return values to callers and distinguish returning from printing inside a function.
- Use default parameter values, keyword arguments and an understanding of local scope.
- Store ordered data in lists and access, slice and update items by index.
- Store keyed records in dictionaries and read them with indexing and get().
- Iterate collections to accumulate totals, averages and occurrence counts.

------------------------------------------------------------------------

# Module 3 Lesson 1 -- Functions and Return Values

## Learning objectives

- Define a function with def, a parameter list and an indented body, then call it with arguments.
- Explain the difference between parameters and arguments and predict what a call prints.
- Use return to send a value back to the caller and consume that value in an expression.
- Recognise that a function without return produces None, and why printing inside is not returning.
- Trace a call through the body, including an early return, and explain why parameters are local names.

### Step 1: Write the recipe once, cook many times

A cook who makes the same sauce for twenty dishes does not reinvent it twenty times. The recipe is written once - ingredients in, steps, sauce out - and each dish calls it with whatever is in the kitchen that day.

Functions are recipes for code. You describe the work once under a name, list the inputs it needs (its **parameters**), and later **call** it whenever that work is required, giving fresh inputs (the **arguments**) each time. The same greeting function can greet Asha, then Ravi, then any name at all - the body is written once.

This lesson teaches the anatomy of a function definition, how calls pass values in, and the crucial difference between printing a result inside a function and **returning** it to the caller.

### Step 2: Defining and calling a function

A function definition starts with `def`, the function name, a bracketed parameter list and a colon. The body is indented, exactly like the block under an `if`:

```python
def greet(name):
    print("Hello,", name)

greet("Asha")
greet("Ravi")
```

Expected output:

```text
Hello, Asha
Hello, Ravi
```

Terminology worth keeping straight: `name` in the definition is a **parameter** (a placeholder the function will receive). `"Asha"` and `"Ravi"` in the calls are **arguments** (the actual values supplied). When a call runs, Python jumps into the body with the parameter bound to the argument's value, executes the block, and then jumps back to the line after the call. Defining a function does not run its body - only a call does. A function with two parameters receives two arguments:

```python
def add(a, b):
    print(a + b)

add(5, 7)
```

This prints 12. The body is reusable because `a` and `b` are placeholders: `add(10, 20)` would print 30 without changing a single line of the definition.

The number of arguments must match the number of parameters. `add(5)` raises a TypeError because `b` never received a value, and `add(1, 2, 3)` fails because there is no third parameter to receive 3.

### Step 3: return sends a value back to the caller

Printing inside a function shows a result to a human, but the caller gets nothing it can use. `return` is different: it hands a value back to the exact place that made the call, and the function ends at that point.

```python
def double(value):
    return value * 2

result = double(4)
print(result)
print(double(4) + 1)
```

Expected output:

```text
8
9
```

Because the returned value lands in the caller's hands, it can be stored in a variable, printed, compared in a condition, or used in further arithmetic - `double(4) + 1` is 9. If a function reaches its end without a `return`, or executes a bare `return`, the caller receives `None`. That includes functions that only print: their caller gets None even though text appeared on the screen, which is why `print(add(5, 7))` can surprise beginners with extra output and a printed `None`.

### Step 4: Parameters are local, and return ends the call

A parameter is a **local name**: it exists only while that call of the function is running. The argument's value is bound to it at the start of the call, and the name disappears when the call ends. Other variables created in the body are local too.

```python
score = 100

def bump(value):
    value = value + 1
    return value

print(bump(score))
print(score)
```

Expected output:

```text
101
100
```

Inside the call, `value` starts as 100 and is rebound to 101, and that 101 is returned. The outer `score` is a different name in a different scope, so it is still 100. Reassigning a parameter never changes the caller's variable. (A list passed as an argument is a separate story - Module 3 Lesson 3 covers how mutable values behave.)

`return` also exits immediately. The first return that runs ends the call; nothing below it in the same path executes:

```python
def sign(number):
    if number < 0:
        return "negative"
    if number == 0:
        return "zero"
    return "positive"

print(sign(-4))
print(sign(0))
print(sign(9))
```

Expected output:

```text
negative
zero
positive
```

For -4 the first branch returns and the rest is skipped. For 0 the first condition is False, the second returns, and the final line is skipped. This pattern - handle special cases early with return - keeps deeply nested if blocks out of your functions.

### Step 5: Knowledge check: a valid definition

**Task:** Which definition correctly defines a function named shout that takes one parameter word?

Choose one answer:

- def shout(word): with an indented body below

- def shout(word) with an indented body below, no colon

- func shout(word): with an indented body below

- shout(word): with an indented body below

**Correct answer:** def shout(word): with an indented body below

**Why:** def name(parameters): introduces the function, and its body follows indented. The colon and the def keyword are both required.

### Step 6: Predict: using a returned value

**Task:** What does this program print? def triple(value): return value * 3, then print(triple(3) + 1).

Choose one answer:

- 10

- 4

- 9

- None

**Correct answer:** 10

**Why:** triple(3) returns 9 to the caller. The caller computes 9 + 1 and prints 10.

### Step 7: Explain: print or return?

**Task:** A classmate writes a function that prints its result, then calls it inside another print(). The console shows the answer correctly and then None. In one or two sentences, explain why the caller receives None and how the function should be changed.

Write your answer in the box (The caller receives ... because ...).

**Expected answer:** See the explanation.

**Why:** print displays the value but hands nothing back, so the caller receives None. The function should return the value and let the caller decide whether to print it.

#### Hints

- Ask what value the expression print(the_function(...)) evaluates to.

- A function that only prints never supplies a value to its caller.

- Replace the inner print with return so the outer print receives the real value.

#### Solution

**Answer:** The function only calls print, so the caller receives None and the outer print displays it. Change the function to return the value instead, and keep a single print at the outer level.

print displays; return hands a value back. Mixing both prints the value twice, once from each level.

### Step 8: Guided coding: a function that returns an area

**Task:** Define a function area_of_square(side) that returns side * side, then print the result of calling it with 5.

**Your task:**

- Write the heading def area_of_square(side): and indent the body.

- Return side * side from the body instead of printing it there.

- Call the function with 5 inside a print() at the outer level.

**Starter code:**

```python
# Define area_of_square, then print the area for side 5
```

**Expected output:**

```text
25
```

**Expected behaviour:** The console shows 25.

**Why this works:** area_of_square(5) computes 5 * 5 and returns 25. The outer print() displays that returned value.

#### Hints

- The definition heading is def area_of_square(side): with the body indented.

- The body should return side * side, not print it.

- Print the call itself: print(area_of_square(5)).

#### Solution

```python
def area_of_square(side):
    return side * side

print(area_of_square(5))
```

The function returns 25 for side 5, and the caller prints that returned value.

### Step 9: Debug: the caller receives None

**Task:** The program should print only 12, but it prints 12 and then None. The calculation itself is correct - the problem is how the result leaves the function.

**Your task:**

- Run the starter and note the two output lines and which line each came from.

- Ask what value the caller receives from a function that only prints.

- Change the body so the sum is returned instead of printed, keeping the outer print().

**Starter code:**

```python
def add(a, b):
    print(a + b)

print(add(5, 7))
```

**Expected output:**

```text
12
```

**Expected behaviour:** The console shows only 12, with no None line.

**Why this works:** Printing inside the function shows 12 but hands None to the caller, which the outer print() then displays. Returning a + b fixes both lines.

#### Hints

- The first 12 comes from inside the function; the None comes from the caller's print().

- A function that never returns an explicit value gives its caller None.

- Replace the inner print(a + b) with return a + b.

#### Solution

```python
def add(a, b):
    return a + b

print(add(5, 7))
```

The function returns 12 to the caller. The single outer print() displays it once, with no extra None.

### Step 10: Independent practice: a grade label function

**Task:** Define grade_label(score) so it returns Excellent at 90 or above, Pass at 60 or above and Retry below 60, using return in each branch. Then print grade_label(82).

**Your task:**

- Define the function with one parameter, score.

- Use if/elif/else inside the body, returning the label text in each branch.

- Call grade_label(82) inside an outer print() and check the single output line.

**Starter code:**

```python
# Define grade_label(score), then print grade_label(82)
```

**Expected output:**

```text
Pass
```

**Expected behaviour:** The console shows Pass.

**Why this works:** grade_label(82) takes the >= 60 branch and returns Pass. The caller prints that returned label.

#### Hints

- Each branch ends with return followed by its label string.

- Test 90 first, then 60, matching the if/elif/else order from Module 2.

- The outer level prints grade_label(82); the function itself prints nothing.

#### Solution

```python
def grade_label(score):
    if score >= 90:
        return "Excellent"
    elif score >= 60:
        return "Pass"
    else:
        return "Retry"

print(grade_label(82))
```

82 reaches the second branch and returns Pass. The caller prints the returned value.

### Step 11: Independent practice: an early return

**Task:** Define safe_divide(a, b) that returns a / b, but returns None when b is 0. Use an early return for the zero case. Print safe_divide(10, 2) and then safe_divide(10, 0).

**Your task:**

- Define the function with two parameters, a and b.

- Check b == 0 first and return None immediately in that branch.

- After the guard, return a / b. Then print both calls.

**Starter code:**

```python
# Define safe_divide(a, b) with a guard, then print both calls
```

**Expected output:**

```text
5.0
None
```

**Expected behaviour:** The console shows 5.0 on the first line and None on the second.

**Why this works:** safe_divide(10, 2) skips the guard and returns 5.0. safe_divide(10, 0) hits the guard and returns None without dividing, so no ZeroDivisionError occurs.

#### Hints

- Put the guard first: if b == 0, return None.

- Only after the guard, return a / b.

- Print each call on its own line to get 5.0 and None.

#### Solution

```python
def safe_divide(a, b):
    if b == 0:
        return None
    return a / b

print(safe_divide(10, 2))
print(safe_divide(10, 0))
```

The guard handles the impossible division and exits early. The normal path returns the quotient.

### Step 12: Common mistakes and lesson summary

Review the mistakes below before the final check. The return-versus-print distinction causes most early function confusion, so reread it if your caller ever printed None.

### Step 13: Lesson review

**Task:** What is the essential difference between print() inside a function and return inside a function?

Choose one answer:

- print shows text to the user; return sends a usable value back to the caller

- They are interchangeable ways to show the same result

- return displays faster than print

- print returns the value and return only displays it

**Correct answer:** print shows text to the user; return sends a usable value back to the caller

**Why:** print is for the human watching the screen. return is for the calling code, which receives a value it can work with.

## Common mistakes and how to fix them

- **Expecting a definition to run its body automatically.** A def only creates the function. The body runs when the function is called with matching arguments.
- **Printing inside the function and also printing the call, producing a stray None.** Decide who owns the output: return the value and let the caller print it, exactly once.
- **Forgetting that return ends the function immediately.** Code after a return on the same path never runs. That is useful for early decisions, but keep returns deliberate.
- **Calling with the wrong number of arguments.** Count parameters in the definition and arguments in the call. They must match, or Python reports a TypeError.
- **Assuming a parameter is the caller's variable.** Parameters are local names bound to the argument's value. Reassigning one does not change the caller's variable.

## Lesson summary

- def name(parameters): defines a reusable block; the body is indented and runs only when called.
- Parameters are placeholders in the definition; arguments are the actual values supplied at a call.
- return hands a value back to the caller, where it can be stored, printed or computed with.
- A function with no return gives its caller None, even if it printed something.
- return ends the call immediately, so early returns can replace deep nesting.
- Parameters and body variables are local to the call; the caller's variables keep their own values.
$edunexa_m3_l01$, 1),
    ('Parameters, Defaults and Scope', $edunexa_m3_l02$
# Module 3 Lesson 2 -- Parameters, Defaults and Scope

## Learning objectives

- Match positional arguments to parameters and explain why their order matters.
- Give parameters default values and predict calls that rely on those defaults.
- Pass arguments by keyword so the order at the call site does not matter.
- Explain scope: names created inside a function are local and do not overwrite the caller's variables.
- Read values from the outer program inside a function without depending on accidental mutation.

### Step 1: Sensible defaults make calls shorter

A printer dialog opens with sensible settings already chosen: colour on, one copy, A4 paper. You change only the settings you care about. Function parameters with **default values** work the same way: the definition supplies a value that is used whenever the caller does not provide one.

Defaults keep common calls short - `welcome("Asha")` instead of repeating the course every time - while still allowing unusual calls to override them. This lesson covers parameters and arguments precisely, default parameters, keyword arguments, and scope: which names belong to the function, which belong to the caller, and why changing a parameter inside a function never surprises the caller by rewriting its variables.

### Step 2: Parameters are names; arguments are values

It is worth separating two words that beginners often mix:

- A **parameter** is a name in the function definition. It is a local variable that receives a value when the function is called.
- An **argument** is the actual value supplied at the call site.

```python
def describe(price, quantity):
    total = price * quantity
    return f"{quantity} items cost {total}"

print(describe(250, 3))
print(describe(quantity=2, price=100))
```

Expected output:

```text
3 items cost 750
2 items cost 200
```

`describe` has two parameters, `price` and `quantity`. The call `describe(250, 3)` supplies two **positional arguments**: 250 is matched to the first parameter and 3 to the second, purely by position. Swap them - `describe(3, 250)` - and the function still runs, but the sentence becomes nonsense: 250 items at 3 each. Order matters for positional arguments.

The second call uses **keyword arguments**: each value is labelled with the parameter name, so `quantity=2, price=100` works even though the order is reversed. Keyword arguments make calls self-documenting, and they are the only way to skip a parameter that has a default.

### Step 3: Default values and keyword arguments

A default is written in the definition with `=`, after any parameters without defaults:

```python
def welcome(name, course="Python"):
    return f"Welcome {name} to {course}"

print(welcome("Asha"))
print(welcome("Asha", "Java"))
print(welcome(course="Java", name="Asha"))
```

Expected output:

```text
Welcome Asha to Python
Welcome Asha to Java
Welcome Asha to Java
```

Three call styles appear here. `welcome("Asha")` omits `course`, so the default `"Python"` is used. `welcome("Asha", "Java")` supplies both values positionally, overriding the default. `welcome(course="Java", name="Asha")` uses keyword arguments, so their order no longer matters. Keyword arguments are also the clearest way to override just one setting in a long parameter list, such as `welcome("Asha", course="Java")` - name first by position, course by keyword.

Two rules keep defaults predictable. First, parameters with defaults must come after parameters without them: `def welcome(name="student", course)` is a syntax error. Second, a default is evaluated once when the function is defined, not on every call, so keep defaults simple values such as numbers, strings and `None`.

### Step 4: Scope: local names stay inside the function

Names created inside a function body - its parameters and any assignments there - are **local** to that call. They disappear when the function returns, and assigning to a local name never rewrites a same-named variable in the caller:

```python
def reset(marks):
    marks = 0
    return marks

score = 82
print(reset(score))
print(score)
```

Expected output:

```text
0
82
```

The call passes the value 82 into the parameter `marks`. Setting that parameter to 0 changes only the local copy, which is returned and printed first. The caller's `score` still holds 82, printed second.

Reading a name from the outer program is allowed - the function looks it up when the local scope has no such name:

```python
rate = 0.18

def with_tax(amount):
    return amount + amount * rate

print(with_tax(100))
```

Expected output:

```text
118.0
```

That works, but a function that quietly depends on an outer variable is harder to reuse and test. Prefer making the dependency a parameter, with a default if it is usually the same: `def with_tax(amount, rate=0.18)`. The caller can now see, override or test the rate. Reading outer values is allowed; assigning to an outer variable from inside a function is a more advanced topic and is deliberately not needed here.

### Step 5: Knowledge check: which value is used?

**Task:** Given def welcome(name, course="Python"): ..., what does welcome("Mia") use for course?

Choose one answer:

- "Python", the default from the definition

- None

- "Mia" for both parameters

- An error, because too few arguments were given

**Correct answer:** "Python", the default from the definition

**Why:** When an argument is omitted, the parameter keeps its default. welcome("Mia") therefore uses course = "Python".

### Step 6: Predict: scope protects the caller

**Task:** What does this program print? score = 82; def reset(marks): marks = 0; return marks; then print(reset(score)) and print(score).

Choose one answer:

- 0 then 82

- 0 then 0

- 82 then 82

- A NameError

**Correct answer:** 0 then 82

**Why:** Parameters are local copies. reset returns 0 from its local marks, and the caller's score remains 82.

### Step 7: Explain: why the default, and when a keyword?

**Task:** For def welcome(name, course="Python"), explain in two or three sentences why welcome("Mia") still uses Python for the course, and describe one situation where you would call it with a keyword argument instead.

Write your answer in the box (welcome("Mia") uses ... because ... I would use a keyword argument when ...).

**Expected answer:** See the explanation.

**Why:** Only name is supplied, so course keeps its default value. A keyword argument such as welcome("Mia", course="Java") is useful when you want to override one setting in a longer parameter list without counting positions.

#### Hints

- What does the call welcome("Mia") actually supply? Only one value.

- Which parameter has no supplied value, and what fills the gap?

- A keyword argument is written like course="Java" at the call site. When would that be clearer than a positional value?

#### Solution

**Answer:** welcome("Mia") supplies only the name, so the course argument is omitted and its default value Python is used. I would use a keyword argument such as welcome("Mia", course="Java") when overriding one setting in a long parameter list, because the label makes the call readable without counting positions.

Omitted arguments fall back to defaults; keyword arguments label values so order and position stop mattering.

### Step 8: Guided coding: a default course

**Task:** Define welcome(name, course="Python") so it returns Welcome NAME to COURSE using an f-string. Then print welcome("Asha") and rely on the default course.

**Your task:**

- Give course the default value "Python" in the definition heading.

- Return one f-string built from both parameters.

- Call welcome("Asha") with a single argument inside print().

**Starter code:**

```python
# Define welcome with a default course, then call it once
```

**Expected output:**

```text
Welcome Asha to Python
```

**Expected behaviour:** The console shows Welcome Asha to Python.

**Why this works:** The call supplies only name, so course keeps its default "Python" and the returned f-string contains both values.

#### Hints

- Defaults come after parameters without them: def welcome(name, course="Python"):.

- Build the text with an f-string: f"Welcome {name} to {course}".

- Print welcome("Asha") - one argument is enough.

#### Solution

```python
def welcome(name, course="Python"):
    return f"Welcome {name} to {course}"

print(welcome("Asha"))
```

name receives "Asha" from the call and course keeps its default, so the returned greeting names Python as the course.

### Step 9: Debug: the heading does not parse

**Task:** The program should print Hello Mia in Python, but Python reports a syntax error in the function heading. Repair the definition and keep the default course.

**Your task:**

- Look at the parameter list in the def heading character by character.

- Each parameter must be separated from the next one.

- Keep course="Python" as the default and rerun the program.

**Starter code:**

```python
def greet(name course="Python"):
    return "Hello " + name + " in " + course

print(greet("Mia"))
```

**Expected output:**

```text
Hello Mia in Python
```

**Expected behaviour:** The console shows Hello Mia in Python.

**Why this works:** The two parameters were written as if they were one name phrase. A comma separates name from course, after which the default works as intended.

#### Hints

- Parameters in a list are separated by commas, like items in print().

- Python read name course=... as one broken phrase and reported a syntax error.

- Write def greet(name, course="Python"): and leave the body unchanged.

#### Solution

```python
def greet(name, course="Python"):
    return "Hello " + name + " in " + course

print(greet("Mia"))
```

With the comma restored, name receives "Mia" and course keeps its default, producing the expected greeting.

### Step 10: Independent practice: repeat a word

**Task:** Define repeat_word(word, times=2) so it returns word repeated times times, using the * operator. Print repeat_word("go") and rely on the default.

**Your task:**

- Give times the default value 2 in the definition.

- Return word * times from the body.

- Call repeat_word("go") with one argument inside print().

**Starter code:**

```python
# Define repeat_word with a default of 2, then call it once
```

**Expected output:**

```text
gogo
```

**Expected behaviour:** The console shows gogo.

**Why this works:** "go" * 2 repeats the string twice, giving gogo. The default supplies times = 2 for the single-argument call.

#### Hints

- The heading is def repeat_word(word, times=2):.

- In Python, "go" * 2 gives "gogo" - repetition, not multiplication of letters.

- Return word * times and print repeat_word("go").

#### Solution

```python
def repeat_word(word, times=2):
    return word * times

print(repeat_word("go"))
```

The default times value is 2, so the function returns "go" repeated twice: gogo.

### Step 11: Independent practice: defaults and keyword arguments

**Task:** Define clamp(value, low=0, high=100) that returns low when value is below low, high when it is above high, and value otherwise. Print clamp(120), clamp(-5) and clamp(50, 10, 60).

**Your task:**

- Give low the default 0 and high the default 100, in that order.

- Test value < low first and return low; then test value > high and return high.

- Return value when neither test matches. Print the three calls, one per line.

**Starter code:**

```python
# Define clamp with defaults, then print the three calls
```

**Expected output:**

```text
100
0
50
```

**Expected behaviour:** The console shows 100, then 0, then 50.

**Why this works:** 120 is above the default high, so it becomes 100. -5 is below the default low, so it becomes 0. 50 sits inside the explicit bounds 10 and 60, so it is returned unchanged.

#### Hints

- The heading is def clamp(value, low=0, high=100):.

- Handle the lower bound first, then the upper bound, then return the untouched value.

- The third call supplies all three values positionally, overriding both defaults.

#### Solution

```python
def clamp(value, low=0, high=100):
    if value < low:
        return low
    if value > high:
        return high
    return value

print(clamp(120))
print(clamp(-5))
print(clamp(50, 10, 60))
```

The defaults make the first two calls short, and the third call overrides both bounds positionally. Each branch returns as soon as it applies.

### Step 12: Common mistakes and lesson summary

Review the mistakes below before the final check. Missing commas in parameter lists and expecting local changes to leak into the caller are the two classic errors here.

### Step 13: Lesson review

**Task:** A function assigns 0 to its parameter marks. The caller passed its score variable (82) as the argument. What is score afterwards?

Choose one answer:

- Still 82, because parameters are local copies

- 0, because the function changed the shared variable

- Deleted, because the local scope ended

- Python reports an error when the function returns

**Correct answer:** Still 82, because parameters are local copies

**Why:** Scope protects the caller: parameter assignments are local to the call, so score remains 82 after the function returns.

## Common mistakes and how to fix them

- **Forgetting the comma between parameters in the def heading.** Parameter lists are comma-separated, like the values in a print() call. A missing comma is a syntax error in the heading.
- **Expecting a default to override an explicitly passed argument.** Defaults apply only when the caller omits the argument. Any supplied value - positional or keyword - wins.
- **Expecting local assignments to change the caller's variables.** Parameters and local names belong to the call. Return a new value if the caller needs something changed.
- **Putting a non-default parameter after a default one.** Parameters without defaults must come first; Python requires defaults to trail the parameter list.
- **Using a keyword name that does not match the parameter.** The label in a keyword argument must be the exact parameter name: repeat_word(word="go") works, repeat_word(text="go") raises TypeError.

## Lesson summary

- Parameters are local names in the definition; arguments are the values supplied at each call.
- Positional arguments are matched left to right, so their order matters.
- A default value in the definition is used whenever the caller omits that argument.
- Keyword arguments label values by parameter name, so call order does not matter.
- Parameters and local names are scoped to the call and discarded on return; assigning to one never rewrites the caller's variable.
- Prefer passing outer values as parameters instead of reading them from the surrounding program.
$edunexa_m3_l02$, 2),
    ('Lists and Dictionaries', $edunexa_m3_l03$
# Module 3 Lesson 3 -- Lists and Dictionaries

## Learning objectives

- Explain what a collection is and why one name holding many values is useful.
- Create a list, read items by index (including negative indexes), and update an item.
- Add and remove list items with append() and remove(), and measure a list with len().
- Create a dictionary, read values by key, and add, update or delete entries.
- Test membership with in for both lists and dictionaries, and explain what in checks for each.
- Choose a list for ordered positions or a dictionary for lookup by a unique key.

### Step 1: Many values under one name

A shopping list, a class register and a stack of exam scores have something in common: each is a **group of related values** handled together. A **collection** stores many values under one name so a program can loop over them, count them, or look one up without inventing a variable per item.

Python's two everyday collections are the **list** and the **dictionary**. A list keeps items in order and addresses them by position - the first student, the last score. A dictionary addresses values by a **key** you choose - `student["name"]` - which is perfect when the thing you know is a name or label rather than a position.

This lesson builds both from the ground up: creating them, reading and changing their contents, adding and removing items, checking what they contain, and deciding which one a problem actually needs.

### Step 2: Lists: order, indexes and length

A list literal puts values between square brackets, separated by commas. Items are addressed by **index**, and the first item is index 0 - not 1. Think of the index as an offset from the start: the first item is zero steps away.

```python
names = ["Asha", "Ravi", "Mia"]
print(names[0])
print(names[-1])
print(len(names))
print("Ravi" in names)
```

Expected output:

```text
Asha
Mia
3
True
```

Index 0 is Asha, index 1 is Ravi and index 2 is Mia. Negative indexes count from the end: -1 is the last item, -2 the one before it. `len(names)` is 3, so the valid indexes are 0, 1 and 2 - asking for `names[3]` raises an **IndexError** because there is no fourth item. `in` tests whether a value appears anywhere in the list.

Lists can be changed after creation. Item assignment replaces one position, `append()` adds at the end, and `remove()` deletes the first matching value:

```python
scores = [70, 82, 65]
scores[1] = 88
scores.append(90)
scores.remove(70)
print(scores)
print(len(scores))
```

Expected output:

```text
[88, 65, 90]
3
```

After the update the list is [70, 88, 65]; append makes it [70, 88, 65, 90]; remove(70) deletes the first 70, leaving [88, 65, 90]. Notice that `append` and `remove` change the list **in place** and return None - writing `scores = scores.append(90)` would replace your list with None. `remove` also raises a ValueError if the value is absent, so check with `in` first when unsure.

### Step 3: Dictionaries: values under named keys

A dictionary stores **key-value pairs** in braces. Instead of a position, each value is reached through a key you choose - usually a string that names the value.

```python
student = {"name": "Asha", "course": "Python", "score": 82}
print(student["name"])
student["score"] = 90
student["city"] = "Pune"
del student["course"]
print(student)
print("score" in student)
print("course" in student)
```

Expected output:

```text
Asha
{'name': 'Asha', 'score': 90, 'city': 'Pune'}
True
False
```

Reading uses the key in square brackets. Assigning to an existing key **updates** it (score became 90); assigning to a new key **adds** it (city). `del` removes an entry by key. Keys are unique - storing `"score"` twice keeps only the latest value - while different keys may hold equal values.

Asking for a key that does not exist raises a **KeyError**: `student["email"]` fails after the deletion above if no email key exists. `in` checks the **keys**, not the values: `"score" in student` is True, while `90 in student` is False even though 90 is a value. When a key may be missing, `student.get("email", "Not set")` returns a default instead of raising.

### Step 4: Choosing between them, and the two missing-item errors

Both collections hold many values, but they answer different questions:

- Use a **list** when order matters, duplicates are allowed, or you process every item in turn: a shopping list, a class register, exam scores in the order taken.
- Use a **dictionary** when each item has a unique label and you want to look it up directly: a student profile, a price by product name, a course by course code.

A shopping list is naturally a list (`["milk", "eggs", "bread"]`), while the prices you pay are naturally a dictionary (`{"milk": 45, "eggs": 30}`) because each product name identifies one price.

The two collections also fail differently when the item is missing, and the error names tell you exactly what to fix:

```python
scores = [70, 82]
print(scores[2])
```

```text
IndexError: list index out of range
```

```python
record = {"score": 82}
print(record["name"])
````

```text
KeyError: 'name'
```

An **IndexError** means the position is outside 0..len-1: check the list's length first. A **KeyError** means the key was never stored: check with `in` or use `get` with a default. In both cases the fix is to know what the collection actually contains before asking for something.

### Step 5: Knowledge check: reading positions

**Task:** scores = [72, 85, 90]. What do scores[1] and scores[-1] give?

Choose one answer:

- 85 and 90

- 72 and 90

- 85 and 72

- An IndexError for scores[1]

**Correct answer:** 85 and 90

**Why:** Positive indexes count from 0 at the start; -1 is the last item. For [72, 85, 90] those are 85 and 90.

### Step 6: Predict: update, add and membership

**Task:** record = {"name": "Asha", "score": 82}; record["score"] = 90; record["city"] = "Pune"; print(record["score"]); print("city" in record). What prints?

Choose one answer:

- 90 then True

- 82 then True

- 90 then False

- A KeyError for city

**Correct answer:** 90 then True

**Why:** Assignment updates existing keys and creates new ones. in checks keys, so city is found after being added.

### Step 7: Explain: when a dictionary beats a list

**Task:** In two or three sentences, explain when you would choose a dictionary instead of a list, and what error appears if you read a key that was never stored.

Write your answer in the box (I would use a dictionary when ... A missing key raises ...).

**Expected answer:** See the explanation.

**Why:** A dictionary is the right choice when each value has a unique key you can look up directly, instead of a position you must count. Reading a key that was never stored raises KeyError, which in or get() can prevent.

#### Hints

- Think about the student profile: do you know the position of the score, or just its label?

- A dictionary answers record["score"] directly; a list needs you to remember where the score sits.

- The error for a missing dictionary key has a specific name - mention it, and how in or get() avoids it.

#### Solution

**Answer:** I would use a dictionary when each item has a unique key I can look up directly, such as a student's name for their course, instead of remembering a position in a list. Reading a key that was never stored raises KeyError, so I check with in or use get() with a default.

Keys make lookup direct and self-describing; KeyError is the failure mode for a missing key.

### Step 8: Guided coding: edit the shopping list

**Task:** shopping starts as ["milk", "eggs"]. Append "bread", replace "milk" at index 0 with "curd", remove "eggs", then print the list and its length.

**Your task:**

- Keep the starter list and append "bread" to it.

- Replace the first item with "curd" by assigning to index 0.

- Remove "eggs", then print the list and len(shopping).

**Starter code:**

```python
shopping = ["milk", "eggs"]
```

**Expected output:**

```text
['curd', 'bread']
2
```

**Expected behaviour:** The console shows ['curd', 'bread'] then 2.

**Why this works:** After append the list is [milk, eggs, bread]; index 0 becomes curd; removing eggs leaves [curd, bread] with length 2.

#### Hints

- append adds one item at the end: shopping.append("bread").

- Assign by position: shopping[0] = "curd" replaces milk.

- remove deletes by value: shopping.remove("eggs"). Then print the list and len(shopping).

#### Solution

```python
shopping = ["milk", "eggs"]
shopping.append("bread")
shopping[0] = "curd"
shopping.remove("eggs")
print(shopping)
print(len(shopping))
```

The list shrinks to two items in the final order [curd, bread], so its length prints as 2.

### Step 9: Debug: the profile key does not exist

**Task:** The program should print Asha's score, 82, but it fails with KeyError: 'marks'. The dictionary is correct - the way the value is read is not. Fix the lookup.

**Your task:**

- Read the dictionary literal and list its keys.

- Compare the key used in the print with those keys.

- Use the real key (or get with a default) and rerun.

- Note why KeyError names the missing key in its message.

**Starter code:**

```python
student = {"name": "Asha", "score": 82}
print(student["marks"])
```

**Expected output:**

```text
82
```

**Expected behaviour:** The console shows 82 with no KeyError.

**Why this works:** The literal stores name and score. Asking for marks raises KeyError because no such key exists; student["score"] returns 82.

#### Hints

- Print the dictionary first if you like: keys appear before their colons.

- KeyError: 'marks' means exactly that key was not found.

- Change ["marks"] to ["score"] - or use student.get("score", 0) if a default is wanted.

#### Solution

```python
student = {"name": "Asha", "score": 82}
print(student["score"])
```

Using the existing key score returns 82, so the program prints the intended value.

### Step 10: Independent practice: edit the course list

**Task:** courses starts as ["Python", "Java"]. Append "SQL", replace "Java" at index 1 with "C", remove "Python", then print the list.

**Your task:**

- Keep the starter list and append "SQL".

- Assign "C" to index 1 to replace Java.

- Remove "Python" and print the final list.

**Starter code:**

```python
courses = ["Python", "Java"]
```

**Expected output:**

```text
['C', 'SQL']
```

**Expected behaviour:** The console shows ['C', 'SQL'].

**Why this works:** append makes [Python, Java, SQL]; index 1 becomes C; removing Python leaves [C, SQL].

#### Hints

- Index 1 is the second item, currently Java.

- After the assignment the list is [Python, C, SQL].

- remove("Python") leaves exactly two items - print the list itself, not its items.

#### Solution

```python
courses = ["Python", "Java"]
courses.append("SQL")
courses[1] = "C"
courses.remove("Python")
print(courses)
```

The operations leave [C, SQL] in that order, printed with list formatting.

### Step 11: Independent practice: build a student profile

**Task:** Create profile with name "Ravi", course "Python" and score 70. Update score to 85, add city "Delhi", delete course, then print the dictionary and whether "city" is in it.

**Your task:**

- Write one dictionary literal with the three starter keys.

- Update score and add city by assigning to those keys.

- Delete course with del, then print profile and "city" in profile.

**Starter code:**

```python
# Create the profile dictionary, update it, then print it
```

**Expected output:**

```text
{'name': 'Ravi', 'score': 85, 'city': 'Delhi'}
True
```

**Expected behaviour:** The console shows the updated dictionary then True.

**Why this works:** Updating score and adding city change the values; deleting course removes the pair. in checks keys, and city is now one, so it prints True.

#### Hints

- The literal is {"name": "Ravi", "course": "Python", "score": 70}.

- profile["score"] = 85 updates; profile["city"] = "Delhi" adds.

- del profile["course"] removes the pair. The printed order follows insertion: name, score, city.

#### Solution

```python
profile = {"name": "Ravi", "course": "Python", "score": 70}
profile["score"] = 85
profile["city"] = "Delhi"
del profile["course"]
print(profile)
print("city" in profile)
```

Two assignments update and add, one del removes, and in confirms the city key exists.

### Step 12: Common mistakes and lesson summary

Review the mistakes below before the final check. Off-by-one indexes and missing dictionary keys cause most collection errors, so check what the collection actually contains before reading from it.

### Step 13: Lesson review

**Task:** You need to look up a student's course by student name, and names are unique. Which structure fits best?

Choose one answer:

- A dictionary mapping names to courses

- A list where you remember each name's position

- Two parallel lists searched by hand each time

- One long string joined with commas

**Correct answer:** A dictionary mapping names to courses

**Why:** Lookup by unique key is the dictionary's purpose. Ordered position-based access is what lists are for.

## Common mistakes and how to fix them

- **Using len(list) as the last index.** Valid indexes run 0 to len - 1. Use -1 for the last item so the code survives list changes.
- **Reading a missing dictionary key with [] and crashing with KeyError.** Use get(key, default) or check with in first; reserve [] for keys you have guaranteed.
- **Expecting in to test dictionary values.** in checks keys for a dictionary: "score" in student is True, 82 in student is False.
- **Writing scores = scores.append(90).** append changes the list in place and returns None; call it on its own line.
- **Calling remove() for a value that is not in the list.** remove raises ValueError when nothing matches; test with in first if the value may be absent.

## Lesson summary

- A collection stores many related values under one name, so programs can loop, count and look things up.
- Lists keep order and are addressed by index from 0; -1 is the last item and len() counts items.
- Lists are mutable: item assignment replaces, append adds at the end, and remove deletes a matching value in place.
- Dictionaries map unique keys to values; assignment updates existing keys or adds new ones and del removes a pair.
- in tests membership - values for a list, keys for a dictionary - and a missing item raises IndexError for lists but KeyError for dictionaries.
- Choose a list for ordered positions and a dictionary when a unique label is the natural way to find a value.
$edunexa_m3_l03$, 3),
    ('Iterating Collections and Accumulating Results', $edunexa_m3_l04$
# Module 3 Lesson 4 -- Iterating Collections and Accumulating Results

## Learning objectives

- Iterate over a list with for and accumulate a total and an average from its items.
- Iterate over dictionary keys and key/value pairs with items(), unpacking each pair.
- Count occurrences with the counts.get(key, 0) + 1 pattern without KeyError surprises.
- Choose between iterating keys, values or items according to the question being answered.
- Recognise conditional accumulation and keep one loop focused on one job.

### Step 1: Counting votes and totalling stock

Election officials count ballots one by one, keeping a running tally per candidate. A shopkeeper totals the day's receipts item by item. Neither job is finished by looking at a single entry: the answer emerges only after every item has been visited and folded into a running result.

Loops over collections do exactly that folding. This lesson combines Module 2 loops with Module 3 collections: iterating lists to build totals and averages, iterating dictionaries by key or by pair, and the counting pattern that turns a list of words into a frequency dictionary - one of the most reusable idioms in beginner Python.

### Step 2: Accumulating over a list, then averaging

A `for` loop over a list visits each item in order. Pair it with an accumulator and you can compute totals over data whose length you did not fix in advance:

```python
scores = [70, 82, 65, 90]
total = 0
for score in scores:
    total += score
print(total)
print(round(total / len(scores), 2))
```

Expected output:

```text
307
76.75
```

Trace the passes: total becomes 70, then 152, then 217, then 307. The average divides by `len(scores)` (4), giving 76.75, and `round(..., 2)` keeps two decimal places. Two habits protect this pattern. Initialise the accumulator to the identity for the operation (0 for sums), and compute derived values such as averages **after** the loop, when total and len() are both final. The loop answers "visit every item once"; the lines after it answer the actual question.

### Step 3: Iterating dictionaries and counting with get()

Iterating a dictionary directly visits its **keys** in insertion order. To see each value, index with the key - or unpack pairs with `items()`:

```python
counts = {}
for word in ["Python", "C", "Python"]:
    counts[word] = counts.get(word, 0) + 1
print(counts["Python"])
print(counts["C"])
for key, value in counts.items():
    print(key, value)
```

Expected output:

```text
2
1
Python 2
C 1
```

The counting pattern deserves a slow trace. Start: `counts` is empty. Word `"Python"`: `counts.get("Python", 0)` finds no key, returns the default 0, stores 0 + 1 = 1. Word `"C"`: stores 1 under `"C"`. Word `"Python"` again: `get` finds 1, stores 2. Final: `{"Python": 2, "C": 1}`. Using `counts[word]` instead of `get` would crash with KeyError on the very first word, because the key does not exist yet. The `items()` loop then unpacks each `(key, value)` pair into two variables, printing them in insertion order: Python first, then C.

### Step 4: More accumulator shapes: conditional counts and a running maximum

Accumulators are not only sums. The same skeleton - initialise before, update inside, report after - handles counting matches and finding the largest item:

```python
scores = [55, 72, 88, 40, 91]
passed = 0
for score in scores:
    if score >= 60:
        passed += 1
print(passed)

highest = scores[0]
for score in scores:
    if score > highest:
        highest = score
print(highest)
```

Expected output:

```text
3
91
```

The first loop only adds 1 when the `if` test holds, so `passed` counts matches (72, 88, 91) instead of all items. The second starts `highest` from the first score rather than 0: if every score were negative, starting at 0 would wrongly report 0 as the maximum. Each loop does one job and finishes it before the next begins. If you need both a count and a maximum, use two accumulators in one loop - but keep the update rules separate so neither hides the other.

### Step 5: Knowledge check: why get() with a default?

**Task:** In counts[word] = counts.get(word, 0) + 1, why is get() with the default 0 used instead of counts[word]?

Choose one answer:

- The key may not exist yet on the first visit, and get() supplies 0 instead of raising KeyError

- get() is simply a faster spelling of the same lookup

- get() creates the key automatically when missing

- get() keeps the dictionary keys sorted

**Correct answer:** The key may not exist yet on the first visit, and get() supplies 0 instead of raising KeyError

**Why:** First visits have no existing count. get(word, 0) turns a would-be KeyError into the correct starting value 0.

### Step 6: Predict: total and average over a list

**Task:** What does this program print? values = [10, 20, 30]; total = 0; for value in values: total += value; then print(total) and print(total / len(values)).

Choose one answer:

- 60 then 20.0

- 60 then 20

- 10 then 20.0

- 10, 30, 60 and more lines during the loop

**Correct answer:** 60 then 20.0

**Why:** The loop accumulates 10 + 20 + 30 = 60. Dividing by len(values) = 3 gives the float 20.0.

### Step 7: Explain: why 0 before, and why average after?

**Task:** In the scores example, explain in two or three sentences why total starts at 0 before the loop and why the average is printed after it. Include what would go wrong if the average were computed inside the loop.

Write your answer in the box (total starts at 0 because ... The average is computed after ... Inside the loop it would ...).

**Expected answer:** See the explanation.

**Why:** 0 is the identity for addition, so every score can be folded in. The average divides the final total by the final length; inside the loop it would divide a partial total and print a changing, too-small value on every pass.

#### Hints

- What happens to total after the first item only?

- The average uses two values: total and len(scores). When are both final?

- Inside the loop, total is still growing, but len(scores) is already the full length.

#### Solution

**Answer:** total starts at 0 because that is the identity for addition: each score is added to it to build the full sum. The average is computed after the loop, when total and len(scores) are both final. Inside the loop it would divide a partial total by the full length and print a changing, too-small value on every pass.

Accumulators need a neutral start, and derived results need the completed accumulation.

### Step 8: Guided coding: total and average of scores

**Task:** scores is [70, 82, 65, 90]. Loop over the list accumulating total, then print the total and the average rounded to two decimal places.

**Your task:**

- Start total at 0 before a for loop over scores.

- Add each score to total inside the loop with +=.

- After the loop, print total, then round(total / len(scores), 2).

**Starter code:**

```python
scores = [70, 82, 65, 90]
```

**Expected output:**

```text
307
76.75
```

**Expected behaviour:** Two lines appear: 307 then 76.75.

**Why this works:** The loop folds 70, 82, 65 and 90 into total = 307. Dividing by len(scores) = 4 gives 76.75 after rounding.

#### Hints

- The loop visits list items directly: for score in scores:. No range() is needed.

- Initialise total = 0 before the loop and update it with += inside.

- Both prints belong after the loop; the average uses round(..., 2).

#### Solution

```python
scores = [70, 82, 65, 90]
total = 0
for score in scores:
    total += score
print(total)
print(round(total / len(scores), 2))
```

Accumulating every score gives 307. The average 307 / 4 rounds to 76.75.

### Step 9: Debug: reading a key that was never stored

**Task:** The program should print 0 for the Java count, but Python raises a KeyError. The counts dictionary only ever received Python entries. Repair the lookup without changing how counts were built.

**Your task:**

- Check which keys the counting loop can possibly have stored.

- Java was never in the word list, so no such key exists.

- Read the count in a way that supplies 0 for a missing key.

**Starter code:**

```python
counts = {}
for word in ["Python", "C", "Python"]:
    counts[word] = counts.get(word, 0) + 1
print(counts["Java"])
```

**Expected output:**

```text
0
```

**Expected behaviour:** The console shows 0 with no KeyError.

**Why this works:** "Java" was never counted, so counts has no such key and [] raises KeyError. get("Java", 0) returns the default 0.

#### Hints

- The counted words are Python and C only - Java has no entry.

- Direct indexing assumes the key exists; that assumption is false here.

- counts.get("Java", 0) safely returns 0 for the absent key.

#### Solution

```python
counts = {}
for word in ["Python", "C", "Python"]:
    counts[word] = counts.get(word, 0) + 1
print(counts.get("Java", 0))
```

get() returns the default 0 because "Java" is not a key, so the program prints 0 instead of raising KeyError.

### Step 10: Independent practice: count the languages

**Task:** Build counts from ["Python", "C", "Python"] using the get() pattern, then print counts["Python"].

**Your task:**

- Start with an empty dictionary counts = {}.

- For each word, store counts.get(word, 0) + 1 under that word.

- After the loop, print counts["Python"] which is now guaranteed to exist.

**Starter code:**

```python
# Count the words, then print the Python count
```

**Expected output:**

```text
2
```

**Expected behaviour:** The console shows 2.

**Why this works:** Python appears twice in the list, so its count reaches 2 through the get()-based pattern, which the final print shows.

#### Hints

- An empty dict {} plus get(word, 0) is the standard counting start.

- Each visit stores the previous count plus one under the current word.

- "Python" is visited twice, so after the loop its stored count is 2.

#### Solution

```python
counts = {}
for word in ["Python", "C", "Python"]:
    counts[word] = counts.get(word, 0) + 1
print(counts["Python"])
```

The counting loop stores Python: 2 and C: 1. Printing counts["Python"] shows 2.

### Step 11: Independent practice: count the passing scores

**Task:** scores is [55, 72, 88, 40, 91]. Count how many scores are at least 60 using an accumulator and an if inside the loop, then print the count.

**Your task:**

- Initialise passed = 0 before the loop.

- Loop over scores and add 1 only when score >= 60.

- Print passed after the loop finishes.

**Starter code:**

```python
scores = [55, 72, 88, 40, 91]
```

**Expected output:**

```text
3
```

**Expected behaviour:** The console shows 3.

**Why this works:** Three scores (72, 88, 91) satisfy >= 60, so the conditional accumulator ends at 3 instead of counting all five items.

#### Hints

- The accumulator counts matches, not items: start it at 0.

- Indent passed += 1 inside the if, so non-passing scores do not count.

- 72, 88 and 91 pass; 55 and 40 do not.

#### Solution

```python
scores = [55, 72, 88, 40, 91]
passed = 0
for score in scores:
    if score >= 60:
        passed += 1
print(passed)
```

Only passing scores increment the counter, giving 3.

### Step 12: Common mistakes and lesson summary

Review the mistakes below before the final check. Reaching for [] on possibly-missing keys, and averaging before the loop has finished, are the errors to watch for.

### Step 13: Lesson review

**Task:** You must print each subject name together with its score from a results dictionary. Which iteration fits best?

Choose one answer:

- for subject, score in results.items():

- for subject in results: print(subject) only

- for i in range(len(results)): print(results[i])

- for score in results.values(): print(score)

**Correct answer:** for subject, score in results.items():

**Why:** When both halves of each pair are needed, items() with pair unpacking is the direct iteration form.

## Common mistakes and how to fix them

- **Reading counts[key] during counting, before the key exists.** Use counts.get(key, 0) + 1 while building counts; direct indexing is safe only after the loop, for keys you know were stored.
- **Computing the average inside the loop from a partial total.** Accumulate first, divide after the loop ends, when total and len() are final.
- **Forgetting that iterating a dict visits keys, not values.** for k in d visits keys. Use d.values() for values and d.items() for unpacked pairs.
- **Mutating a list's length while iterating over it.** Appending during iteration makes the loop visit the new items too. Collect changes and apply them afterwards, or iterate over a copy.
- **Starting a maximum at 0 when all values could be negative.** Seed the maximum from the first item, then compare the rest. 0 is only a safe start when you know values cannot be negative.

## Lesson summary

- for over a list visits every item once; pair it with an accumulator to fold items into a result.
- Averages are total divided by len(), computed after the loop finishes accumulating.
- Iterating a dictionary visits keys; items() yields (key, value) pairs for unpacking.
- counts[k] = counts.get(k, 0) + 1 counts occurrences without KeyError on first visits.
- Accumulators also count matches with an if inside the loop, and track a running maximum seeded from the first item.
- Choose keys, values or items iteration according to what the output needs.
$edunexa_m3_l04$, 4),
    ('Assessment and Study Progress Tracker', $edunexa_m3_l08$
# Module 3 Lesson 8 -- Assessment and Study Progress Tracker

## Learning objectives

- Combine functions, lists and dictionaries in one program without mixing up their roles.
- Write helper functions that return computed values for the caller to display or reuse.
- Debug loop-and-return placement errors using a deliberately wrong early result as evidence.
- Meet the readiness standard for the Study Progress Tracker capstone that follows this assessment.

### Step 1: How this assessment and final project works

This is the last assessment of Python Beginner. It combines everything from Module 3 - functions that return values, lists you can iterate, and dictionaries you can look up - with the decisions and loops from Module 2.

Two coding tasks probe the combination directly: a counting function over a list, and a record built as a dictionary and read back through a helper. The debugging task targets the subtlest placement bug of the module: a `return` indented one level too deep, inside the loop it was meant to follow.

Immediately after this assessment, the course outline opens the **Study Progress Tracker** capstone: one program, built step by step, that uses every Beginner idea together. Passing this assessment means you already command each ingredient the capstone needs.

### Step 2: Worked example: functions over collections

Read this combined program slowly. Every line uses an idea from the last four lessons:

```python
def label(score):
    if score >= 60:
        return "Pass"
    else:
        return "Retry"

scores = [82, 45]
print(label(scores[0]))

record = {"name": "Asha", "score": scores[1]}
print(record["name"], label(record["score"]))
```

Expected output:

```text
Pass
Asha Retry
```

Walkthrough: `label` is defined first but not run. `scores[0]` is 82, so `label(82)` takes the first branch and **returns** `"Pass"` to the outer print(). The dictionary stores the second score (45) under `"score"`. The last line reads `record["name"]` (`"Asha"`) and `record["score"]` (45), passes 45 through `label`, and prints both results with one print(): `Asha Retry`. Notice the division of labour - the function decides, the collections carry the data, and the prints at the outer level display results. That separation is the architecture of the final project.

### Step 3: Predict: a counting function over a list

**Task:** What does this program print? def count_big(values): total = 0; for value in values: if value >= 60: total += 1; return total; then print(count_big([82, 45, 90])).

Choose one answer:

- 2

- 3

- 217

- None

**Correct answer:** 2

**Why:** The loop counts values >= 60: 82 and 90 qualify, 45 does not. The function returns 2.

### Step 4: Assessment task A: count the passes

**Task:** Define passed_count(values) so it counts scores at least 60 using a loop and returns the count. Print passed_count([70, 82, 45, 90]).

**Your task:**

- Start a local counter at 0 inside the function body.

- Loop over values and add 1 when a score is at least 60.

- Return the counter after the loop, and print the call at the outer level.

**Starter code:**

```python
# Define passed_count(values), then print the count for the sample list
```

**Expected output:**

```text
3
```

**Expected behaviour:** The console shows 3.

**Why this works:** 70, 82 and 90 are at least 60 while 45 is not, so the counter finishes at 3 and is returned to the print().

#### Hints

- The counter is a local variable created inside the function body.

- Test each value with >= 60 and add 1 only when the test passes.

- return belongs after the loop, at function-body indentation - not inside it.

#### Solution

```python
def passed_count(values):
    count = 0
    for value in values:
        if value >= 60:
            count += 1
    return count

print(passed_count([70, 82, 45, 90]))
```

Three of the four scores are at least 60. The function counts them locally and returns 3.

### Step 5: Assessment debug: the total that stops early

**Task:** total_score must return the sum of all values, so printing total_score([10, 20, 30]) should show 60. Instead it shows 10. Find the placement mistake.

**Your task:**

- Trace the function by hand for the values 10, 20, 30 and note when it returns.

- Check the indentation level of the return line relative to the for loop.

- Move the return so it runs only after the loop has added every value.

**Starter code:**

```python
def total_score(values):
    total = 0
    for value in values:
        total += value
        return total

print(total_score([10, 20, 30]))
```

**Expected output:**

```text
60
```

**Expected behaviour:** The console shows 60, the sum of all three values.

**Why this works:** return is indented inside the for block, so it fires on the first pass with total = 10. Dedented to function level, it runs after every value has been added.

#### Hints

- On the first pass total becomes 10 - and then return ends the function immediately.

- Indentation decides ownership: the return currently belongs to the loop body.

- Dedent return total to the same level as the for heading.

#### Solution

```python
def total_score(values):
    total = 0
    for value in values:
        total += value
    return total

print(total_score([10, 20, 30]))
```

With return at function level, the loop adds 10, 20 and 30 before returning 60 to the caller.

### Step 6: Assessment task B: a record and a verdict

**Task:** Define verdict(score) returning Pass at 60 or above and Retry below it. Build record = {"name": "Asha", "score": 82}, then print the name and the verdict of the stored score on one line.

**Your task:**

- Define verdict with an if/else returning the two label strings.

- Create the record dictionary with name and score keys.

- Print record["name"] and verdict(record["score"]) in one print() call.

**Starter code:**

```python
# Define verdict, build the record, print name and verdict
```

**Expected output:**

```text
Asha Pass
```

**Expected behaviour:** The console shows Asha Pass on one line.

**Why this works:** The stored score 82 passes verdict, which returns Pass. One print() shows the name from the dictionary and the returned label.

#### Hints

- record["score"] feeds the dictionary value into your function as its argument.

- verdict returns "Pass" for 82; the outer print() displays both values.

- One print() with two arguments separates them with a single space.

#### Solution

```python
def verdict(score):
    if score >= 60:
        return "Pass"
    else:
        return "Retry"

record = {"name": "Asha", "score": 82}
print(record["name"], verdict(record["score"]))
```

The record carries the data, verdict judges the stored score, and one outer print() shows: Asha Pass.

### Step 7: Common mistakes and beginner summary

Review the mistakes below before the final check. Misplaced returns and functions that print instead of returning are the errors the final project is designed to catch early.

### Step 8: Beginner review: designing with functions

**Task:** A helper computes a_pass count from a list of scores, and two different screens both need that number. How should the helper share its result?

Choose one answer:

- Return the count so each screen can print or reuse it

- Print the count inside the helper and return nothing

- Store it in a global variable both screens read

- Copy the counting loop into both screens

**Correct answer:** Return the count so each screen can print or reuse it

**Why:** Returning values makes helpers reusable: the computation happens once, and every caller decides how to present the result.

## Common mistakes and how to fix them

- **Indenting return inside the loop, so the first pass ends the function.** Accumulating returns belong after the loop at function-body level. Trace the first pass to expose early returns.
- **Printing inside helpers that other code needs to reuse.** Return computed values; let each caller decide whether to print, store or compare them.
- **Passing the whole collection when one item was needed (or the reverse).** Helpers should receive exactly the data they judge: a list to count over, a single score to grade.
- **Reading dictionary values with [] for keys that may be absent.** Guarantee keys you index directly, or use get(key, default) for optional data.

## Lesson summary

- Functions package decisions; collections carry the data those decisions operate on.
- Helpers return values so callers can print, store or reuse them.
- return placement is part of correctness: inside a loop it exits on the first pass.
- Dictionaries organise records by key; functions judge the values those keys hold.
- The Study Progress Tracker capstone combines every Beginner module into one complete program.

------------------------------------------------------------------------

# Final Project -- Study Progress Tracker

## Objective

Build the comprehensive Python Beginner final program: a study progress report that greets a learner through a function, stores the learner record in a dictionary, keeps subject scores in a list, grades and totals them through helper functions, and finishes with a one-line summary. Use only Beginner ideas from Modules 1 to 3: print and comments, comparisons and branches, for and while loops, functions with return values, lists and dictionaries.

## Scenario

A college club tracks each learner's subject scores in a simple terminal report. Your program prints a headed report: a personal greeting, the course from the learner record, the score list and attempt count, the latest grade, the total and average, how many subjects passed, a summary sentence, and an encouraging close. Use the sample learner (Asha, Python Beginner) and scores below unless you change every value consistently.

## Requirements

1. Write your program in the workspace file named study_progress_tracker.py.
2. Define a greeting function that returns Welcome, NAME! for a learner name, and print its result for Asha.
3. Store the learner in a dictionary with name, course and goal keys, and print the Course: line by reading the dictionary.
4. Keep the scores [70, 82, 65, 90] in a list; print the Scores: line and Attempts: 4 using len().
5. Define a grade function returning Excellent at 90 or above, Pass at 60 or above and Retry below, and print Latest grade: for the last score.
6. Define a total function that loops over a list and returns its sum; print Total: 307 and Average: 76.75 using round(..., 2).
7. Define a passed-count function that counts scores of at least 60; print Passed subjects: 4.
8. Define a summary function returning Passed X of Y subjects and print it before the closing line.
9. Surround the STUDY PROGRESS TRACKER heading with separator lines of at least 8 = or - characters, directly above and below it, and end with an encouraging line ending in ! or .

## Guided milestones

1. Give the tracker a greeting function and heading.
2. Store the learner record in a dictionary.
3. Keep the scores in a list and report them.
4. Grade the latest score with a function.
5. Total and average the scores with a function.
6. Count the passed subjects with a function.
7. Summarise, separate and polish the report.

## Sample output

This shows the expected shape of the finished program. It is an example, not code to copy.

```text
====================
STUDY PROGRESS TRACKER
--------------------
Welcome, Asha!
Course: Python Beginner
Scores: [70, 82, 65, 90]
Attempts: 4
Latest grade: Excellent
Total: 307
Average: 76.75
Passed subjects: 4
Passed 4 of 4 subjects
Keep practising - you are improving!
```

## Self-review checklist -- not automatically graded

Use this checklist to review your own work. No points are calculated.

- [ ] My program runs without Python errors and every function returns a value to its caller.
- [ ] The greeting, course, scores, attempts, latest grade, total, average and passed lines match the sample labels.
- [ ] The grade, total and passed-count helpers each contain a real loop or branch, not hard-coded answers.
- [ ] The learner record is a dictionary and the scores are a list; I read values back out of both.
- [ ] Separators sit directly above and below the heading, and my closing line ends with ! or .
- [ ] I changed at least one sample value mentally and checked my program would still behave sensibly.

## Important

This comprehensive final project is checked automatically step by step, and every step rechecks the earlier requirements. Use the hints one at a time. The sample output shows the expected shape of the finished program; it is not code to copy, and no complete solution is provided.

------------------------------------------------------------------------

# Python Beginner -- Final Revision

## Key concepts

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

You have completed Python Beginner when you can write a program that separates decisions (functions), stored data (lists and dictionaries) and display (caller print statements), predict its output before running it, and debug boundary, indexing and return-placement errors from evidence. The Intermediate course builds on this foundation with modules, exceptions, files and classes.
$edunexa_m3_l08$, 8)
) AS v(title, content, sort_order)
WHERE m.sort_order = 3
ON CONFLICT (module_id, sort_order) DO UPDATE
SET title = EXCLUDED.title,
    content = EXCLUDED.content;

INSERT INTO public.lessons (id, module_id, title, content, sort_order, is_published)
SELECT v.id, m.id, v.title, v.content, v.sort_order, false
FROM public.course_modules m
JOIN public.courses c ON c.id = m.course_id AND c.slug = 'python-programming-basic'
CROSS JOIN (VALUES
    ('a3d10000-0000-4000-8000-000000000005'::uuid, 'Strings and Text Processing', $edunexa_m3_l05$
# Module 3 Lesson 5 -- Strings and Text Processing

## Learning objectives

- Measure, index and slice strings, remembering that indexes start at 0 and slice stops are excluded.
- Use upper(), lower(), strip(), split(), join() and replace() to transform text.
- Search text with in, startswith(), endswith() and find().
- Explain why strings are immutable and how methods return new strings.
- Build readable output with f-strings and iterate over characters and words.

### Step 1: Most real data arrives as text

A student's name, a chat message, one line of a CSV file, a search box query - before anything can become a number, a list or a dictionary, it is usually a string. Text is the most common shape data arrives in, and cleaning it is half of the work.

This lesson covers the string toolkit: measuring and slicing text, the methods that trim and reshape it, searching inside it, and formatting results for a human. The same zero-based indexing you learned for lists applies here, with one important difference: strings cannot be changed in place, so every transformation produces a **new** string.

### Step 2: Length, indexing, slicing - and immutability

A string is an ordered sequence of characters, so len(), indexing and slicing work exactly as they do for lists:

```python
name = "Asha"
print(len(name))
print(name[0])
print(name[-1])
print(name[1:3])
```

Expected output:

```text
4
A
a
sh
```

Index 0 is the first character, -1 the last, and the slice `[1:3]` copies characters at indexes 1 and 2 - the stop is excluded, exactly like list slices. Valid indexes run from 0 to len - 1.

The difference from lists: strings are **immutable**. You cannot assign to a character:

```python
name = "Asha"
name[0] = "a"
```

```text
TypeError: 'str' object does not support item assignment
```

Instead you build a new string: `"a" + name[1:]` gives `"asha"`, and methods such as `lower()` return a changed copy. Rebinding `name = name.lower()` replaces the variable's value with the new string; the original is discarded.

### Step 3: Reshaping text with string methods

String methods are functions attached to the string with a dot. Each returns a new string (or a list, for split):

```python
raw = "  Asha Rao  "
print(raw.strip())
print(raw.strip().lower())
print("Asha Rao".split())
print("-".join(["a", "b"]))
print("banana".replace("a", "o"))
print("Hello".upper())
```

Expected output:

```text
Asha Rao
asha rao
['Asha', 'Rao']
a-b
bonono
HELLO
```

Read each line as a pipeline. `strip()` removes whitespace from both ends - that is why the first line loses its outer spaces. `split()` with no argument breaks on runs of whitespace and returns a **list** of words; `split(",")` would break on commas instead. `join()` is split's inverse: it glues a list of strings with the separator in front of the dot. `replace()` swaps every occurrence of one substring for another. Methods chain left to right: `raw.strip().lower()` trims first, then lowercases the trimmed result.

### Step 4: Searching, formatting and iterating

Membership and prefix tests answer most text questions without a loop:

```python
title = "Python Basics"
print("Python" in title)
print(title.startswith("Python"))
print(title.endswith("Basics"))
print(title.find("Basics"))
print(f"Course: {title.upper()}")
for ch in "hi":
    print(ch)
```

Expected output:

```text
True
True
True
7
Course: PYTHON BASICS
h
i
```

`in` asks whether a substring appears anywhere; `startswith` and `endswith` check the edges. `find` returns the index where the substring begins, or -1 when it is absent - it never raises an error, so compare with -1 rather than assuming a match. An f-string embeds expressions directly in text: `{title.upper()}` was evaluated before formatting. Looping over a string visits one character at a time, which is how you count letters, build initials or filter characters.

### Step 5: Knowledge check: slicing text

**Task:** word = "Python". What does word[1:4] give?

Choose one answer:

- "yth"

- "ytho"

- "Pyt"

- "y"

**Correct answer:** "yth"

**Why:** Slices copy from the start index up to, but not including, the stop index: indexes 1, 2 and 3.

### Step 6: Predict: strip then split

**Task:** text = " a,b ". What does text.strip().split(",") return?

Choose one answer:

- ['a', 'b']

- [' a', ' b ']

- ['a,b']

- An error, because split needs a list

**Correct answer:** ['a', 'b']

**Why:** Methods chain left to right: strip cleans the ends, then split(",") divides on commas.

### Step 7: Explain: immutability and cleaning

**Task:** In two or three sentences, explain why raw.strip().split() is safer than raw.split() for a line like "  Asha Rao  ", and what it means that strings are immutable.

Write your answer in the box (strip() removes ... so split ... Strings are immutable, which means ...).

**Expected answer:** See the explanation.

**Why:** strip() removes the leading and trailing spaces so split() produces only the two real words instead of empty items. Immutable means a string's characters can never be changed in place - methods return new strings and you rebind the variable if you want the change.

#### Hints

- What does "  Asha Rao  ".split() return? Try it item by item.

- strip() removes whitespace from both ends before anything else runs.

- Immutable: name[0] = ... fails; name.lower() returns a new value you can rebind.

#### Solution

**Answer:** strip() removes the leading and trailing spaces, so split() returns only the two real words instead of empty strings. Strings are immutable: their characters cannot be changed in place, so every method returns a new string that I rebind to the variable if I want to keep it.

Cleaning before splitting avoids empty items, and immutability explains why methods return new values.

### Step 8: Guided coding: build a username

**Task:** name is "Asha Rao". Lowercase it, split it into parts, and build a username from the first letter of the first part plus the whole last part. Print it.

**Your task:**

- Start from name = "Asha Rao".

- Lowercase and split: name.lower().split().

- Take the first letter of the first part with parts[0][0], add the last part, and print the result.

**Starter code:**

```python
name = "Asha Rao"
```

**Expected output:**

```text
arao
```

**Expected behaviour:** The console shows arao.

**Why this works:** "Asha Rao".lower() is "asha rao", split gives ["asha", "rao"], and "a" + "rao" is arao.

#### Hints

- Chain the cleaning steps: name.lower().split() gives ['asha', 'rao'].

- parts[0][0] is the first character of the first word: 'a'.

- Combine it with parts[-1] (the last word) and print the joined string.

#### Solution

```python
name = "Asha Rao"
parts = name.lower().split()
username = parts[0][0] + parts[-1]
print(username)
```

The lowercase split yields two parts; the first initial plus the last name gives arao.

### Step 9: Debug: too many values to unpack

**Task:** The program should print Asha 82, but Python raises ValueError: too many values to unpack. The line has three comma-separated fields, but only two variables receive them. Fix the reading code.

**Your task:**

- Print or reason about parts = line.split(",") and count its items.

- Either unpack three names or read the fields by index.

- Strip the spaces around each field and convert the score to int.

**Starter code:**

```python
line = "Asha, 82, Python"
name, score = line.split(",")
print(name, int(score))
```

**Expected output:**

```text
Asha 82
```

**Expected behaviour:** The console shows Asha 82.

**Why this works:** split(",") on the line returns three items, but two variables can only receive two. Reading parts[0] and parts[1] (and stripping them) prints Asha 82.

#### Hints

- The error names the problem: more values arrived than variables can hold.

- parts = line.split(",") gives ['Asha', ' 82', ' Python'] - three items.

- Use parts[0].strip() for the name and int(parts[1]) for the score.

#### Solution

```python
line = "Asha, 82, Python"
parts = line.split(",")
print(parts[0].strip(), int(parts[1]))
```

Splitting first and then reading fields by index handles any number of comma-separated values.

### Step 10: Independent practice: clean and count words

**Task:** sentence is "  python makes text easy  ". Strip it, split it into words, then print the number of words and the first word in capitals.

**Your task:**

- Remove the outer spaces with strip().

- Split the cleaned text into words.

- Print len(words) and words[0].upper(), one per line.

**Starter code:**

```python
sentence = "  python makes text easy  "
```

**Expected output:**

```text
4
PYTHON
```

**Expected behaviour:** The console shows 4 then PYTHON.

**Why this works:** The trimmed sentence has exactly four words, and the first is python, which upper() turns into PYTHON.

#### Hints

- Without strip, the leading and trailing spaces are harmless for split() - but strip makes the intent explicit and the count certain.

- words = sentence.strip().split() gives four items.

- Print len(words) first, then words[0].upper().

#### Solution

```python
sentence = "  python makes text easy  "
words = sentence.strip().split()
print(len(words))
print(words[0].upper())
```

Four words remain after cleaning, and the first one upper-cased is PYTHON.

### Step 11: Independent practice: build initials

**Task:** name is "asha ravi mia". Split it and build initials - one uppercase letter per part - using a loop and an accumulator. Print the initials.

**Your task:**

- Split the name into lowercase parts.

- Start initials as an empty string.

- Loop over the parts, adding part[0].upper() to initials each time, then print it.

**Starter code:**

```python
name = "asha ravi mia"
```

**Expected output:**

```text
ARM
```

**Expected behaviour:** The console shows ARM.

**Why this works:** Each part contributes its first letter in uppercase: A, R, M. The accumulator joins them into ARM.

#### Hints

- parts = name.split() is ["asha", "ravi", "mia"].

- Inside the loop, part[0] is the first letter; upper() capitalises it.

- initials += part[0].upper() builds the result pass by pass.

#### Solution

```python
name = "asha ravi mia"
initials = ""
for part in name.split():
    initials += part[0].upper()
print(initials)
```

The loop adds A, then R, then M to the accumulator, printing ARM.

### Step 12: Common mistakes and lesson summary

Review the mistakes below before the final check. Immutability and slice stops cause most string surprises, so reread those two if a result looks off by one.

### Step 13: Lesson review

**Task:** A line from a file looks like "  Asha Rao  ". You want the two words. Which expression is the most reliable?

Choose one answer:

- line.strip().split()

- line.split()

- line.split(",")

- line[0] + line[1]

**Correct answer:** line.strip().split()

**Why:** Cleaning first, then splitting, keeps the intent explicit and avoids spaces leaking into the items.

## Common mistakes and how to fix them

- **Trying to change a character: name[0] = "A".** Strings are immutable. Build a new string - "A" + name[1:] - and rebind the variable.
- **Expecting a slice stop to be included.** Like list slices, word[1:4] gives indexes 1, 2 and 3. Use word[1:5] to include index 4.
- **Calling a method without parentheses: name.upper instead of name.upper().** name.upper is the method object; name.upper() calls it and returns the new string.
- **Assuming find() raises an error for missing text.** find() returns -1 when the substring is absent. Test for -1, or use in for a yes/no answer.
- **Splitting on a comma without stripping the fields.** " a, b ".split(",") keeps the spaces: [' a', ' b ']. Strip each field, or use split() for whitespace-separated text.

## Lesson summary

- Strings are ordered character sequences: len(), indexing from 0 and slices with an excluded stop all apply.
- Strings are immutable - methods return new strings, and you rebind the variable to keep the change.
- strip(), lower(), upper(), replace(), split() and join() cover most text cleaning and reshaping.
- split() returns a list of words; join() turns a list back into one string.
- in, startswith(), endswith() and find() answer search questions; find() returns -1 when absent.
- f-strings embed expressions directly in readable output, and a for loop visits one character at a time.
$edunexa_m3_l05$, 5),
    ('a3d10000-0000-4000-8000-000000000006'::uuid, 'Nested Data and Safe Lookups', $edunexa_m3_l06$
# Module 3 Lesson 6 -- Nested Data and Safe Lookups

## Learning objectives

- Read a list of dictionaries and a dictionary of lists one level at a time.
- Chain an outer position with an inner key (or the reverse) and predict the result.
- Modify nested data - append to a nested list, replace a nested value - and see the change in the outer structure.
- Look up uncertain keys with in or get() instead of crashing with KeyError.
- Distinguish an IndexError (bad position) from a KeyError (missing key) inside nested data.

### Step 1: Real records are collections inside collections

A class register is a list of students, and each student is a record with a name, a score and maybe a list of marks. A student profile is a dictionary whose scores value is itself a list. Real data rarely arrives flat: it nests.

Nested data is not a new data type - it is the same lists and dictionaries you already know, stacked. The skill is reading them **one level at a time**: first get the outer item, then look inside it. This lesson practises that outside-in reading, changing inner values, and asking for uncertain keys safely so a missing field does not crash the program.

### Step 2: A list of dictionaries

The most common shape in real programs is a list of records, where each record is a dictionary:

```python
students = [
    {"name": "Asha", "score": 82},
    {"name": "Ravi", "score": 91},
]
print(students[0]["name"])
print(students[1]["score"])
for student in students:
    print(student["name"], student["score"])
```

Expected output:

```text
Asha
91
Asha 82
Ravi 91
```

Read `students[0]["name"]` from the outside in: `students[0]` selects the first dictionary, and `["name"]` reads a key inside it. The loop makes this natural: `student` is already one dictionary per pass, so only the inner key remains. Mixing the levels up - `students["name"]` - fails with TypeError, because a list needs a position, not a key.

### Step 3: A dictionary of lists

The reverse nesting stores a list under a key:

```python
profile = {"name": "Asha", "scores": [70, 82]}
profile["scores"].append(90)
print(profile["scores"][0])
print(profile["scores"][-1])
print(len(profile["scores"]))
print(profile)
```

Expected output:

```text
70
90
3
{'name': 'Asha', 'scores': [70, 82, 90]}
```

`profile["scores"]` returns the inner list, and append changes that list **in place** - the final print shows 90 stored inside the dictionary. Chained brackets read further: `profile["scores"][0]` is the first score, `[-1]` the last. If you need a copy rather than the stored list, slice it: `profile["scores"][:]`.

### Step 4: Safe lookups: check before you read

Square brackets assume the item exists. For data you did not create - a profile from a form, a record from a file - that assumption is risky:

```python
student = {"name": "Asha", "score": 82}
print(student.get("email", "not set"))
if "email" in student:
    print(student["email"])
else:
    print("no email")
```

Expected output:

```text
not set
no email
```

`get(key, default)` returns the default when the key is absent and never raises. An `if key in student` guard keeps [] safe when you really need the stored value. The same discipline applies to positions: check `len(items)` before reading `items[i]`, because a list read beyond its end raises **IndexError**, while a dictionary read with a missing key raises **KeyError**. For nested data, verify one level at a time - check the outer key, then the inner one - instead of chaining brackets blindly.

### Step 5: Knowledge check: reading nested positions

**Task:** students = [{"name": "Asha", "score": 82}, {"name": "Ravi", "score": 91}]. What is students[1]["score"]?

Choose one answer:

- 91

- 82

- "Ravi"

- A KeyError

**Correct answer:** 91

**Why:** Read outside in: position 1 selects the second dictionary, then the score key returns 91.

### Step 6: Predict: appending inside a dictionary

**Task:** profile = {"name": "Asha", "scores": [70]}; profile["scores"].append(80); print(profile["scores"]); print(profile["scores"][1]). What prints?

Choose one answer:

- [70, 80] then 80

- [70] then an IndexError

- None then 80

- A KeyError for scores

**Correct answer:** [70, 80] then 80

**Why:** The nested list is modified in place; printing it shows both items and index 1 is 80.

### Step 7: Explain: why check before reading?

**Task:** In two or three sentences, explain why student.get("email", "not set") or an in check is safer than student["email"], and say which error the unsafe version raises.

Write your answer in the box (student["email"] assumes ... If the key is missing ... get() instead ...).

**Expected answer:** See the explanation.

**Why:** Square brackets assume the key exists; a missing key raises KeyError. get(key, default) returns a fallback, and in lets you check before indexing.

#### Hints

- What does student["email"] do when email was never stored?

- The error for a missing dictionary key has a specific name.

- get returns a default without storing anything; in only tests.

#### Solution

**Answer:** student["email"] assumes the key exists, but if email is missing it raises KeyError and stops the program. get("email", "not set") returns a default instead, and an in check lets me decide what to do without an exception.

Uncertain keys need get or a membership check; [] is only safe once existence is guaranteed.

### Step 8: Guided coding: edit a nested profile

**Task:** Create profile = {"name": "Asha", "scores": [70, 82]}. Append 90 to the scores list, replace the first score with 75, then print the name, the scores list and the number of scores.

**Your task:**

- Write the dictionary literal with name and scores.

- Append 90 to profile["scores"], then assign 75 to profile["scores"][0].

- Print the name, the scores list and len(profile["scores"]), one per line.

**Starter code:**

```python
# Create the profile, edit its nested list, then print it
```

**Expected output:**

```text
Asha
[75, 82, 90]
3
```

**Expected behaviour:** Three lines appear: Asha, [75, 82, 90] and 3.

**Why this works:** The nested list ends as [75, 82, 90]: append adds 90, then index 0 is replaced by 75. Its length is 3.

#### Hints

- The literal is {"name": "Asha", "scores": [70, 82]}.

- profile["scores"] is the inner list - call append on that expression.

- Assign to profile["scores"][0] to change 70 into 75.

#### Solution

```python
profile = {"name": "Asha", "scores": [70, 82]}
profile["scores"].append(90)
profile["scores"][0] = 75
print(profile["name"])
print(profile["scores"])
print(len(profile["scores"]))
```

Outer key first, then the list operation: append, index assignment and len all work on profile["scores"].

### Step 9: Debug: an index inside a nested list

**Task:** The program should print 90, Asha's second score, but Python raises IndexError: list index out of range. The dictionary and the list are both correct - the inner index is not.

**Your task:**

- Print grades["Asha"] alone to see the inner list.

- Count its items and list the valid indexes.

- Change the inner index so it addresses an existing score.

**Starter code:**

```python
grades = {"Asha": [82, 90], "Ravi": [70]}
print(grades["Asha"][2])
```

**Expected output:**

```text
90
```

**Expected behaviour:** The console shows 90 with no IndexError.

**Why this works:** Asha's list has indexes 0 and 1. Index 2 is out of range; index 1 (or -1) is 90.

#### Hints

- grades["Asha"] is [82, 90] - two items.

- Two items occupy indexes 0 and 1.

- Use [1] for the second item or [-1] for the last, which is the same here.

#### Solution

```python
grades = {"Asha": [82, 90], "Ravi": [70]}
print(grades["Asha"][-1])
```

-1 reads the last score of the inner list, 90, without assuming its exact length.

### Step 10: Independent practice: print each record

**Task:** students is a list of two dictionaries with name and score. Loop over it and print "name score" for each student on its own line.

**Your task:**

- Write the list literal from the prompt: Asha 82, then Ravi 91.

- Loop with for student in students.

- Inside the loop, print student["name"] and student["score"] separated by a space.

**Starter code:**

```python
# Build the students list, loop, and print each record
```

**Expected output:**

```text
Asha 82
Ravi 91
```

**Expected behaviour:** Two lines appear: Asha 82 and Ravi 91.

**Why this works:** Each pass binds one dictionary to student, so the inner keys read that record's values in order.

#### Hints

- students = [{"name": "Asha", "score": 82}, {"name": "Ravi", "score": 91}]

- In the loop, student is one dictionary - no outer index needed.

- print(student["name"], student["score"]) prints both values on one line.

#### Solution

```python
students = [{"name": "Asha", "score": 82}, {"name": "Ravi", "score": 91}]
for student in students:
    print(student["name"], student["score"])
```

The loop visits each record once and prints its two fields in order.

### Step 11: Independent practice: keep a count in sync

**Task:** club starts as {"members": ["Asha", "Ravi"], "count": 2}. Append "Mia" to the members list, update count to the real length, then print the members list and the count.

**Your task:**

- Write the club literal from the prompt.

- Append Mia to club["members"].

- Set club["count"] to len(club["members"]) - do not hardcode 3 - then print both values.

**Starter code:**

```python
# Build the club dictionary, add a member, sync the count
```

**Expected output:**

```text
['Asha', 'Ravi', 'Mia']
3
```

**Expected behaviour:** The console shows the three-member list then 3.

**Why this works:** The list grows to three items and count is recomputed from it, so the two entries cannot drift apart.

#### Hints

- club["members"] is the list - append to that expression.

- After appending, len(club["members"]) is 3.

- Assign the length to club["count"] so both values agree.

#### Solution

```python
club = {"members": ["Asha", "Ravi"], "count": 2}
club["members"].append("Mia")
club["count"] = len(club["members"])
print(club["members"])
print(club["count"])
```

Deriving count from the list keeps the summary honest after every change.

### Step 12: Common mistakes and lesson summary

Review the mistakes below before the final check. Read nested data one level at a time, and check uncertain keys before using brackets.

### Step 13: Lesson review

**Task:** You receive records shaped like {"name": "Asha", "scores": [82, 90]} and must find Asha's average. What is the right first move?

Choose one answer:

- Read record["scores"] to get the list, then loop over it for the total

- Loop over the dictionary itself, treating each pass as a score

- Use record[0] to get the first score

- Call sum(record) and divide by 2

**Correct answer:** Read record["scores"] to get the list, then loop over it for the total

**Why:** Nested work happens in layers: select the inner list by key, then process it with the tools from earlier lessons.

## Common mistakes and how to fix them

- **Chaining brackets and guessing which level failed.** Print or store one level at a time: outer = students[0], then outer["name"]. The error line then tells you exactly which level broke.
- **Using [] for a key that may not exist.** Use get(key, default) or an in check for data you did not create; reserve [] for keys you have verified.
- **Mixing list positions with dictionary keys.** Lists take integers (students[0]), dictionaries take keys (student["name"]). Read from the outside in.
- **Forgetting that appending to a nested list changes the outer structure.** profile["scores"].append(x) modifies the list stored in the dictionary - that is usually what you want, but know it happened.
- **Confusing IndexError with KeyError.** IndexError means a position is out of range for a list; KeyError means a dictionary has no such key. The traceback names the collection involved.

## Lesson summary

- Nested data is lists and dictionaries stacked - read it from the outside in, one level at a time.
- students[0]["name"] selects the first record, then a key inside it.
- profile["scores"] returns the inner list, so list methods and indexes chain after it.
- For uncertain keys use get(key, default) or check with in; [] assumes the key exists.
- A list read past its end raises IndexError; a missing dictionary key raises KeyError.
- When a summary value like count can be derived from a list, compute it with len() so it never drifts.
$edunexa_m3_l06$, 6),
    ('a3d10000-0000-4000-8000-000000000007'::uuid, 'Debugging Functions and Collections', $edunexa_m3_l07$
# Module 3 Lesson 7 -- Debugging Functions and Collections

## Learning objectives

- Read a Python traceback from the last line backwards to identify the error type and location.
- Recognise IndexError, KeyError, TypeError and ValueError and what each says about the data.
- Isolate a bug by reproducing it, inspecting values and changing one thing at a time.
- Fix common collection bugs: off-by-one indexes, missing keys, text-versus-number types and reset accumulators.
- Write a guarded function that handles an empty collection instead of crashing.

### Step 1: Errors are information, not failure

Every programmer meets tracebacks constantly. A traceback is not a verdict on your ability - it is a precise note from Python about where it stopped and what it could not do. Reading it calmly is a skill, and like any skill it improves with a method.

This lesson builds that method. You will learn the anatomy of a traceback, the four error types that dominate collection code, how to isolate a bug with prints and small experiments, and the recurring bugs that beginners meet again and again. Then you will fix real broken programs and write a function that survives an empty input.

### Step 2: Anatomy of a traceback

When Python hits a problem it prints a traceback. Read it from the **bottom up**: the last line names the error type and message, the line above shows the file and line number, and the block above shows the code that was running.

```python
scores = [70, 82]
print(scores[2])
```

```text
IndexError: list index out of range
```

Four error types carry most collection bugs:

- **IndexError** - a list position is out of range. Here the valid indexes are 0 and 1; 2 does not exist.
- **KeyError** - a dictionary has no such key: `record["name"]` when only `"score"` was stored.
- **TypeError** - the value is the wrong kind for the operation: `"total: " + 5` mixes text and a number.
- **ValueError** - the type is right but the value is impossible: `int("eighty")` is a string that cannot become a number.

The error type narrows the search immediately: position problem, key problem, type problem or value problem. The message usually names the exact item involved, such as the missing key in quotes.

### Step 3: Isolate before you change

Random edits sometimes make a symptom disappear and the bug stay. A reliable loop is shorter than that:

1. **Reproduce** the failure with the smallest input you can.
2. **Read the traceback** for the error type and the last line of your code it names.
3. **Inspect** the values just before that line: `print(len(scores), scores)` or `print(type(total), total)`.
4. **Hypothesise** one cause, then change **one thing** and rerun.

Comparing expected and actual output line by line is often faster than reading code. If the bug is inside a long program, bisect: comment out the second half, see whether the problem remains, and keep halving. Keep print statements labelled - `print("total", total)` tells you which value you are seeing, while a bare `print(total)` becomes anonymous once there are three of them.

### Step 4: The bugs that keep returning

Five mistakes account for a large share of broken collection code:

**Off-by-one indexes.** `range(len(scores) + 1)` or `scores[len(scores)]` reaches one past the end. Valid indexes are 0 to len - 1.

**Missing keys.** `counts[word]` before the key exists raises KeyError. Use `get(word, 0)`.

**Text versus numbers.** `input()` returns a string, and a file line is a string: `"82" + 1` is a TypeError. Convert with `int(...)` or `float(...)` deliberately.

**Resetting an accumulator.** `count = 0` written *inside* the loop wipes the work of every earlier pass. Initialise before the loop, update inside it.

**Forgetting return.** A function that computes a value but does not return it hands the caller None - the classic source of `None` in later arithmetic.

Each bug has a different error signature or wrong output, so tracing values is more reliable than staring at the code.

### Step 5: Knowledge check: name the error

**Task:** data = {"a": [1, 2]}; print(data["a"][2]). What happens?

Choose one answer:

- IndexError - the inner list has no index 2

- KeyError - the key "a" is missing

- TypeError - you cannot index a list

- It prints 2

**Correct answer:** IndexError - the inner list has no index 2

**Why:** Read inside out: the key "a" succeeds and returns [1, 2]; position 2 then fails with IndexError.

### Step 6: Predict: an accumulator that resets

**Task:** total = 0; for n in [1, 2, 3]: total = n; print(total). What prints, and why?

Choose one answer:

- 3, because = replaces the total on every pass

- 6, because the values are added

- 1, because the loop stops early

- An error, because total is undefined

**Correct answer:** 3, because = replaces the total on every pass

**Why:** total = n overwrites instead of accumulating; after the last pass total is 3.

### Step 7: Explain: your first three debugging steps

**Task:** A function raises KeyError inside a loop over records. In two or three sentences, describe your first three debugging steps - what you read, what you inspect, and what you change.

Write your answer in the box (First I read ... Then I inspect ... Finally I ...).

**Expected answer:** See the explanation.

**Why:** Read the last traceback line for the error type and key, inspect the record and its keys just before the failing line, then change one thing and rerun.

#### Hints

- What does the last line of a traceback tell you?

- Before the failing line, what would you print - the record, its keys, its length?

- Why change only one thing before rerunning?

#### Solution

**Answer:** First I read the last line of the traceback to see which key is missing and where. Then I print the record and its keys just before the failing line to compare what exists with what the code asks for. Finally I change one thing - the key or the data - and rerun to confirm the hypothesis.

Reading, inspecting and one controlled change turn an error into a confirmed cause.

### Step 8: Debug: the average is too small

**Task:** The program prints 61.4 instead of 76.75. The total is correct - the divisor is not. Repair the average without changing the loop.

**Your task:**

- Print total and len(scores) to see both numbers.

- The average of n items divides by n - the starter adds 1.

- Fix the divisor and print the average (76.75).

**Starter code:**

```python
scores = [70, 82, 65, 90]
total = 0
for score in scores:
    total += score
avg = total / (len(scores) + 1)
print(avg)
```

**Expected output:**

```text
76.75
```

**Expected behaviour:** The console shows 76.75.

**Why this works:** 307 divided by 4 is 76.75. The + 1 made the divisor 5, shrinking the average to 61.4.

#### Hints

- total is 307 and there are 4 scores.

- 307 / 5 = 61.4 - the extra 1 in the divisor is the bug.

- Write avg = total / len(scores).

#### Solution

```python
scores = [70, 82, 65, 90]
total = 0
for score in scores:
    total += score
avg = total / len(scores)
print(avg)
```

Dividing by the true count gives the correct mean.

### Step 9: Debug: two bugs in one function

**Task:** The program should print Average: 86.0 but crashes. There are two separate bugs: a wrong key and a type mismatch in the print. Fix both.

**Your task:**

- Read the first traceback: KeyError names the key that does not exist. Compare it with the literal.

- After fixing the key, rerun. The next error will be a TypeError in the print line.

- Concatenate with + only for strings, or pass values to print separated by commas.

**Starter code:**

```python
student = {"name": "Asha", "scores": [82, 90]}
total = 0
for s in student["score"]:
    total += s
print("Average: " + total / len(student["scores"]))
```

**Expected output:**

```text
Average: 86.0
```

**Expected behaviour:** The console shows Average: 86.0.

**Why this works:** The literal stores scores, so the loop must read that key. Then 172 / 2 is 86.0, a float that cannot be concatenated to text with +; a comma in print handles it.

#### Hints

- The KeyError message quotes the exact missing key.

- After the key fix, "Average: " + 86.0 raises TypeError.

- print("Average:", total / len(student["scores"])) prints both values separated by a space.

#### Solution

```python
student = {"name": "Asha", "scores": [82, 90]}
total = 0
for s in student["scores"]:
    total += s
print("Average:", total / len(student["scores"]))
```

The correct key supplies the list, and the comma lets print show text and the float together.

### Step 10: Independent practice: stop resetting the count

**Task:** The program should print 3 - the number of "go" entries - but prints 1 because the counter resets on every pass. Move the initialisation to the right place and keep the counting logic.

**Your task:**

- Trace the loop: what is count at the start of each pass?

- Initialise the accumulator once, before the loop.

- Keep += 1 inside the if, then print the final count.

**Starter code:**

```python
words = ["go", "stop", "go", "go"]
count = 0
for w in words:
    count = 0
    if w == "go":
        count += 1
print(count)
```

**Expected output:**

```text
3
```

**Expected behaviour:** The console shows 3.

**Why this works:** With the reset removed, count grows by one for each go: 1, then 2, then 3.

#### Hints

- On each pass the starter wipes count back to 0 before testing.

- Move count = 0 above the for line.

- After the loop, count holds every match: 3.

#### Solution

```python
words = ["go", "stop", "go", "go"]
count = 0
for w in words:
    if w == "go":
        count += 1
print(count)
```

Initialising once preserves the accumulated matches across passes.

### Step 11: Independent practice: survive an empty list

**Task:** Write average(values) returning the mean, or 0 for an empty list. Use a loop and an accumulator, not sum(). Print average([10, 20, 30]) and average([]).

**Your task:**

- Define average(values).

- Guard the empty case first: if len(values) == 0 return 0.

- Accumulate with a for loop, then return total / len(values). Print both calls.

**Starter code:**

```python
# Define average(values), then print average([10, 20, 30]) and average([])
```

**Expected output:**

```text
20.0
0
```

**Expected behaviour:** The console shows 20.0 then 0.

**Why this works:** The guard returns 0 before any division, so the empty call is safe; the three-item call accumulates 60 and returns 20.0.

#### Hints

- Dividing by len(values) when it is 0 raises ZeroDivisionError.

- Handle that case first with an early return, as in Lesson 1.

- For [10, 20, 30] the accumulator reaches 60, and 60 / 3 is 20.0.

#### Solution

```python
def average(values):
    if len(values) == 0:
        return 0
    total = 0
    for value in values:
        total += value
    return total / len(values)

print(average([10, 20, 30]))
print(average([]))
```

The early guard removes the impossible division, and the loop handles any non-empty length.

### Step 12: Common mistakes and lesson summary

Review the mistakes below before the final check. The traceback's last line and one-change-at-a-time discipline solve most collection bugs.

### Step 13: Lesson review

**Task:** A loop prints the wrong total. What is the most reliable first step?

Choose one answer:

- Print the running total and the item on each pass to see where it diverges

- Rewrite the whole loop from scratch immediately

- Add + 1 somewhere and rerun

- Ignore it if the program does not crash

**Correct answer:** Print the running total and the item on each pass to see where it diverges

**Why:** Observable values before and during the loop turn a guess into a confirmed cause.

## Common mistakes and how to fix them

- **Changing several lines at once and losing track of what fixed it.** One hypothesis, one change, rerun. If the result changes unexpectedly, revert and rethink.
- **Reading only the top of the traceback.** The last line has the error type and message; the line above names the failing file and line. Start there.
- **Assuming the bug is on the line the traceback names.** The named line is where Python stopped. The bad value often came from earlier code - inspect what arrived there.
- **Unlabelled print statements.** print("total", total, "score", score) tells you which value is which; bare prints blur together.
- **Not rerunning after a fix, or assuming a silent run means success.** Rerun and compare the output with the expected result every time - a crash removed is not yet a bug fixed.

## Lesson summary

- A traceback is read bottom-up: error type and message first, then the failing location.
- IndexError means a bad position, KeyError a missing key, TypeError a wrong kind of value, ValueError an impossible value.
- Reproduce, inspect the actual values, hypothesise, change one thing, rerun.
- Off-by-one indexes, missing keys, text-versus-number types, reset accumulators and missing return cover most collection bugs.
- Guard edge cases such as an empty list with an early return instead of letting the division crash.
- Wrong output without a crash is still a bug - compare against the expected result, not just the absence of errors.
$edunexa_m3_l07$, 7)
) AS v(id, title, content, sort_order)
WHERE m.sort_order = 3
ON CONFLICT (module_id, sort_order) DO UPDATE
SET title = EXCLUDED.title,
    content = EXCLUDED.content;

DO $verify$
BEGIN
  IF (SELECT count(*) FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id WHERE c.slug = 'python-programming-basic' AND m.sort_order = 2) <> 5 THEN
    RAISE EXCEPTION 'Expected exactly 5 Module 2 lessons after upsert';
  END IF;

  IF (SELECT count(*) FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id WHERE c.slug = 'python-programming-basic' AND m.sort_order = 3) <> 8 THEN
    RAISE EXCEPTION 'Expected exactly 8 Module 3 lessons after upsert';
  END IF;

  IF EXISTS (SELECT 1 FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id WHERE c.slug = 'python-programming-basic' AND m.sort_order IN (2, 3) AND length(l.content) < 1500) THEN
    RAISE EXCEPTION 'A Module 2/3 lesson is missing its full teaching content';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id WHERE c.slug = 'python-programming-basic' AND m.sort_order = 2 AND l.sort_order = 5 AND l.content LIKE '%# Module 2 Project -- Study Session Tracker%') THEN
    RAISE EXCEPTION 'Module 2 lesson 5 is missing its project marker';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id WHERE c.slug = 'python-programming-basic' AND m.sort_order = 3 AND l.sort_order = 8 AND l.content LIKE '%# Final Project -- Study Progress Tracker%') THEN
    RAISE EXCEPTION 'Module 3 lesson 8 is missing its project marker';
  END IF;

  IF (SELECT l.id FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id WHERE c.slug = 'python-programming-basic' AND m.sort_order = 3 AND l.sort_order = 8) IN ('a3d10000-0000-4000-8000-000000000005'::uuid, 'a3d10000-0000-4000-8000-000000000006'::uuid, 'a3d10000-0000-4000-8000-000000000007'::uuid) THEN
    RAISE EXCEPTION 'Module 3 lesson 8 kept a new-lesson id; the original assessment row was not preserved';
  END IF;

  IF (SELECT l.title FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id AND c.slug = 'python-programming-basic' WHERE m.sort_order = 2 AND l.sort_order = 1) IS DISTINCT FROM 'Conditions and Truth Values' THEN
    RAISE EXCEPTION 'Module 2 lesson 1 title mismatch after upsert';
  END IF;
  IF (SELECT l.title FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id AND c.slug = 'python-programming-basic' WHERE m.sort_order = 2 AND l.sort_order = 2) IS DISTINCT FROM 'Decisions with if, elif and else' THEN
    RAISE EXCEPTION 'Module 2 lesson 2 title mismatch after upsert';
  END IF;
  IF (SELECT l.title FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id AND c.slug = 'python-programming-basic' WHERE m.sort_order = 2 AND l.sort_order = 3) IS DISTINCT FROM 'Loops and Repeated Work' THEN
    RAISE EXCEPTION 'Module 2 lesson 3 title mismatch after upsert';
  END IF;
  IF (SELECT l.title FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id AND c.slug = 'python-programming-basic' WHERE m.sort_order = 2 AND l.sort_order = 4) IS DISTINCT FROM 'While Loops, break and continue' THEN
    RAISE EXCEPTION 'Module 2 lesson 4 title mismatch after upsert';
  END IF;
  IF (SELECT l.title FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id AND c.slug = 'python-programming-basic' WHERE m.sort_order = 2 AND l.sort_order = 5) IS DISTINCT FROM 'Module 2 Assessment and Project' THEN
    RAISE EXCEPTION 'Module 2 lesson 5 title mismatch after upsert';
  END IF;
  IF (SELECT l.title FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id AND c.slug = 'python-programming-basic' WHERE m.sort_order = 3 AND l.sort_order = 1) IS DISTINCT FROM 'Functions and Return Values' THEN
    RAISE EXCEPTION 'Module 3 lesson 1 title mismatch after upsert';
  END IF;
  IF (SELECT l.title FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id AND c.slug = 'python-programming-basic' WHERE m.sort_order = 3 AND l.sort_order = 2) IS DISTINCT FROM 'Parameters, Defaults and Scope' THEN
    RAISE EXCEPTION 'Module 3 lesson 2 title mismatch after upsert';
  END IF;
  IF (SELECT l.title FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id AND c.slug = 'python-programming-basic' WHERE m.sort_order = 3 AND l.sort_order = 3) IS DISTINCT FROM 'Lists and Dictionaries' THEN
    RAISE EXCEPTION 'Module 3 lesson 3 title mismatch after upsert';
  END IF;
  IF (SELECT l.title FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id AND c.slug = 'python-programming-basic' WHERE m.sort_order = 3 AND l.sort_order = 4) IS DISTINCT FROM 'Iterating Collections and Accumulating Results' THEN
    RAISE EXCEPTION 'Module 3 lesson 4 title mismatch after upsert';
  END IF;
  IF (SELECT l.title FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id AND c.slug = 'python-programming-basic' WHERE m.sort_order = 3 AND l.sort_order = 5) IS DISTINCT FROM 'Strings and Text Processing' THEN
    RAISE EXCEPTION 'Module 3 lesson 5 title mismatch after upsert';
  END IF;
  IF (SELECT l.title FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id AND c.slug = 'python-programming-basic' WHERE m.sort_order = 3 AND l.sort_order = 6) IS DISTINCT FROM 'Nested Data and Safe Lookups' THEN
    RAISE EXCEPTION 'Module 3 lesson 6 title mismatch after upsert';
  END IF;
  IF (SELECT l.title FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id AND c.slug = 'python-programming-basic' WHERE m.sort_order = 3 AND l.sort_order = 7) IS DISTINCT FROM 'Debugging Functions and Collections' THEN
    RAISE EXCEPTION 'Module 3 lesson 7 title mismatch after upsert';
  END IF;
  IF (SELECT l.title FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id AND c.slug = 'python-programming-basic' WHERE m.sort_order = 3 AND l.sort_order = 8) IS DISTINCT FROM 'Assessment and Study Progress Tracker' THEN
    RAISE EXCEPTION 'Module 3 lesson 8 title mismatch after upsert';
  END IF;
END;
$verify$;

COMMIT;
