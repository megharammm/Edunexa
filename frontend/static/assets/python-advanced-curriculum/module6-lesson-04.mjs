// Python Advanced - Module 6, Lesson 4: XML and Configuration Formats
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "XML and Configuration Formats",
  minutes: 30,
  objectives: [
    "Parse XML safely with xml.etree.ElementTree.",
    "Read configuration-style key/value data with configparser.",
    "Choose the right parser for the data format.",
    "Handle missing sections or elements with clear defaults/errors."
  ],
  prerequisites: [
    "Module 6, Lessons 2-3: JSON and CSV processing.",
    "Comfort with dict-like access and string handling."
  ],
  steps: [
    read("hook", "External data comes in many formats", `
Not all structured data arrives as JSON or CSV. You will also see XML feeds, INI-style config files, environment-style key/value files, and other external formats.

The rule is the same for all of them: use a parser that understands the format. Format-aware parsers handle quoting, nesting, escaping and edge cases that hand-rolled string code misses.

This lesson covers two common stdlib cases: XML with \`xml.etree.ElementTree\` and configuration files with \`configparser\`.
`),
    read("xml", "Parsing XML with ElementTree", `
ElementTree represents XML as a tree of elements.

\`\`\`python
import xml.etree.ElementTree as ET

root = ET.fromstring('<user id="7"><name>Asha</name></user>')
print(root.attrib["id"])
print(root.findtext("name"))
\`\`\`

Use \`.find()\` / \`.findtext()\` for child elements, \`.attrib\` for attributes, and iteration for repeated elements. If an element may be missing, decide whether to use a default or raise a clear error.

Do not parse XML with regular expressions; nested structure and escaping make regex brittle.
`),
    read("config", "Configuration with configparser", `
INI-style config files are common for application settings:

\`\`\`ini
[server]
host = localhost
port = 8000
\`\`\`

\`configparser\` reads them into sections and keys:

\`\`\`python
import configparser

cfg = configparser.ConfigParser()
cfg.read_string(text)
host = cfg["server"]["host"]
port = cfg.getint("server", "port")
\`\`\`

Config values are strings by default. Use \`getint\`, \`getboolean\`, or explicit conversion when you need typed values.
`),
    code("guided-xml", "Extract fields from XML", {
      prompt: "Parse the XML and print the service name and port as name=port.",
      instructions: [
        "Parse with xml.etree.ElementTree.fromstring.",
        "Read the name attribute and the port child text.",
        "Print in the format name=port."
      ],
      starterCode: `import xml.etree.ElementTree as ET

xml_text = '<service name="api"><port>8080</port></service>'
# TODO: parse and print name=port
`,
      expectedOutput: "api=8080",
      expectedBehaviour: "The code reads an XML attribute and a child element's text.",
      hints: [
        "root = ET.fromstring(xml_text)",
        "Use root.attrib['name'] for the attribute.",
        "Use root.findtext('port') for the child text."
      ],
      solution: {
        code: `import xml.etree.ElementTree as ET

xml_text = '<service name="api"><port>8080</port></service>'
root = ET.fromstring(xml_text)
name = root.attrib["name"]
port = root.findtext("port")
print(f"{name}={port}")`,
        explanation: "ElementTree gives structured access to attributes and child elements, which is safer and clearer than string searching."
      },
      support: {
        simpler: "Attributes live in root.attrib; child text can be read with findtext().",
        example: `import xml.etree.ElementTree as ET
root = ET.fromstring('<x id="1"><y>ok</y></x>')
print(root.attrib['id'], root.findtext('y'))`,
        steps: "1. Parse XML.\n2. Read name attribute.\n3. Read port text.\n4. Print name=port."
      },
      check: {
        exactOutput: "api=8080",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /ET\.fromstring/, message: "Parse the XML with ET.fromstring()." },
          { pattern: /attrib/, message: "Read the name attribute." },
          { pattern: /findtext/, message: "Read the port child with findtext()." }
        ],
        sourceForbids: [],
        failure: "Parse the XML and print the service name and port as name=port."
      },
      explanation: "A parser gives you the XML structure directly instead of making you guess where text appears."
    }),
    code("independent-config", "Read typed config values", {
      prompt: "Read the config text and print host and port as separate lines. Port must be read as an integer value.",
      instructions: [
        "Use configparser.ConfigParser().",
        "Load the string with read_string().",
        "Use getint() for the port.",
        "Print host on line 1 and port on line 2."
      ],
      starterCode: `import configparser

text = """\\n[server]\\nhost = localhost\\nport = 8000\\n"""

# TODO: parse config and print host then port
`,
      expectedOutput: "localhost\n8000",
      expectedBehaviour: "The code reads config values and uses typed access for the integer port.",
      hints: [
        "cfg = configparser.ConfigParser(); cfg.read_string(text)",
        "host = cfg['server']['host']",
        "port = cfg.getint('server', 'port')"
      ],
      solution: {
        code: `import configparser

text = """\\n[server]\\nhost = localhost\\nport = 8000\\n"""

cfg = configparser.ConfigParser()
cfg.read_string(text)
host = cfg["server"]["host"]
port = cfg.getint("server", "port")
print(host)
print(port)`,
        explanation: "configparser understands sections and key/value pairs. getint converts the port to an integer instead of leaving it as a string."
      },
      support: {
        simpler: "read_string loads config from text; getint converts integer settings.",
        example: `cfg.getint("server", "port")`,
        steps: "1. Create ConfigParser.\n2. read_string(text).\n3. Read host.\n4. Read port with getint.\n5. Print both."
      },
      check: {
        exactOutput: "localhost\n8000",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /ConfigParser/, message: "Use configparser.ConfigParser()." },
          { pattern: /read_string/, message: "Load the config with read_string()." },
          { pattern: /getint/, message: "Read the port with getint()." }
        ],
        sourceForbids: [],
        failure: "Parse the config and print the host and integer port."
      },
      explanation: "Typed config access prevents stringly-typed bugs later in the program."
    }),
    debug("debug-config-type", "Fix a config type bug", {
      prompt: "The port is read as a string, so adding one produces the wrong result. Fix it by reading the port as an integer.",
      instructions: [
        "Use getint for the port value.",
        "Keep the final printed value as 8001."
      ],
      starterCode: `import configparser

text = """\\n[server]\\nport = 8000\\n"""

cfg = configparser.ConfigParser()
cfg.read_string(text)
port = cfg["server"]["port"]
print(port + 1)`,
      brokenCode: `import configparser

text = """\\n[server]\\nport = 8000\\n"""

cfg = configparser.ConfigParser()
cfg.read_string(text)
port = cfg["server"]["port"]
print(port + 1)`,
      brokenOutput: "TypeError",
      fixedOutput: "8001",
      expectedOutput: "8001",
      diagnosis: "cfg['server']['port'] returns a string. Adding 1 to a string raises TypeError. getint() converts the setting to an integer.",
      fixedCode: `import configparser

text = """\\n[server]\\nport = 8000\\n"""

cfg = configparser.ConfigParser()
cfg.read_string(text)
port = cfg.getint("server", "port")
print(port + 1)`,
      hints: [
        "Use cfg.getint('server', 'port').",
        "Config values are strings unless converted."
      ],
      solution: {
        code: `import configparser

text = """\\n[server]\\nport = 8000\\n"""

cfg = configparser.ConfigParser()
cfg.read_string(text)
port = cfg.getint("server", "port")
print(port + 1)`,
        explanation: "Typed access makes the config value match how the program uses it. This avoids stringly-typed arithmetic and comparison bugs."
      },
      explanation: "External formats almost always give you strings at the boundary. Convert deliberately.",
      support: {
        simpler: "Use getint when the setting is an integer.",
        example: "cfg.getint('server', 'port')"
      },
      rubric: { passed: "Reads port as int and prints 8001.", failed: "Use getint() instead of string indexing." },
      check: {
        type: "exact-output",
        exactOutput: "8001",
        expectedOutput: "8001",
        sourceRequires: [
          { pattern: /getint\(/, message: "Use getint() to read the port as an integer." }
        ],
        sourceForbids: [
          { pattern: /cfg\["server"\]\["port"\]/, message: "Do not read the port as a raw string." }
        ],
        hints: ["Use cfg.getint('server', 'port')."]
      }
    }),
    summary("m6l4-summary", "Use the right parser", `
Different external formats need different parsers.

- Use \ElementTree\ for XML attributes and elements.
- Use \configparser\ for INI-style configuration.
- Convert config values to the types your program expects.
- Pick a format-aware parser instead of ad-hoc string slicing.
`),
    choice("m6l4-choice", "Format choice", {
      prompt: "You need to read an INI-style config file with sections and integer values. What is the best stdlib choice?",
      options: [
        { value: "config", label: "configparser", feedback: "Correct. It understands sections, keys and typed access like getint." },
        { value: "json", label: "json.loads", feedback: "INI syntax is not JSON." },
        { value: "csv", label: "csv.DictReader", feedback: "CSV is tabular row data, not sectioned config." },
        { value: "regex", label: "A chain of regex replaces", feedback: "A format parser is clearer and less error-prone." }
      ],
      correct: "config",
      explanation: "The right parser depends on the format. configparser is built for INI-style configuration."
    })
  ],
  commonMistakes: [
    { mistake: "Parsing XML with regex", fix: "Use ElementTree or another XML parser that understands nesting." },
    { mistake: "Leaving config values as strings", fix: "Use getint/getboolean or explicit conversion when the program needs typed values." },
    { mistake: "Using one parsing technique for every format", fix: "Choose the parser that matches the format's rules." }
  ],
  summary: [
    "ElementTree parses XML structure; configparser parses INI config.",
    "External data usually arrives as text and must be converted to real types.",
    "Format-aware stdlib parsers are safer than manual string parsing."
  ]
};
