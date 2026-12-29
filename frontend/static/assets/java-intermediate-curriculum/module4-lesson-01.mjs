// Java Intermediate - Module 4, Lesson 1: Composition over Inheritance
// Java 21 (LTS); code activities are deterministic and require no stdin.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Composition over Inheritance",
  minutes: 27,
  objectives: [
    "Describe composition as a has-a relationship and inheritance as an is-a relationship.",
    "Delegate work to a contained collaborator rather than inheriting implementation only for reuse.",
    "Use a small interface as a seam that lets behavior vary without changing the manager."
  ],
  prerequisites: [
    "Module 1: classes, inheritance and interfaces.",
    "Module 3: List, Map and generic types."
  ],
  steps: [
read("read-1", "Ask what the relationship means", "Inheritance models a genuine is-a relationship: an `EmailNotifier` is a `Notifier`. It also inherits assumptions and behavior, which can make changes ripple through a hierarchy. Do not extend a class only to reuse one helper method."),
read("read-2", "Composition delegates a responsibility", "Composition says one object has another object and delegates work to it. An EventManager can have a Notifier and call `notifier.send(...)`. The manager owns event coordination; the notifier owns delivery. Each class has one reason to change."),
read("read-3", "Interfaces are replaceable seams", "A small interface such as `Notifier` separates the caller from a concrete implementation. A console notifier can be used now and a test fake later, without subclassing the manager. Depend on the collaborator's contract and inject the implementation through a constructor."),
  code(
    "guided-1",
    "Delegate announcements to a notifier",
    {
      "prompt": "Create a Notifier interface and a ConsoleNotifier implementation. EventManager should receive a Notifier and delegate announcement of `Open Mic`; output `event: Open Mic`.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "public class CompositionDemo {\n    // TODO: define Notifier and ConsoleNotifier.\n    static class EventManager {\n        // TODO: store a Notifier collaborator and delegate announce.\n    }\n    public static void main(String[] args) {\n        EventManager manager = new EventManager(new ConsoleNotifier());\n        manager.announce(\"Open Mic\");\n    }\n}",
      "expectedOutput": "event: Open Mic",
      "expectedBehaviour": "event: Open Mic",
      "hints": [
        "Notifier describes a send operation, not a specific console class.",
        "Inject Notifier in the manager constructor.",
        "The manager delegates by calling notifier.send."
      ],
      "solution": {
        "code": "public class CompositionDemo {\n    interface Notifier { void send(String message); }\n    static class ConsoleNotifier implements Notifier {\n        public void send(String message) { System.out.println(\"event: \" + message); }\n    }\n    static class EventManager {\n        private final Notifier notifier;\n        EventManager(Notifier notifier) { this.notifier = notifier; }\n        void announce(String event) { notifier.send(event); }\n    }\n    public static void main(String[] args) {\n        EventManager manager = new EventManager(new ConsoleNotifier());\n        manager.announce(\"Open Mic\");\n    }\n}",
        "explanation": "Composition keeps event coordination separate from delivery; the interface is a seam for alternate notifiers."
      },
      "support": {
        "simpler": "The manager has a Notifier; it is not itself a Notifier.",
        "example": "private final Notifier notifier;",
        "steps": "1. Define interface and implementation. 2. Store collaborator. 3. Delegate and run."
      },
      "check": {
        "exactOutput": "event: Open Mic",
        "sourceRequires": [
          {
            "pattern": new RegExp("interface Notifier"),
            "message": "Solution must include interface Notifier."
          },
          {
            "pattern": new RegExp("class ConsoleNotifier implements Notifier"),
            "message": "Solution must include class ConsoleNotifier implements Notifier."
          },
          {
            "pattern": new RegExp("private final Notifier notifier"),
            "message": "Solution must include private final Notifier notifier."
          },
          {
            "pattern": new RegExp("notifier\\.send"),
            "message": "Solution must include notifier.send."
          }
        ],
        "sourceForbids": [
          {
            "pattern": new RegExp("System\\\\\\.in"),
            "message": "Do not read standard input."
          }
        ],
        "minOutputLines": 1,
        "minPrintCalls": 1,
        "failure": "Expected exact output:\nevent: Open Mic"
      },
      "explanation": "Composition keeps event coordination separate from delivery; the interface is a seam for alternate notifiers."
    }
  ),
  code(
    "independent-1",
    "Compose a capacity policy",
    {
      "prompt": "Create a CapacityPolicy interface and a FixedCapacity implementation with limit 30. Event accepts the policy and reports `available=true` for 12 requested seats.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "public class PolicyDemo {\n    // TODO: define CapacityPolicy and a fixed limit implementation.\n    static class Event {\n        // TODO: inject a policy and delegate the availability check.\n    }\n    public static void main(String[] args) {\n        Event event = new Event(new FixedCapacity(30));\n        System.out.println(\"available=\" + event.canAccept(12));\n    }\n}",
      "expectedOutput": "available=true",
      "expectedBehaviour": "available=true",
      "hints": [
        "The policy owns the capacity rule.",
        "Event stores the interface, not the concrete class.",
        "Delegate the requested-seat check to policy.hasRoom."
      ],
      "solution": {
        "code": "public class PolicyDemo {\n    interface CapacityPolicy { boolean hasRoom(int requested); }\n    static class FixedCapacity implements CapacityPolicy {\n        private final int limit;\n        FixedCapacity(int limit) { this.limit = limit; }\n        public boolean hasRoom(int requested) { return requested >= 0 && requested <= limit; }\n    }\n    static class Event {\n        private final CapacityPolicy policy;\n        Event(CapacityPolicy policy) { this.policy = policy; }\n        boolean canAccept(int requested) { return policy.hasRoom(requested); }\n    }\n    public static void main(String[] args) {\n        Event event = new Event(new FixedCapacity(30));\n        System.out.println(\"available=\" + event.canAccept(12));\n    }\n}",
        "explanation": "The event composes a capacity policy, so the policy can be swapped or tested independently."
      },
      "support": {
        "simpler": "Inject the role (interface), not an inherited implementation.",
        "example": "Event(CapacityPolicy policy) { this.policy = policy; }",
        "steps": "1. Define contract. 2. Implement limit check. 3. Store and delegate."
      },
      "check": {
        "exactOutput": "available=true",
        "sourceRequires": [
          {
            "pattern": new RegExp("interface CapacityPolicy"),
            "message": "Solution must include interface CapacityPolicy."
          },
          {
            "pattern": new RegExp("implements CapacityPolicy"),
            "message": "Solution must include implements CapacityPolicy."
          },
          {
            "pattern": new RegExp("private final CapacityPolicy policy"),
            "message": "Solution must include private final CapacityPolicy policy."
          },
          {
            "pattern": new RegExp("policy\\.hasRoom"),
            "message": "Solution must include policy.hasRoom."
          }
        ],
        "sourceForbids": [
          {
            "pattern": new RegExp("System\\\\\\.in"),
            "message": "Do not read standard input."
          }
        ],
        "minOutputLines": 1,
        "minPrintCalls": 1,
        "failure": "Expected exact output:\navailable=true"
      },
      "explanation": "The event composes a capacity policy, so the policy can be swapped or tested independently."
    }
  ),
  debug(
    "debug-1",
    "The manager prints instead of delegating",
    {
      "prompt": "EventManager directly prints its announcement, bypassing the injected Notifier. Fix it to delegate through the collaborator; output remains `sent: Welcome Fair`.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "public class DelegateBug {\n    interface Notifier { void send(String message); }\n    static class ConsoleNotifier implements Notifier {\n        public void send(String message) { System.out.println(\"sent: \" + message); }\n    }\n    static class EventManager {\n        private final Notifier notifier;\n        EventManager(Notifier notifier) { this.notifier = notifier; }\n        void announce(String message) {\n            System.out.println(message); // BUG: bypasses collaborator behavior.\n        }\n    }\n    public static void main(String[] args) {\n        new EventManager(new ConsoleNotifier()).announce(\"Welcome Fair\");\n    }\n}",
      "expectedOutput": "sent: Welcome Fair",
      "expectedBehaviour": "sent: Welcome Fair",
      "hints": [
        "The constructor stores a Notifier already.",
        "Direct printing couples EventManager to one delivery choice.",
        "Call notifier.send with the message."
      ],
      "solution": {
        "code": "public class DelegateBug {\n    interface Notifier { void send(String message); }\n    static class ConsoleNotifier implements Notifier {\n        public void send(String message) { System.out.println(\"sent: \" + message); }\n    }\n    static class EventManager {\n        private final Notifier notifier;\n        EventManager(Notifier notifier) { this.notifier = notifier; }\n        void announce(String message) { notifier.send(message); }\n    }\n    public static void main(String[] args) {\n        new EventManager(new ConsoleNotifier()).announce(\"Welcome Fair\");\n    }\n}",
        "explanation": "The bug is behavioral coupling: direct printing bypasses the injected abstraction and makes alternate notifier implementations ineffective."
      },
      "support": {
        "simpler": "When a collaborator is injected, delegate the operation to it.",
        "example": "void announce(String message) { notifier.send(message); }",
        "steps": "1. Locate the direct output. 2. Replace it with collaborator call. 3. Run."
      },
      "check": {
        "exactOutput": "sent: Welcome Fair",
        "sourceRequires": [
          {
            "pattern": new RegExp("private final Notifier notifier"),
            "message": "Solution must include private final Notifier notifier."
          },
          {
            "pattern": new RegExp("notifier\\.send\\(message\\)"),
            "message": "Solution must include notifier.send(message)."
          }
        ],
        "sourceForbids": [
          {
            "pattern": new RegExp("System\\\\\\.in"),
            "message": "Do not read standard input."
          }
        ],
        "minOutputLines": 1,
        "minPrintCalls": 1,
        "failure": "Expected exact output:\nsent: Welcome Fair"
      },
      "explanation": "The bug is behavioral coupling: direct printing bypasses the injected abstraction and makes alternate notifier implementations ineffective."
    }
  ),
  summary("recap", "Common mistakes and lesson summary", "**Common mistakes**\n\n- Extending a class only to reuse one method: Compose a collaborator and delegate the needed operation.\n\n- Storing a concrete implementation everywhere: Depend on a small interface at the boundary.\n\n- Giving one class coordination and delivery responsibilities: Move delivery behind a notifier collaborator.\n\n**Summary**\n\n- Inheritance expresses is-a; composition expresses has-a.\n- Delegate each responsibility to the object that owns it.\n- Inject a small interface to make behavior replaceable and testable."),
  choice("review", "Lesson review", {
      prompt: "When should a manager use composition with an interface instead of extending a concrete notifier?",
      options: [
        { value: "seam", label: "When it has a notification responsibility to delegate and delivery may vary.", feedback: "Correct - this choice matches the contract and requirements." },
        { value: "reuse", label: "Whenever inheritance saves one line, regardless of relationship.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." },
        { value: "is-a", label: "When the manager is conceptually a kind of notifier.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." },
        { value: "static", label: "When all collaborators must be static global state.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." }
      ],
      correct: "seam",
      explanation: "Composition models has-a and delegation; inheritance should represent a genuine is-a relationship."
    })
  ],
  commonMistakes: [
    { mistake: "Extending a class only to reuse one method", fix: "Compose a collaborator and delegate the needed operation." },
    { mistake: "Storing a concrete implementation everywhere", fix: "Depend on a small interface at the boundary." },
    { mistake: "Giving one class coordination and delivery responsibilities", fix: "Move delivery behind a notifier collaborator." }
  ],
  summary: [
    "Inheritance expresses is-a; composition expresses has-a.",
    "Delegate each responsibility to the object that owns it.",
    "Inject a small interface to make behavior replaceable and testable."
  ]
};
