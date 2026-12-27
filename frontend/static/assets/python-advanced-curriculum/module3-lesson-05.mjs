// Python Advanced - Module 3, Lesson 5: Logging and Configuration
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "Logging and Configuration",
  minutes: 30,
  objectives: ["Configure a logger with a handler and formatter that emit deterministic lines.","Build settings from a mapping (the environment shape) with defaults and validation.","Diagnose a logger that stays silent because its level filters the message out."],
  prerequisites: ["Python Intermediate: exceptions and modules.","Module 3, Lesson 4 (testing) for asserting log output."],
  steps: [
    read("logging-basics", "Loggers, handlers, formatters", "logging separates three roles: a logger named by dotted path (app.db) captures a message at a level (DEBUG < INFO < WARNING < ERROR < CRITICAL); handlers decide where it goes (console, file, memory); a formatter renders the record ('%(levelname)s %(name)s %(message)s'). Records propagate up the hierarchy by default, so configuring the root logger usually suffices, but libraries should only add a NullHandler. For deterministic output - as in this lesson - attach a StreamHandler to an io.StringIO and format without timestamps."),
    read("levels-filter", "Levels are filters, not verbosity decoration", "A logger only emits records at or above its effective level, and handlers further filter by their own level. The classic silent-logger bug: logger.setLevel(WARNING) then logger.info(...) emits nothing, with no error anywhere. The debug exercise reproduces it. Rule of thumb: setLevels on the logger for the app, keep library loggers at NOTSET so the embedding application decides, and never use print for diagnostics you may need to filter or redirect."),
    read("env-config", "Configuration from the environment", "Twelve-factor style: code stays identical, deployment differs via environment variables. Read them with os.environ / os.getenv at the boundary, parse types immediately (int(os.getenv('PORT', '8000'))), validate ranges, and freeze the result in a dataclass so the rest of the app reads typed attributes, never raw strings. For testability the loader takes a mapping parameter: production passes os.environ, tests pass a plain dict - the two exercises here use dicts, keeping output deterministic."),
    code("guided-logging-capture", "Capture log lines deterministically", {
      prompt: "Create logger 'app' writing to an io.StringIO handler formatted as LEVEL:message, set level INFO, log one info and one warning, then print the captured lines joined by '|' (strip the trailing newline).",
      instructions: ["Build StringIO stream and StreamHandler(stream).", "Formatter '%(levelname)s:%(message)s'; add handler; setLevel(logging.INFO).", "log.info('started'); log.warning('low disk').", "Print stream.getvalue().strip() with newlines replaced by '|'."],
      starterCode: "import io, logging\n\nstream = io.StringIO()\n# TODO: handler, formatter, level, two log calls, print captured text\nprint('placeholder')",
      expectedOutput: "INFO:started|WARNING:low disk",
      hints: ["No timestamps in the format string keeps output byte-identical every run.", "Handlers write to StringIO exactly as they would to a file."],
      solution: { code: "import io, logging\n\nstream = io.StringIO()\nhandler = logging.StreamHandler(stream)\nhandler.setFormatter(logging.Formatter('%(levelname)s:%(message)s'))\nlog = logging.getLogger('app')\nlog.addHandler(handler)\nlog.setLevel(logging.INFO)\nlog.info('started')\nlog.warning('low disk')\nprint(stream.getvalue().strip().replace(chr(10), '|'))", explanation: "StringIO capture makes handler output assertable; level INFO admits both records in call order." },
      support: { simpler: "Handler to StringIO, formatter without times.", example: "logging.StreamHandler(stream)", steps: "1. Wire handler and formatter. 2. Log info and warning. 3. Print captured text joined by |." },
      check: { exactOutput: "INFO:started|WARNING:low disk", sourceRequires: [{ pattern: /StreamHandler\(stream\)/, message: "Attach the handler to the StringIO stream." }, { pattern: /setLevel\(logging\.INFO\)/, message: "Set the logger level so INFO is admitted." }, { pattern: /levelname/, message: "Use the level name in the format." }], sourceForbids: [], failure: "Expected INFO:started|WARNING:low disk." },
      explanation: "StringIO handlers make log output deterministic and assertable."
    }),
    code("independent-env-config", "Settings dataclass from a mapping", {
      prompt: "Write a frozen Settings dataclass (host: str, port: int, debug: bool) and load_settings(env: dict) with defaults host='localhost', port from env.get('PORT', '8000') parsed to int, debug true only for env DEBUG == '1'. Validate port in 1..65535 raising ValueError otherwise. Print the settings for {'PORT': '9000', 'DEBUG': '1'}.",
      instructions: ["load_settings reads env.get with defaults.", "int() the port string; check 1 <= port <= 65535.", "debug = env.get('DEBUG') == '1'.", "Print load_settings({'PORT': '9000', 'DEBUG': '1'})."],
      starterCode: "from dataclasses import dataclass\n\n@dataclass(frozen=True)\nclass Settings:\n    host: str\n    port: int\n    debug: bool\n    # TODO: load_settings(env) with defaults and port validation\nprint('placeholder')",
      expectedOutput: "Settings(host='localhost', port=9000, debug=True)",
      hints: ["The env dict stands in for os.environ - same .get shape, deterministic values.", "Parse and validate at the boundary, then freeze into a dataclass."],
      solution: { code: "from dataclasses import dataclass\n\n@dataclass(frozen=True)\nclass Settings:\n    host: str\n    port: int\n    debug: bool\n\ndef load_settings(env):\n    port = int(env.get('PORT', '8000'))\n    if not 1 <= port <= 65535:\n        raise ValueError('port out of range')\n    return Settings(\n        host=env.get('HOST', 'localhost'),\n        port=port,\n        debug=env.get('DEBUG') == '1',\n    )\n\nprint(load_settings({'PORT': '9000', 'DEBUG': '1'}))", explanation: "Strings in, typed validated Settings out: port parsed to int, range-checked, defaults applied." },
      support: { simpler: "Parse at the boundary, freeze in a dataclass.", example: "int(env.get('PORT', '8000'))", steps: "1. Write load_settings. 2. Validate the port range. 3. Print the Settings repr." },
      check: { exactOutput: "Settings(host='localhost', port=9000, debug=True)", sourceRequires: [{ pattern: /def load_settings\(env\)/, message: "Write the mapping-based settings loader." }, { pattern: /int\(env\.get\(.PORT./, message: "Parse the port string to int with a default." }, { pattern: /1 <= port <= 65535/, message: "Validate the port range." }], sourceForbids: [{ pattern: /os\.environ/, message: "Take the mapping as a parameter instead of reading os.environ directly." }], failure: "Expected Settings(host='localhost', port=9000, debug=True)." },
      explanation: "Environment mappings become typed, validated Settings at the boundary."
    }),
    debug("debug-silent-logger", "The logger swallows its INFO line", {
      prompt: "log.info('ready') emits nothing because the logger level is WARNING. The captured stream stays empty. Fix the level to INFO so both lines appear.",
      instructions: ["Change setLevel(logging.WARNING) to setLevel(logging.INFO).", "Keep handler and formatter untouched."],
      starterCode: "import io, logging\n\nstream = io.StringIO()\nhandler = logging.StreamHandler(stream)\nhandler.setFormatter(logging.Formatter('%(levelname)s:%(message)s'))\nlog = logging.getLogger('app')\nlog.addHandler(handler)\nlog.setLevel(logging.WARNING)\nlog.info('ready')\nlog.warning('careful')\nprint(stream.getvalue().strip().replace(chr(10), '|'))",
      expectedOutput: "INFO:ready|WARNING:careful",
      hints: ["A logger emits only records at or above its level; INFO < WARNING, so the first call was filtered.", "The handler was fine all along - the filter was the bug."],
      solution: { code: "import io, logging\n\nstream = io.StringIO()\nhandler = logging.StreamHandler(stream)\nhandler.setFormatter(logging.Formatter('%(levelname)s:%(message)s'))\nlog = logging.getLogger('app')\nlog.addHandler(handler)\nlog.setLevel(logging.INFO)\nlog.info('ready')\nlog.warning('careful')\nprint(stream.getvalue().strip().replace(chr(10), '|'))", explanation: "Lowering the logger level to INFO admits both records; WARNING still passes, now alongside INFO." },
      support: { simpler: "Level INFO admits info and above.", example: "log.setLevel(logging.INFO)", steps: "1. Set level INFO. 2. Run both log calls. 3. Compare both captured lines." },
      check: { exactOutput: "INFO:ready|WARNING:careful", sourceRequires: [{ pattern: /setLevel\(logging\.INFO\)/, message: "Set INFO level so the info record is emitted." }], sourceForbids: [{ pattern: /setLevel\(logging\.WARNING\)/, message: "WARNING level filters the INFO record out." }], failure: "Expected INFO:ready|WARNING:careful." },
      explanation: "Logger levels silently filter records below the threshold."
    }),
    summary("recap", "Common mistakes and lesson summary", "**Common mistakes**\n\n- Logger level WARNING silently discarding INFO records. Levels filter; nothing errors.\n- Reading os.environ deep inside business logic. Parse once at the boundary into a frozen Settings dataclass.\n- Formats with timestamps in tests, making output nondeterministic. Capture to StringIO without time fields.\n- Using print for diagnostics that need filtering, routing or levels. Use logging.\n\n**Summary**\n\n- Loggers capture by level, handlers route, formatters render.\n- StringIO handlers make log output assertable and deterministic.\n- Environment mappings become typed, validated Settings at the boundary."),
    choice("quiz-log-level", "Lesson review", {
      prompt: "A handler is attached and correct, yet log.info(...) emits nothing. What is the most likely cause?",
      options: [{ value: "level-filter", label: "The logger's (or handler's) level is above INFO, filtering the record out", feedback: "Correct - levels are silent filters; nothing raises." }, { value: "formatter", label: "The formatter string is missing %(message)s", feedback: "A missing field would raise or garble output, not silence INFO selectively." }, { value: "propagate", label: "Propagation to the parent logger is disabled", feedback: "Propagation affects parents; this logger's own handler would still emit." }],
      correct: "level-filter",
      explanation: "Records below the effective level are dropped silently. Check setLevel on logger and handler first."
    })
  ],
  commonMistakes: [{ mistake: "INFO records filtered by a WARNING logger level", fix: "Set the logger level to INFO (or DEBUG) when info output is expected." }, { mistake: "Raw os.environ strings used throughout the app", fix: "Parse/validate once into a frozen Settings dataclass; pass mappings in tests." }, { mistake: "Timestamped formats asserted verbatim in tests", fix: "Capture to StringIO with a time-free formatter." }],
  summary: ["Logger/handler/formatter split routing, filtering and rendering.","Levels silently filter records below the threshold.","Env mappings parse into typed, validated, frozen Settings."]
};
