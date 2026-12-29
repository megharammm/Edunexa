// Python Advanced - Module 6, Lesson 7: Binary Data with struct
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 7,
  title: "Binary Data with struct",
  minutes: 30,
  objectives: [
    "Explain when binary formats are used instead of text formats.",
    "Pack and unpack binary data with the struct module.",
    "Choose format codes and byte order deliberately.",
    "Validate sizes and decoded values at the boundary."
  ],
  prerequisites: [
    "Module 6, Lessons 1-5: parsing and validating external data formats."
  ],
  steps: [
    read("hook", "Not all data is text", `
JSON, CSV and XML are text formats: humans can read them, and they are easy to inspect. But text is not always the right choice. Network protocols, image headers, sensor readings and compact file formats often store data as fixed binary layouts.

Binary formats trade readability for compactness and predictable layout. That means you must know the exact structure: how many bytes, what type, and what byte order.

Python's \`struct\` module is the standard tool for this job.
`),
    read("api", "Packing and unpacking", `
\`struct.pack\` turns Python values into bytes. \`struct.unpack\` turns bytes back into values.

\`\`\`python
import struct

packet = struct.pack(">HH", 1, 8080)   # big-endian: two unsigned shorts
version, port = struct.unpack(">HH", packet)
\`\`\`

The format string has two parts:

- byte order: \`>\` big-endian, \`<\` little-endian, \`!\` network (big-endian)
- type codes: \`H\` unsigned short (2 bytes), \`I\` unsigned int (4), \`b\` signed byte, etc.

The size must match exactly. \`struct.calcsize(">HH")\` returns 4. If you unpack the wrong number of bytes, struct raises an error.
`),
    read("safety", "Binary boundaries need validation", `
Binary parsing failures are common when formats are misunderstood.

Rules to keep:

- confirm the byte length before unpacking;
- use an explicit endianness;
- validate decoded values (port range, version number, length fields);
- do not assume a length field is safe before checking it.

A length field that says 10,000,000 bytes may be corrupt or malicious. Validate before allocating or reading.
`),
    code("guided-pack", "Pack and unpack a packet header", {
      prompt: "Pack version=1 and port=8080 as big-endian unsigned shorts, then unpack and print version and port.",
      instructions: [
        "Use struct.pack with format '>HH'.",
        "Unpack the bytes with the same format.",
        "Print version and port on separate lines."
      ],
      starterCode: `import struct

version = 1
port = 8080
# TODO: pack into packet, unpack back, print version and port
`,
      expectedOutput: "1\n8080",
      expectedBehaviour: "The code round-trips two unsigned short values through a binary packet.",
      hints: [
        "packet = struct.pack('>HH', version, port)",
        "version2, port2 = struct.unpack('>HH', packet)",
        "Print both values." 
      ],
      solution: {
        code: `import struct

version = 1
port = 8080
packet = struct.pack(">HH", version, port)
version2, port2 = struct.unpack(">HH", packet)
print(version2)
print(port2)`,
        explanation: "The same format is used for pack and unpack. Big-endian ('>') makes the byte order explicit, which matters for network/file formats."
      },
      support: {
        simpler: "pack builds bytes; unpack reads bytes back.",
        example: `import struct
b = struct.pack('>H', 7)
print(struct.unpack('>H', b)[0])`,
        steps: "1. Pack with '>HH'.\n2. Unpack with '>HH'.\n3. Print values."
      },
      check: {
        exactOutput: "1\n8080",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /struct\.pack/, message: "Use struct.pack()." },
          { pattern: /struct\.unpack/, message: "Use struct.unpack()." },
          { pattern: />HH/, message: "Use the big-endian unsigned-short format '>HH'." }
        ],
        sourceForbids: [],
        failure: "Pack and unpack the two values with struct using '>HH'."
      },
      explanation: "Binary formats are precise; the format string is the contract."
    }),
    code("independent-calcsize", "Validate packet size before unpacking", {
      prompt: "Complete read_port so it returns the port or 'invalid' when the packet size is wrong.",
      instructions: [
        "Use struct.calcsize('>HH') to get the expected size.",
        "Return 'invalid' if len(packet) is not the expected size.",
        "Otherwise unpack and return the port."
      ],
      starterCode: `import struct

def read_port(packet):
    # TODO: validate size, then unpack and return port
    pass

print(read_port(struct.pack('>HH', 1, 8080)))
print(read_port(b'\\x00\\x01'))`,
      expectedOutput: "8080\ninvalid",
      expectedBehaviour: "The function rejects packets with the wrong size before unpacking.",
      hints: [
        "expected = struct.calcsize('>HH')",
        "If len(packet) != expected: return 'invalid'",
        "Unpack and return the second value."
      ],
      solution: {
        code: `import struct

def read_port(packet):
    expected = struct.calcsize(">HH")
    if len(packet) != expected:
        return "invalid"
    version, port = struct.unpack(">HH", packet)
    return port

print(read_port(struct.pack(">HH", 1, 8080)))
print(read_port(b"\\x00\\x01"))`,
        explanation: "Size validation prevents struct.error and catches truncated or malformed packets early."
      },
      support: {
        simpler: "Check length before unpacking.",
        example: "if len(packet) != struct.calcsize('>HH'): return 'invalid'",
        steps: "1. Compute expected size.\n2. Reject wrong size.\n3. Unpack and return port."
      },
      check: {
        exactOutput: "8080\ninvalid",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /calcsize/, message: "Use struct.calcsize() to determine the expected packet size." },
          { pattern: /unpack/, message: "Unpack the packet after validating size." }
        ],
        sourceForbids: [],
        failure: "Validate the packet length with calcsize before unpacking."
      },
      explanation: "Binary parsing should fail clearly on bad input, not deep inside an unpack error."
    }),
    debug("debug-endian", "Fix the byte-order bug", {
      prompt: "The packet was written in network/big-endian order, but the code unpacks it as little-endian. Fix the format.",
      instructions: [
        "Use the same big-endian format for unpacking.",
        "Keep the packet bytes unchanged."
      ],
      starterCode: `import struct

packet = struct.pack(">HH", 1, 8080)
version, port = struct.unpack("<HH", packet)
print(version)
print(port)`,
      brokenCode: `import struct

packet = struct.pack(">HH", 1, 8080)
version, port = struct.unpack("<HH", packet)
print(version)
print(port)`,
      brokenOutput: "256\n36895",
      fixedOutput: "1\n8080",
      expectedOutput: "1\n8080",
      diagnosis: "The bytes were packed big-endian but unpacked little-endian, so the byte values were interpreted in the wrong order.",
      fixedCode: `import struct

packet = struct.pack(">HH", 1, 8080)
version, port = struct.unpack(">HH", packet)
print(version)
print(port)`,
      hints: [
        "The format must match on both sides.",
        "Use '>HH' for big-endian/network order."
      ],
      solution: {
        code: `import struct

packet = struct.pack(">HH", 1, 8080)
version, port = struct.unpack(">HH", packet)
print(version)
print(port)`,
        explanation: "Endianness is part of the format contract. Mixing byte orders produces wrong numbers without necessarily raising an error."
      },
      explanation: "Binary bugs can be silent: wrong endianness gives plausible-looking but incorrect values.",
      support: { simpler: "Use the same format string for pack and unpack.", example: "struct.unpack('>HH', packet)" },
      rubric: { passed: "Uses '>HH' and prints correct values.", failed: "Match the big-endian format used to pack the packet." },
      check: {
        type: "exact-output",
        exactOutput: "1\n8080",
        expectedOutput: "1\n8080",
        sourceRequires: [{ pattern: /unpack\(">HH"/, message: "Unpack using the matching big-endian format '>HH'." }],
        sourceForbids: [{ pattern: /unpack\("<HH"/, message: "Do not unpack with little-endian when the packet is big-endian." }],
        hints: ["Change <HH to >HH."]
      }
    }),
    summary("m6l7-summary", "Binary data with struct", `
\`struct\` gives precise control over binary layouts.

- Use explicit format codes and endianness.
- \`calcsize\` tells you how many bytes to expect.
- Validate size and decoded values before trusting binary input.
- Mismatched endianness can silently produce wrong values.
`),
    choice("m6l7-choice", "Byte order", {
      prompt: "Two systems exchange a binary packet. What prevents an endianness bug?",
      options: [
        { value: "agree", label: "Agree on and document one byte order, then use it in both pack and unpack", feedback: "Correct. The format contract must include endianness." },
        { value: "guess", label: "Try little-endian first and switch if values look wrong", feedback: "Guessing is unreliable and can accept wrong data." },
        { value: "text", label: "Convert the bytes to text with str()", feedback: "Binary packet bytes are not text." },
        { value: "auto", label: "struct detects endianness automatically", feedback: "struct uses the format you specify; it does not guess." }
      ],
      correct: "agree",
      explanation: "Binary interoperability depends on an explicit, shared layout contract."
    })
  ],
  commonMistakes: [
    { mistake: "Mixing endianness between writer and reader", fix: "Use the same explicit format (for example '>HH') on both sides." },
    { mistake: "Unpacking without checking length", fix: "Compare len(packet) to struct.calcsize(format) before unpacking." },
    { mistake: "Assuming decoded numeric values are valid", fix: "Validate ranges like port numbers after unpacking." }
  ],
  summary: [
    "struct packs and unpacks binary data using explicit format strings.",
    "Byte order is part of the binary contract.",
    "Validate size before unpacking and validate values after unpacking."
  ]
};
