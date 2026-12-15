import { choice, code, debug, read, summary, text } from "./helpers.mjs";

export const lesson = {
  moduleSortOrder: 3,
  sortOrder: 2,
  title: "Parameters, Defaults and Scope",
  minutes: 32,
  objectives: [
    "Match positional arguments to parameters and explain why their order matters.",
    "Give parameters default values and predict calls that rely on those defaults.",
    "Pass arguments by keyword so the order at the call site does not matter.",
    "Explain scope: names created inside a function are local and do not overwrite the caller's variables.",
    "Read values from the outer program inside a function without depending on accidental mutation."
  ],
  prerequisites: [
    "Module 3 Lesson 1: def definitions, parameters, arguments and return values.",
    "Module 2 Lesson 2: if/elif/else branches inside an indented function body.",
    "Module 1 Lesson 4: print() with several values and sep."
  ],
  steps: [
    read("hook", "Sensible defaults make calls shorter", `
A printer dialog opens with sensible settings already chosen: colour on, one copy, A4 paper. You change only the settings you care about. Function parameters with **default values** work the same way: the definition supplies a value that is used whenever the caller does not provide one.

Defaults keep common calls short - \`welcome("Asha")\` instead of repeating the course every time - while still allowing unusual calls to override them. This lesson covers parameters and arguments precisely, default parameters, keyword arguments, and scope: which names belong to the function, which belong to the caller, and why changing a parameter inside a function never surprises the caller by rewriting its variables.
`),
    read("parameters-arguments", "Parameters are names; arguments are values", `
It is worth separating two words that beginners often mix:

- A **parameter** is a name in the function definition. It is a local variable that receives a value when the function is called.
- An **argument** is the actual value supplied at the call site.

\`\`\`python
def describe(price, quantity):
    total = price * quantity
    return f"{quantity} items cost {total}"

print(describe(250, 3))
print(describe(quantity=2, price=100))
\`\`\`

Expected output:

\`\`\`output
3 items cost 750
2 items cost 200
\`\`\`

\`describe\` has two parameters, \`price\` and \`quantity\`. The call \`describe(250, 3)\` supplies two **positional arguments**: 250 is matched to the first parameter and 3 to the second, purely by position. Swap them - \`describe(3, 250)\` - and the function still runs, but the sentence becomes nonsense: 250 items at 3 each. Order matters for positional arguments.

The second call uses **keyword arguments**: each value is labelled with the parameter name, so \`quantity=2, price=100\` works even though the order is reversed. Keyword arguments make calls self-documenting, and they are the only way to skip a parameter that has a default.
`),
    read("defaults-kwargs", "Default values and keyword arguments", `
A default is written in the definition with \`=\`, after any parameters without defaults:

\`\`\`python
def welcome(name, course="Python"):
    return f"Welcome {name} to {course}"

print(welcome("Asha"))
print(welcome("Asha", "Java"))
print(welcome(course="Java", name="Asha"))
\`\`\`

Expected output:

\`\`\`output
Welcome Asha to Python
Welcome Asha to Java
Welcome Asha to Java
\`\`\`

Three call styles appear here. \`welcome("Asha")\` omits \`course\`, so the default \`"Python"\` is used. \`welcome("Asha", "Java")\` supplies both values positionally, overriding the default. \`welcome(course="Java", name="Asha")\` uses keyword arguments, so their order no longer matters. Keyword arguments are also the clearest way to override just one setting in a long parameter list, such as \`welcome("Asha", course="Java")\` - name first by position, course by keyword.

Two rules keep defaults predictable. First, parameters with defaults must come after parameters without them: \`def welcome(name="student", course)\` is a syntax error. Second, a default is evaluated once when the function is defined, not on every call, so keep defaults simple values such as numbers, strings and \`None\`.
`),
    read("scope", "Scope: local names stay inside the function", `
Names created inside a function body - its parameters and any assignments there - are **local** to that call. They disappear when the function returns, and assigning to a local name never rewrites a same-named variable in the caller:

\`\`\`python
def reset(marks):
    marks = 0
    return marks

score = 82
print(reset(score))
print(score)
\`\`\`

Expected output:

\`\`\`output
0
82
\`\`\`

The call passes the value 82 into the parameter \`marks\`. Setting that parameter to 0 changes only the local copy, which is returned and printed first. The caller's \`score\` still holds 82, printed second.

Reading a name from the outer program is allowed - the function looks it up when the local scope has no such name:

\`\`\`python
rate = 0.18

def with_tax(amount):
    return amount + amount * rate

print(with_tax(100))
\`\`\`

Expected output:

\`\`\`output
118.0
\`\`\`

That works, but a function that quietly depends on an outer variable is harder to reuse and test. Prefer making the dependency a parameter, with a default if it is usually the same: \`def with_tax(amount, rate=0.18)\`. The caller can now see, override or test the rate. Reading outer values is allowed; assigning to an outer variable from inside a function is a more advanced topic and is deliberately not needed here.
`),
    choice("check-default", "Knowledge check: which value is used?", {
      prompt: "Given def welcome(name, course=\"Python\"): ..., what does welcome(\"Mia\") use for course?",
      options: [
        { value: "python", label: "\"Python\", the default from the definition", feedback: "Correct. The caller supplied only name, so course falls back to its default value \"Python\"." },
        { value: "none", label: "None", feedback: "None would appear only with no default and no argument - which is an error here, not a silent None. The default supplies \"Python\"." },
        { value: "mia", label: "\"Mia\" for both parameters", feedback: "Each parameter is independent: name receives \"Mia\" positionally, while course has its own default. They do not share a value." },
        { value: "error", label: "An error, because too few arguments were given", feedback: "Defaults exist precisely to allow shorter calls. Supplying only name is valid because course has a default." }
      ],
      correct: "python",
      explanation: "When an argument is omitted, the parameter keeps its default. welcome(\"Mia\") therefore uses course = \"Python\"."
    }),
    choice("predict-scope", "Predict: scope protects the caller", {
      prompt: "What does this program print?\n\nscore = 82\n\ndef reset(marks):\n    marks = 0\n    return marks\n\nprint(reset(score))\nprint(score)",
      options: [
        { value: "082", label: "0 then 82", feedback: "Correct. The function returns its local marks value 0, while the caller's score variable is untouched at 82." },
        { value: "00", label: "0 then 0", feedback: "Assigning to the parameter changes only the local copy inside the call. The caller's score variable keeps its value 82." },
        { value: "8282", label: "82 then 82", feedback: "The function sets its local marks to 0 and returns that, so the first printed line is 0, not 82." },
        { value: "error", label: "A NameError", feedback: "No undefined name is used: score exists in the caller and marks exists as the parameter. Both prints succeed." }
      ],
      correct: "082",
      explanation: "Parameters are local copies. reset returns 0 from its local marks, and the caller's score remains 82."
    }),
    text("m3-explain-default", "Explain: why the default, and when a keyword?", {
      prompt: "For def welcome(name, course=\"Python\"), explain in two or three sentences why welcome(\"Mia\") still uses Python for the course, and describe one situation where you would call it with a keyword argument instead.",
      placeholder: "welcome(\"Mia\") uses ... because ... I would use a keyword argument when ...",
      minLength: 70,
      validateAnswer(value) {
        const mentionsDefault = /\bdefault/.test(value);
        const mentionsKeyword = /\bkeyword|\bnamed\b/.test(value);
        const mentionsOmitted = /\bomit|\bnot (?:supplied|provided|given)|\bmissing|\bonly (?:one|name)|\bsingle/.test(value);
        if (!mentionsDefault || !mentionsKeyword || !mentionsOmitted) {
          return { passed: false, feedback: "Cover three ideas: the course argument is omitted, so the default applies; a keyword argument labels a value by name; and name one situation where that labelling helps." };
        }
        return true;
      },
      explanation: "Only name is supplied, so course keeps its default value. A keyword argument such as welcome(\"Mia\", course=\"Java\") is useful when you want to override one setting in a longer parameter list without counting positions.",
      wrongFeedback: "Say explicitly that the argument is omitted and the default fills in, mention keyword arguments, and give a situation where naming the parameter helps.",
      hints: [
        "What does the call welcome(\"Mia\") actually supply? Only one value.",
        "Which parameter has no supplied value, and what fills the gap?",
        "A keyword argument is written like course=\"Java\" at the call site. When would that be clearer than a positional value?"
      ],
      solution: {
        answer: "welcome(\"Mia\") supplies only the name, so the course argument is omitted and its default value Python is used. I would use a keyword argument such as welcome(\"Mia\", course=\"Java\") when overriding one setting in a long parameter list, because the label makes the call readable without counting positions.",
        explanation: "Omitted arguments fall back to defaults; keyword arguments label values so order and position stop mattering."
      }
    }),
    code("guided-default", "Guided coding: a default course", {
      prompt: "Define welcome(name, course=\"Python\") so it returns Welcome NAME to COURSE using an f-string. Then print welcome(\"Asha\") and rely on the default course.",
      instructions: [
        "Give course the default value \"Python\" in the definition heading.",
        "Return one f-string built from both parameters.",
        "Call welcome(\"Asha\") with a single argument inside print()."
      ],
      starterCode: "# Define welcome with a default course, then call it once\n",
      expectedOutput: "Welcome Asha to Python",
      expectedBehaviour: "The console shows Welcome Asha to Python.",
      check: {
        exactOutput: "Welcome Asha to Python",
        sourceRequires: [
          { pattern: /\bcourse\s*=\s*"Python"/, message: "Give course the default value \"Python\" in the definition." },
          { pattern: /\breturn\b/, message: "Return the greeting text to the caller." }
        ],
        failure: "The console should show Welcome Asha to Python. Check the default in the heading and the single-argument call."
      },
      explanation: "The call supplies only name, so course keeps its default \"Python\" and the returned f-string contains both values.",
      hints: [
        "Defaults come after parameters without them: def welcome(name, course=\"Python\"):.",
        "Build the text with an f-string: f\"Welcome {name} to {course}\".",
        "Print welcome(\"Asha\") - one argument is enough."
      ],
      solution: {
        code: "def welcome(name, course=\"Python\"):\n    return f\"Welcome {name} to {course}\"\n\nprint(welcome(\"Asha\"))",
        explanation: "name receives \"Asha\" from the call and course keeps its default, so the returned greeting names Python as the course."
      }
    }),
    debug("debug-comma", "Debug: the heading does not parse", {
      prompt: "The program should print Hello Mia in Python, but Python reports a syntax error in the function heading. Repair the definition and keep the default course.",
      instructions: [
        "Look at the parameter list in the def heading character by character.",
        "Each parameter must be separated from the next one.",
        "Keep course=\"Python\" as the default and rerun the program."
      ],
      starterCode: "def greet(name course=\"Python\"):\n    return \"Hello \" + name + \" in \" + course\n\nprint(greet(\"Mia\"))\n",
      expectedOutput: "Hello Mia in Python",
      expectedBehaviour: "The console shows Hello Mia in Python.",
      check: {
        exactOutput: "Hello Mia in Python",
        sourceRequires: [
          { pattern: /\bdef\s+greet\s*\(\s*name\s*,\s*course\s*=\s*"Python"\s*\)/, message: "Separate the parameters with a comma and keep the default course=\"Python\"." }
        ],
        failure: "The console should show Hello Mia in Python. Check the punctuation inside the parameter list."
      },
      explanation: "The two parameters were written as if they were one name phrase. A comma separates name from course, after which the default works as intended.",
      hints: [
        "Parameters in a list are separated by commas, like items in print().",
        "Python read name course=... as one broken phrase and reported a syntax error.",
        "Write def greet(name, course=\"Python\"): and leave the body unchanged."
      ],
      solution: {
        code: "def greet(name, course=\"Python\"):\n    return \"Hello \" + name + \" in \" + course\n\nprint(greet(\"Mia\"))",
        explanation: "With the comma restored, name receives \"Mia\" and course keeps its default, producing the expected greeting."
      }
    }),
    code("independent-default", "Independent practice: repeat a word", {
      prompt: "Define repeat_word(word, times=2) so it returns word repeated times times, using the * operator. Print repeat_word(\"go\") and rely on the default.",
      instructions: [
        "Give times the default value 2 in the definition.",
        "Return word * times from the body.",
        "Call repeat_word(\"go\") with one argument inside print()."
      ],
      starterCode: "# Define repeat_word with a default of 2, then call it once\n",
      expectedOutput: "gogo",
      expectedBehaviour: "The console shows gogo.",
      check: {
        exactOutput: "gogo",
        sourceRequires: [
          { pattern: /\btimes\s*=\s*2/, message: "Give times the default value 2 in the definition heading." },
          { pattern: /\breturn\s+word\s*\*\s*times/, message: "Return word * times so the word repeats the requested number of times." }
        ],
        failure: "The console should show gogo. Check the default value and the repetition expression in the return."
      },
      explanation: "\"go\" * 2 repeats the string twice, giving gogo. The default supplies times = 2 for the single-argument call.",
      hints: [
        "The heading is def repeat_word(word, times=2):.",
        "In Python, \"go\" * 2 gives \"gogo\" - repetition, not multiplication of letters.",
        "Return word * times and print repeat_word(\"go\")."
      ],
      solution: {
        code: "def repeat_word(word, times=2):\n    return word * times\n\nprint(repeat_word(\"go\"))",
        explanation: "The default times value is 2, so the function returns \"go\" repeated twice: gogo."
      }
    }),
    code("clamp", "Independent practice: defaults and keyword arguments", {
      prompt: "Define clamp(value, low=0, high=100) that returns low when value is below low, high when it is above high, and value otherwise. Print clamp(120), clamp(-5) and clamp(50, 10, 60).",
      instructions: [
        "Give low the default 0 and high the default 100, in that order.",
        "Test value < low first and return low; then test value > high and return high.",
        "Return value when neither test matches. Print the three calls, one per line."
      ],
      starterCode: "# Define clamp with defaults, then print the three calls\n",
      expectedOutput: "100\n0\n50",
      expectedBehaviour: "The console shows 100, then 0, then 50.",
      check: {
        exactOutput: "100\n0\n50",
        sourceRequires: [
          { pattern: /\blow\s*=\s*0/, message: "Give low the default value 0." },
          { pattern: /\bhigh\s*=\s*100/, message: "Give high the default value 100." },
          { pattern: /\bif\b[\s\S]*\breturn\s+low\b/, message: "Return low when the value is below the lower bound." },
          { pattern: /\breturn\s+high\b/, message: "Return high when the value is above the upper bound." }
        ],
        failure: "The console should show 100, 0 and 50. Check the two defaults, the two boundary tests and the three print calls."
      },
      explanation: "120 is above the default high, so it becomes 100. -5 is below the default low, so it becomes 0. 50 sits inside the explicit bounds 10 and 60, so it is returned unchanged.",
      hints: [
        "The heading is def clamp(value, low=0, high=100):.",
        "Handle the lower bound first, then the upper bound, then return the untouched value.",
        "The third call supplies all three values positionally, overriding both defaults."
      ],
      solution: {
        code: "def clamp(value, low=0, high=100):\n    if value < low:\n        return low\n    if value > high:\n        return high\n    return value\n\nprint(clamp(120))\nprint(clamp(-5))\nprint(clamp(50, 10, 60))",
        explanation: "The defaults make the first two calls short, and the third call overrides both bounds positionally. Each branch returns as soon as it applies."
      }
    }),
    summary("recap", "Common mistakes and lesson summary", "Review the mistakes below before the final check. Missing commas in parameter lists and expecting local changes to leak into the caller are the two classic errors here."),
    choice("review", "Lesson review", {
      prompt: "A function assigns 0 to its parameter marks. The caller passed its score variable (82) as the argument. What is score afterwards?",
      options: [
        { value: "still82", label: "Still 82, because parameters are local copies", feedback: "Correct. The parameter is a local name bound to the argument's value; reassigning it cannot rewrite the caller's variable." },
        { value: "now0", label: "0, because the function changed the shared variable", feedback: "Arguments pass values, not aliases to caller variables for these simple types. The caller's score keeps 82." },
        { value: "deleted", label: "Deleted, because the local scope ended", feedback: "Only the function's local names disappear when it returns. The caller's score belongs to the outer scope and remains." },
        { value: "error", label: "Python reports an error when the function returns", feedback: "Returning normally is expected behaviour. The local parameter is discarded quietly and the caller continues with score = 82." }
      ],
      correct: "still82",
      explanation: "Scope protects the caller: parameter assignments are local to the call, so score remains 82 after the function returns."
    })
  ],
  commonMistakes: [
    { mistake: "Forgetting the comma between parameters in the def heading.", fix: "Parameter lists are comma-separated, like the values in a print() call. A missing comma is a syntax error in the heading." },
    { mistake: "Expecting a default to override an explicitly passed argument.", fix: "Defaults apply only when the caller omits the argument. Any supplied value - positional or keyword - wins." },
    { mistake: "Expecting local assignments to change the caller's variables.", fix: "Parameters and local names belong to the call. Return a new value if the caller needs something changed." },
    { mistake: "Putting a non-default parameter after a default one.", fix: "Parameters without defaults must come first; Python requires defaults to trail the parameter list." },
    { mistake: "Using a keyword name that does not match the parameter.", fix: "The label in a keyword argument must be the exact parameter name: repeat_word(word=\"go\") works, repeat_word(text=\"go\") raises TypeError." }
  ],
  summary: [
    "Parameters are local names in the definition; arguments are the values supplied at each call.",
    "Positional arguments are matched left to right, so their order matters.",
    "A default value in the definition is used whenever the caller omits that argument.",
    "Keyword arguments label values by parameter name, so call order does not matter.",
    "Parameters and local names are scoped to the call and discarded on return; assigning to one never rewrites the caller's variable.",
    "Prefer passing outer values as parameters instead of reading them from the surrounding program."
  ]
};
