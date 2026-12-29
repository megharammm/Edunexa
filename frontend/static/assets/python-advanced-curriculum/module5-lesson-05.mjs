// Python Advanced - Module 5, Lesson 5: The Optimisation Workflow
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "The Optimisation Workflow",
  minutes: 30,
  objectives: [
    "Apply a disciplined measure-change-measure optimisation loop.",
    "Use a baseline to decide whether a change is worth keeping.",
    "Combine algorithmic and profiling evidence when choosing a fix.",
    "Avoid premature optimisation by defining a clear performance goal."
  ],
  prerequisites: [
    "Module 5, Lessons 1-4."
  ],
  steps: [
    read("hook", "Optimisation is an experiment", `
An optimisation is a hypothesis: "if I change this, the workload will be faster or use less memory without breaking behaviour."

Treat it like an experiment.

- **Baseline:** measure the current version.
- **Hypothesis:** name the bottleneck and why the change should help.
- **Change:** make one focused change.
- **Result:** measure again.
- **Decision:** keep it if it helps enough, revert it if it does not.

This prevents a common failure mode: stacking several guesses together until the code is complex and nobody knows which change mattered.
`),
    read("workflow", "A practical checklist", `
Before editing code, write down:

\`\`\`text
Workload: which input / command / request matters?
Metric: time, peak memory, throughput, latency?
Baseline: what is the current number?
Target: what is "good enough"?
\`\`\`

Then profile or inspect the hotspot. Pick one fix that matches the cause:

- repeated scans -> better data structure;
- repeated expensive calls with same input -> cache;
- avoidable allocations -> stream/join/reuse;
- slow Python loop over CPU-heavy numeric work -> consider specialised library or algorithm (only when appropriate).

After the change, rerun the same workload. If the result is not clearly better, keep the simpler code.
`),
    read("keep", "When not to optimise", `
Some code should not be optimised.

- If it runs once at startup and takes 10 ms, readability wins.
- If the hotspot is I/O wait, CPU micro-optimisations will not help.
- If a cache has no invalidation story, it may trade speed for wrong results.
- If the optimisation makes correctness harder to prove, the cost may be too high.

The goal is not "fastest possible code". The goal is "fast enough for the real workload, with behaviour we still trust".
`),
    code("guided-benchmark", "Compare baseline and candidate", {
      prompt: "Complete the function so it returns a report dict with baseline, candidate and improved keys.",
      instructions: [
        "Compute improved as candidate < baseline.",
        "Return a dict with keys 'baseline', 'candidate', and 'improved'.",
        "Do not print inside the function; use the provided print."
      ],
      starterCode: `def compare(baseline_ms, candidate_ms):
    # TODO: return a report dict
    pass

report = compare(120.0, 80.0)
print(report["baseline"])
print(report["candidate"])
print(report["improved"])`,
      expectedOutput: "120.0\n80.0\nTrue",
      expectedBehaviour: "The function packages a before/after comparison into a clear report structure.",
      hints: [
        "improved is a boolean comparison: candidate_ms < baseline_ms.",
        "Return a dict literal with the three required keys.",
        "Keep the numeric values as given."
      ],
      solution: {
        code: `def compare(baseline_ms, candidate_ms):
    return {
        "baseline": baseline_ms,
        "candidate": candidate_ms,
        "improved": candidate_ms < baseline_ms,
    }

report = compare(120.0, 80.0)
print(report["baseline"])
print(report["candidate"])
print(report["improved"])`,
        explanation: "A small explicit report makes the decision visible. The improvement check is based on measured numbers, not a guess."
      },
      support: {
        simpler: "Return a dict with the values you want to compare.",
        example: `return {"baseline": baseline_ms, "candidate": candidate_ms, "improved": candidate_ms < baseline_ms}`,
        steps: "1. Build the dict.\n2. Compute improved.\n3. Return it."
      },
      check: {
        exactOutput: "120.0\n80.0\nTrue",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 3,
        sourceRequires: [
          { pattern: /def\s+compare/, message: "Define compare(baseline_ms, candidate_ms)." },
          { pattern: /"improved"/, message: "Include an 'improved' key in the report." },
          { pattern: /candidate_ms\s*<\s*baseline_ms/, message: "Compute improved from the measured values." }
        ],
        sourceForbids: [],
        failure: "Return a dict containing baseline, candidate and improved based on the two measurements."
      },
      explanation: "The workflow ends with a decision. A measured regression means the 'optimisation' should be reverted."
    }),
    code("independent-cache-choice", "Apply the right small optimisation", {
      prompt: "Use lru_cache to make repeated Fibonacci lookups fast while keeping the function recursive.",
      instructions: [
        "Import lru_cache from functools.",
        "Decorate fib with @lru_cache(maxsize=None).",
        "Keep the recursive implementation and print fib(30)."
      ],
      starterCode: `# TODO: import lru_cache

# TODO: decorate fib
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)

print(fib(30))`,
      expectedOutput: "832040",
      expectedBehaviour: "The cached version reuses previous Fibonacci results, turning an exponential number of calls into a linear set of cached computations.",
      hints: [
        "The import is from functools import lru_cache.",
        "Put @lru_cache(maxsize=None) directly above def fib.",
        "Do not remove the recursive return."
      ],
      solution: {
        code: `from functools import lru_cache

@lru_cache(maxsize=None)
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)

print(fib(30))`,
        explanation: "Caching matches this bottleneck: the same subproblems are recomputed many times. The workflow is still the same - this is worth keeping because the repeated work is the measured cause."
      },
      support: {
        simpler: "lru_cache memoizes function results by arguments.",
        example: `from functools import lru_cache

@lru_cache(maxsize=None)
def f(x):
    return x`,
        steps: "1. Import lru_cache.\n2. Decorate fib.\n3. Keep the recursive body.\n4. Print fib(30)."
      },
      check: {
        exactOutput: "832040",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /from\s+functools\s+import\s+lru_cache/, message: "Import lru_cache from functools." },
          { pattern: /@lru_cache\(maxsize=None\)/, message: "Decorate fib with @lru_cache(maxsize=None)." }
        ],
        sourceForbids: [],
        failure: "Decorate the recursive fib with lru_cache(maxsize=None) and print fib(30)."
      },
      explanation: "Caching is powerful when repeated identical calls are the real cost. It is the wrong tool when inputs are rarely repeated or results must stay fresh."
    }),
    debug("debug-premature", "Fix a broken 'optimisation'", {
      prompt: "Someone tried to optimise by caching a function that depends on a changing value, but they cached the wrong thing and broke the result. Fix it so the function returns the current total.",
      instructions: [
        "Remove the incorrect global cache.",
        "Compute the total from the current values list each call.",
        "Keep the function name and output the same."
      ],
      starterCode: `values = [10, 20]
cached = sum(values)

def total():
    return cached

print(total())
values.append(5)
print(total())`,
      brokenCode: `values = [10, 20]
cached = sum(values)

def total():
    return cached

print(total())
values.append(5)
print(total())`,
      brokenOutput: "30\n30",
      fixedOutput: "30\n35",
      expectedOutput: "30\n35",
      diagnosis: "The 'optimisation' freezes an old result. Because the input list changes, returning cached ignores the new state and produces the wrong answer.",
      fixedCode: `values = [10, 20]

def total():
    return sum(values)

print(total())
values.append(5)
print(total())`,
      hints: [
        "The correct value depends on the current contents of values.",
        "Compute sum(values) inside total()."
      ],
      solution: {
        code: `values = [10, 20]

def total():
    return sum(values)

print(total())
values.append(5)
print(total())`,
        explanation: "The broken version traded correctness for a tiny saving. A real optimisation must preserve behaviour for the workload it serves."
      },
      explanation: "A faster wrong answer is not an optimisation. Measure, but also define correctness.",
      support: {
        simpler: "If inputs can change, a stale cache is a bug.",
        example: "def total():\n    return sum(values)"
      },
      rubric: { passed: "Returns current totals after the list changes.", failed: "Remove the stale cache and compute from current values." },
      check: {
        type: "exact-output",
        exactOutput: "30\n35",
        expectedOutput: "30\n35",
        sourceRequires: [
          { pattern: /def\s+total\(\):/, message: "Keep the total() function." },
          { pattern: /return\s+sum\(values\)/, message: "Compute the total from the current values." }
        ],
        sourceForbids: [
          { pattern: /cached\s*=\s*sum/, message: "Do not keep the stale cached total." }
        ],
        hints: ["Compute sum(values) inside total()."]
      }
    }),
    summary("m5l5-summary", "The optimisation loop", `
Good optimisation is controlled and evidence-based.

- Start with a baseline and a clear goal.
- Profile to find the hotspot, then make one change that matches the cause.
- Measure again and keep the change only when it actually helps.
- Reject 'optimisations' that break correctness or add complexity without meaningful gain.
`),
    choice("m5l5-choice", "After a change", {
      prompt: "Your new version is 2% faster on one noisy run but much harder to read. What is the best decision?",
      options: [
        { value: "measure", label: "Run a reliable comparison against the baseline; keep the simpler code unless the gain is real and needed", feedback: "Correct. Tiny noisy wins are not enough to justify complexity without solid evidence." },
        { value: "keep", label: "Keep it because any speedup is always worth it", feedback: "Complexity has a cost; a tiny uncertain speedup may not be worth it." },
        { value: "more", label: "Add three more tweaks before measuring again", feedback: "Multiple simultaneous changes make it impossible to know what helped or hurt." },
        { value: "delete", label: "Delete the benchmark and trust the profiler screenshot", feedback: "Keep the measurement evidence and compare against the baseline." }
      ],
      correct: "measure",
      explanation: "Optimisation decisions should be based on reliable evidence and a real need, not on noisy single runs."
    })
  ],
  commonMistakes: [
    { mistake: "Changing several things at once", fix: "Make one change per experiment so the measurement means something." },
    { mistake: "Keeping a complex optimisation with no clear benefit", fix: "Compare against baseline and prefer simpler code when the gain is not meaningful." },
    { mistake: "Caching values that can become stale", fix: "Only cache when inputs/results are safe to reuse and invalidation is understood." }
  ],
  summary: [
    "Optimisation is a measure-change-measure experiment.",
    "Pick fixes that match the measured cause.",
    "Keep only changes that are correct and meaningfully better."
  ]
};
