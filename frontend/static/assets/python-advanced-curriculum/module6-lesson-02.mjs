// Python Advanced - Module 6, Lesson 2: JSON Processing
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "JSON Processing",
  minutes: 30,
  objectives: [
    "Parse JSON text into Python data structures safely.",
    "Serialise Python data to JSON with stable formatting.",
    "Handle missing keys and invalid JSON defensively.",
    "Understand the JSON-to-Python type mapping."
  ],
  prerequisites: [
    "Python Intermediate: dicts, lists and exception handling.",
    "Module 6, Lesson 1: parsing structured data."
  ],
  steps: [
    read("hook", "JSON is the common language of APIs and config", `
JSON is a text format for structured data. APIs return it, config files use it, and logs sometimes embed it.

It maps naturally to Python:

- object -> \\dict\
- array -> \list\
- string -> \\str\
- number -> \int\ / \float\
- true/false -> \True\ / \False\
- null -> \None\

The important boundary is this: JSON arrives as text. You must parse it before using it as data, and you must handle the case where the text is broken or the shape is not what you expected.
`),
    read("api", "loads, dumps and safe access", `
The standard library \`json\` module handles parsing and serialisation:

\`\`\`python
import json

data = json.loads('{"name": "Asha", "active": true}')
text = json.dumps(data, sort_keys=True)
\`\`\`

\`json.loads\` raises \`json.JSONDecodeError\` on invalid input. That is a normal case at a data boundary, not a crash to ignore.

After parsing, access data defensively. A key may be missing, or the value may have the wrong type. Use \`.get()\`, explicit checks, or validation before trusting the value.
`),
    read("format", "Stable JSON output", `
When JSON is written for humans or tests, formatting matters.

\`\`\`python
json.dumps(payload, indent=2, sort_keys=True)
\`\`\`

\`sort_keys=True\` makes object key order deterministic. \`indent\` makes the structure readable. For machine-to-machine payloads you may omit indentation, but deterministic key ordering is still useful in tests and snapshots.

Do not build JSON by hand with string concatenation. \`json.dumps\` handles quoting, escaping and booleans/null correctly.
`),
    code("guided-json", "Parse and summarise JSON", {
      prompt: "Parse the JSON string and print the user's name and active status as name=True/False.",
      instructions: [
        "Use json.loads to parse the string.",
        "Read the keys 'name' and 'active'.",
        "Print the summary in the exact format name=active."
      ],
      starterCode: `import json

payload = '{"name": "Asha", "active": true, "score": 91}'
# TODO: parse payload and print name=active
`,
      expectedOutput: "Asha=True",
      expectedBehaviour: "The code parses JSON text and reads the expected fields.",
      hints: [
        "data = json.loads(payload)",
        "Use data['name'] and data['active'] or .get().",
        "Print f\"{data['name']}={data['active']}\"."
      ],
      solution: {
        code: `import json

payload = '{"name": "Asha", "active": true, "score": 91}'
data = json.loads(payload)
print(f"{data['name']}={data['active']}")`,
        explanation: "json.loads converts the JSON text into a Python dict. JSON true becomes Python True, so the formatted output shows True."
      },
      support: {
        simpler: "Parse first, then use the dict like any other dict.",
        example: `import json
data = json.loads('{"ok": true}')
print(data["ok"])`,
        steps: "1. Parse with json.loads.\n2. Read name and active.\n3. Print name=active."
      },
      check: {
        exactOutput: "Asha=True",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /json\.loads/, message: "Parse the JSON text with json.loads()." },
          { pattern: /name/, message: "Read the name field." },
          { pattern: /active/, message: "Read the active field." }
        ],
        sourceForbids: [],
        failure: "Parse the JSON and print the user's name and active status."
      },
      explanation: "Parsing turns transport text into Python values you can reason about."
    }),
    code("independent-json-error", "Handle invalid JSON", {
      prompt: "Complete safe_name so it returns the parsed name, or 'invalid' when JSON is broken, or 'missing' when the name key is absent.",
      instructions: [
        "Catch json.JSONDecodeError.",
        "Use dict.get('name') after parsing.",
        "Return 'missing' when name is not present."
      ],
      starterCode: `import json

def safe_name(payload):
    # TODO: parse and return name, or 'invalid' / 'missing'
    pass

print(safe_name('{"name": "Ravi"}'))
print(safe_name('{"score": 10}'))
print(safe_name('{"name":'))`,
      expectedOutput: "Ravi\nmissing\ninvalid",
      expectedBehaviour: "The function handles both parse errors and missing-field cases with explicit return values.",
      hints: [
        "Wrap json.loads in try/except json.JSONDecodeError.",
        "After parsing, check if 'name' is in data or use get with a sentinel.",
        "Return the name when present."
      ],
      solution: {
        code: `import json

def safe_name(payload):
    try:
        data = json.loads(payload)
    except json.JSONDecodeError:
        return "invalid"
    if "name" not in data:
        return "missing"
    return data["name"]

print(safe_name('{"name": "Ravi"}'))
print(safe_name('{"score": 10}'))
print(safe_name('{"name":'))`,
        explanation: "Boundary code distinguishes bad syntax from valid JSON with an unexpected shape. That makes callers able to respond correctly."
      },
      support: {
        simpler: "Handle the parse error first, then validate the shape.",
        example: `try:
    data = json.loads(payload)
except json.JSONDecodeError:
    return "invalid"`,
        steps: "1. Try json.loads.\n2. Return 'invalid' on JSONDecodeError.\n3. Return 'missing' if name is absent.\n4. Otherwise return the name."
      },
      check: {
        exactOutput: "Ravi\nmissing\ninvalid",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 3,
        sourceRequires: [
          { pattern: /json\.loads/, message: "Parse with json.loads()." },
          { pattern: /JSONDecodeError/, message: "Catch json.JSONDecodeError." },
          { pattern: /missing/, message: "Return 'missing' when the name key is absent." }
        ],
        sourceForbids: [],
        failure: "Return the name, or 'missing' for valid JSON without name, or 'invalid' for broken JSON."
      },
      explanation: "Defensive JSON handling is essential at system boundaries where input is untrusted or incomplete."
    }),
    debug("debug-json-build", "Fix hand-built JSON", {
      prompt: "This code builds JSON by hand and breaks on quoting. Fix it to use json.dumps with stable key order.",
      instructions: [
        "Use json.dumps instead of string concatenation.",
        "Pass sort_keys=True for stable output.",
        "Keep the payload values the same."
      ],
      starterCode: `import json

payload = {"name": "Asha", "active": True}
text = "{name:" + payload["name"] + ",active:" + str(payload["active"]) + "}"
print(text)`,
      brokenCode: `import json

payload = {"name": "Asha", "active": True}
text = "{name:" + payload["name"] + ",active:" + str(payload["active"]) + "}"
print(text)`,
      brokenOutput: "{name:Asha,active:True}",
      fixedOutput: '{"active": true, "name": "Asha"}',
      expectedOutput: '{"active": true, "name": "Asha"}',
      diagnosis: "Hand-built JSON misses quotes around strings and uses Python's True instead of JSON true. json.dumps produces correct JSON encoding.",
      fixedCode: `import json

payload = {"name": "Asha", "active": True}
text = json.dumps(payload, sort_keys=True)
print(text)`,
      hints: [
        "Replace the concatenation with json.dumps(payload, sort_keys=True).",
        "json.dumps handles quoting and boolean conversion."
      ],
      solution: {
        code: `import json

payload = {"name": "Asha", "active": True}
text = json.dumps(payload, sort_keys=True)
print(text)`,
        explanation: "json.dumps knows JSON rules: strings are quoted, booleans are lowercase true/false, and sort_keys makes output deterministic."
      },
      explanation: "Manual JSON formatting is a common source of invalid payloads and injection bugs.",
      support: {
        simpler: "Let the json module do the formatting.",
        example: "json.dumps(payload, sort_keys=True)"
      },
      rubric: { passed: "Uses json.dumps with sort_keys=True.", failed: "Replace string concatenation with json.dumps(..., sort_keys=True)." },
      check: {
        type: "exact-output",
        exactOutput: '{"active": true, "name": "Asha"}',
        expectedOutput: '{"active": true, "name": "Asha"}',
        sourceRequires: [
          { pattern: /json\.dumps/, message: "Use json.dumps to serialize JSON." },
          { pattern: /sort_keys\s*=\s*True/, message: "Use sort_keys=True for stable output." }
        ],
        sourceForbids: [
          { pattern: /\+\s*payload/, message: "Do not build JSON by string concatenation." }
        ],
        hints: ["Use json.dumps(payload, sort_keys=True)."]
      }
    }),
    summary("m6l2-summary", "JSON at the boundary", `
JSON is easy to read but still needs careful boundary handling.

- \json.loads\ parses JSON text into Python objects.
- \json.dumps\ serialises Python objects with correct JSON rules.
- Invalid syntax raises \JSONDecodeError\; missing fields need explicit checks.
- Use \\sort_keys=True\ when you need deterministic output.
`),
    choice("m6l2-choice", "Bad input", {
      prompt: "An API receives a request body that is not valid JSON. What should the handler do?",
      options: [
        { value: "catch", label: "Catch JSONDecodeError and return a clear validation error", feedback: "Correct. Invalid input is an expected boundary case and should be handled explicitly." },
        { value: "crash", label: "Let the exception crash the whole process", feedback: "A bad request should not take down the service." },
        { value: "ignore", label: "Ignore the body and assume empty data", feedback: "Silently guessing hides client bugs and can produce wrong behaviour." },
        { value: "concat", label: "Fix it by concatenating missing brackets manually", feedback: "Guessing at broken syntax is unsafe and unreliable." }
      ],
      correct: "catch",
      explanation: "Boundary parsing should reject invalid JSON clearly and safely."
    })
  ],
  commonMistakes: [
    { mistake: "Building JSON with f-strings or concatenation", fix: "Use json.dumps so quoting, escaping and types are correct." },
    { mistake: "Assuming parsed JSON has the expected keys", fix: "Check required keys or use validation before accessing nested data." },
    { mistake: "Letting JSONDecodeError escape uncontrolled", fix: "Catch it at the boundary and return a useful error." }
  ],
  summary: [
    "Parse JSON with json.loads and serialise with json.dumps.",
    "Handle JSONDecodeError and missing fields explicitly.",
    "Stable, tool-generated JSON is safer than hand-built strings."
  ]
};
