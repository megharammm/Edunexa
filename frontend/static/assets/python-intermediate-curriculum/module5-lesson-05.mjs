// Python Intermediate - Module 5, Lesson 5: Stacks, Queues and Deques
//
// Format mirrors Module 1 and Module 2: the same helpers, step kinds and
// field names, wired into the same generator.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "Stacks, Queues and Deques",
  minutes: 30,
  objectives: [
    "Implement a Stack class with push/pop/peek where pop removes the newest item.",
    "Implement a Queue class with enqueue/dequeue where dequeue removes the oldest item.",
    "Explain when LIFO order (stack) beats FIFO order (queue) and vice versa.",
    "Build a double-ended structure (deque) supporting both ends efficiently enough for lessons."
  ],
  prerequisites: [
    "Module 2: classes with instance state.",
    "Module 5 Lesson 1: list methods append and pop."
  ],
  steps: [
    read("hook", "Plates, queues and undo buttons", `
A stack of plates: you add to the top and take from the top - last in, first out (**LIFO**). A ticket queue: you join the back and are served from the front - first in, first out (**FIFO**).

Same underlying list, opposite disciplines at the ends. Undo history is a stack. Print jobs are a queue. Browsers treat navigation history as two stacks. Choosing the discipline is choosing the removal end - by design, not by accident.

This lesson builds both structures as small classes, then a deque that offers both ends.
`),
    read("stack-queue", "Stack and queue contracts", `
A **stack** exposes push (add at top), pop (remove and return top), and peek (look at top). With a list, \`append\` is push and \`pop()\` - no argument, from the **end** - is pop. Both are O(1) amortized because the end of a list is where room already is.

A **queue** exposes enqueue (add at back) and dequeue (remove and return front). With a list, \`append\` enqueues; \`pop(0)\` dequeues but shifts every remaining element one slot left - O(n) per dequeue. For lesson-scale queues that is fine; production code uses \`collections.deque\`, whose \`popleft()\` is O(1) because it is a linked structure in blocks. (The sandbox has no deque import, so we build the same behavior with a head index or list operations.)

Contracts to state before coding:

- Empty pop/dequeue/peek: raise or return None? State it. These exercises raise \`IndexError\` via the list behavior for pop, and guard peek explicitly.
- Order guarantees are the whole point: stack reverses arrival, queue preserves it.
`),
    read("deque", "Deque: both ends, one structure", `
A **deque** (double-ended queue) adds to and removes from both ends. It is the right tool when work arrives at both ends - undo/redo navigation, sliding windows, palindrome checks (take from both ends and compare).

With a list-backed teaching implementation:

- \`append\` / \`appendleft\` - add at right / \`insert(0, x)\` at left.
- \`pop\` / \`popleft\` - remove from right (O(1)) / \`pop(0)\` from left (O(n) shift).

The asymmetry is the lesson: list ends are cheap, list fronts are not. Real \`collections.deque\` makes both ends O(1); knowing which end your discipline needs tells you whether a plain list suffices or the deque earns its import.
`),
    code("guided-stack", "Build a Stack class", {
      prompt: "Complete Stack with push, pop and peek over an internal list. Push 10, 20, 30; print peek; print pop twice.",
      instructions: [
        "Store items in self.items list created in __init__.",
        "push appends; pop returns self.items.pop() (from the end); peek returns self.items[-1].",
        "Push the three values, print peek, then print two pops."
      ],
      starterCode: `class Stack:
    def __init__(self):
        self.items = []

    def push(self, item):
        # Append item on top.
        pass

    def pop(self):
        # Remove and return the top item.
        pass

    def peek(self):
        # Return the top item without removing it.
        pass


stack = Stack()
stack.push(10)
stack.push(20)
stack.push(30)
print(stack.peek())
print(stack.pop())
print(stack.pop())
`,
      expectedOutput: "30\n30\n20",
      expectedBehaviour: "peek shows 30 without removing it; pops then return 30 and 20 (LIFO).",
      hints: [
        "push: self.items.append(item)",
        "pop: return self.items.pop()  # no argument = last item",
        "peek: return self.items[-1]"
      ],
      solution: {
        code: `class Stack:
    def __init__(self):
        self.items = []

    def push(self, item):
        self.items.append(item)

    def pop(self):
        return self.items.pop()

    def peek(self):
        return self.items[-1]


stack = Stack()
stack.push(10)
stack.push(20)
stack.push(30)
print(stack.peek())
print(stack.pop())
print(stack.pop())
`,
        explanation: "List append/pop at the end implement LIFO exactly: newest leaves first."
      },
      support: {
        simpler: "Top of the stack is the end of the list. append adds there; pop() takes from there.",
        example: "class S:\n    def __init__(self):\n        self.data = []\n    def push(self, x):\n        self.data.append(x)\n    def pop(self):\n        return self.data.pop()",
        steps: "1. push -> append. 2. pop -> pop() no argument. 3. peek -> items[-1]."
      },
      check: {
        exactOutput: "30\n30\n20",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 3,
        sourceRequires: [
          { pattern: /def\s+push\s*\(self\s*,\s*item\s*\)/, message: "Define push(self, item)." },
          { pattern: /\.append\s*\(item\)/, message: "Push with append(item)." },
          { pattern: /\.pop\s*\(\s*\)/, message: "Pop the top with pop() and no index." }
        ],
        sourceForbids: [],
        failure: "Expected 30, 30, 20."
      },
      explanation: "End-of-list operations give O(1) LIFO semantics with no extra machinery."
    }),
    code("independent-queue", "Build a Queue class", {
      prompt: "Complete Queue with enqueue (append at back) and dequeue (remove from front with pop(0)), plus is_empty. Enqueue Ada, Bo, Cy; print two dequeues.",
      instructions: [
        "Store items in self.items list.",
        "enqueue appends; dequeue returns self.items.pop(0).",
        "is_empty returns len(self.items) == 0.",
        "Enqueue the three names; print dequeue twice (Ada then Bo)."
      ],
      starterCode: `class Queue:
    def __init__(self):
        self.items = []

    def enqueue(self, item):
        # Add item at the back.
        pass

    def dequeue(self):
        # Remove and return the front item.
        pass

    def is_empty(self):
        # Return True when no items remain.
        pass


queue = Queue()
queue.enqueue("Ada")
queue.enqueue("Bo")
queue.enqueue("Cy")
print(queue.dequeue())
print(queue.dequeue())
`,
      expectedOutput: "Ada\nBo",
      expectedBehaviour: "FIFO order: Ada leaves before Bo, although Bo arrived second.",
      hints: [
        "enqueue: self.items.append(item)",
        "dequeue: return self.items.pop(0)  # front shifts left",
        "is_empty: return len(self.items) == 0"
      ],
      solution: {
        code: `class Queue:
    def __init__(self):
        self.items = []

    def enqueue(self, item):
        self.items.append(item)

    def dequeue(self):
        return self.items.pop(0)

    def is_empty(self):
        return len(self.items) == 0


queue = Queue()
queue.enqueue("Ada")
queue.enqueue("Bo")
queue.enqueue("Cy")
print(queue.dequeue())
print(queue.dequeue())
`,
        explanation: "Appending at the back and popping index 0 enforces first-in, first-out order."
      },
      support: {
        simpler: "Queue joins the back, leaves from the front. Oldest first, always.",
        example: "q = []\nq.append(\"x\")\nq.append(\"y\")\nprint(q.pop(0))   # x - front leaves first",
        steps: "1. enqueue -> append.\n2. dequeue -> pop(0).\n3. is_empty -> len == 0."
      },
      check: {
        exactOutput: "Ada\nBo",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /def\s+enqueue\s*\(self\s*,\s*item\s*\)/, message: "Define enqueue(self, item)." },
          { pattern: /\.pop\s*\(\s*0\s*\)/, message: "Dequeue from the front with pop(0)." }
        ],
        sourceForbids: [],
        failure: "Expected Ada, then Bo."
      },
      explanation: "FIFO discipline is removal from the opposite end of insertion."
    }),
    debug("debug-stack-wrong-end", "Popping from the wrong end", {
      prompt: "This Stack pops from index 0, so it behaves like a queue: pops print 10 then 20 instead of 30 then 20. Fix pop to take from the top (end).",
      instructions: [
        "Stack discipline is LIFO: newest item leaves first.",
        "self.items.pop() with no argument removes the last item.",
        "Change only the pop implementation."
      ],
      starterCode: `class Stack:
    def __init__(self):
        self.items = []

    def push(self, item):
        self.items.append(item)

    def pop(self):
        return self.items.pop(0)


stack = Stack()
stack.push(10)
stack.push(20)
stack.push(30)
print(stack.pop())
print(stack.pop())
`,
      expectedOutput: "30\n20",
      expectedBehaviour: "Newest first: 30 then 20 leave the stack.",
      hints: [
        "pop(0) removes the oldest - queue behavior in a stack costume.",
        "pop() with no argument removes the last (newest) item.",
        "Push ends and pop ends must be the same end for a stack."
      ],
      solution: {
        code: `class Stack:
    def __init__(self):
        self.items = []

    def push(self, item):
        self.items.append(item)

    def pop(self):
        return self.items.pop()


stack = Stack()
stack.push(10)
stack.push(20)
stack.push(30)
print(stack.pop())
print(stack.pop())
`,
        explanation: "Matching ends (append/pop both at the tail) is what makes it a stack."
      },
      support: {
        simpler: "A stack takes from the top - the end where you pushed. pop() with no argument does exactly that.",
        steps: "1. Change pop(0) to pop().\n2. Run again."
      },
      check: {
        exactOutput: "30\n20",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /\.pop\s*\(\s*\)/, message: "Pop from the end with pop()." }
        ],
        sourceForbids: [
          { pattern: /\.pop\s*\(\s*0\s*\)/, message: "pop(0) is queue behavior, not stack behavior." }
        ],
        failure: "Expected 30, then 20."
      },
      explanation: "Same-end push/pop is the stack contract; opposite ends make a queue."
    }),
    choice("check", "Quick check", {
      prompt: "Undo history must restore the most recent action first. Which discipline fits?",
      options: [
        { value: "stack", label: "Stack (LIFO) - newest action is undone first.", feedback: "Correct - undo walks actions backward from the most recent." },
        { value: "queue", label: "Queue (FIFO) - oldest action is undone first.", feedback: "Undoing the oldest first would corrupt later state that depends on it." },
        { value: "set", label: "A set of actions.", feedback: "Sets have no order; undo needs a precise sequence." },
        { value: "dict", label: "A dict keyed by action name.", feedback: "Dicts look up by key; undo needs recency order, not lookup." }
      ],
      correct: "stack",
      explanation: "Undo is LIFO: the last action performed is the first undone."
    }),
    summary("recap", "Common mistakes and lesson summary", `
- Mixing ends: push at the back but pop(0) from the front (a queue wearing a stack name).
- Using pop(0) in hot loops without noticing the O(n) shift cost.
- Forgetting the empty case contract for pop/dequeue/peek.
- Reaching for a set/dict when order discipline is the entire point.
- Assuming deque left operations are as cheap as right ones on a plain list.
`),
    choice("review", "Lesson review", {
      prompt: "Print jobs must run in arrival order. Which structure and removal end?",
      options: [
        { value: "queue-front", label: "Queue: enqueue at back, dequeue from front.", feedback: "Correct - FIFO preserves arrival order for service." },
        { value: "stack-end", label: "Stack: push and pop at the end.", feedback: "That serves the newest job first - priority inversion by accident." },
        { value: "set", label: "A set of pending job ids.", feedback: "Sets forget arrival order entirely." },
        { value: "sorted", label: "Keep jobs sorted by size.", feedback: "Size order is a different policy (shortest-job-first), not arrival fairness." }
      ],
      correct: "queue-front",
      explanation: "Fair service in arrival order is FIFO: opposite ends for in and out."
    })
  ],
  commonMistakes: [
    { mistake: "Stack pop(0) giving queue behavior.", fix: "Pop from the same end you push: pop() with no argument." },
    { mistake: "Ignoring pop(0)'s O(n) shift in queues.", fix: "Know the cost; use collections.deque.popleft() in real code when it matters." },
    { mistake: "Unstated empty-structure behavior.", fix: "Decide and document: raise IndexError via list, or return None deliberately." },
    { mistake: "Choosing structures before stating the discipline.", fix: "Name LIFO vs FIFO first; the end operations follow." }
  ],
  summary: [
    "Stacks are LIFO: push/pop at the same end (list tail).",
    "Queues are FIFO: enqueue back, dequeue front.",
    "Deques operate at both ends; list left-operations shift.",
    "The removal-end choice is the behavioral contract."
  ]
};