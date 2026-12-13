export function read(id, title, body, extra = {}) {
  return { id, kind: "read", title, body, ...extra };
}

export function choice(id, title, config) {
  return { id, kind: "choice", title, ...config };
}

export function text(id, title, config) {
  return { id, kind: "text", title, ...config };
}

export function code(id, title, config) {
  return { id, kind: "code", title, ...config };
}

export function debug(id, title, config) {
  return { id, kind: "debug", title, ...config };
}

export function summary(id = "recap", title = "Common mistakes and lesson summary", body = "") {
  return { id, kind: "summary", title, body };
}