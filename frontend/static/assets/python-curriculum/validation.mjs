const ERROR_HINTS = [
  [/IndentationError|unexpected indent|expected an indented block/i, "Check the spaces at the start of the line. Python uses indentation to decide which lines belong to a block."],
  [/PermissionError.*beginner-safe/i, "This practice runner only allows the functions introduced so far. Check spelling and capitalisation; the output function is print, all lowercase."],
  [/SyntaxError.*(?:unterminated|EOL|string literal)|unterminated string/i, "A quotation mark is probably missing. Every opening quote needs a matching closing quote."],
  [/SyntaxError.*(?:was never closed|\)|\])|unexpected EOF/i, "A bracket is probably missing. Check that every opening parenthesis has a closing parenthesis."],
  [/NameError.*name ['\"]?(Print|Println|PRINT)/i, "Python is case-sensitive. The built-in function is spelled print, with a lowercase p."],
  [/NameError/i, "Python does not recognise a name in your code. Check spelling, capitalisation, and whether you wrapped text in quotes."],
  [/TypeError/i, "The values and the operation do not match. Check whether you are mixing text and numbers or missing quotation marks."],
  [/ZeroDivisionError/i, "A calculation tried to divide by zero. Check the values used in the division."]
];

export function normalizeOutput(value) {
  return String(value ?? "").replace(/\r\n?/g, "\n").replace(/\n+$/g, "");
}

export function normalizeAnswer(value) {
  return String(value ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

export function pythonErrorFeedback(error, activity = {}, source = "") {
  const text = String(error || "Unknown Python error");
  if (/PermissionError/.test(text) && /\bPrint\s*\(/.test(String(source || ""))) {
    return "Python is case-sensitive. Print with a capital P is not the built-in function; write print with a lowercase p and run the program again.";
  }
  for (const [pattern, hint] of ERROR_HINTS) {
    if (pattern.test(text)) {
      return `Python stopped with an error. ${hint} The error message says: ${text.split("\n").filter(Boolean).slice(-1)[0] || text}`;
    }
  }
  return `Python stopped with an error. Read the last line of the message first: ${text.split("\n").filter(Boolean).slice(-1)[0] || text}`;
}

function firstDifference(expected, actual) {
  const expectedLines = expected.split("\n");
  const actualLines = actual.split("\n");
  for (let index = 0; index < Math.max(expectedLines.length, actualLines.length); index += 1) {
    if (expectedLines[index] !== actualLines[index]) {
      return {
        line: index + 1,
        expectedLine: expectedLines[index] ?? "(no line)",
        actualLine: actualLines[index] ?? "(no line)"
      };
    }
  }
  return null;
}

function exactOutputFeedback(expected, actual) {
  if (!actual.trim()) {
    return "The console is empty. Your code ran, but it did not print anything. Add a print() statement and run it again.";
  }
  if (actual.toLowerCase() === expected.toLowerCase() && actual !== expected) {
    return "The words are right, but the capitalisation is different. Python output is case-sensitive, so Hello and hello are not the same.";
  }
  const difference = firstDifference(expected, actual);
  if (difference) {
    return `Your output differs at line ${difference.line}. Expected "${difference.expectedLine}" but the console shows "${difference.actualLine}". Check spelling, spaces, punctuation, and the order of your print() statements.`;
  }
  return "Your output is close, but it does not match exactly. Compare the expected and actual panels line by line.";
}

function countComments(source) {
  return String(source || "").split(/\r?\n/).filter((line) => /^\s*#\s*\S/.test(line)).length;
}

function countPrintCalls(source) {
  return [...String(source || "").matchAll(/\bprint\s*\(/g)].length;
}

function sourceRuleFeedback(rule) {
  return rule.message || "Your code is missing a required part of this task.";
}

export function validateChoice(activity, answer) {
  const selected = String(answer ?? "");
  if (selected === activity.correct) {
    return { passed: true, feedback: activity.explanation };
  }
  const option = (activity.options || []).find((item) => item.value === selected);
  return {
    passed: false,
    feedback: option?.feedback
      || activity.wrongFeedback
      || "That choice does not fit this situation. Review the explanation and compare each option with the rule being tested."
  };
}

export function validateText(activity, answer) {
  const normalized = normalizeAnswer(answer);
  if (!normalized) {
    return { passed: false, feedback: activity.emptyFeedback || "Write an answer before checking it." };
  }
  if (typeof activity.validateAnswer === "function") {
    const result = activity.validateAnswer(normalized, String(answer ?? ""));
    if (result === true) return { passed: true, feedback: activity.explanation };
    if (result && typeof result === "object") return result;
    return {
      passed: false,
      feedback: activity.wrongFeedback || "That answer does not include the idea this task is checking. Re-read the prompt and try again."
    };
  }
  const accepted = (activity.accepted || []).map(normalizeAnswer);
  if (accepted.includes(normalized)) {
    return { passed: true, feedback: activity.explanation };
  }
  return {
    passed: false,
    feedback: activity.wrongFeedback || "That answer does not match yet. Compare it with the wording used in the lesson, then try again."
  };
}

export function validateCode(activity, { source = "", output = "", error = "" } = {}) {
  if (error) {
    return { passed: false, feedback: pythonErrorFeedback(error, activity, source), error: true };
  }

  const check = activity.check || {};
  const normalized = normalizeOutput(output);

  if (typeof check.custom === "function") {
    const custom = check.custom(String(source || ""), normalized);
    if (custom === true) return { passed: true, feedback: activity.explanation };
    if (custom && typeof custom === "object") return custom;
  }

  if (check.exactOutput !== undefined) {
    const expected = normalizeOutput(check.exactOutput);
    if (normalized !== expected) {
      return { passed: false, feedback: exactOutputFeedback(expected, normalized) };
    }
  }

  if (Array.isArray(check.outputIncludes)) {
    for (const line of check.outputIncludes) {
      if (!normalized.includes(String(line))) {
        return {
          passed: false,
          feedback: `The console should contain "${line}". Check that your print() statement uses that exact text.`
        };
      }
    }
  }

  if (check.outputPattern) {
    const pattern = check.outputPattern instanceof RegExp
      ? check.outputPattern
      : new RegExp(check.outputPattern);
    if (!pattern.test(normalized)) {
      return {
        passed: false,
        feedback: check.patternMessage || "The console output does not have the expected form yet. Compare it with the example and check spelling and punctuation."
      };
    }
  }

  if (Number.isInteger(check.minOutputLines) && normalized.split("\n").filter((line) => line.trim()).length < check.minOutputLines) {
    return {
      passed: false,
      feedback: `Print at least ${check.minOutputLines} separate lines. Use one print() call for each line.`
    };
  }

  for (const rule of check.sourceRequires || []) {
    if (!rule.pattern.test(String(source || ""))) {
      return { passed: false, feedback: sourceRuleFeedback(rule) };
    }
  }

  for (const rule of check.sourceForbids || []) {
    if (rule.pattern.test(String(source || ""))) {
      return { passed: false, feedback: sourceRuleFeedback(rule) };
    }
  }

  if (Number.isInteger(check.minComments) && countComments(source) < check.minComments) {
    return {
      passed: false,
      feedback: `Add at least ${check.minComments} non-empty comment${check.minComments === 1 ? "" : "s"} beginning with #. A comment explains the code; it does not appear in the output.`
    };
  }

  if (Number.isInteger(check.minPrintCalls) && countPrintCalls(source) < check.minPrintCalls) {
    return {
      passed: false,
      feedback: `Use print() at least ${check.minPrintCalls} times so the required output appears.`
    };
  }

  return {
    passed: true,
    feedback: activity.explanation
  };
}

export function validateActivity(activity, payload = {}) {
  if (activity.kind === "choice" || activity.kind === "review") return validateChoice(activity, payload.answer);
  if (activity.kind === "text") return validateText(activity, payload.answer);
  if (activity.kind === "code" || activity.kind === "debug") return validateCode(activity, payload);
  return { passed: false, feedback: "This activity has no checker." };
}

export function isLessonComplete(lesson, progress) {
  const required = lesson.steps.filter((step) => step.required !== false);
  return required.every((step) => progress?.completedStepIds?.includes(step.id));
}
