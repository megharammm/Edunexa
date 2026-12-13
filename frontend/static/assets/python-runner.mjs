import { MAX_STUDENT_CODE_LENGTH } from "./python-learning.mjs";

const EXECUTION_TIMEOUT_MS = 7000;
const INITIALIZATION_TIMEOUT_MS = 60000;

function createChannelToken() {
  const values = crypto.getRandomValues(new Uint32Array(4));
  return [...values].map((value) => value.toString(16)).join("");
}

export function createPythonRunner() {
  let worker = null;
  let channel = null;
  let readyPromise = null;
  let readyResolve = null;
  let pendingRun = null;
  let nextRunId = 0;
  let disposed = false;

  function clearWorker(candidate = worker) {
    if (!candidate) return;
    candidate.terminate();
    if (worker === candidate) {
      const resolveReady = readyResolve;
      worker = null;
      channel = null;
      readyPromise = null;
      readyResolve = null;
      resolveReady?.({ ok: false, error: "The Python runtime was stopped." });
    }
  }

  function failWorker(candidate, message) {
    if (worker !== candidate) return;
    const resolveReady = readyResolve;
    const currentRun = pendingRun;
    pendingRun = null;
    clearWorker(candidate);
    if (resolveReady) resolveReady({ ok: false, error: message });
    if (currentRun) {
      clearTimeout(currentRun.timer);
      currentRun.resolve({ ok: false, error: message });
    }
  }

  function startWorker() {
    if (disposed) return Promise.resolve({ ok: false, error: "The Python runtime has been closed." });
    if (worker) return readyPromise;

    let candidate;
    try {
      candidate = new Worker(
        new URL("./python-execution.worker.mjs", import.meta.url),
        { type: "module", name: "edunexa-python-runner" }
      );
    } catch (error) {
      return Promise.resolve({
        ok: false,
        error: `This browser could not start the Python worker: ${error.message}`
      });
    }
    worker = candidate;
    channel = createChannelToken();
    const workerChannel = channel;

    readyPromise = new Promise((resolve) => {
      readyResolve = resolve;
      const initializationTimer = setTimeout(() => {
        failWorker(candidate, "The Python runtime took too long to load. Check your connection and try again.");
      }, INITIALIZATION_TIMEOUT_MS);

      candidate.addEventListener("message", (event) => {
        const message = event.data;
        if (worker !== candidate || message?.channel !== workerChannel) return;
        if (message.type === "ready") {
          clearTimeout(initializationTimer);
          const resolveInitialization = readyResolve;
          readyResolve = null;
          resolveInitialization?.({ ok: true });
          return;
        }
        if (message.type === "initialization-error") {
          clearTimeout(initializationTimer);
          failWorker(candidate, message.error || "The Python runtime could not be initialized.");
          return;
        }
        if (message.type === "result" && pendingRun?.id === message.id) {
          const currentRun = pendingRun;
          pendingRun = null;
          clearTimeout(currentRun.timer);
          currentRun.resolve(message.result);
        }
      });
      candidate.addEventListener("error", (event) => {
        clearTimeout(initializationTimer);
        failWorker(
          candidate,
          `The Python worker stopped unexpectedly: ${event.message || "unknown worker error"}`
        );
      });
      candidate.addEventListener("messageerror", () => {
        failWorker(candidate, "The Python worker returned data the browser could not read.");
      });
      candidate.postMessage({ type: "initialize", channel: workerChannel });
    });

    return readyPromise;
  }

  async function run(source) {
    if (disposed) return { ok: false, stdout: "", stderr: "", error: "The Python runtime has been closed." };
    if (typeof source !== "string" || source.length > MAX_STUDENT_CODE_LENGTH) {
      return {
        ok: false,
        stdout: "",
        stderr: "",
        error: `Keep your Python program under ${MAX_STUDENT_CODE_LENGTH.toLocaleString()} characters.`
      };
    }
    if (pendingRun) {
      return { ok: false, stdout: "", stderr: "", error: "A Python run is already in progress." };
    }

    const ready = await startWorker();
    if (!ready.ok) return { ok: false, stdout: "", stderr: "", error: ready.error };
    if (disposed || !worker || !channel) {
      return { ok: false, stdout: "", stderr: "", error: "The Python runtime was closed before execution." };
    }

    const candidate = worker;
    const workerChannel = channel;
    const id = ++nextRunId;
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        if (pendingRun?.id !== id) return;
        pendingRun = null;
        clearWorker(candidate);
        resolve({
          ok: false,
          stdout: "",
          stderr: "",
          error: "Your program ran for too long and was stopped. Try a smaller or simpler task."
        });
      }, EXECUTION_TIMEOUT_MS);
      pendingRun = { id, resolve, timer };
      candidate.postMessage({ type: "run", channel: workerChannel, id, source });
    });
  }

  function cancel() {
    const currentRun = pendingRun;
    pendingRun = null;
    if (worker) clearWorker(worker);
    if (currentRun) {
      clearTimeout(currentRun.timer);
      currentRun.resolve({
        ok: false,
        stdout: "",
        stderr: "",
        error: "Execution was stopped because you left the Python workspace."
      });
    }
  }

  function dispose() {
    disposed = true;
    cancel();
  }

  return { run, cancel, dispose };
}
