// Java Advanced - Module 4, Lesson 4: Final Project: Concurrent Movie Stats Pipeline
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Final Project: Concurrent Movie Stats Pipeline",
  minutes: 45,
  objectives: [
    "Parse movie and rating rows through validated factory methods that reject malformed input.",
    "Ingest two rating 'files' concurrently on a fixed pool and collect with Future.get in submission order.",
    "Aggregate with streams: per-genre averages and the top movie, printed deterministically.",
    "Diagnose workers that print their own results in completion order."
  ],
  prerequisites: [
    "Java Advanced Module 1: records, streams and Optionals.",
    "Java Advanced Module 3: executors, concurrent collections and CompletableFuture.",
    "Java Advanced Module 4 Lessons 1-3: retention, measurement and deterministic seams."
  ],
  steps: [
    read("hook", "The brief: ratings from many files, one deterministic report", `
The final project is a **Concurrent Movie Stats Pipeline**: movie rating rows arrive in several files, a fixed thread pool ingests them in parallel, and the program reports per-genre averages and the top movie.

Required features, straight from the brief:

- \`record\` types for \`Movie\` and \`Rating\`, created through **validated factory methods** that reject malformed rows instead of crashing;
- two rating files read through a **fixed thread pool**, results merged safely;
- **stream aggregations**: per-genre averages and the top movie;
- one **CompletableFuture** fan-out step for independent enrichment;
- deterministic ordering in the final report, with clear handling for malformed rows.

Every requirement is a Module 1-4 idea in work clothes: records and factories (Module 1), deterministic ordering (Module 2), the pool and futures (Module 3), and the measurement/testing discipline that keeps the report trustworthy (Module 4).
`),
    read("model", "The pipeline shape", `
Four stages, each deterministic in its own way:

\`\`\`java
record Movie(String id, String title, String genre) {}
record Rating(String movieId, int stars) {}

static Rating parseRating(String row) {
    String[] parts = row.split("\\\\|");
    if (parts.length != 2) throw new IllegalArgumentException(row);
    int stars = Integer.parseInt(parts[1]);   // may throw - the caller reports
    if (stars < 1 || stars > 5) throw new IllegalArgumentException(row);
    return new Rating(parts[0], stars);
}
\`\`\`

- **Parse** - one row in, one record or one exception out; validation lives in the factory, not scattered over callers.
- **Ingest** - one Callable per file; each returns its valid ratings and its invalid-row lines. The pool runs them concurrently; \`Future.get()\` in submission order collects deterministically.
- **Aggregate** - stream over ratings joined with movies: group by genre for averages, scan for the top movie; sort before printing.
- **Enrich** - one CompletableFuture step for something independent (here: building the title lookup), joined in a fixed order.
`),
    read("apply", "Read the data, then check yourself", `
The dataset is fixed: three movies (M1 Sunrise drama, M2 Comet comedy, M3 Horizon drama) and two files of rating rows. File A holds \`M1|4, M2|5, M3|3, M1|x\`; file B holds \`M3|5, M2|2, bad-row, M1|3\`.

Before running, predict the report:

- **Invalid rows**: M1|x (stars not a number) and bad-row (no separator) - one line each, reported in file submission order.
- **Valid ratings**: six (three per file).
- **Per-genre averages**: comedy (M2: 5 and 2) averages 3.5; drama (M1: 4 and 3, M3: 3 and 5) averages 3.75. Printed alphabetically: comedy first.
- **Top movie**: M3 Horizon averages 4.0, the highest of 3.5, 3.5 and 4.0.

The self-check: if your program's numbers differ from these, the bug is in your aggregation, not in the data. And the trap the debug step grades: workers that print their own file's report put completion order into the output - workers return values; main prints.
`),
    code("guided-parse-and-ingest", "Guided practice: validation and concurrent ingestion", {
      prompt: "Implement parseRating and the two per-file ingestion tasks so the program reports the two invalid rows in file order and then ratings=6.",
      instructions: [
        "parseRating rejects a row without exactly two parts or with stars outside 1..5 by throwing IllegalArgumentException with the row as the message.",
        "Each ingest task parses its file's rows, collects valid ratings, and records 'invalid=<row>' lines for the rest.",
        "Submit file A then file B; collect with Future.get in that order; print the invalid lines, then the count."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MoviePipeline {

    record Rating(String movieId, int stars) {}

    static final List<String> FILE_A = List.of("M1|4", "M2|5", "M3|3", "M1|x");
    static final List<String> FILE_B = List.of("M3|5", "M2|2", "bad-row", "M1|3");

    static Rating parseRating(String row) {
        // TODO: split on "|"; require two parts; stars must be 1..5; else throw
        return null;
    }

    record Ingest(List<Rating> ratings, List<String> invalid) {}

    static Ingest ingest(List<String> rows) {
        List<Rating> ratings = new ArrayList<>();
        List<String> invalid = new ArrayList<>();
        for (String row : rows) {
            // TODO: parse; collect or record 'invalid=<row>'
        }
        return new Ingest(ratings, invalid);
    }

    public static void main(String[] args) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            Callable<Ingest> taskA = () -> ingest(FILE_A);
            Callable<Ingest> taskB = () -> ingest(FILE_B);
            // TODO: submit A then B; print invalid lines in file order; print the total count
        } finally {
            pool.shutdown();
        }
    }
}`,
      expectedOutput: "invalid=M1|x\ninvalid=bad-row\nratings=6",
      hints: [
        "Integer.parseInt can throw NumberFormatException - let it happen, or catch it and treat the row as invalid.",
        "Each task returns its own Ingest; nothing inside a task prints.",
        "Collect A then B with get(); print from main after both."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MoviePipeline {

    record Rating(String movieId, int stars) {}

    static final List<String> FILE_A = List.of("M1|4", "M2|5", "M3|3", "M1|x");
    static final List<String> FILE_B = List.of("M3|5", "M2|2", "bad-row", "M1|3");

    static Rating parseRating(String row) {
        String[] parts = row.split("\\\\|");
        if (parts.length != 2) {
            throw new IllegalArgumentException(row);
        }
        int stars;
        try {
            stars = Integer.parseInt(parts[1]);
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException(row);
        }
        if (stars < 1 || stars > 5) {
            throw new IllegalArgumentException(row);
        }
        return new Rating(parts[0], stars);
    }

    record Ingest(List<Rating> ratings, List<String> invalid) {}

    static Ingest ingest(List<String> rows) {
        List<Rating> ratings = new ArrayList<>();
        List<String> invalid = new ArrayList<>();
        for (String row : rows) {
            try {
                ratings.add(parseRating(row));
            } catch (IllegalArgumentException e) {
                invalid.add("invalid=" + row);
            }
        }
        return new Ingest(ratings, invalid);
    }

    public static void main(String[] args) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            Callable<Ingest> taskA = () -> ingest(FILE_A);
            Callable<Ingest> taskB = () -> ingest(FILE_B);
            Ingest a = pool.submit(taskA).get();
            Ingest b = pool.submit(taskB).get();
            for (String line : a.invalid()) {
                System.out.println(line);
            }
            for (String line : b.invalid()) {
                System.out.println(line);
            }
            System.out.println("ratings=" + (a.ratings().size() + b.ratings().size()));
        } finally {
            pool.shutdown();
        }
    }
}`,
        explanation: "Validation lives in the factory; each task returns its Ingest; main collects A then B with get(), so the invalid rows report in file order and the count is six - regardless of which worker finished first."
      },
      support: {
        simpler: "Write parseRating first and test it on 'M1|x' by hand before adding any concurrency.",
        example: "if (parts.length != 2) throw new IllegalArgumentException(row);",
        steps: "1. Implement parseRating.\n2. Implement the ingest loop.\n3. Submit, collect in order, print."
      },
      check: {
        exactOutput: "invalid=M1|x\ninvalid=bad-row\nratings=6",
        sourceRequires: [
          { pattern: /IllegalArgumentException/, message: "The factory rejects malformed rows with IllegalArgumentException." },
          { pattern: /pool\.submit/, message: "Submit both ingestion tasks to the pool." },
          { pattern: /\.get\(\)/, message: "Collect each result with Future.get in submission order." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stubs." }
        ],
        failure: "The report must print the two invalid rows in file order, then ratings=6."
      },
      explanation: "Concurrent ingestion with deterministic collection: the workers do the parsing, main decides the order."
    }),
    code("independent-aggregate", "Independent practice: the aggregation report", {
      prompt: "Complete the aggregation so the pipeline prints its per-genre averages alphabetically and the top movie: comedy=3.5, drama=3.75, top=Horizon:4.0. The ingestion layer is already in place.",
      instructions: [
        "Build the title/genre lookup with a CompletableFuture and join it before aggregating.",
        "Group the six ratings by genre and average the stars.",
        "Print genres alphabetically, then the top movie by average with the highest first (ties broken by id order)."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Collectors;

public class MovieReport {

    record Movie(String id, String title, String genre) {}
    record Rating(String movieId, int stars) {}

    static final Map<String, Movie> MOVIES = Map.of(
        "M1", new Movie("M1", "Sunrise", "drama"),
        "M2", new Movie("M2", "Comet", "comedy"),
        "M3", new Movie("M3", "Horizon", "drama"));

    public static void main(String[] args) {
        CompletableFuture<Map<String, Movie>> lookup =
            CompletableFuture.supplyAsync(() -> MOVIES);
        Map<String, Movie> movies = lookup.join();
        List<Rating> ratings = List.of(
            new Rating("M1", 4), new Rating("M2", 5),
            new Rating("M3", 3), new Rating("M3", 5),
            new Rating("M2", 2), new Rating("M1", 3));
        // TODO: average stars per genre, print alphabetically as genre=value
        // TODO: find the movie with the highest average, print top=Title:avg
    }
}`,
      expectedOutput: "comedy=3.5\ndrama=3.75\ntop=Horizon:4.0",
      hints: [
        "Join ratings with movies: movies.get(r.movieId()).genre().",
        "Collectors.groupingBy + averagingDouble gives genre averages as a Map.",
        "Compute each movie's average with groupingBy movieId, then pick the max and print its title and average."
      ],
      solution: {
        code: `import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Collectors;

public class MovieReport {

    record Movie(String id, String title, String genre) {}
    record Rating(String movieId, int stars) {}

    static final Map<String, Movie> MOVIES = Map.of(
        "M1", new Movie("M1", "Sunrise", "drama"),
        "M2", new Movie("M2", "Comet", "comedy"),
        "M3", new Movie("M3", "Horizon", "drama"));

    public static void main(String[] args) {
        CompletableFuture<Map<String, Movie>> lookup =
            CompletableFuture.supplyAsync(() -> MOVIES);
        Map<String, Movie> movies = lookup.join();
        List<Rating> ratings = List.of(
            new Rating("M1", 4), new Rating("M2", 5),
            new Rating("M3", 3), new Rating("M3", 5),
            new Rating("M2", 2), new Rating("M1", 3));
        Map<String, Double> genreAvg = ratings.stream()
            .collect(Collectors.groupingBy(
                r -> movies.get(r.movieId()).genre(),
                Collectors.averagingDouble(Rating::stars)));
        genreAvg.entrySet().stream()
            .sorted(Map.Entry.comparingByKey())
            .forEach(e -> System.out.println(e.getKey() + "=" + e.getValue()));
        Map<String, Double> movieAvg = ratings.stream()
            .collect(Collectors.groupingBy(
                Rating::movieId,
                Collectors.averagingDouble(Rating::stars)));
        Map.Entry<String, Double> top = movieAvg.entrySet().stream()
            .max(Map.Entry.<String, Double>comparingByValue()
                .thenComparing(Map.Entry.comparingByKey()))
            .orElseThrow();
        System.out.println("top=" + movies.get(top.getKey()).title() + ":" + top.getValue());
    }
}`,
        explanation: "The genre averages print alphabetically, and the top movie wins on average with id order breaking ties - so the report is identical on every run even though the lookup was built asynchronously."
      },
      support: {
        simpler: "Build the two groupingBy maps first, then decide the print order.",
        example: "Collectors.groupingBy(r -> movies.get(r.movieId()).genre(), Collectors.averagingDouble(Rating::stars))",
        steps: "1. Compute genre averages and print sorted by key.\n2. Compute per-movie averages.\n3. Pick the max and print the top line."
      },
      check: {
        exactOutput: "comedy=3.5\ndrama=3.75\ntop=Horizon:4.0",
        sourceRequires: [
          { pattern: /groupingBy/, message: "Aggregate with groupingBy collectors." },
          { pattern: /sorted/, message: "Sort before printing so the order is fixed." },
          { pattern: /join\(\)/, message: "Join the CompletableFuture lookup before using it." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stubs." }
        ],
        failure: "The report must print comedy=3.5, drama=3.75 and top=Horizon:4.0."
      },
      explanation: "Determinism comes from sorting: the aggregation may run anywhere, but the print order is alphabetical and the tie-break is by id."
    }),
    debug("debug-worker-prints", "Fix the workers that print", {
      prompt: "This pipeline prints its two invalid-row reports from inside the worker tasks, so whichever file finishes first prints first - the report flips between runs. Make the tasks return their lines and print from main in file order: invalid=M1|x then invalid=bad-row, then ratings=6.",
      instructions: [
        "Read ingest: it prints while it parses - the workers own the output.",
        "Return the invalid lines from the task instead; main prints after both get() calls.",
        "Keep the same fixed data; only the ownership of printing changes."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class RacePrintPipeline {

    record Rating(String movieId, int stars) {}
    record Ingest(List<Rating> ratings, List<String> invalid) {}

    static final List<String> FILE_A = List.of("M1|4", "M2|5", "M3|3", "M1|x");
    static final List<String> FILE_B = List.of("M3|5", "M2|2", "bad-row", "M1|3");

    static Rating parseRating(String row) {
        String[] parts = row.split("\\\\|");
        if (parts.length != 2) throw new IllegalArgumentException(row);
        int stars;
        try {
            stars = Integer.parseInt(parts[1]);
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException(row);
        }
        if (stars < 1 || stars > 5) throw new IllegalArgumentException(row);
        return new Rating(parts[0], stars);
    }

    static Ingest ingest(List<String> rows) {
        List<Rating> ratings = new ArrayList<>();
        List<String> invalid = new ArrayList<>();
        for (String row : rows) {
            try {
                ratings.add(parseRating(row));
            } catch (IllegalArgumentException e) {
                System.out.println("invalid=" + row);   // BUG: the worker prints - completion order leaks into output
                invalid.add("invalid=" + row);
            }
        }
        return new Ingest(ratings, invalid);
    }

    public static void main(String[] args) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            Callable<Ingest> taskA = () -> ingest(FILE_A);
            Callable<Ingest> taskB = () -> ingest(FILE_B);
            Ingest a = pool.submit(taskA).get();
            Ingest b = pool.submit(taskB).get();
            System.out.println("ratings=" + (a.ratings().size() + b.ratings().size()));
        } finally {
            pool.shutdown();
        }
    }
}`,
      expectedOutput: "invalid=M1|x\ninvalid=bad-row\nratings=6",
      hints: [
        "The println inside ingest is the bug - it runs on a pool thread.",
        "The Ingest record already carries the lines; main just needs to print them.",
        "Fixed order = A's lines, then B's lines, then the count."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class RacePrintPipeline {

    record Rating(String movieId, int stars) {}
    record Ingest(List<Rating> ratings, List<String> invalid) {}

    static final List<String> FILE_A = List.of("M1|4", "M2|5", "M3|3", "M1|x");
    static final List<String> FILE_B = List.of("M3|5", "M2|2", "bad-row", "M1|3");

    static Rating parseRating(String row) {
        String[] parts = row.split("\\\\|");
        if (parts.length != 2) throw new IllegalArgumentException(row);
        int stars;
        try {
            stars = Integer.parseInt(parts[1]);
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException(row);
        }
        if (stars < 1 || stars > 5) throw new IllegalArgumentException(row);
        return new Rating(parts[0], stars);
    }

    static Ingest ingest(List<String> rows) {
        List<Rating> ratings = new ArrayList<>();
        List<String> invalid = new ArrayList<>();
        for (String row : rows) {
            try {
                ratings.add(parseRating(row));
            } catch (IllegalArgumentException e) {
                invalid.add("invalid=" + row);
            }
        }
        return new Ingest(ratings, invalid);
    }

    public static void main(String[] args) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            Callable<Ingest> taskA = () -> ingest(FILE_A);
            Callable<Ingest> taskB = () -> ingest(FILE_B);
            Ingest a = pool.submit(taskA).get();
            Ingest b = pool.submit(taskB).get();
            for (String line : a.invalid()) {
                System.out.println(line);
            }
            for (String line : b.invalid()) {
                System.out.println(line);
            }
            System.out.println("ratings=" + (a.ratings().size() + b.ratings().size()));
        } finally {
            pool.shutdown();
        }
    }
}`,
        explanation: "The workers now return their lines and main prints after both futures complete, so the report order is the submission order - file A, file B, then the count - on every run."
      },
      support: {
        simpler: "Workers compute and return; main decides what the world sees.",
        example: "for (String line : a.invalid()) { System.out.println(line); }",
        steps: "1. Delete the println inside ingest.\n2. Print A's then B's lines in main.\n3. Run twice: identical output."
      },
      check: {
        exactOutput: "invalid=M1|x\ninvalid=bad-row\nratings=6",
        sourceRequires: [
          { pattern: /for\s*\(String line/, message: "Print the returned lines from main, in file order." }
        ],
        sourceForbids: [
          { pattern: /invalid=.*\);.*\/\/ BUG/, message: "The worker must not print." }
        ],
        failure: "The report must print file A's invalid row, then file B's, then ratings=6 - in that order, every run."
      },
      explanation: "Output ownership is a design decision: whoever owns printing owns the order; workers return values, main prints."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Parsing without validating - one bad row crashes the whole pipeline.
- Workers printing their own results; completion order becomes report order.
- Aggregations printed in whatever order the map iterates.

**Summary**
- Validated factories put every rejection in one place.
- Fixed pool, submission-order collection: concurrency without reordering.
- Sort or fix the order before printing; ties break deterministically.
- CompletableFuture for independent enrichment, joined in a fixed order.
`),
    choice("review", "Lesson review", {
      prompt: "The pipeline ingests two files concurrently. What guarantees the invalid-row lines print in file order?",
      options: [
        { value: "collect-order", label: "The tasks return their lines and main prints after collecting the futures in submission order.", feedback: "Correct - workers return values; main owns the order." },
        { value: "pool-size", label: "A pool of one thread would serialize the files in order.", feedback: "That gives up the concurrency the project exists for, and still trusts pool policy." },
        { value: "file-size", label: "File A is smaller, so it always finishes first.", feedback: "Finishing first is not a promise; it is a coincidence of this dataset." }
      ],
      correct: "collect-order",
      explanation: "Deterministic reports come from collecting in submission order and printing from main - never from hoping about completion."
    })
  ],
  commonMistakes: [
    { mistake: "Letting worker tasks print results.", fix: "Return the data; main prints after collecting in a fixed order." },
    { mistake: "Printing aggregate maps unsorted.", fix: "Sort by key (or by value with a deterministic tie-break) before printing." }
  ],
  summary: [
    "Validated record factories keep malformed rows out of the pipeline.",
    "Fixed pool + Future.get in submission order = deterministic ingestion.",
    "Stream aggregations print sorted; ties break by a fixed rule.",
    "CompletableFuture enrichment joins in a fixed order before use.",
    "Workers return values; main owns printing and therefore the order."
  ]
};