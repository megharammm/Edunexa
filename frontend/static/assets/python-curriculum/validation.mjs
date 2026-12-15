// Each entry explains what happened, why, and what to check next. The order
// matters: the most specific pattern must win before a broader one.
const ERROR_HINTS = [
  [/TooMuchOutput|too much output/i, "A loop printed line after line without finishing, so the run was stopped at the output limit.", "Make the loop finish, or move the final print() outside the loop so it runs once. Check the print() indentation."],
  [/ran for too long/i, "The program did not finish because a loop condition never became False.", "Make sure the value tested by the loop changes on every pass, inside the indented block."],
  [/range\(\) arg 3 must not be zero/i, "range() was given a step of 0, so every pass would produce the same value forever.", "Use a non-zero step such as range(1, 5, 1); step -1 counts down."],
  [/IndentationError|unexpected indent|expected an indented block/i, "The spaces at the start of a line do not match the block structure.", "Indent the line after a colon by four spaces, and keep every line in the same block aligned."],
  [/PermissionError.*beginner-safe/i, "This practice runner only allows the functions introduced so far.", "Check spelling and capitalisation. The output function is print, all lowercase."],
  [/SyntaxError.*(?:unterminated|EOL|string literal)|unterminated string/i, "A quotation mark is missing, so Python kept reading text until the line ended.", "Give every opening quote a matching closing quote of the same kind."],
  [/SyntaxError.*(?:was never closed|\)|\])|unexpected EOF/i, "A bracket was opened but never closed, so Python reached the end of the file still waiting.", "Count the opening and closing parentheses on the reported line."],
  [/SyntaxError.*expected ':'/i, "A line that starts a block is missing its colon.", "End the if, elif, else, for, while or def line with a colon."],
  [/NameError.*name ['\"]?(Print|Println|PRINT)/i, "Python is case-sensitive, so Print is a different name from print.", "Write the built-in function as print with a lowercase p."],
  [/NameError/i, "Python does not recognise a name in your code. It was never assigned, or it is spelled differently.", "Check spelling and capitalisation, and put text inside quotes."],
  [/KeyError/i, "A dictionary key does not exist, so there is no value to read.", "Print the dictionary's keys or use .get(key, default) for keys that may be missing."],
  [/IndexError/i, "A list index points outside the list.", "Remember that the first item is index 0 and the last is len(list) - 1."],
  [/TypeError/i, "The values and the operation do not match. Python cannot combine these types.", "Check whether you are mixing text and numbers, and convert with str() or int() when needed."],
  [/ZeroDivisionError/i, "A calculation tried to divide by zero, which has no defined result.", "Check the value used as the divisor before dividing."]
];

export function normalizeOutput(value) {
  return String(value ?? "").replace(/\r\n?/g, "\n").replace(/\n+$/g, "");
}

export function normalizeAnswer(value) {
  return String(value ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

export function pythonErrorFeedback(error, activity = {}, source = "") {
  const text = String(error || "Unknown Python error");
  const lastLine = text.split("\n").filter(Boolean).slice(-1)[0] || text;
  const sourceText = String(source || "");
  if (/PermissionError/.test(text) && /\bPrint\s*\(/.test(sourceText)) {
    return [
      "Python stopped with an error.",
      "",
      "What happened: Python is case-sensitive, so Print is not the built-in function.",
      "What to check: write print with a lowercase p, then run the program again.",
      "",
      `The error message says: ${lastLine}`
    ].join("\n");
  }
  let where = "";
  const lineMatch = text.match(/\bline (\d+)\b/i);
  if (lineMatch) {
    where = `Where: line ${lineMatch[1]}\n`;
  } else {
    const offsetMatch = text.match(/byte offset (\d+)/i);
    if (offsetMatch && sourceText) {
      const effective = sourceText.replace(/\s+$/, "");
      const clamped = Math.min(Number(offsetMatch[1]), effective.length);
      const effectiveLines = effective.split("\n");
      let line = effective.slice(0, clamped).split("\n").length;
      while (line > 1 && !(effectiveLines[line - 1] || "").trim()) line -= 1;
      where = `Where: line ${line} (from byte offset ${offsetMatch[1]})\n`;
    }
  }
  for (const [pattern, why, check] of ERROR_HINTS) {
    if (pattern.test(text)) {
      return [
        "Python stopped with an error.",
        "",
        `What happened: ${why}`,
        `Why it matters: ${check}`,
        where.trimEnd(),
        `The error message says: ${lastLine}`,
        "",
        "Change one thing, then run the program again."
      ].join("\n").replace(/\n{3,}/g, "\n\n").trim();
    }
  }
  return [
    "Python stopped with an error.",
    "",
    "What happened: Python could not run the program as written.",
    "What to check: read the last line of the message, then look at the line it names.",
    where.trimEnd(),
    `The error message says: ${lastLine}`
  ].filter(Boolean).join("\n");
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
    if (difference.actualLine === "(no line)") {
      return `Your output stopped early at line ${difference.line}. Expected "${difference.expectedLine}" but the console shows nothing there. Check that every expected line has a print() and that no condition or break skips the last ones.`;
    }
    if (difference.expectedLine === "(no line)") {
      return `Your output has extra lines beyond the expected output. Line ${difference.line} shows "${difference.actualLine}" but nothing is expected there. Move that print() outside the loop, or stop the loop so the extra line is never printed.`;
    }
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
    return { passed: true, feedback: /^correct/i.test(activity.explanation || "") ? activity.explanation : `Correct. ${activity.explanation}` };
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
    if (result === true) return { passed: true, feedback: /^correct/i.test(activity.explanation || "") ? activity.explanation : `Correct. ${activity.explanation}` };
    if (result && typeof result === "object") return result;
    return {
      passed: false,
      feedback: activity.wrongFeedback || "That answer does not include the idea this task is checking. Re-read the prompt and try again."
    };
  }
  const accepted = (activity.accepted || []).map(normalizeAnswer);
  if (accepted.includes(normalized)) {
    return { passed: true, feedback: /^correct/i.test(activity.explanation || "") ? activity.explanation : `Correct. ${activity.explanation}` };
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
    if (custom === true) return { passed: true, feedback: /^correct/i.test(activity.explanation || "") ? activity.explanation : `Correct. ${activity.explanation}` };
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
