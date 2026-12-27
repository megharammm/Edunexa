// Python Advanced - Module 6, Lesson 6: Module 6 Assessment
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 6,
  title: "Module 6 Assessment",
  minutes: 40,
  objectives: [
    "Parse structured text with a regex.",
    "Process JSON and CSV inputs using stdlib parsers.",
    "Read config-style data with typed access.",
    "Validate external data before reporting a result."
  ],
  prerequisites: [
    "Module 6, Lessons 1-5."
  ],
  steps: [
    read("assessment-map", "Assessment map: parsing and data formats", `
This assessment is the integrated parsing checkpoint for the course.

You will parse small external-data inputs with the right stdlib tools: regex for a structured line, JSON for object data, CSV for tabular rows, and configparser for settings. The final step checks the validation mindset: parsed data is not trusted until its meaning is checked.
`),
    read("contracts", "Contracts to keep straight", `
Use the parser that matches the format:

- \\re\ for structured text patterns.
- \json\ for JSON text.
- \csv\ for tabular comma-separated data.
- \configparser\ for INI-style settings.

After parsing, validate required fields and types. Return or print only the requested output.
`),
    read("strategy", "Strategy", `
Keep each task small and deterministic. For JSON/CSV/config, use stdlib parsers rather than manual splitting. For the debug task, add validation after parsing instead of trusting the value.
`),
    code("guided-json-csv", "Build a report from JSON and CSV", {
      prompt: "Parse the JSON config and CSV rows, then print service=count where count is the number of CSV rows whose status is 'ok'.",
      instructions: [
        "Parse config with json.loads and read the 'service' key.",
        "Parse CSV with csv.DictReader.",
        "Count rows where status == 'ok' and print service=count."
      ],
      starterCode: `import json, csv, io

config_text = '{"service": "api"}'
csv_text = """name,status\\nAsha,ok\\nRavi,error\\nMei,ok\\n"""

# TODO: parse both inputs and print service=count
`,
      expectedOutput: "api=2",
      expectedBehaviour: "The code combines JSON config and CSV rows into one small report using proper parsers.",
      hints: [
        "config = json.loads(config_text)",
        "Use csv.DictReader(io.StringIO(csv_text)).",
        "Count matching rows, then print f\"{config['service']}={count}\"."
      ],
      solution: {
        code: `import json, csv, io

config_text = '{"service": "api"}'
csv_text = """name,status\\nAsha,ok\\nRavi,error\\nMei,ok\\n"""

config = json.loads(config_text)
count = 0
for row in csv.DictReader(io.StringIO(csv_text)):
    if row["status"] == "ok":
        count += 1
print(f"{config['service']}={count}")`,
        explanation: "Each format is parsed by the right tool. The final report combines values only after both inputs have been read correctly."
      },
      explanation: "Real systems often combine formats: config from JSON, data from CSV, logs from text.",
      support: {
        simpler: "Parse config first, then loop CSV rows and count matches.",
        example: "if row['status'] == 'ok': count += 1"
      },
      rubric: { passed: "Prints api=2.", failed: "Parse JSON and CSV with stdlib and count ok rows." },
      check: {
        type: "exact-output",
        exactOutput: "api=2",
        expectedOutput: "api=2",
        sourceRequires: [
          { pattern: /json\.loads/, message: "Parse JSON with json.loads()." },
          { pattern: /DictReader/, message: "Parse CSV with csv.DictReader()." },
          { pattern: /status/, message: "Check the status column." }
        ],
        hints: ["Count rows whose status is ok."]
      }
    }),
    code("independent-config-xml", "Read XML and config together", {
      prompt: "Read the service name from XML and the port from the INI config, then print name:port.",
      instructions: [
        "Parse XML with ElementTree and read the name attribute.",
        "Parse config with configparser and read port as int.",
        "Print name:port."
      ],
      starterCode: `import xml.etree.ElementTree as ET
import configparser

xml_text = '<service name="worker" />'
config_text = """\\n[service]\\nport = 9000\\n"""

# TODO: parse both formats and print name:port
`,
      expectedOutput: "worker:9000",
      expectedBehaviour: "The code uses the right parser for each format and combines the extracted values.",
      hints: [
        "root = ET.fromstring(xml_text); name = root.attrib['name']",
        "Use cfg.getint('service', 'port').",
        "Print f\"{name}:{port}\"."
      ],
      solution: {
        code: `import xml.etree.ElementTree as ET
import configparser

xml_text = '<service name="worker" />'
config_text = """\\n[service]\\nport = 9000\\n"""

root = ET.fromstring(xml_text)
name = root.attrib["name"]

cfg = configparser.ConfigParser()
cfg.read_string(config_text)
port = cfg.getint("service", "port")

print(f"{name}:{port}")`,
        explanation: "The XML parser handles the element/attribute structure, while configparser handles the INI section and typed integer access."
      },
      explanation: "Choosing the right parser keeps each format's rules isolated and understandable.",
      support: {
        simpler: "Parse each input separately, then format the final output.",
        example: "name = root.attrib['name']\nport = cfg.getint('service', 'port')"
      },
      rubric: { passed: "Prints worker:9000.", failed: "Parse XML and config with the correct stdlib parsers." },
      check: {
        type: "exact-output",
        exactOutput: "worker:9000",
        expectedOutput: "worker:9000",
        sourceRequires: [
          { pattern: /ET\.fromstring/, message: "Parse XML with ElementTree." },
          { pattern: /ConfigParser/, message: "Parse config with configparser." },
          { pattern: /getint/, message: "Read the port with getint()." }
        ],
        hints: ["Combine the XML name and config port."]
      }
    }),
    debug("debug-validate-row", "Fix the missing row validation", {
      prompt: "This CSV importer accepts a negative score. Fix it so invalid scores are reported as 'invalid' and valid scores are printed.",
      instructions: [
        "Parse score as int.",
        "Accept only scores from 0 to 100.",
        "Print the score or 'invalid'."
      ],
      starterCode: `import csv, io

text = """name,score\\nAsha,91\\nRavi,-5\\n"""

for row in csv.DictReader(io.StringIO(text)):
    score = int(row["score"])
    print(score)`,
      brokenCode: `import csv, io

text = """name,score\\nAsha,91\\nRavi,-5\\n"""

for row in csv.DictReader(io.StringIO(text)):
    score = int(row["score"])
    print(score)`,
      brokenOutput: "91\n-5",
      fixedOutput: "91\ninvalid",
      expectedOutput: "91\ninvalid",
      diagnosis: "The row parses as CSV and the score parses as an integer, but -5 is outside the valid range. The boundary must validate meaning.",
      fixedCode: `import csv, io

text = """name,score\\nAsha,91\\nRavi,-5\\n"""

for row in csv.DictReader(io.StringIO(text)):
    score = int(row["score"])
    if score < 0 or score > 100:
        print("invalid")
    else:
        print(score)`,
      hints: [
        "Keep the CSV parsing and int conversion.",
        "Add a range check before printing."
      ],
      solution: {
        code: `import csv, io

text = """name,score\\nAsha,91\\nRavi,-5\\n"""

for row in csv.DictReader(io.StringIO(text)):
    score = int(row["score"])
    if score < 0 or score > 100:
        print("invalid")
    else:
        print(score)`,
        explanation: "The fix keeps parsing but adds validation. Valid data passes through; invalid data is rejected clearly."
      },
      explanation: "Format parsing and business validation are both required for safe imports.",
      support: {
        simpler: "If score is outside 0..100, print invalid.",
        example: "if score < 0 or score > 100: print('invalid')"
      },
      rubric: { passed: "Prints 91 then invalid.", failed: "Validate the parsed score range." },
      check: {
        type: "exact-output",
        exactOutput: "91\ninvalid",
        expectedOutput: "91\ninvalid",
        sourceRequires: [
          { pattern: /DictReader/, message: "Keep CSV parsing with DictReader." },
          { pattern: /invalid/, message: "Print 'invalid' for out-of-range scores." },
          { pattern: /score\s*<\s*0|score\s*>\s*100/, message: "Check the score range." }
        ],
        hints: ["Reject scores outside 0..100."]
      }
    }),
    summary("m6l6-summary", "Module 6 assessment recap", `
You parsed structured data with the right stdlib tools: regex for text patterns, JSON for object data, CSV for tables, and configparser/ElementTree for config and XML.

The final rule is the same across formats: parse the format, then validate the meaning before trusting the result.
`),
    choice("m6l6-choice", "Best parser", {
      prompt: "You receive a JSON API payload. What should you use first?",
      options: [
        { value: "json", label: "json.loads", feedback: "Correct. Use the JSON parser for JSON text, then validate the resulting data." },
        { value: "split", label: "split(':') and strip quotes manually", feedback: "Manual parsing is fragile and breaks on valid JSON cases." },
        { value: "csv", label: "csv.DictReader", feedback: "CSV is a different format." },
        { value: "et", label: "xml.etree.ElementTree", feedback: "XML is a different format." }
      ],
      correct: "json",
      explanation: "Format-aware parsing is the first step; validation comes next."
    })
  ],
  commonMistakes: [
    "Using manual string splitting for CSV/JSON/config formats.",
    "Forgetting to convert parsed strings to the needed type.",
    "Accepting parsed data without range/shape validation.",
    "Choosing the wrong parser for the format."
  ],
  takeaways: [
    "Pick the parser that matches the format.",
    "Parse first, then validate meaning and type.",
    "Stdlib parsers handle edge cases that hand-rolled code misses."
  ],
  summary: [
    "Pick the parser that matches the format.",
    "Parse first, then validate meaning and type.",
    "Stdlib parsers handle edge cases that hand-rolled code misses."
  ]
};
