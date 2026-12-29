// Python Advanced - Module 6, Lesson 5: Validation at the Boundary
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "Validation at the Boundary",
  minutes: 30,
  objectives: [
    "Validate untrusted external data before using it.",
    "Separate parsing from business validation.",
    "Return clear errors for bad input without crashing unexpectedly.",
    "Apply defensive checks across JSON, CSV and config-style inputs."
  ],
  prerequisites: [
    "Module 6, Lessons 1-4: parsing regex, JSON, CSV, XML and config formats.",
    "Python Intermediate: exceptions and control flow."
  ],
  steps: [
    read("hook", "Parsed does not mean trusted", `
Data can be syntactically valid and still wrong for your program.

- JSON may parse but miss required keys.
- A CSV row may parse but contain a negative age.
- A config port may parse as an integer but be outside 1-65535.
- A regex may match but capture an unsafe value.

The boundary is where outside data enters your system. At that point you should validate shape, type, range and meaning before the rest of the code depends on it.
`),
    read("layers", "Parse, then validate", `
A clean boundary has two layers:

**Parsing** answers "can I read this format?"  
Examples: \`json.loads\`, \`int()\`, \`ET.fromstring\`, \`csv.DictReader\`.

**Validation** answers "is this acceptable data?"  
Examples: required keys exist, score is 0-100, status is one of known values, port is in range.

\`\`\`python
data = json.loads(payload)        # parse
if "name" not in data:
    raise ValueError("name required")  # validate
\`\`\`

Keeping these layers separate makes errors easier to report and fixes easier to place.
`),
    read("errors", "Fail clearly and safely", `
Validation failures should be explicit. Depending on the system, you might raise an exception, return an error object, or collect a list of problems.

Good validation messages say what is wrong:

- \"port out of range: 70000\"
- \"missing required field: name\"
- \"invalid score: -1\"

Avoid vague messages like \"bad input\" when you know the exact problem. Also avoid leaking sensitive internal details in user-facing systems.

For batch imports, decide whether one bad row should stop the whole job or be reported and skipped. That policy is part of the design.
`),
    code("guided-validate", "Validate a parsed record", {
      prompt: "Complete validate_user so it returns 'ok' for valid records and a clear error string otherwise.",
      instructions: [
        "Require name to be a non-empty string.",
        "Require age to be an int between 0 and 120 inclusive.",
        "Return 'missing name', 'invalid age', or 'ok'."
      ],
      starterCode: `def validate_user(record):
    name = record.get("name")
    age = record.get("age")
    # TODO: validate name and age
    return "ok"

print(validate_user({"name": "Asha", "age": 20}))
print(validate_user({"age": 20}))
print(validate_user({"name": "Ravi", "age": -1}))`,
      expectedOutput: "ok\nmissing name\ninvalid age",
      expectedBehaviour: "The function checks required fields and value ranges and returns explicit validation results.",
      hints: [
        "Check name first: if not isinstance(name, str) or not name.",
        "Check age with isinstance(age, int) and range 0 <= age <= 120.",
        "Return 'ok' only after both checks pass."
      ],
      solution: {
        code: `def validate_user(record):
    name = record.get("name")
    age = record.get("age")
    if not isinstance(name, str) or not name:
        return "missing name"
    if not isinstance(age, int) or age < 0 or age > 120:
        return "invalid age"
    return "ok"

print(validate_user({"name": "Asha", "age": 20}))
print(validate_user({"age": 20}))
print(validate_user({"name": "Ravi", "age": -1}))`,
        explanation: "The function validates after access. It rejects missing names and out-of-range ages with clear, specific messages."
      },
      support: {
        simpler: "Validate one field at a time with explicit checks.",
        example: `if not isinstance(name, str) or not name:
    return "missing name"`,
        steps: "1. Read name and age.\n2. Validate name.\n3. Validate age range.\n4. Return ok."
      },
      check: {
        exactOutput: "ok\nmissing name\ninvalid age",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 3,
        sourceRequires: [
          { pattern: /isinstance\(name, str\)/, message: "Validate that name is a string." },
          { pattern: /isinstance\(age, int\)/, message: "Validate that age is an int." },
          { pattern: /missing name/, message: "Return the required missing-name error." },
          { pattern: /invalid age/, message: "Return the required invalid-age error." }
        ],
        sourceForbids: [],
        failure: "Validate name and age and return the exact error strings required."
      },
      explanation: "Validation turns untrusted input into data your program can rely on, or rejects it clearly."
    }),
    code("independent-parse-port", "Parse and validate a port", {
      prompt: "Complete parse_port so it returns the integer port for valid values and None for invalid ones.",
      instructions: [
        "Accept integers or digit strings.",
        "Reject booleans, non-digits, and numbers outside 1..65535.",
        "Return an int or None."
      ],
      starterCode: `def parse_port(value):
    # TODO: return a valid int port or None
    pass

print(parse_port("8080"))
print(parse_port(70000))
print(parse_port("eighty"))`,
      expectedOutput: "8080\nNone\nNone",
      expectedBehaviour: "The function normalises valid ports and rejects bad values safely.",
      hints: [
        "Reject bool before int because bool is a subclass of int.",
        "If value is a string, convert only when it is digits.",
        "Check the 1..65535 range before returning."
      ],
      solution: {
        code: `def parse_port(value):
    if isinstance(value, bool):
        return None
    if isinstance(value, int):
        port = value
    elif isinstance(value, str) and value.isdigit():
        port = int(value)
    else:
        return None
    if 1 <= port <= 65535:
        return port
    return None

print(parse_port("8080"))
print(parse_port(70000))
print(parse_port("eighty"))`,
        explanation: "The function parses acceptable forms, then validates the range. Booleans are excluded explicitly to avoid treating True as port 1."
      },
      support: {
        simpler: "Normalise first, then check the range.",
        example: `if isinstance(value, str) and value.isdigit():
    port = int(value)`,
        steps: "1. Reject bools.\n2. Convert int/string input to an int.\n3. Return it only if in range.\n4. Otherwise return None."
      },
      check: {
        exactOutput: "8080\nNone\nNone",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 3,
        sourceRequires: [
          { pattern: /isinstance\(value, bool\)/, message: "Reject booleans explicitly." },
          { pattern: /65535/, message: "Check the upper port range." },
          { pattern: /return\s+None/, message: "Return None for invalid input." }
        ],
        sourceForbids: [],
        failure: "Return a valid port integer or None for invalid input."
      },
      explanation: "Boundary validation often includes normalisation, but only for forms you deliberately accept."
    }),
    debug("debug-boundary", "Fix the missing validation", {
      prompt: "This code parses JSON but trusts the score without validation. Fix it so invalid scores return 'invalid'.",
      instructions: [
        "Keep parsing with json.loads.",
        "Accept only integers from 0 to 100.",
        "Return 'invalid' for out-of-range or non-int scores."
      ],
      starterCode: `import json

def read_score(payload):
    data = json.loads(payload)
    return data["score"]

print(read_score('{"score": 91}'))
print(read_score('{"score": 140}'))`,
      brokenCode: `import json

def read_score(payload):
    data = json.loads(payload)
    return data["score"]

print(read_score('{"score": 91}'))
print(read_score('{"score": 140}'))`,
      brokenOutput: "91\n140",
      fixedOutput: "91\ninvalid",
      expectedOutput: "91\ninvalid",
      diagnosis: "The JSON parses successfully, but the score is outside the allowed range. Parsing succeeded; validation is still required.",
      fixedCode: `import json

def read_score(payload):
    data = json.loads(payload)
    score = data.get("score")
    if not isinstance(score, int) or isinstance(score, bool) or score < 0 or score > 100:
        return "invalid"
    return score

print(read_score('{"score": 91}'))
print(read_score('{"score": 140}'))`,
      hints: [
        "Check type and range after parsing.",
        "Reject booleans if you are being strict about ints."
      ],
      solution: {
        code: `import json

def read_score(payload):
    data = json.loads(payload)
    score = data.get("score")
    if not isinstance(score, int) or isinstance(score, bool) or score < 0 or score > 100:
        return "invalid"
    return score

print(read_score('{"score": 91}'))
print(read_score('{"score": 140}'))`,
        explanation: "The fix separates parsing from validation. The data is only accepted when its meaning is valid for the application."
      },
      explanation: "A valid JSON number is not automatically a valid application value.",
      support: {
        simpler: "Parse first, then enforce your business rule.",
        example: "if score < 0 or score > 100: return 'invalid'"
      },
      rubric: { passed: "Valid score passes; 140 returns invalid.", failed: "Add range/type validation after json.loads()." },
      check: {
        type: "exact-output",
        exactOutput: "91\ninvalid",
        expectedOutput: "91\ninvalid",
        sourceRequires: [
          { pattern: /json\.loads/, message: "Keep JSON parsing with json.loads()." },
          { pattern: /invalid/, message: "Return 'invalid' for bad scores." },
          { pattern: /100/, message: "Enforce the upper score bound." }
        ],
        sourceForbids: [],
        hints: ["Validate the parsed score before returning it."]
      }
    }),
    summary("m6l5-summary", "Defend the boundary", `
External data should be parsed, validated, then trusted.

- Parsing checks format; validation checks meaning.
- Reject missing keys, wrong types and out-of-range values explicitly.
- Good error messages name the problem.
- The same boundary discipline applies to JSON, CSV, XML, config and regex-extracted data.
`),
    choice("m6l5-choice", "Boundary rule", {
      prompt: "A JSON payload parses successfully but contains age = -5. What is the right response?",
      options: [
        { value: "validate", label: "Reject it as invalid data", feedback: "Correct. Syntactically valid input can still fail business validation." },
        { value: "accept", label: "Accept it because JSON parsing succeeded", feedback: "Parsing only proves the syntax was readable, not that the value is acceptable." },
        { value: "coerce", label: "Silently turn it into 0", feedback: "Silent coercion hides bad data and can create incorrect records." },
        { value: "ignore", label: "Ignore age and keep processing as if it were fine", feedback: "Missing/invalid required data should be handled deliberately." }
      ],
      correct: "validate",
      explanation: "Boundary code must enforce both format and meaning."
    })
  ],
  commonMistakes: [
    { mistake: "Treating successful parsing as full validation", fix: "Add explicit checks for required fields, types and ranges." },
    { mistake: "Returning vague errors", fix: "Name the missing or invalid field/value so the problem can be fixed." },
    { mistake: "Silently coercing bad values", fix: "Only normalise forms you intentionally accept and document." }
  ],
  summary: [
    "Parsing and validation are separate steps.",
    "Validate type, presence and range before trusting external data.",
    "Clear boundary errors prevent bad data from spreading inward."
  ]
};
