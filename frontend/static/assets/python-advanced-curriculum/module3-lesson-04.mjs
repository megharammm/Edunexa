// Python Advanced - Module 3, Lesson 4: Testing with pytest
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Testing with pytest",
  minutes: 30,
  objectives: ["Describe pytest fixtures, parametrize and pytest.raises and what each replaces in hand-written tests.","Simulate a fixture factory and a parametrized table with plain functions and asserts.","Fix the shared-mutable-fixture bug that makes tests pollute each other."],
  prerequisites: ["Module 3, Lesson 3 (type hints) is helpful but not required.","Python Intermediate: exceptions and asserts."],
  steps: [
    read("pytest-basics", "pytest: fixtures, asserts, discovery", "pytest discovers test_*.py files and test_* functions automatically. Plain assert statements produce detailed failure reports (assertion rewriting shows both sides of a comparison). A fixture is a function marked @pytest.fixture whose return value is injected into tests that ask for it by parameter name; it centralises setup (a fresh database client, temp directory) and teardown. The key idea versus setUp methods: fixtures are explicit, composable function arguments, and each test gets its own fixture instance by default - scope='function'."),
    read("parametrize-raises", "parametrize and pytest.raises", "@pytest.mark.parametrize('x,expected', [(1,10),(2,20)]) turns one test function into many named cases, so table-driven logic is written once. For code that must fail, pytest.raises(ValueError) as a context manager asserts the exception type. Together they cover most unit tests: behaviour tables plus failure contracts. This lesson's exercises simulate both patterns with plain asserts because the runner here is plain python - the shapes, names and case tables transfer unchanged to real pytest files."),
    read("fixture-pitfall", "The shared-fixture trap", "Scope is the trap: a fixture cached at module or session scope returns ONE object shared by every test. If one test mutates it, later tests see polluted state and fail - or worse, pass for the wrong reason. The safe defaults: function-scoped fixtures, and factory functions that build a fresh object per call. Prefer returning new objects over copying in each test; factories (def make_cart(): return []) make freshness explicit and testable, which is what the debug exercise fixes."),
    code("guided-simulated-fixture", "Simulate a fixture with a factory", {
      prompt: "Write a factory make_cart() returning a fresh list, two test functions test_add and test_empty that each call the factory, and a small runner that executes both and prints PASS lines with the cart sizes they observed.",
      instructions: ["make_cart() returns a new empty list each call.", "test_empty asserts len(make_cart()) == 0.", "test_add builds a cart, appends 'pen', asserts len == 1 and returns that length.", "Runner prints PASS lines in fixed order."],
      starterCode: "def make_cart():\n    # TODO: return a fresh empty list\n    pass\n\ndef test_empty():\n    # TODO: assert a fresh cart is empty, return its size\n    pass\n\ndef test_add():\n    # TODO: add one item, assert size 1, return the size\n    pass\n\n# TODO: run both tests and print PASS lines\nprint('placeholder')",
      expectedOutput: "PASS test_empty 0\nPASS test_add 1",
      hints: ["Each test calls the factory itself, so no state is shared between them.", "The runner stands in for pytest discovery in plain python."],
      solution: { code: "def make_cart():\n    return []\n\ndef test_empty():\n    cart = make_cart()\n    assert len(cart) == 0\n    return len(cart)\n\ndef test_add():\n    cart = make_cart()\n    cart.append('pen')\n    assert len(cart) == 1\n    return len(cart)\n\nprint(f'PASS test_empty {test_empty()}')\nprint(f'PASS test_add {test_add()}')", explanation: "Factory-per-test is the function-scope fixture pattern: fresh objects, no cross-test pollution, asserts doing the checking." },
      support: { simpler: "Factory returns fresh; tests assert sizes.", example: "def make_cart():\n    return []", steps: "1. Write the factory. 2. Write both tests. 3. Run and print the PASS lines." },
      check: { exactOutput: "PASS test_empty 0\nPASS test_add 1", sourceRequires: [{ pattern: /def make_cart\(\)/, message: "Write a cart factory function." }, { pattern: /assert len\(cart\) == 0/, message: "Assert the fresh cart is empty." }, { pattern: /assert len\(cart\) == 1/, message: "Assert the extended cart has one item." }], sourceForbids: [{ pattern: /import pytest/, message: "Simulate fixtures with plain functions; do not import pytest here." }], failure: "Expected PASS test_empty 0 then PASS test_add 1." },
      explanation: "Fixture factories give every test a fresh object, the function-scope default."
    }),
    code("independent-parametrized", "Simulate parametrize with a case table", {
      prompt: "Write discounted(price) applying 10% off, then a CASES table of (price, expected) pairs. Loop over the table asserting each result, count passes, print the count and the number of cases.",
      instructions: ["discounted(price) returns price * 9 // 10 for integer prices.", "CASES = [(100, 90), (50, 45), (200, 180), (10, 9)].", "Loop, assert discounted(price) == expected, count, print f'{passed}/{len(CASES)} passed'."],
      starterCode: "def discounted(price):\n    # TODO: return the price with 10% off (integer math)\n    pass\n\nCASES = [(100, 90), (50, 45), (200, 180), (10, 9)]\n\n# TODO: loop over CASES asserting each case, then print the pass count\nprint('placeholder')",
      expectedOutput: "4/4 passed",
      hints: ["The CASES list is the parametrize decorator in plain-python form.", "Integer // keeps expected values exact - no float drift."],
      solution: { code: "def discounted(price):\n    return price * 9 // 10\n\nCASES = [(100, 90), (50, 45), (200, 180), (10, 9)]\n\npassed = 0\nfor price, expected in CASES:\n    assert discounted(price) == expected\n    passed += 1\nprint(f'{passed}/{len(CASES)} passed')", explanation: "One assert per table row, counted - exactly how parametrize expands cases, minus the pytest machinery." },
      support: { simpler: "Table drives the loop; assert per row.", example: "for price, expected in CASES:", steps: "1. Write discounted. 2. Loop the table asserting. 3. Print 4/4 passed." },
      check: { exactOutput: "4/4 passed", sourceRequires: [{ pattern: /CASES\s*=/, message: "Define the parametrize-style case table." }, { pattern: /assert discounted\(price\) == expected/, message: "Assert each case against its expected value." }, { pattern: /for price, expected in CASES/, message: "Iterate the case table." }], sourceForbids: [{ pattern: /import pytest/, message: "Simulate parametrize in plain python; no pytest import." }], failure: "Expected 4/4 passed." },
      explanation: "Parametrized tests are case tables plus one assert per row."
    }),
    debug("debug-shared-fixture", "Tests pollute each other through one shared list", {
      prompt: "test_add appends to the module-level SHARED list, so test_empty then sees one item. Replace the shared list with a factory so each test gets a fresh cart: the demo prints 1 then 0.",
      instructions: ["make_cart() returns a fresh list; both tests call it.", "Remove the SHARED module-level list."],
      starterCode: "SHARED = []\n\ndef test_empty():\n    return len(SHARED)\n\ndef test_add():\n    SHARED.append('pen')\n    return len(SHARED)\n\nprint(test_add())\nprint(test_empty())",
      expectedOutput: "1\n0",
      hints: ["Order matters here: test_add runs first and poisons SHARED for test_empty.", "A factory call per test removes the shared object entirely."],
      solution: { code: "def make_cart():\n    return []\n\ndef test_empty():\n    cart = make_cart()\n    return len(cart)\n\ndef test_add():\n    cart = make_cart()\n    cart.append('pen')\n    return len(cart)\n\nprint(test_add())\nprint(test_empty())", explanation: "Each test owns its cart because the factory builds a new list per call; test_add sees 1 and test_empty still sees 0." },
      support: { simpler: "Fresh object per test via factory.", example: "def make_cart():\n    return []", steps: "1. Replace SHARED with the factory. 2. Update both tests. 3. Compare 1 then 0." },
      check: { exactOutput: "1\n0", sourceRequires: [{ pattern: /def make_cart\(\)/, message: "Replace the shared list with a factory." }, { pattern: /cart = make_cart\(\)/, message: "Each test builds its own cart." }], sourceForbids: [{ pattern: /SHARED/, message: "No module-level shared fixture object may remain." }], failure: "Expected 1 then 0: freshness per test." },
      explanation: "Shared mutable fixtures pollute later tests; per-test factories isolate them."
    }),
    summary("recap", "Common mistakes and lesson summary", "**Common mistakes**\n\n- Module/session-scoped fixtures returning one mutable object that tests mutate. Default to function scope or a factory.\n- Copy-pasting near-identical test functions instead of one parametrized table.\n- Testing the happy path only. Pair behaviour cases with pytest.raises-style failure contracts.\n- Asserting on printed output instead of returned values. Assert values; let the runner print.\n\n**Summary**\n\n- Fixtures inject fresh setup per test; factories make freshness explicit.\n- parametrize tables become case lists; fail-fast asserts guard each row.\n- Shared mutable fixtures are the classic pollution bug - the fix is a fresh object per test."),
    choice("quiz-fixture-scope", "Lesson review", {
      prompt: "A session-scoped fixture returns one list; test A appends to it and test B then fails. What is the root cause and fix?",
      options: [{ value: "shared-object", label: "One shared mutable object across tests; give each test a fresh object (function scope or factory)", feedback: "Correct - freshness per test removes the pollution path." }, { value: "assert-rewriting", label: "pytest assertion rewriting corrupted the list", feedback: "Rewriting only affects reporting, not fixture objects." }, { value: "discovery-order", label: "pytest ran the tests in an unsupported order", feedback: "Order-dependence is the symptom; the shared object is the cause." }],
      correct: "shared-object",
      explanation: "Scoped fixtures share one instance. Fresh-per-test objects (function scope, or a factory called per test) isolate the tests."
    })
  ],
  commonMistakes: [{ mistake: "One shared mutable fixture object polluted by earlier tests", fix: "Fresh object per test via function scope or a factory." }, { mistake: "Duplicated tests per input row", fix: "Use a parametrized case table with one assert per row." }, { mistake: "No failure-path tests", fix: "Add raises-style checks for invalid input contracts." }],
  summary: ["Fixtures inject setup per test; factories guarantee a fresh object each call.","Parametrize tables simulate cleanly as (input, expected) lists with asserts.","Shared mutable fixtures pollute later tests - isolate every test's state."]
};
