// Python Advanced - Module 3, Lesson 1: Import System Internals
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Import System Internals",
  minutes: 30,
  objectives: ["Explain the import cache in sys.modules and why a module body runs only once.","Describe finders, loaders and module specs in the import pipeline.","Diagnose a failed import caused by a missing sys.modules registration or a circular dependency."],
  prerequisites: ["Python Intermediate: modules, packages and __init__.py.","Module 2: classes and attribute lookup."],
  steps: [
    read("cache", "sys.modules: the import cache", "When Python imports a module it first checks sys.modules. On a hit, it binds the cached module object and the module body does NOT run again. On a miss, a finder locates a spec, a loader creates and executes the module, the result is stored in sys.modules, and only then is the name bound. Two consequences matter in real code: (1) mutating a module attribute is visible to every importer because they share one object; (2) deleting an entry (del sys.modules[name]) forces a fresh execution on the next import, which is a legitimate reload trick and a classic source of split-state bugs when used accidentally."),
    read("finders-loaders", "Finders, loaders and specs", "The pipeline has three jobs. A finder searches sys.path entries (and installed path hooks) for a name and returns a ModuleSpec describing where the code lives and which loader should run it. The loader creates the module object from the spec and executes its code. You can inspect this without importing native code: json.__spec__ is a ModuleSpec with .name, .origin and .loader attributes, and json.__spec__.submodule_search_locations is None for a plain module but a list for a package. Custom MetaPathFinders can even synthesise modules that exist nowhere on disk - the guided exercise registers such a module by hand."),
    read("circular", "Circular imports and registration order", "A imports B and B imports A fails when B tries to use an attribute of A that has not been defined yet, because during A's execution sys.modules['A'] exists but is only partly initialised. Fixes, in order of preference: extract the shared code into a third module C that both import; import the module (not names from it) and access attributes lazily; move the import inside the function that needs it. The same partial-module idea explains why registering a hand-built module in sys.modules BEFORE importing names from it matters: the import system consults the cache first, so a pre-registered module is used as-is."),
    code("guided-synthetic-module", "Register a synthetic module", {
      prompt: "Build a module object with types.ModuleType, give it a greet() function, register it in sys.modules under the name 'greeter_demo', then import it back and print its greeting and whether it is cached.",
      instructions: ["Create mod = types.ModuleType('greeter_demo') and define mod.greet.", "Assign greet into the module, then sys.modules['greeter_demo'] = mod.", "Import it with: import greeter_demo.", "Print greeter_demo.greet() and 'greeter_demo' in sys.modules."],
      starterCode: "import sys, types\n\n# TODO: create a ModuleType named greeter_demo with greet()\n# TODO: register it in sys.modules, then import it\nprint('placeholder')",
      expectedOutput: "hello from greeter_demo\nTrue",
      hints: ["types.ModuleType(name) creates an empty module object you can attach attributes to.", "Registration must happen before the import statement runs, so the cache hit uses your object."],
      solution: { code: "import sys, types\n\nmod = types.ModuleType('greeter_demo')\ndef greet():\n    return 'hello from greeter_demo'\nmod.greet = greet\nsys.modules['greeter_demo'] = mod\n\nimport greeter_demo\nprint(greeter_demo.greet())\nprint('greeter_demo' in sys.modules)", explanation: "Pre-registering in sys.modules means the import statement finds the cache entry and binds it without searching the filesystem." },
      support: { simpler: "Attach attributes to the module object, register it, then import normally.", example: "mod.greet = greet\nsys.modules['greeter_demo'] = mod", steps: "1. Create the ModuleType and greet. 2. Register it. 3. Import and print. 4. Compare 'hello from greeter_demo / True'." },
      check: { exactOutput: "hello from greeter_demo\nTrue", sourceRequires: [{ pattern: /sys\.modules\[.greeter_demo.\]\s*=/, message: "Register the synthetic module in sys.modules before importing." }, { pattern: /ModuleType/, message: "Create the module with types.ModuleType." }, { pattern: /import greeter_demo/, message: "Import the registered name to prove the cache is consulted." }], sourceForbids: [{ pattern: /importlib/, message: "This exercise registers the module directly; no importlib needed." }], failure: "Expected 'hello from greeter_demo' then True." },
      explanation: "sys.modules is consulted before any finder, so a pre-registered module is imported as-is."
    }),
    code("independent-spec-inspection", "Inspect a real module spec", {
      prompt: "Import json, math and sys. Print json.__spec__.name, whether 'json' is in sys.modules, whether json.__spec__.submodule_search_locations is None, and the value of math.factorial(5) computed through the imported module.",
      instructions: ["import json, math, sys.", "Print json.__spec__.name.", "Print 'json' in sys.modules.", "Print json.__spec__.submodule_search_locations is None.", "Print math.factorial(5)."],
      starterCode: "import json\n\n# TODO: also import math\n# TODO: print the spec name, cache membership, package check and factorial\nprint('placeholder')",
      expectedOutput: "json\nTrue\nFalse\n120",
      hints: ["Every imported module carries a __spec__; plain modules have submodule_search_locations None.", "sys.modules membership after import is the cache proof."],
      solution: { code: "import json, math, sys\n\nprint(json.__spec__.name)\nprint('json' in sys.modules)\nprint(json.__spec__.submodule_search_locations is None)\nprint(math.factorial(5))", explanation: "json is a package, so its spec has submodule_search_locations and the None check prints False; it is cached in sys.modules after import, and math does the computation." },
      support: { simpler: "Spec attributes describe the module without re-running the import.", example: "json.__spec__.name  # 'json'", steps: "1. Import json and math. 2. Print the four facts. 3. Compare json / True / True / 120." },
      check: { exactOutput: "json\nTrue\nFalse\n120", sourceRequires: [{ pattern: /__spec__\.name/, message: "Print the spec's name attribute." }, { pattern: /sys\.modules/, message: "Check sys.modules membership." }, { pattern: /submodule_search_locations/, message: "Test the plain-module property of the spec." }, { pattern: /math\.factorial/, message: "Use math.factorial for the value." }], sourceForbids: [], failure: "Expected json, True, False, 120 in that order." },
      explanation: "Specs describe found modules; sys.modules records what has already been loaded."
    }),
    debug("debug-unregistered-module", "Import fails for a module that exists", {
      prompt: "This program crashes with ModuleNotFoundError even though the module object was created. The object was never registered in sys.modules, so the import system searched the filesystem instead of using it. Register it before importing so the demo prints the greeting.",
      instructions: ["Add sys.modules['shouter'] = mod before the import.", "Keep using 'from shouter import shout'."],
      starterCode: "import sys, types\n\nmod = types.ModuleType('shouter')\ndef shout(text):\n    return text.upper() + '!'\nmod.shout = shout\n# BUG: never registered in sys.modules\n\nfrom shouter import shout\nprint(shout('ready'))",
      expectedOutput: "READY!",
      hints: ["Creating a ModuleType does nothing to the import system until it enters sys.modules.", "The cache is checked before finders run."],
      solution: { code: "import sys, types\n\nmod = types.ModuleType('shouter')\ndef shout(text):\n    return text.upper() + '!'\nmod.shout = shout\nsys.modules['shouter'] = mod\n\nfrom shouter import shout\nprint(shout('ready'))", explanation: "Registration puts the synthetic module in the cache; the from-import then binds shout from it instead of searching disk." },
      support: { simpler: "One line: put the object in the cache.", example: "sys.modules['shouter'] = mod", steps: "1. Register mod. 2. Run the import. 3. Compare READY!." },
      check: { exactOutput: "READY!", sourceRequires: [{ pattern: /sys\.modules\[.shouter.\]\s*=\s*mod/, message: "Register the module object in sys.modules." }], sourceForbids: [{ pattern: /# BUG/, message: "Remove the bug comment once fixed." }], failure: "Expected READY! once the module is registered." },
      explanation: "An unregistered synthetic module is invisible to the import system; sys.modules registration makes it importable."
    }),
    summary("recap", "Common mistakes and lesson summary", "**Common mistakes**\n\n- Creating a ModuleType and expecting imports to find it. Nothing is importable until it is in sys.modules.\n- Assuming a module body re-runs on every import. The sys.modules cache means it runs once per process.\n- Circular imports solved by shuffling import order. Extract shared code into a third module instead.\n- Deleting sys.modules entries to 'refresh' a module and silently splitting state between old and new objects.\n\n**Summary**\n\n- sys.modules is the import cache, consulted before any finder.\n- Finders return specs; loaders execute code; specs record name, origin and loader.\n- Registration order matters everywhere: partly initialised modules cause circular-import failures."),
    choice("quiz-cache", "Lesson review", {
      prompt: "Why does a module body execute only once per process, even with many import statements?",
      options: [{ value: "cache", label: "sys.modules caches the loaded module object; later imports bind the cached object", feedback: "Correct - the cache hit skips execution entirely." }, { value: "reimport", label: "Python forbids importing the same name twice", feedback: "Importing repeatedly is the normal path; the cache is what makes it cheap." }, { value: "loader-once", label: "The loader deletes the source file after first use", feedback: "Loaders do not delete anything; caching is the mechanism." }],
      correct: "cache",
      explanation: "The first import executes the module and stores it in sys.modules; subsequent imports find the cache entry and bind the same object without re-executing."
    })
  ],
  commonMistakes: [{ mistake: "Synthetic ModuleType never registered in sys.modules", fix: "Assign sys.modules[name] = mod before importing." }, { mistake: "Circular imports patched by reordering imports", fix: "Extract shared code into a third module both sides can import." }, { mistake: "Expecting module code to re-run per import", fix: "Remember sys.modules caching: one execution, one shared object." }],
  summary: ["sys.modules is consulted before finders; pre-registration makes synthetic modules importable.","ModuleSpec records name, origin, loader and whether the module is a package.","Circular imports come from partly initialised modules in the cache."]
};
