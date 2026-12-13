import { loadPyodide } from "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs";

const PYODIDE_INDEX_URL = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";
const MAX_OUTPUT_LENGTH = 20000;
let channel = null;
let pyodide = null;

function send(type, payload = {}) {
  if (!channel) return;
  self.postMessage({ type, channel, ...payload });
}

function outputCapture() {
  const decoder = new TextDecoder();
  let value = "";
  let truncated = false;
  return {
    write(buffer) {
      const decoded = decoder.decode(buffer, { stream: true });
      const remaining = MAX_OUTPUT_LENGTH - value.length;
      if (remaining > 0) value += decoded.slice(0, remaining);
      if (decoded.length > remaining) truncated = true;
      return buffer.length;
    },
    finish() {
      value += decoder.decode();
      return `${value}${truncated ? "\n[Output truncated]" : ""}`;
    }
  };
}

function errorText(error) {
  const text = String(error?.message || error || "Unknown Python error");
  const lines = text.split("\n");
  const studentFrame = lines.findIndex((line) => line.includes("<student-code>"));
  if (studentFrame >= 0) return lines.slice(studentFrame).join("\n").slice(0, 4000);
  const nonEmpty = lines.filter((line) => line.trim());
  return (nonEmpty[nonEmpty.length - 1] || text).slice(0, 4000);
}

async function initialize() {
  try {
    pyodide = await loadPyodide({ indexURL: PYODIDE_INDEX_URL });
    pyodide.setStdin({ error: true });
    send("ready");
  } catch (error) {
    send("initialization-error", {
      error: `Python could not be loaded. Check your internet connection and try again. ${errorText(error)}`
    });
  }
}

async function runPython({ id, source }) {
  if (!pyodide) {
    send("result", {
      id,
      result: { ok: false, stdout: "", stderr: "", error: "The Python runtime is not ready." }
    });
    return;
  }
  if (typeof source !== "string" || source.length > 20000) {
    send("result", {
      id,
      result: { ok: false, stdout: "", stderr: "", error: "The Python program is too long." }
    });
    return;
  }

  const stdout = outputCapture();
  const stderr = outputCapture();
  pyodide.setStdout({ write: (buffer) => stdout.write(buffer) });
  pyodide.setStderr({ write: (buffer) => stderr.write(buffer) });
  let error = "";

  try {
    pyodide.globals.set("__edunexa_student_source__", source);
    await pyodide.runPythonAsync(`
import ast as __edunexa_ast
__edunexa_tree = __edunexa_ast.parse(__edunexa_student_source__, filename="<student-code>")
__edunexa_allowed_nodes = {
    __edunexa_ast.Module, __edunexa_ast.Expr, __edunexa_ast.Assign,
    __edunexa_ast.AnnAssign, __edunexa_ast.Name,
    __edunexa_ast.Load, __edunexa_ast.Store, __edunexa_ast.Constant,
    __edunexa_ast.Call, __edunexa_ast.keyword, __edunexa_ast.UnaryOp,
    __edunexa_ast.UAdd, __edunexa_ast.USub, __edunexa_ast.Not,
    __edunexa_ast.Compare, __edunexa_ast.Eq, __edunexa_ast.NotEq,
    __edunexa_ast.Lt, __edunexa_ast.LtE, __edunexa_ast.Gt,
    __edunexa_ast.GtE, __edunexa_ast.BoolOp, __edunexa_ast.And,
    __edunexa_ast.Or, __edunexa_ast.If, __edunexa_ast.IfExp,
}
__edunexa_safe_builtins = {
    "print": print, "str": str, "int": int, "float": float,
    "bool": bool, "len": len, "abs": abs, "round": round,
}
__edunexa_allowed_calls = set(__edunexa_safe_builtins)
__edunexa_node_count = 0
for __edunexa_node in __edunexa_ast.walk(__edunexa_tree):
    __edunexa_node_count += 1
    if __edunexa_node_count > 1000:
        raise PermissionError("This program has too many syntax elements for the beginner workspace.")
    if type(__edunexa_node) not in __edunexa_allowed_nodes:
        raise PermissionError("This workspace supports simple values, assignments, and conditionals, but not imports, loops, arithmetic, or attribute access.")
    if isinstance(__edunexa_node, __edunexa_ast.Name) and __edunexa_node.id.startswith("__"):
        raise PermissionError("Names beginning with double underscores are reserved in this workspace.")
    if isinstance(__edunexa_node, __edunexa_ast.Call):
        if not isinstance(__edunexa_node.func, __edunexa_ast.Name):
            raise PermissionError("Use only the provided beginner-safe Python functions.")
        if any(__edunexa_keyword.arg not in {"sep", "end"} for __edunexa_keyword in __edunexa_node.keywords):
            raise PermissionError("Only the sep and end print() options are available.")
__edunexa_scope = {"__name__": "__main__", "__builtins__": __edunexa_safe_builtins}
exec(compile(__edunexa_student_source__, "<student-code>", "exec"), __edunexa_scope)
`);
  } catch (caught) {
    error = errorText(caught);
  } finally {
    pyodide.runPython(`
globals().pop("__edunexa_student_source__", None)
globals().pop("__edunexa_ast", None)
globals().pop("__edunexa_tree", None)
globals().pop("__edunexa_allowed_nodes", None)
globals().pop("__edunexa_safe_builtins", None)
globals().pop("__edunexa_allowed_calls", None)
globals().pop("__edunexa_node", None)
globals().pop("__edunexa_keyword", None)
globals().pop("__edunexa_scope", None)
globals().pop("__edunexa_node_count", None)
`);
  }

  send("result", {
    id,
    result: {
      ok: !error,
      stdout: stdout.finish(),
      stderr: stderr.finish(),
      error
    }
  });
}

self.addEventListener("message", (event) => {
  const message = event.data;
  if (message?.type === "initialize" && typeof message.channel === "string" && !channel) {
    channel = message.channel;
    void initialize();
    return;
  }
  if (
    message?.type === "run"
    && message.channel === channel
    && Number.isInteger(message.id)
  ) {
    void runPython(message);
  }
});
