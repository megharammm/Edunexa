//! Module 3: functions, collections, text, nested data, debugging and the
//! assessment.

use super::model::*;

const FUNCTIONS: LessonSpec = LessonSpec {
    id: "functions-and-return-values",
    title: "Functions and Return Values",
    takeaways: &[
        "def names a reusable block; it runs when called.",
        "return hands a value to the caller.",
        "No return means the caller gets None.",
    ],
    scenes: &[
        SceneSpec {
            id: "a-function-is-a-named-block",
            eyebrow: "SCENE 1 · DEFINE AND CALL",
            title: "A function is a named block",
            body: &[
                "def defines the function: name, parameters in parentheses, an indented body. The body runs only when the function is called.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &[
                    "def greet(name):",
                    "    return 'Hello, ' + name",
                    "",
                    "message = greet('Asha')",
                    "print(message)",
                ],
                output: &["Hello, Asha"],
            }) },
        },
        SceneSpec {
            id: "printing-is-not-returning",
            eyebrow: "SCENE 2 · PRINT VS RETURN",
            title: "Printing is not returning",
            body: &[
                "print() inside a function displays something, but it gives the caller nothing. return sends a value back that the caller can store, print or compute with.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &[
                    "def show(n):",
                    "    print(n)",
                    "def give(n):",
                    "    return n",
                    "",
                    "print(show(3))",
                    "print(give(3))",
                ],
                output: &["3", "None", "3"],
            }) },
        },
        SceneSpec {
            id: "parameters-live-inside-the-call",
            eyebrow: "SCENE 3 · LOCAL NAMES",
            title: "Parameters live inside the call",
            body: &[
                "Parameters are local names: the function sees the argument values, and assigning inside does not overwrite the caller's variables unless the caller stores the returned value.",
            ],
            kind: SceneKind::Explain { visual: None },
        },
        SceneSpec {
            id: "quick-check",
            eyebrow: "SCENE 4 · YOUR TURN",
            title: "Quick check",
            body: &[],
            kind: SceneKind::Quiz(QuizSpec {
                question: "What does a function without a return statement give its caller?",
                options: &[
                    QuizOption { value: "none", label: "None", feedback: "Correct - no return means None." },
                    QuizOption { value: "zero", label: "0", feedback: "None is Python's 'no value', not 0." },
                    QuizOption { value: "text", label: "Everything it printed, as text.", feedback: "Printed text goes to the terminal, not to the caller." },
                    QuizOption { value: "error", label: "An error", feedback: "It is not an error - the call just evaluates to None." },
                ],
                correct: "none",
                explanation: "A function with no return statement returns None to its caller.",
            }),
        },
    ],
};

const PARAMETERS: LessonSpec = LessonSpec {
    id: "parameters-defaults-and-scope",
    title: "Parameters, Defaults and Scope",
    takeaways: &[
        "Positional arguments match parameters left to right.",
        "Defaults fill omitted arguments.",
        "Keyword arguments label values by name.",
    ],
    scenes: &[
        SceneSpec {
            id: "arguments-are-matched-in-order",
            eyebrow: "SCENE 1 · POSITION MATTERS",
            title: "Arguments are matched in order",
            body: &[
                "The first argument fills the first parameter. Swap the arguments and the same function produces a different result.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &[
                    "def power(base, exponent):",
                    "    return base ** exponent",
                    "print(power(2, 3))",
                    "print(power(3, 2))",
                ],
                output: &["8", "9"],
            }) },
        },
        SceneSpec {
            id: "omit-an-argument-get-the-default",
            eyebrow: "SCENE 2 · DEFAULTS",
            title: "Omit an argument, get the default",
            body: &[
                "A default value in the definition is used whenever the caller leaves that argument out. Keyword arguments label values by name so order stops mattering.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &[
                    "def greet(name, greeting='Hello'):",
                    "    return greeting + ', ' + name",
                    "print(greet('Asha'))",
                    "print(greet('Asha', greeting='Hi'))",
                ],
                output: &["Hello, Asha", "Hi, Asha"],
            }) },
        },
        SceneSpec {
            id: "local-names-stay-local",
            eyebrow: "SCENE 3 · SCOPE",
            title: "Local names stay local",
            body: &[
                "Names created inside a function belong to that call. The caller's variables are untouched unless you assign the returned value back to them.",
            ],
            kind: SceneKind::Explain { visual: None },
        },
        SceneSpec {
            id: "quick-check",
            eyebrow: "SCENE 4 · YOUR TURN",
            title: "Quick check",
            body: &[],
            kind: SceneKind::Quiz(QuizSpec {
                question: "greet('Asha') is called with only one argument. Which greeting is used?",
                options: &[
                    QuizOption { value: "default", label: "The default: Hello", feedback: "Correct - the omitted argument falls back to its default." },
                    QuizOption { value: "empty", label: "An empty string", feedback: "The default value is used, not an empty value." },
                    QuizOption { value: "error", label: "It raises an error", feedback: "Defaults exist precisely so the argument can be omitted." },
                    QuizOption { value: "name", label: "It reuses the name argument as greeting", feedback: "Each parameter keeps its own value." },
                ],
                correct: "default",
                explanation: "greeting has the default 'Hello', so only name must be supplied.",
            }),
        },
    ],
};

const LISTS_DICTS: LessonSpec = LessonSpec {
    id: "lists-and-dictionaries",
    title: "Lists and Dictionaries",
    takeaways: &[
        "Lists keep order; indexes start at 0.",
        "Dictionaries look values up by key.",
        "Choose a list for position, a dict for lookup.",
    ],
    scenes: &[
        SceneSpec {
            id: "one-name-many-ordered-values",
            eyebrow: "SCENE 1 · LISTS",
            title: "One name, many ordered values",
            body: &[
                "A list stores values in order. Index from 0, use -1 for the last item, and count with len().",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &[
                    "fruits = ['apple', 'mango', 'kiwi']",
                    "print(fruits[0])",
                    "print(fruits[-1])",
                    "print(len(fruits))",
                ],
                output: &["apple", "kiwi", "3"],
            }) },
        },
        SceneSpec {
            id: "change-them-in-place",
            eyebrow: "SCENE 2 · LISTS ARE MUTABLE",
            title: "Change them in place",
            body: &[
                "Item assignment replaces a value, append() adds at the end, remove() deletes a matching value, and len() always reflects the current contents.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &[
                    "fruits = ['apple', 'mango', 'kiwi']",
                    "fruits.append('pear')",
                    "fruits[1] = 'banana'",
                    "print(fruits)",
                ],
                output: &["['apple', 'banana', 'kiwi', 'pear']"],
            }) },
        },
        SceneSpec {
            id: "look-values-up-by-key",
            eyebrow: "SCENE 3 · DICTIONARIES",
            title: "Look values up by key",
            body: &[
                "A dictionary maps unique keys to values: learner['score']. Assignment adds a new key or updates an existing one, and 'key' in learner tests membership.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &[
                    "learner = {'name': 'Asha', 'score': 82}",
                    "learner['score'] = 90",
                    "learner['course'] = 'Python'",
                    "print(learner['score'], 'course' in learner)",
                ],
                output: &["90 True"],
            }) },
        },
        SceneSpec {
            id: "quick-check",
            eyebrow: "SCENE 4 · YOUR TURN",
            title: "Quick check",
            body: &[],
            kind: SceneKind::Quiz(QuizSpec {
                question: "You need to look up a student's email by roll number. Which structure fits best?",
                options: &[
                    QuizOption { value: "dict", label: "A dictionary keyed by roll number.", feedback: "Correct - unique keys map to values." },
                    QuizOption { value: "list", label: "A list of emails.", feedback: "A list needs a position, not a roll number." },
                    QuizOption { value: "str", label: "One long string.", feedback: "A string has no key-to-value mapping." },
                    QuizOption { value: "int", label: "An integer.", feedback: "A single number cannot store many records." },
                ],
                correct: "dict",
                explanation: "Dictionaries are built for lookup by a unique key; lists are built for order and position.",
            }),
        },
    ],
};

const ITERATING: LessonSpec = LessonSpec {
    id: "iterating-collections-and-accumulating-results",
    title: "Iterating Collections and Accumulating Results",
    takeaways: &[
        "Fold a list into a total with an accumulator.",
        "items() gives key and value together.",
        "counts.get(k, 0) + 1 counts without KeyError.",
    ],
    scenes: &[
        SceneSpec {
            id: "loop-once-fold-many-values-into-one",
            eyebrow: "SCENE 1 · ACCUMULATE",
            title: "Loop once, fold many values into one",
            body: &[
                "Visit every item with for and update an accumulator. Compute derived values like the average after the loop finishes.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &[
                    "scores = [70, 82, 65]",
                    "total = 0",
                    "for score in scores:",
                    "    total += score",
                    "print(total / len(scores))",
                ],
                output: &["72.33333333333333"],
            }) },
        },
        SceneSpec {
            id: "keys-values-or-pairs",
            eyebrow: "SCENE 2 · ITEMS",
            title: "Keys, values or pairs",
            body: &[
                "Iterating a dictionary visits keys. items() yields (key, value) pairs you can unpack in the loop header.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &[
                    "learner = {'name': 'Asha', 'score': 82}",
                    "for key, value in learner.items():",
                    "    print(key, value)",
                ],
                output: &["name Asha", "score 82"],
            }) },
        },
        SceneSpec {
            id: "the-counting-pattern",
            eyebrow: "SCENE 3 · COUNT",
            title: "The counting pattern",
            body: &[
                "counts[word] = counts.get(word, 0) + 1 is the standard occurrence counter: get returns 0 the first time, so there is no KeyError.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &[
                    "counts = {}",
                    "for word in ['tea', 'tea', 'coffee']:",
                    "    counts[word] = counts.get(word, 0) + 1",
                    "print(counts)",
                ],
                output: &["{'tea': 2, 'coffee': 1}"],
            }) },
        },
        SceneSpec {
            id: "quick-check",
            eyebrow: "SCENE 4 · YOUR TURN",
            title: "Quick check",
            body: &[],
            kind: SceneKind::Quiz(QuizSpec {
                question: "What problem does counts.get(k, 0) + 1 avoid?",
                options: &[
                    QuizOption { value: "keyerror", label: "A KeyError the first time a key is seen.", feedback: "Correct - get returns the default instead of crashing." },
                    QuizOption { value: "slow", label: "Slow loops.", feedback: "It is about correctness, not speed." },
                    QuizOption { value: "mutation", label: "Mutating the list while looping.", feedback: "No list mutation is involved here." },
                    QuizOption { value: "none", label: "Nothing - it is just shorter.", feedback: "counts[k] += 1 would crash on a missing key; get avoids that." },
                ],
                correct: "keyerror",
                explanation: "counts[k] raises KeyError when k is missing; get(k, 0) returns 0 instead, then + 1 counts the first visit.",
            }),
        },
    ],
};

const STRINGS: LessonSpec = LessonSpec {
    id: "strings-and-text-processing",
    title: "Strings and Text Processing",
    takeaways: &[
        "Strings are ordered characters: index from 0.",
        "Slices exclude their stop position.",
        "Methods return new strings - strings are immutable.",
    ],
    scenes: &[
        SceneSpec {
            id: "text-is-a-sequence",
            eyebrow: "SCENE 1 · INDEX AND SLICE",
            title: "Text is a sequence",
            body: &[
                "len() counts characters, indexing reads one, and slicing copies a range: text[1:4] includes 1 and excludes 4.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &["text = 'Python'", "print(text[0])", "print(text[1:4])", "print(len(text))"],
                output: &["P", "yth", "6"],
            }) },
        },
        SceneSpec {
            id: "strip-split-and-join",
            eyebrow: "SCENE 2 · CLEAN TEXT",
            title: "strip, split and join",
            body: &[
                "strip() removes surrounding whitespace, split() turns text into a list, and join() turns a list back into one string.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &[
                    "raw = '  Asha, Python, SQL  '",
                    "print(raw.strip())",
                    "print(raw.strip().split(', '))",
                ],
                output: &["Asha, Python, SQL", "['Asha', 'Python', 'SQL']"],
            }) },
        },
        SceneSpec {
            id: "methods-return-new-strings",
            eyebrow: "SCENE 3 · IMMUTABLE",
            title: "Methods return new strings",
            body: &[
                "upper(), lower() and replace() never change the original - they return a new string. Rebind the variable to keep the result.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &[
                    "words = ['tea', 'is', 'ready']",
                    "sentence = ' '.join(words)",
                    "print(f'Message: {sentence.upper()}')",
                ],
                output: &["Message: TEA IS READY"],
            }) },
        },
        SceneSpec {
            id: "quick-check",
            eyebrow: "SCENE 4 · YOUR TURN",
            title: "Quick check",
            body: &[],
            kind: SceneKind::Quiz(QuizSpec {
                question: "What does 'hello'.upper() do?",
                options: &[
                    QuizOption { value: "new", label: "Returns 'HELLO' as a new string.", feedback: "Correct - the original is unchanged." },
                    QuizOption { value: "mutate", label: "Changes the original string in place.", feedback: "Strings are immutable - nothing can change them in place." },
                    QuizOption { value: "print", label: "Prints HELLO to the terminal.", feedback: "It returns a value; printing is a separate call." },
                    QuizOption { value: "error", label: "Raises an error.", feedback: "upper() is a valid string method." },
                ],
                correct: "new",
                explanation: "String methods return new strings because strings are immutable.",
            }),
        },
    ],
};

const NESTED: LessonSpec = LessonSpec {
    id: "nested-data-and-safe-lookups",
    title: "Nested Data and Safe Lookups",
    takeaways: &[
        "Read nested data outside in, one level at a time.",
        "IndexError = bad position; KeyError = missing key.",
        "get() and in make lookups safe.",
    ],
    scenes: &[
        SceneSpec {
            id: "one-level-at-a-time",
            eyebrow: "SCENE 1 · OUTSIDE IN",
            title: "One level at a time",
            body: &[
                "students[0] is one record; ['name'] reads a key inside it. Chain carefully and each step returns something simpler.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &[
                    "students = [",
                    "    {'name': 'Asha', 'scores': [70, 82]},",
                    "    {'name': 'Rahul', 'scores': [65, 90]},",
                    "]",
                    "print(students[0]['name'])",
                    "print(students[1]['scores'][1])",
                ],
                output: &["Asha", "90"],
            }) },
        },
        SceneSpec {
            id: "do-not-assume-a-key-exists",
            eyebrow: "SCENE 2 · SAFE LOOKUPS",
            title: "Do not assume a key exists",
            body: &[
                "profile['email'] crashes when the key is missing. profile.get('email', 'not set') returns a default, and 'email' in profile checks first.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &[
                    "profile = {'name': 'Asha'}",
                    "print(profile.get('email', 'not set'))",
                    "print('name' in profile)",
                ],
                output: &["not set", "True"],
            }) },
        },
        SceneSpec {
            id: "position-or-key",
            eyebrow: "SCENE 3 · TWO ERRORS",
            title: "Position or key?",
            body: &[
                "IndexError means a bad position in a list or string. KeyError means a missing key in a dictionary. The traceback tells you which level broke.",
            ],
            kind: SceneKind::Explain { visual: None },
        },
        SceneSpec {
            id: "quick-check",
            eyebrow: "SCENE 4 · YOUR TURN",
            title: "Quick check",
            body: &[],
            kind: SceneKind::Quiz(QuizSpec {
                question: "For the students list above, what is students[0]['scores'][1]?",
                options: &[
                    QuizOption { value: "82", label: "82", feedback: "Correct - first student, second score." },
                    QuizOption { value: "70", label: "70", feedback: "That is index 0 of the scores." },
                    QuizOption { value: "90", label: "90", feedback: "90 belongs to the second student." },
                    QuizOption { value: "asha", label: "Asha", feedback: "That is the name key, not the scores." },
                ],
                correct: "82",
                explanation: "students[0] is Asha's record; ['scores'] is [70, 82]; [1] is the second score, 82.",
            }),
        },
    ],
};

const DEBUGGING: LessonSpec = LessonSpec {
    id: "debugging-functions-and-collections",
    title: "Debugging Functions and Collections",
    takeaways: &[
        "Read tracebacks from the bottom up.",
        "Know the four common error types.",
        "Change one thing, then rerun.",
    ],
    scenes: &[
        SceneSpec {
            id: "the-last-line-speaks-first",
            eyebrow: "SCENE 1 · TRACEBACK",
            title: "The last line speaks first",
            body: &[
                "A traceback reads bottom-up: the error type and message first, then the location that failed, then the calls that led there.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &[
                    "def average(values):",
                    "    return sum(values) / len(values)",
                    "",
                    "print(average([70, 82]))",
                    "print(average([]))",
                ],
                output: &["76.0", "ZeroDivisionError: division by zero"],
            }) },
        },
        SceneSpec {
            id: "four-errors-say-four-things",
            eyebrow: "SCENE 2 · ERROR TYPES",
            title: "Four errors say four things",
            body: &[
                "IndexError: bad position. KeyError: missing key. TypeError: wrong kind of value (text where a number is needed). ValueError: right type, impossible value.",
            ],
            kind: SceneKind::Explain { visual: None },
        },
        SceneSpec {
            id: "reproduce-inspect-change-one-thing",
            eyebrow: "SCENE 3 · METHOD",
            title: "Reproduce, inspect, change one thing",
            body: &[
                "Make the bug happen reliably, print the actual values, form one hypothesis, change one thing and rerun. Guard empty collections instead of dividing blindly.",
            ],
            kind: SceneKind::Explain { visual: None },
        },
        SceneSpec {
            id: "quick-check",
            eyebrow: "SCENE 4 · YOUR TURN",
            title: "Quick check",
            body: &[],
            kind: SceneKind::Quiz(QuizSpec {
                question: "average([]) crashed with ZeroDivisionError. Which fix is properly guarded?",
                options: &[
                    QuizOption { value: "guard", label: "Return 0 when the list is empty, otherwise divide.", feedback: "Correct - it handles the empty case explicitly." },
                    QuizOption { value: "ignore", label: "Wrap it and ignore the error.", feedback: "Ignoring hides the bug instead of handling it." },
                    QuizOption { value: "never", label: "Always pass at least one value.", feedback: "That pushes the risk onto every caller." },
                    QuizOption { value: "remove", label: "Delete the function.", feedback: "The function is useful - it needs a guard." },
                ],
                correct: "guard",
                explanation: "Check for empty input before dividing - len(values) == 0 is the actual cause.",
            }),
        },
    ],
};

const ASSESSMENT: LessonSpec = LessonSpec {
    id: "module-3-assessment",
    title: "Module 3 Assessment",
    takeaways: &[
        "Functions compute, callers display.",
        "Collections have roles: list = order, dict = lookup.",
        "A return inside a loop ends the function.",
    ],
    scenes: &[
        SceneSpec {
            id: "module-3-readiness",
            eyebrow: "ASSESSMENT",
            title: "Module 3 readiness",
            body: &["Functions, lists and dictionaries combine here. Predict each result before answering."],
            kind: SceneKind::Explain { visual: None },
        },
        SceneSpec {
            id: "call-a-function",
            eyebrow: "QUESTION 1",
            title: "Call a function",
            body: &["def add(a, b): return a + b", "print(add(2, 3))"],
            kind: SceneKind::Quiz(QuizSpec {
                question: "What is displayed?",
                options: &[
                    QuizOption { value: "5", label: "5", feedback: "Correct - the returned value is printed." },
                    QuizOption { value: "23", label: "23", feedback: "That is text joining; these are numbers being added." },
                    QuizOption { value: "none", label: "None", feedback: "add returns a value, so there is no None." },
                    QuizOption { value: "error", label: "An error", feedback: "Two numbers and two parameters - the call is valid." },
                ],
                correct: "5",
                explanation: "add(2, 3) returns 5, and print shows the returned value.",
            }),
        },
        SceneSpec {
            id: "count-with-a-dictionary",
            eyebrow: "QUESTION 2",
            title: "Count with a dictionary",
            body: &["counts = {'a': 1}", "counts['b'] = counts.get('b', 0) + 2", "print(counts['b'])"],
            kind: SceneKind::Quiz(QuizSpec {
                question: "What is displayed?",
                options: &[
                    QuizOption { value: "2", label: "2", feedback: "Correct - get returns 0 for the missing 'b', then + 2." },
                    QuizOption { value: "1", label: "1", feedback: "That is the value of 'a'." },
                    QuizOption { value: "keyerror", label: "KeyError", feedback: "get() returns the default instead of raising." },
                    QuizOption { value: "3", label: "3", feedback: "The missing key starts at 0, not at the existing total." },
                ],
                correct: "2",
                explanation: "counts.get('b', 0) is 0 the first time, so counts['b'] becomes 2.",
            }),
        },
        SceneSpec {
            id: "return-inside-a-loop",
            eyebrow: "QUESTION 3",
            title: "Return inside a loop",
            body: &[
                "def first_even(numbers):",
                "    for n in numbers:",
                "        if n % 2 == 0:",
                "            return n",
                "    return None",
            ],
            kind: SceneKind::Quiz(QuizSpec {
                question: "Why does return sit inside the if?",
                options: &[
                    QuizOption { value: "early", label: "It returns as soon as the first match is found.", feedback: "Correct - return ends the function immediately." },
                    QuizOption { value: "style", label: "Style only - it could be after the loop.", feedback: "After the loop it would always return the last value, losing the first match." },
                    QuizOption { value: "error", label: "Otherwise Python raises an error.", feedback: "It runs - it would just compute the wrong answer." },
                    QuizOption { value: "print", label: "Because return also prints.", feedback: "return sends a value; it never prints." },
                ],
                correct: "early",
                explanation: "return ends the whole function, so placing it inside the if returns the first even number found.",
            }),
        },
    ],
};

pub fn lesson(sort_order: u32) -> Option<&'static LessonSpec> {
    match sort_order {
        1 => Some(&FUNCTIONS),
        2 => Some(&PARAMETERS),
        3 => Some(&LISTS_DICTS),
        4 => Some(&ITERATING),
        5 => Some(&STRINGS),
        6 => Some(&NESTED),
        7 => Some(&DEBUGGING),
        8 => Some(&ASSESSMENT),
        _ => None,
    }
}
