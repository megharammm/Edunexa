const HEADING = /^(#{1,6})\s+(.+?)\s*#*\s*$/;
const FENCE = /^\s*```\s*([\w+-]*)\s*$/;
const LIST = /^\s*(?:(\d+)\.\s+|[-*+]\s+)(.*)$/;
const FULL_RULE = /^\s*-{3,}\s*$/;
const PYTHON_KEYWORDS = new Set([
  "and", "as", "assert", "async", "await", "break", "class", "continue",
  "def", "del", "elif", "else", "except", "False", "finally", "for",
  "from", "global", "if", "import", "in", "is", "lambda", "nonlocal",
  "not", "or", "pass", "raise", "return", "True", "try", "while", "with",
  "yield", "None"
]);
const PYTHON_BUILTINS = new Set([
  "abs", "bool", "dict", "float", "input", "int", "len", "list", "max",
  "min", "open", "print", "range", "set", "str", "sum", "tuple", "type"
]);
const PYTHON_TOKEN =
  /"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#[^\r\n]*|\b\d+(?:\.\d+)?\b|[A-Za-z_]\w*|(?:==|!=|<=|>=|->|:=|\+=|-=|\*=|\/=|%=|\*\*|\/\/|[+\-*\/%=<>])|[\(\)\[\]\{\}\.,:;]/g;

let copyButtonCount = 0;

function safeHref(value) {
  const href = value.trim();
  if (href.startsWith("#")) return href;
  try {
    const url = new URL(href, document.baseURI);
    if (url.protocol === "https:" || url.origin === location.origin) return url.href;
  } catch {
    return null;
  }
  return null;
}

function appendInline(parent, text) {
  const tokens = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\)|https:\/\/[^\s)]+)/g;
  let cursor = 0;
  for (const match of text.matchAll(tokens)) {
    if (match.index > cursor) parent.append(document.createTextNode(text.slice(cursor, match.index)));
    const token = match[0];
    let node;
    if (token.startsWith("`")) {
      node = document.createElement("code");
      node.textContent = token.slice(1, -1);
    } else if (token.startsWith("**")) {
      node = document.createElement("strong");
      node.textContent = token.slice(2, -2);
    } else if (token.startsWith("*")) {
      node = document.createElement("em");
      node.textContent = token.slice(1, -1);
    } else {
      const markdownLink = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      const label = markdownLink ? markdownLink[1] : token;
      const rawHref = markdownLink ? markdownLink[2] : token.replace(/[.,;:!?]+$/, "");
      const href = safeHref(rawHref);
      if (!href) {
        parent.append(document.createTextNode(token));
        cursor = match.index + token.length;
        continue;
      }
      node = document.createElement("a");
      node.href = href;
      if (/^https?:\/\//i.test(rawHref)) node.target = "_blank";
      node.rel = "noopener noreferrer";
      node.textContent = label;
    }
    parent.append(node);
    cursor = match.index + token.length;
  }
  if (cursor < text.length) parent.append(document.createTextNode(text.slice(cursor)));
}

function appendPythonCode(code, source) {
  let cursor = 0;
  for (const match of source.matchAll(PYTHON_TOKEN)) {
    if (match.index > cursor) code.append(document.createTextNode(source.slice(cursor, match.index)));
    const token = match[0];
    let className = "";
    if (token.startsWith("#")) className = "lesson-token-comment";
    else if (/^(?:"|')/.test(token)) className = "lesson-token-string";
    else if (/^\d/.test(token)) className = "lesson-token-number";
    else if (PYTHON_KEYWORDS.has(token)) className = "lesson-token-keyword";
    else if (PYTHON_BUILTINS.has(token)) className = "lesson-token-builtin";
    else if (/^(?:==|!=|<=|>=|->|:=|\+=|-=|\*=|\/=|%=|\*\*|\/\/|[+\-*\/%=<>])$/.test(token)) {
      className = "lesson-token-operator";
    }

    if (className) {
      const span = document.createElement("span");
      span.className = className;
      span.textContent = token;
      code.append(span);
    } else {
      code.append(document.createTextNode(token));
    }
    cursor = match.index + token.length;
  }
  if (cursor < source.length) code.append(document.createTextNode(source.slice(cursor)));
}

export function highlightPythonCode(code, source) {
  code.replaceChildren();
  appendPythonCode(code, String(source || ""));
}

function appendCodeBlock(parent, source, language) {
  const output = /^(?:text|output|console)$/i.test(language);
  const wrapper = document.createElement("div");
  wrapper.className = output ? "lesson-output" : "lesson-code-block";
  const pre = document.createElement("pre");
  const code = document.createElement("code");
  const normalizedLanguage = language.toLowerCase();
  code.className = normalizedLanguage ? `language-${normalizedLanguage}` : "";
  if (normalizedLanguage === "python" || normalizedLanguage === "py") {
    appendPythonCode(code, source);
  } else {
    code.textContent = source;
  }
  pre.append(code);

  if (output) {
    const label = document.createElement("span");
    label.className = "lesson-output-label";
    label.textContent = "Expected output";
    wrapper.append(label, pre);
  } else {
    const toolbar = document.createElement("div");
    toolbar.className = "lesson-code-toolbar";
    const languageLabel = document.createElement("span");
    languageLabel.className = "lesson-code-language";
    languageLabel.textContent = language || "Code";
    const copy = document.createElement("button");
    copy.type = "button";
    copy.className = "lesson-copy-button";
    copy.textContent = "Copy code";
    copy.setAttribute("aria-label", `Copy code, example ${++copyButtonCount}`);
    const status = document.createElement("span");
    status.className = "lesson-copy-status";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    copy.addEventListener("click", async () => {
      copy.disabled = true;
      try {
        if (!navigator.clipboard?.writeText) {
          throw new Error("Clipboard access is not available in this browser.");
        }
        await navigator.clipboard.writeText(source);
        copy.textContent = "Copied";
        status.textContent = "Code copied to clipboard.";
      } catch {
        status.textContent = "Copy is unavailable. Select the code and copy it manually.";
      } finally {
        copy.disabled = false;
      }
    });
    toolbar.append(languageLabel, copy, status);
    wrapper.append(toolbar, pre);
  }
  parent.append(wrapper);
}

function headingMatch(line) {
  const match = line.match(HEADING);
  return match ? { level: match[1].length, text: match[2].trim() } : null;
}

function pipeCells(line) {
  const cells = [];
  let current = "";
  let escaped = false;
  for (const character of line.trim()) {
    if (character === "|" && !escaped) {
      cells.push(current.trim());
      current = "";
    } else if (character === "\\" && !escaped) {
      escaped = true;
      current += character;
    } else {
      current += character;
      escaped = false;
    }
  }
  cells.push(current.trim());
  if (cells[0] === "") cells.shift();
  if (cells[cells.length - 1] === "") cells.pop();
  return cells.map((cell) => cell.replace(/\\\|/g, "|"));
}

function isPipeSeparator(line) {
  const cells = pipeCells(line);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function columnSpans(line) {
  const matches = [...line.matchAll(/-{3,}/g)];
  return matches.length >= 2 ? matches.map((match) => [match.index, match.index + match[0].length]) : null;
}

function tableCells(line, columns) {
  return columns.map(([start, end]) => (line.slice(start, end) || "").trim());
}

function appendTable(parent, headers, rows) {
  const table = document.createElement("table");
  const thead = document.createElement("thead");
  const headerRow = document.createElement("tr");
  for (const value of headers) {
    const cell = document.createElement("th");
    cell.scope = "col";
    appendInline(cell, value);
    headerRow.append(cell);
  }
  thead.append(headerRow);
  table.append(thead);

  const tbody = document.createElement("tbody");
  for (const values of rows) {
    const row = document.createElement("tr");
    for (const value of values) {
      const cell = document.createElement("td");
      appendInline(cell, value);
      row.append(cell);
    }
    tbody.append(row);
  }
  table.append(tbody);
  parent.append(table);
}

function renderBlocks(lines, parent, start = 0, stopAtHeadingLevel = 0) {
  let index = start;
  let paragraph = [];
  const flushParagraph = () => {
    if (!paragraph.length) return;
    const text = paragraph.join(" ").trim();
    paragraph = [];
    const hint = text.match(/^\*\*Hints?:\*\*\s*(.*)$/i);
    if (hint) {
      const details = document.createElement("details");
      details.className = "lesson-disclosure";
      const summary = document.createElement("summary");
      summary.textContent = /^\*\*Hints:/i.test(text) ? "Hints" : "Hint";
      const content = document.createElement("div");
      content.className = "lesson-disclosure-content";
      const body = document.createElement("p");
      appendInline(body, hint[1]);
      content.append(body);
      details.append(summary, content);
      parent.append(details);
      return;
    }
    const block = document.createElement("p");
    appendInline(block, text);
    parent.append(block);
  };

  while (index < lines.length) {
    const line = lines[index];
    const heading = headingMatch(line);
    if (stopAtHeadingLevel && heading && heading.level <= stopAtHeadingLevel) break;
    if (!line.trim()) {
      flushParagraph();
      index += 1;
      continue;
    }

    if (FULL_RULE.test(line) && index + 2 < lines.length && columnSpans(lines[index + 2])) {
      flushParagraph();
      index += 1;
      continue;
    }

    if (line.includes("|") && index + 1 < lines.length && isPipeSeparator(lines[index + 1])) {
      flushParagraph();
      const headers = pipeCells(line);
      const rows = [];
      index += 2;
      while (index < lines.length && lines[index].trim() && lines[index].includes("|")) {
        rows.push(pipeCells(lines[index]));
        index += 1;
      }
      appendTable(parent, headers, rows);
      continue;
    }

    if (!FULL_RULE.test(line) && index + 1 < lines.length) {
      const columns = columnSpans(lines[index + 1]);
      if (columns) {
        flushParagraph();
        const headers = tableCells(line, columns);
        const rows = [];
        index += 2;
        while (index < lines.length && lines[index].trim() && !FULL_RULE.test(lines[index]) && !headingMatch(lines[index])) {
          const cells = tableCells(lines[index], columns);
          if (cells.every((cell) => !cell)) {
            index += 1;
            continue;
          }
          if (!cells[0] && rows.length) {
            cells.forEach((cell, cellIndex) => {
              if (cell) rows[rows.length - 1][cellIndex] = `${rows[rows.length - 1][cellIndex]} ${cell}`.trim();
            });
          } else {
            rows.push(cells);
          }
          index += 1;
        }
        if (index < lines.length && FULL_RULE.test(lines[index])) index += 1;
        appendTable(parent, headers, rows);
        continue;
      }
    }

    const fence = line.match(FENCE);
    if (fence) {
      flushParagraph();
      const codeLines = [];
      index += 1;
      while (index < lines.length && !/^\s*```\s*$/.test(lines[index])) {
        codeLines.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) index += 1;
      appendCodeBlock(parent, codeLines.join("\n"), fence[1] || "");
      continue;
    }

    if (heading) {
      flushParagraph();
      if (/^(hints?|solutions)$/i.test(heading.text)) {
        const details = document.createElement("details");
        details.className = "lesson-disclosure";
        const summary = document.createElement("summary");
        summary.textContent = heading.text;
        const content = document.createElement("div");
        content.className = "lesson-disclosure-content";
        details.append(summary, content);
        parent.append(details);
        index = renderBlocks(lines, content, index + 1, heading.level);
        continue;
      }
      const element = document.createElement(`h${Math.min(6, heading.level + 1)}`);
      appendInline(element, heading.text);
      parent.append(element);
      index += 1;
      continue;
    }

    const listMatch = line.match(LIST);
    if (listMatch) {
      flushParagraph();
      const ordered = Boolean(listMatch[1]);
      const list = document.createElement(ordered ? "ol" : "ul");
      if (ordered && Number(listMatch[1]) !== 1) list.start = Number(listMatch[1]);
      while (index < lines.length) {
        const item = lines[index].match(LIST);
        if (!item || Boolean(item[1]) !== ordered) break;
        const node = document.createElement("li");
        appendInline(node, item[2]);
        list.append(node);
        index += 1;
      }
      parent.append(list);
      continue;
    }

    if (/^\s*>/.test(line)) {
      flushParagraph();
      const quoteLines = [];
      while (index < lines.length && /^\s*>/.test(lines[index])) {
        quoteLines.push(lines[index].replace(/^\s*>\s?/, "").trim());
        index += 1;
      }
      const quoteText = quoteLines.join(" ");
      const callout = quoteText.match(/^(Important|Remember|Tip|Warning|Try it yourself):\s*(.*)$/i);
      if (callout) {
        const note = document.createElement("aside");
        note.className = "lesson-callout";
        note.setAttribute("role", "note");
        const label = document.createElement("span");
        label.className = "lesson-callout-label";
        label.textContent = callout[1];
        const block = document.createElement("p");
        block.append(label, document.createTextNode(`: ${callout[2]}`));
        note.append(block);
        parent.append(note);
      } else {
        const quote = document.createElement("blockquote");
        const block = document.createElement("p");
        appendInline(block, quoteText);
        quote.append(block);
        parent.append(quote);
      }
      continue;
    }

    if (/^\s*(?:-{3,}|_{3,}|\*{3,})\s*$/.test(line)) {
      flushParagraph();
      parent.append(document.createElement("hr"));
      index += 1;
      continue;
    }

    paragraph.push(line.trim());
    index += 1;
  }
  flushParagraph();
  return index;
}

export function renderLessonMarkdown(markdown) {
  copyButtonCount = 0;
  const content = document.createElement("div");
  content.className = "lesson-markdown";
  renderBlocks(String(markdown || "").replace(/\r\n?/g, "\n").split("\n"), content);
  return content;
}
