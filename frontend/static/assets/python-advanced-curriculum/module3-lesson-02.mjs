// Python Advanced - Module 3, Lesson 2: Packaging and Entry Points
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Packaging and Entry Points",
  minutes: 30,
  objectives: ["Read a pyproject.toml [project] table and name the fields that identify a distribution.","Explain how a console script entry point such as app = pkg.cli:main is resolved and called.","Simulate entry-point dispatch and a python -m package run with plain functions."],
  prerequisites: ["Module 3, Lesson 1 (import system internals).","Python Intermediate: modules and packages."],
  steps: [
    read("pyproject", "pyproject.toml: one file describes the project", "Modern packaging puts metadata in pyproject.toml. The [project] table declares name (the distribution name users pip install), version, description and dependencies. The [build-system] table names the backend that builds wheels and sdists. The [project.scripts] table is the interesting one for this lesson: each key is a command name installed onto PATH, and each value is an entry point of the form module:function. Nothing in your code changes when you install; the installer reads the table and generates tiny launcher scripts."),
    read("entry-points", "Console scripts: name = module:function", "When a package with [project.scripts] app = mypkg.cli:main is installed, the environment gains an 'app' command. Running it imports mypkg.cli, fetches the main attribute, and calls main() with no arguments. The generated launcher is essentially: from mypkg.cli import main; main(). That is why main must be a zero-argument callable at module top level, and why return values are ignored (use sys.exit(main()) if you need exit codes). Entry points are also discoverable at runtime via importlib.metadata.entry_points, which is how plugins hook in."),
    read("python-m", "python -m and __main__.py", "Typing 'python -m mypkg' runs mypkg/__main__.py as __main__ after importing the package. This is the zero-install alternative to a console script and the form used in the guided exercise simulation: a main() function guarded by if __name__ == '__main__' so importing the module for tests has no side effects. Rule: library code never runs on import; only the guarded entry block or a declared console script runs."),
    code("guided-entrypoint-dispatch", "Dispatch an entry point by hand", {
      prompt: "Simulate what an installer does: parse the entry point string 'greeter:main', look the function up in a registry dict standing in for the module, call it, and print its result. Then print the fields of a METADATA dict standing in for [project].",
      instructions: ["Split the entry point on ':' into module and attribute parts.", "Look up functions[attr] and call it.", "Print the call result, then METADATA['name'] and METADATA['version']."],
      starterCode: "METADATA = {'name': 'greeter-tool', 'version': '1.2.0'}\nfunctions = {}\n\ndef main():\n    return 'greeter ready'\nfunctions['main'] = main\n\nentry_point = 'greeter:main'\n# TODO: parse entry_point, dispatch, and print results\nprint('placeholder')",
      expectedOutput: "greeter ready\ngreeter-tool 1.2.0",
      hints: ["The installer side is just import + getattr + call; the registry dict stands in for the module.", "main() takes no arguments in the console-script contract."],
      solution: { code: "METADATA = {'name': 'greeter-tool', 'version': '1.2.0'}\nfunctions = {}\n\ndef main():\n    return 'greeter ready'\nfunctions['main'] = main\n\nentry_point = 'greeter:main'\nmodule_name, attr = entry_point.split(':')\nresult = functions[attr]()\nprint(result)\nprint(METADATA['name'], METADATA['version'])", explanation: "Parsing 'module:attr' and calling the looked-up function is exactly the generated launcher's job; METADATA mirrors the [project] table." },
      support: { simpler: "Split on ':', look up, call.", example: "module_name, attr = entry_point.split(':')", steps: "1. Parse the entry point. 2. Call functions[attr](). 3. Print result and metadata." },
      check: { exactOutput: "greeter ready\ngreeter-tool 1.2.0", sourceRequires: [{ pattern: /split\(.:.\)/, message: "Parse the entry point on the colon." }, { pattern: /functions\[attr\]\(\)/, message: "Dispatch by calling the looked-up function." }], sourceForbids: [], failure: "Expected 'greeter ready' then 'greeter-tool 1.2.0'." },
      explanation: "An entry point is a colon-split lookup plus a zero-argument call."
    }),
    code("independent-guarded-main", "A main() that only runs as a program", {
      prompt: "Write main() that returns the fixed report line 'report rows=3', guard it with if __name__ == '__main__', and also call main() once directly to show the importable path returns the same string. Print both lines.",
      instructions: ["Define main() returning 'report rows=3'.", "Call result = main() and print it.", "Add the __main__ guard printing main() again."],
      starterCode: "def main():\n    # TODO: return the report line\n    pass\n\n# TODO: add the if __name__ guard\nprint('placeholder')",
      expectedOutput: "report rows=3\nreport rows=3",
      hints: ["When this file runs as the program, __name__ is '__main__' so the guard fires.", "Importing the module skips the guard - that is the testability point."],
      solution: { code: "def main():\n    return 'report rows=3'\n\nprint(main())\n\nif __name__ == '__main__':\n    print(main())", explanation: "main() is an importable function; the direct call proves that path, and the guard runs it again only when this file is the program entry." },
      support: { simpler: "Guard first, function does the work.", example: "if __name__ == '__main__':", steps: "1. Write main(). 2. Add the guard. 3. Print both calls and compare the two identical lines." },
      check: { exactOutput: "report rows=3\nreport rows=3", sourceRequires: [{ pattern: /__name__\s*==\s*.__main__./, message: "Guard program execution with the __main__ check." }, { pattern: /def main\(\)/, message: "Define a zero-argument main entry point." }], sourceForbids: [], failure: "Expected two identical 'report rows=3' lines." },
      explanation: "The __main__ guard separates importable library code from program entry."
    }),
    debug("debug-wrong-attribute", "Entry point names a function that does not exist", {
      prompt: "The launcher crashes with KeyError because the entry point string says 'app:run' but the module only defines main. Fix the entry point to point at the real function so dispatch prints the ready line.",
      instructions: ["Change the entry point attribute from run to main.", "Keep the parse-and-dispatch logic unchanged."],
      starterCode: "functions = {}\n\ndef main():\n    return 'app ready'\nfunctions['main'] = main\n\nentry_point = 'app:run'\nmodule_name, attr = entry_point.split(':')\nprint(functions[attr]())",
      expectedOutput: "app ready",
      hints: ["The KeyError names the missing key: 'run' is not in the registry.", "Entry point strings are not checked until dispatch time."],
      solution: { code: "functions = {}\n\ndef main():\n    return 'app ready'\nfunctions['main'] = main\n\nentry_point = 'app:main'\nmodule_name, attr = entry_point.split(':')\nprint(functions[attr]())", explanation: "The entry point must name an attribute that exists; pointing it at main makes the generated-launcher simulation succeed." },
      support: { simpler: "The string is the bug, not the dispatch code.", example: "entry_point = 'app:main'", steps: "1. Point the entry point at main. 2. Run dispatch. 3. Compare app ready." },
      check: { exactOutput: "app ready", sourceRequires: [{ pattern: /app:main/, message: "Point the entry point at the existing main function." }], sourceForbids: [{ pattern: /app:run/, message: "The entry point must not name the nonexistent run attribute." }], failure: "Expected app ready after fixing the entry point attribute." },
      explanation: "Entry point strings are resolved at dispatch; a wrong attribute fails only when the command runs."
    }),
    summary("recap", "Common mistakes and lesson summary", "**Common mistakes**\n\n- Naming an entry point attribute that does not exist or is not callable with zero arguments. The failure only appears when the command runs.\n- Running code at import time instead of inside main() behind the __main__ guard. Tests then import side effects.\n- Expecting the return value of a console script to set the exit code. It does not; call sys.exit(main()) yourself.\n- Editing only pyproject.toml and forgetting to reinstall before testing the new command.\n\n**Summary**\n\n- [project] holds name/version/dependencies; [project.scripts] maps commands to module:function.\n- A console script is import + getattr + call of a zero-argument main().\n- python -m pkg runs __main__.py; both paths keep import side-effect free."),
    choice("quiz-entrypoint", "Lesson review", {
      prompt: "What does an installed console script 'tool = pkg.cli:main' actually do when you run 'tool'?",
      options: [{ value: "call-main", label: "Imports pkg.cli, gets main, and calls it with no arguments", feedback: "Correct - that is the generated launcher in one line." }, { value: "run-module", label: "Executes pkg/cli.py top to bottom as a script file", feedback: "The launcher imports the module; execution happens because main() is called." }, { value: "shell-eval", label: "Passes 'pkg.cli:main' to the shell as a command", feedback: "The colon string is parsed by the installer/launcher, not the shell." }],
      correct: "call-main",
      explanation: "Console scripts are generated launchers: import the module, fetch the named zero-argument callable, and call it."
    })
  ],
  commonMistakes: [{ mistake: "Entry point names a missing or non-callable attribute", fix: "Point module:function at an existing zero-argument function." }, { mistake: "Work at import time instead of inside main()", fix: "Guard program entry with if __name__ == '__main__'." }, { mistake: "Assuming console-script return values set exit codes", fix: "Wrap with sys.exit(main()) when codes matter." }],
  summary: ["pyproject.toml [project] identifies the distribution; [project.scripts] declares commands.","A console script imports module:function and calls it with no arguments.","python -m pkg relies on __main__.py; keep imports side-effect free."]
};
