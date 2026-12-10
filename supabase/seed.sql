begin;

-- price_inr is intentionally omitted: the existing schema supplies its default.
-- Set an approved price before publishing any course.
insert into public.courses (
  title,
  slug,
  description,
  programming_language,
  level,
  is_published
)
values
  (
    'C Programming - Basic',
    'c-programming-basic',
    'Learn to write, compile, and reason about small C programs. Build a reliable foundation in types, control flow, functions, and arrays.',
    'C',
    'Basic',
    false
  ),
  (
    'C Programming - Intermediate',
    'c-programming-intermediate',
    'Work confidently with pointers, dynamic memory, structures, strings, files, and multi-file C programs while practicing safe resource ownership.',
    'C',
    'Intermediate',
    false
  ),
  (
    'C Programming - Advanced',
    'c-programming-advanced',
    'Study robust C API design, undefined behavior, generic data structures, concurrency, diagnostics, and evidence-based performance work.',
    'C',
    'Advanced',
    false
  ),
  (
    'Java Programming - Basic',
    'java-programming-basic',
    'Start with Java source files, the JVM, variables, expressions, decisions, loops, methods, and arrays through short runnable programs.',
    'Java',
    'Basic',
    false
  ),
  (
    'Java Programming - Intermediate',
    'java-programming-intermediate',
    'Apply object-oriented design, collections, generics, exceptions, and file APIs to organize practical Java applications.',
    'Java',
    'Intermediate',
    false
  ),
  (
    'Java Programming - Advanced',
    'java-programming-advanced',
    'Build deeper Java expertise in concurrency, JVM behavior, performance measurement, architecture, and automated testing.',
    'Java',
    'Advanced',
    false
  ),
  (
    'Python Programming - Basic',
    'python-programming-basic',
    'Learn Python syntax, built-in data types, decisions, loops, functions, and collections by writing and improving small programs.',
    'Python',
    'Basic',
    false
  ),
  (
    'Python Programming - Intermediate',
    'python-programming-intermediate',
    'Structure Python programs with modules, exceptions, files, classes, iterators, generators, and focused automated tests.',
    'Python',
    'Intermediate',
    false
  ),
  (
    'Python Programming - Advanced',
    'python-programming-advanced',
    'Use decorators, context managers, typing, asynchronous programming, packaging, testing, and profiling to build maintainable Python systems.',
    'Python',
    'Advanced',
    false
  )
on conflict (slug) do nothing;

with module_seed (course_slug, title, description, sort_order) as (
  values
    ('c-programming-basic', 'First C Programs', 'Set up a compiler, understand the shape of a C program, and use variables and expressions deliberately.', 1),
    ('c-programming-basic', 'Decisions and Repetition', 'Choose between alternatives and repeat work with conditions and loops.', 2),
    ('c-programming-basic', 'Functions and Arrays', 'Break work into functions and process ordered collections safely.', 3),

    ('c-programming-intermediate', 'Pointers and Resource Ownership', 'Read pointer expressions, pass addresses to functions, and manage allocated memory with clear ownership.', 1),
    ('c-programming-intermediate', 'Structures and Text', 'Model records with structures and handle null-terminated text within explicit bounds.', 2),
    ('c-programming-intermediate', 'Files and Program Organization', 'Use file streams safely and split a program into maintainable translation units.', 3),

    ('c-programming-advanced', 'Robust APIs and Undefined Behavior', 'Design clear interfaces and recognize operations whose behavior the C standard does not define.', 1),
    ('c-programming-advanced', 'Generic Data Structures', 'Use function pointers and explicit ownership to build reusable containers.', 2),
    ('c-programming-advanced', 'Concurrency and Diagnostics', 'Coordinate threads safely and use compiler, sanitizer, and test feedback to improve reliability.', 3),

    ('java-programming-basic', 'Java Setup and Values', 'Compile and run a small Java application, then work with primitive values and expressions.', 1),
    ('java-programming-basic', 'Decisions and Loops', 'Use boolean expressions, branching, and loops to express common program logic.', 2),
    ('java-programming-basic', 'Methods and Arrays', 'Create reusable methods and process arrays with indexed loops.', 3),

    ('java-programming-intermediate', 'Classes and Object Design', 'Encapsulate state, initialize objects, and model behavior with classes and interfaces.', 1),
    ('java-programming-intermediate', 'Collections and Generics', 'Choose collection types and use generics to preserve type safety.', 2),
    ('java-programming-intermediate', 'Errors, Files, and Streams', 'Handle exceptional conditions and read or transform data using standard Java APIs.', 3),

    ('java-programming-advanced', 'Concurrency Fundamentals', 'Use executors and synchronization primitives while avoiding shared-state hazards.', 1),
    ('java-programming-advanced', 'JVM and Performance', 'Understand object lifetime and measure program behavior before optimizing.', 2),
    ('java-programming-advanced', 'Architecture and Testing', 'Separate responsibilities, test behavior, and evolve code without coupling unrelated concerns.', 3),

    ('python-programming-basic', 'Python Syntax and Values', 'Run Python code and learn names, built-in values, expressions, and basic input and output.', 1),
    ('python-programming-basic', 'Conditions and Loops', 'Make decisions and repeat operations using readable Python control flow.', 2),
    ('python-programming-basic', 'Functions and Collections', 'Write reusable functions and organize related values in lists and dictionaries.', 3),

    ('python-programming-intermediate', 'Modules, Exceptions, and Files', 'Split code into modules, handle expected failures, and work with files using context managers.', 1),
    ('python-programming-intermediate', 'Classes and Object Modeling', 'Represent domain concepts with classes, composition, and dataclasses.', 2),
    ('python-programming-intermediate', 'Iteration and Testing', 'Use iterators and generators, then verify behavior with focused tests.', 3),

    ('python-programming-advanced', 'Abstractions and Type Contracts', 'Use decorators, context managers, and type annotations to make reusable behavior explicit.', 1),
    ('python-programming-advanced', 'Concurrency and Async I/O', 'Choose threads, processes, or asyncio based on the workload and its blocking behavior.', 2),
    ('python-programming-advanced', 'Packaging and Performance', 'Package a project, profile representative workloads, and protect improvements with tests.', 3)
)
insert into public.course_modules (course_id, title, description, sort_order)
select c.id, m.title, m.description, m.sort_order
from module_seed m
join public.courses c on c.slug = m.course_slug
on conflict (course_id, sort_order) do nothing;

with lesson_seed (
  course_slug,
  module_sort_order,
  sort_order,
  title,
  content
) as (
  values
    ('c-programming-basic', 1, 1, 'Compile and Run a C Program', $lesson$
Goal
Understand the path from source code to a running C program.

Explanation
A C source file is translated by a compiler into an executable. A hosted C program begins at main. The standard library declaration for printf comes from stdio.h, and returning zero from main reports successful completion to the operating system. Compile with warnings enabled so the compiler can point out mistakes early.

Example
#include <stdio.h>

int main(void) {
    printf("Hello, C!\n");
    return 0;
}

Compile with: cc -std=c17 -Wall -Wextra -pedantic hello.c -o hello

Exercise
Change the program to print your name and two learning goals on separate lines. Compile it again with all four compiler options shown above. If the compiler reports a warning, explain what it means before continuing.
$lesson$),
    ('c-programming-basic', 1, 2, 'Variables, Types, and Expressions', $lesson$
Goal
Choose an appropriate type and make expression behavior visible.

Explanation
Use int for whole-number counts, double for fractional measurements, and char for a single character. Initialize variables before reading them. Integer division discards the fractional part, so converting one operand to double changes the calculation. printf format specifiers must match the value being printed.

Example
#include <stdio.h>

int main(void) {
    int completed = 7;
    int total = 10;
    double ratio = (double) completed / total;
    printf("%d of %d lessons: %.2f\n", completed, total, ratio);
    return 0;
}

Exercise
Store a distance in kilometres as a double, convert it to metres, and print both values to two decimal places. Then compute 7 / 2 and 7.0 / 2.0 and describe why the results differ.
$lesson$),
    ('c-programming-basic', 2, 1, 'Branching with if and switch', $lesson$
Goal
Select behavior using explicit conditions.

Explanation
An if/else chain is useful for ranges and independent conditions. A switch is useful when one expression is compared with several constant cases. Use braces consistently, keep each branch focused, and include a default case when a value may be unexpected. In C, zero is false and nonzero is true, but comparisons make intent clearer.

Example
#include <stdio.h>

int main(void) {
    int score = 82;
    if (score >= 90) {
        puts("Excellent");
    } else if (score >= 60) {
        puts("Pass");
    } else {
        puts("Retry");
    }
    return 0;
}

Exercise
Write a program that takes a month number stored in an int and uses switch to print the season label you choose. Add a default branch for values outside 1 through 12, and test 1, 6, and 13.
$lesson$),
    ('c-programming-basic', 2, 2, 'Loops and Loop Invariants', $lesson$
Goal
Repeat a calculation with a clear stopping condition.

Explanation
Use for when initialization, continuation, and update belong together. Use while when repetition depends on a condition checked before each pass. A loop invariant is a statement that remains true at each iteration; it helps explain why the result is correct. Make sure each pass moves toward termination.

Example
#include <stdio.h>

int main(void) {
    int n = 5;
    int sum = 0;
    for (int value = 1; value <= n; ++value) {
        sum += value;
    }
    printf("Sum from 1 to %d is %d\n", n, sum);
    return 0;
}

Exercise
Read a positive integer n and calculate the sum of its even values from 1 through n. State the loop invariant in a comment, test n = 1 and n = 10, and reject a non-positive input.
$lesson$),
    ('c-programming-basic', 3, 1, 'Functions and Parameters', $lesson$
Goal
Give a calculation a name and a testable boundary.

Explanation
A function declaration tells the compiler a function's return type and parameter types. Define a function before it is called or provide a prototype. C passes arguments by value: assigning to a parameter does not change the caller's variable. Return a result when the caller needs it, and keep each function responsible for one task.

Example
#include <stdio.h>

int smaller(int left, int right) {
    return left < right ? left : right;
}

int main(void) {
    printf("%d\n", smaller(8, 3));
    return 0;
}

Exercise
Write a function named clamp that accepts an int value and lower and upper bounds. Return the nearest bound when the value is outside the range. Test below-range, in-range, and above-range inputs.
$lesson$),
    ('c-programming-basic', 3, 2, 'Arrays and Bounds', $lesson$
Goal
Process a fixed collection without reading outside its bounds.

Explanation
An array contains adjacent elements of one type, and its valid indices run from zero through length minus one. C does not check array bounds at runtime. Keep the array length in a variable or derive it in the same scope as the array. Visit each element with an index that stays within that range.

Example
#include <stdio.h>

int main(void) {
    int readings[] = {12, 15, 9, 14};
    size_t count = sizeof readings / sizeof readings[0];
    int total = 0;
    for (size_t i = 0; i < count; ++i) {
        total += readings[i];
    }
    printf("Average: %.2f\n", (double) total / count);
    return 0;
}

Exercise
Write a function that receives an int array and its length, then returns the largest value. Decide what the function should do for a zero-length array and document that decision rather than accessing element zero.
$lesson$),

    ('c-programming-intermediate', 1, 1, 'Addresses and Pointer Parameters', $lesson$
Goal
Use a pointer to refer to an object without confusing the pointer with the object.

Explanation
The address operator & produces an object's address; the unary * operator accesses the object through a pointer. A pointer must refer to a live object before it is dereferenced. Passing an address lets a function update a caller-owned value, while the pointer argument itself is still passed by value. Use NULL to represent the absence of a target.

Example
#include <stdio.h>

void add_one(int *value) {
    if (value != NULL) {
        ++*value;
    }
}

int main(void) {
    int count = 4;
    add_one(&count);
    printf("%d\n", count);
    return 0;
}

Exercise
Write a function that accepts two int pointers and swaps the pointed-to values. Handle NULL pointers safely. Call it with two local variables and verify that the variables, not just local pointer copies, change.
$lesson$),
    ('c-programming-intermediate', 1, 2, 'Dynamic Memory and Ownership', $lesson$
Goal
Allocate storage only when needed and release it exactly once.

Explanation
malloc returns either a pointer to suitably aligned storage or NULL. Check the result before use. The allocated storage is uninitialized, so assign values before reading them. free ends the allocation's lifetime; do not use a pointer to it afterward. A simple ownership rule is that the function that creates a resource is responsible for freeing it, unless ownership is explicitly transferred.

Example
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    size_t count = 4;
    int *values = malloc(count * sizeof *values);
    if (values == NULL) {
        return EXIT_FAILURE;
    }
    for (size_t i = 0; i < count; ++i) values[i] = (int) i;
    free(values);
    values = NULL;
    return EXIT_SUCCESS;
}

Exercise
Adapt the example to allocate an array for a user-selected count. Check that the count is positive and that multiplication by sizeof cannot overflow SIZE_MAX. Free the allocation on every exit path.
$lesson$),
    ('c-programming-intermediate', 2, 1, 'Structures and Enumerations', $lesson$
Goal
Represent one domain record with related, named fields.

Explanation
A struct groups values that belong together, such as a measurement and its unit. An enum gives a set of named states readable integer values. Initialize every field before using it. When a pointer refers to a struct, the arrow operator accesses a member; for a struct value, use the dot operator.

Example
#include <stdio.h>

enum Unit { CELSIUS, FAHRENHEIT };
struct Reading {
    double value;
    enum Unit unit;
};

int main(void) {
    struct Reading room = {21.5, CELSIUS};
    printf("%.1f %s\n", room.value,
           room.unit == CELSIUS ? "C" : "F");
    return 0;
}

Exercise
Define a Student struct with a bounded name buffer, an integer identifier, and a double grade average. Initialize a record and write a function that prints it. Explain how your program prevents a name from exceeding the buffer.
$lesson$),
    ('c-programming-intermediate', 2, 2, 'Safe Strings and Input', $lesson$
Goal
Handle C strings as bounded character arrays terminated by a null byte.

Explanation
A C string occupies a character array and needs room for its terminating '\\0'. Never use gets: it cannot enforce a destination size. fgets reads at most size minus one characters and terminates the result. Check whether a newline was captured, and account for a line that may have been truncated. String functions require a terminated input.

Example
#include <stdio.h>
#include <string.h>

int main(void) {
    char name[32];
    if (fgets(name, sizeof name, stdin) == NULL) return 1;
    name[strcspn(name, "\n")] = '\0';
    printf("Hello, %s\n", name);
    return 0;
}

Exercise
Read a line into a fixed-size buffer and report whether it was complete or truncated. Do not silently treat an overlong line as complete; drain or reject the remainder before asking for another input.
$lesson$),
    ('c-programming-intermediate', 3, 1, 'Reading and Writing Files', $lesson$
Goal
Use a file stream while handling failures and closing resources.

Explanation
fopen returns NULL when a file cannot be opened. Check every input operation that can fail, and close a stream with fclose when finished. A line-oriented format is easier to recover from than an unchecked collection of conversions. Keep parsing separate from file I/O so malformed records can be tested independently.

Example
#include <stdio.h>

int main(void) {
    FILE *file = fopen("scores.txt", "r");
    if (file == NULL) {
        perror("scores.txt");
        return 1;
    }
    char line[128];
    while (fgets(line, sizeof line, file) != NULL) {
        fputs(line, stdout);
    }
    if (ferror(file)) perror("reading scores.txt");
    if (fclose(file) != 0) perror("closing scores.txt");
    return 0;
}

Exercise
Read one integer score per line, reject malformed or out-of-range values, and compute the count and average of valid records. Report an open or read error separately from an empty file.
$lesson$),
    ('c-programming-intermediate', 3, 2, 'Headers and Multiple Source Files', $lesson$
Goal
Separate a public interface from its implementation.

Explanation
A header declares functions and types that another source file may use. Include guards prevent the same declarations from being processed repeatedly. Put function definitions in a .c file and include the header that declares them. Compile each source file and link the resulting object files; compiler warnings help reveal mismatched declarations.

Example
math_tools.h:
#ifndef MATH_TOOLS_H
#define MATH_TOOLS_H
int positive_count(const int *values, int length);
#endif

math_tools.c defines positive_count, and main.c includes math_tools.h. Build with:
cc -std=c17 -Wall -Wextra -pedantic main.c math_tools.c -o app

Exercise
Move a function that counts positive values into a header and source file. Test empty input, all-negative input, and a mixed array. Keep the function's length and pointer preconditions documented.
$lesson$),

    ('c-programming-advanced', 1, 1, 'API Contracts and const', $lesson$
Goal
Make function responsibilities and ownership visible to callers.

Explanation
A good C interface documents valid arguments, return values, ownership transfer, and error reporting. Use const on a pointer-to-input when the function promises not to modify the pointed-to elements. Do not return the address of an automatic local variable because its lifetime ends when the function returns. For larger libraries, an opaque struct can hide representation details from callers.

Example
#include <stddef.h>

/* Returns the first matching index, or -1. values is read-only. */
int find_value(const int *values, size_t length, int target) {
    if (values == NULL) return -1;
    for (size_t i = 0; i < length; ++i) {
        if (values[i] == target) return (int) i;
    }
    return -1;
}

Exercise
Design an interface for a growable integer list. Write down who owns the list, which functions may fail, and what happens after a failed append. Decide whether callers can inspect the internal buffer directly or only use accessor functions.
$lesson$),
    ('c-programming-advanced', 1, 2, 'Undefined Behavior and Integer Safety', $lesson$
Goal
Recognize operations for which the C standard promises no result.

Explanation
Signed integer overflow, out-of-bounds access, dereferencing an invalid pointer, and using an uninitialized value can all produce undefined behavior. A program that appears to work on one build may fail after optimization. Validate sizes before arithmetic, use unsigned types only when wraparound is intended, and treat compiler warnings and sanitizers as feedback rather than proof of correctness.

Example
#include <limits.h>
#include <stdbool.h>

bool add_ints(int left, int right, int *result) {
    if (result == NULL) return false;
    if ((right > 0 && left > INT_MAX - right) ||
        (right < 0 && left < INT_MIN - right)) {
        return false;
    }
    *result = left + right;
    return true;
}

Exercise
Implement checked multiplication for two non-negative size_t values. Reject a product when the first operand is nonzero and the second exceeds SIZE_MAX divided by the first. Test zero, the largest safe product, and an overflowing product.
$lesson$),
    ('c-programming-advanced', 2, 1, 'Function Pointers and Callbacks', $lesson$
Goal
Pass behavior into a reusable algorithm without duplicating its traversal.

Explanation
A function pointer stores the address of a function with a particular signature. A callback lets a generic routine ask its caller how to compare, transform, or visit values. The callback's parameter and return types must match exactly. Keep callback state explicit, and do not assume a callback will outlive the objects it references.

Example
#include <stddef.h>

typedef int (*predicate_fn)(int value, void *context);

size_t count_matches(const int *items, size_t length,
                     predicate_fn matches, void *context) {
    size_t count = 0;
    for (size_t i = 0; i < length; ++i) {
        if (matches(items[i], context)) ++count;
    }
    return count;
}

Exercise
Write a callback that tests whether an integer is above a threshold stored in context. Use count_matches to count qualifying values. Explain why the context pointer must remain valid for the duration of the call.
$lesson$),
    ('c-programming-advanced', 2, 2, 'A Resizable Vector', $lesson$
Goal
Combine dynamic allocation, capacity tracking, and ownership in a small container.

Explanation
A vector tracks its length separately from its allocated capacity. Before appending, grow only when length equals capacity. Use a temporary pointer for realloc so the original allocation remains available if growth fails. Check capacity arithmetic before multiplying by element size. Define whether a failed append changes the vector; a simple contract leaves it unchanged.

Example
When capacity is zero, choose a small initial capacity. Otherwise double it only after checking capacity <= SIZE_MAX / 2. Then check new_capacity <= SIZE_MAX / sizeof *items before realloc.

Exercise
Implement a vector of int with init, append, and destroy functions. Make append return success or failure, preserve the old vector after allocation failure, and test repeated growth, empty destruction, and appending after initialization.
$lesson$),
    ('c-programming-advanced', 3, 1, 'Threads and Shared State', $lesson$
Goal
Coordinate concurrent work without unsynchronized conflicting access.

Explanation
The C11 threads library provides thrd_create and thrd_join on implementations that support it. Two threads accessing the same object concurrently must not perform conflicting non-atomic operations without synchronization. A mutex can protect a compound update; an atomic integer is suitable for some simple independent counters. Thread support is implementation-dependent, so check the return codes and document platform requirements.

Example
#include <stdatomic.h>

static atomic_int completed;

void record_completion(void) {
    atomic_fetch_add(&completed, 1);
}

Exercise
Create two worker threads that each record a fixed number of completions. Join both threads and compare the final count with the expected total. Then replace the atomic counter with a plain int and explain why the unsynchronized version has a data race.
$lesson$),
    ('c-programming-advanced', 3, 2, 'Diagnostics, Tests, and Performance', $lesson$
Goal
Use repeatable evidence to improve correctness before speed.

Explanation
Compile with strict warnings and treat new warnings as defects to understand. AddressSanitizer can find many memory errors, and UndefinedBehaviorSanitizer can expose many invalid operations during tests. A unit test should check both ordinary inputs and boundaries. Profile representative workloads before optimizing; algorithmic complexity and measured hot spots matter more than intuition.

Example
For a supported compiler, a diagnostic build may use:
cc -std=c17 -Wall -Wextra -Wpedantic -g -fsanitize=address,undefined app.c -o app-test

Exercise
Add tests for a vector's empty, one-element, growth, and allocation-failure behavior. Run the tests under sanitizers. Record a repeatable workload and compare timings only after the correctness tests pass.
$lesson$),

    ('java-programming-basic', 1, 1, 'Compile and Run a Java Class', $lesson$
Goal
Understand a Java source file, class, entry point, and runtime.

Explanation
The Java compiler translates source code into bytecode, and the Java Virtual Machine runs that bytecode. A public class normally lives in a file with the same name. The main method is the conventional starting point for a command-line application. Use the JDK's compiler and runtime so compilation errors are caught before execution.

Example
public class Hello {
    public static void main(String[] args) {
        System.out.println("Hello, Java!");
    }
}

Compile and run with: javac Hello.java
Then run: java Hello

Exercise
Modify the class to print your name, the Java version you are using, and one goal for learning. Compile after each change and correct any compiler diagnostic before running it.
$lesson$),
    ('java-programming-basic', 1, 2, 'Primitive Values and Expressions', $lesson$
Goal
Choose values and operators deliberately.

Explanation
Java has primitive types such as int, long, double, and boolean, as well as reference types such as String. A variable must be declared with a type, and local variables must be assigned before use. Integer division truncates toward zero; floating-point division preserves a fractional result. Use parentheses to make complex expressions readable.

Example
public class Division {
    public static void main(String[] args) {
        int completed = 7;
        int total = 10;
        double ratio = (double) completed / total;
        System.out.printf("%d of %d: %.2f%n", completed, total, ratio);
    }
}

Exercise
Convert a temperature from Celsius to Fahrenheit using a double formula. Print both values to one decimal place. Compare 7 / 2 with 7.0 / 2 and explain the different results.
$lesson$),
    ('java-programming-basic', 2, 1, 'Conditions and Boolean Logic', $lesson$
Goal
Choose a program path with readable boolean expressions.

Explanation
Use if, else if, and else for alternatives. A comparison such as score >= 60 produces a boolean. Combine conditions with && and ||, and use parentheses when precedence is not obvious. Switch expressions and statements are useful when one value is compared against a set of cases. Validate values at input boundaries.

Example
int score = 82;
if (score >= 90) {
    System.out.println("Excellent");
} else if (score >= 60) {
    System.out.println("Pass");
} else {
    System.out.println("Retry");
}

Exercise
Write a program that maps a month number from 1 to 12 to a season label using switch. Include a default branch for invalid values and test 1, 6, and 13.
$lesson$),
    ('java-programming-basic', 2, 2, 'Loops and Repetition', $lesson$
Goal
Repeat a task with a clear stopping condition.

Explanation
Use for when the loop has a clear counter or range, while when repetition depends on a condition, and do-while when the body must run at least once. Update loop state on every pass and avoid changing the counter unexpectedly inside the body. An invariant can describe what a running total means after each iteration.

Example
int n = 5;
int sum = 0;
for (int value = 1; value <= n; value++) {
    sum += value;
}
System.out.println(sum);

Exercise
Calculate the sum of even numbers from 1 through n. Test n = 1, n = 10, and a larger value. State what sum represents before each loop iteration and explain why the loop terminates.
$lesson$),
    ('java-programming-basic', 3, 1, 'Methods and Return Values', $lesson$
Goal
Package a calculation behind a method with a clear contract.

Explanation
A method declaration includes its return type, name, and parameter types. Return a value when the caller needs a result; use void when the method performs an action only. Java passes argument values to methods. For object references, the copied value refers to the same object, but reassigning the parameter does not reassign the caller's variable.

Example
static int smaller(int left, int right) {
    return left < right ? left : right;
}

public static void main(String[] args) {
    System.out.println(smaller(8, 3));
}

Exercise
Write a static method named clamp that accepts a value and lower and upper bounds. Return the closest bound when the value is outside the range. Test all three cases and decide how to handle lower > upper.
$lesson$),
    ('java-programming-basic', 3, 2, 'Arrays and Indexed Traversal', $lesson$
Goal
Store several values and visit each valid position.

Explanation
An array has a fixed length after creation. Its valid indexes are zero through length minus one, and Java throws an exception for an invalid index. Use the array's length field rather than repeating a constant. Enhanced for loops are convenient when the index is not needed; indexed loops are useful when the position matters.

Example
int[] readings = {12, 15, 9, 14};
int total = 0;
for (int reading : readings) {
    total += reading;
}
double average = (double) total / readings.length;
System.out.println(average);

Exercise
Write a method that returns the largest value in a non-empty int array. Add a separate guard for an empty array, and test a single value, negative values, and repeated maximum values.
$lesson$),

    ('java-programming-intermediate', 1, 1, 'Encapsulation and Constructors', $lesson$
Goal
Keep an object's state valid through its public methods.

Explanation
Encapsulation means callers interact through a small public API rather than editing internal fields directly. Make fields private, validate constructor arguments, and expose operations that preserve invariants. A constructor establishes a valid initial state. Prefer immutable fields when the value should not change after construction.

Example
public final class CourseProgress {
    private final int lessonCount;
    private int completed;

    public CourseProgress(int lessonCount) {
        if (lessonCount < 0) throw new IllegalArgumentException();
        this.lessonCount = lessonCount;
    }
}

Exercise
Add a method that marks one lesson complete without allowing completed to exceed lessonCount. Decide what the method returns when all lessons are already complete, and test the boundary cases.
$lesson$),
    ('java-programming-intermediate', 1, 2, 'Interfaces and Composition', $lesson$
Goal
Choose an abstraction that expresses behavior without coupling callers to one implementation.

Explanation
An interface defines operations a type promises to support. Composition builds a larger behavior from collaborating objects, often with less coupling than a deep inheritance tree. Program against the interface when a caller needs behavior rather than implementation details. Use inheritance when the subtype truly satisfies the parent type's contract.

Example
interface ScorePolicy {
    int pointsFor(int correctAnswers);
}

final class LinearScorePolicy implements ScorePolicy {
    public int pointsFor(int correctAnswers) {
        return Math.max(0, correctAnswers) * 10;
    }
}

Exercise
Define a NotificationSender interface and two implementations that record or print a message. Write a service that accepts the interface and test it with a simple recording implementation.
$lesson$),
    ('java-programming-intermediate', 2, 1, 'Collections and Choosing a Data Structure', $lesson$
Goal
Select a collection based on the operations your program needs.

Explanation
ArrayList is useful for indexed access and iteration. HashMap associates keys with values, while HashSet tracks unique elements. Their performance characteristics differ: a hash collection usually offers fast average lookup, but does not promise sorted iteration. Choose a collection based on semantics first, then consider measured scale.

Example
import java.util.HashMap;
import java.util.Map;

Map<String, Integer> counts = new HashMap<>();
for (String language : new String[] {"Java", "C", "Java"}) {
    counts.merge(language, 1, Integer::sum);
}
System.out.println(counts.get("Java"));

Exercise
Read a sequence of words and use a Map to count each word. Normalize case consistently, then print entries in alphabetical order by copying keys into a sorted collection.
$lesson$),
    ('java-programming-intermediate', 2, 2, 'Generics and Type Safety', $lesson$
Goal
Write reusable code while preserving the types of its values.

Explanation
Generics let a class or method work with a type parameter while the compiler checks how values are used. List<String> prevents unrelated objects from being inserted. Avoid raw types because they discard compile-time checks and can cause ClassCastException later. Generic type parameters are reference types; use wrapper classes such as Integer for primitive values.

Example
static <T> T firstOrNull(List<T> values) {
    return values.isEmpty() ? null : values.get(0);
}

Exercise
Write a generic method that returns the last item in a List<T>, or Optional.empty when the list is empty. Test it with strings and integers without using a raw List.
$lesson$),
    ('java-programming-intermediate', 3, 1, 'Exceptions and Validation', $lesson$
Goal
Represent expected failure explicitly and keep invalid state out of the program.

Explanation
Validate input at boundaries and use exceptions for exceptional conditions, not ordinary control flow. Catch an exception only where the program can recover or add useful context. Prefer specific exception types over catching Exception. Include a useful message without exposing secrets or internal data to users.

Example
static int parsePositive(String text) {
    int value = Integer.parseInt(text);
    if (value <= 0) {
        throw new IllegalArgumentException("Value must be positive");
    }
    return value;
}

Exercise
Write a parser for a score from 0 through 100. Convert malformed text into a clear validation error, reject values outside the range, and keep the original NumberFormatException as the cause when adding context.
$lesson$),
    ('java-programming-intermediate', 3, 2, 'Files and Stream Pipelines', $lesson$
Goal
Read data safely and transform it with a short, understandable pipeline.

Explanation
Use try-with-resources to close files even when reading fails. Stream operations such as filter and map describe transformations; terminal operations such as collect or count perform the work. Keep side effects out of intermediate operations. For large files, process lines as they arrive instead of retaining unnecessary copies.

Example
import java.nio.file.Files;
import java.nio.file.Path;

long nonBlankLines = Files.lines(Path.of("notes.txt"))
    .filter(line -> !line.isBlank())
    .count();

Exercise
Read a text file and count non-empty lines containing a chosen word, ignoring case. Handle a missing file with a user-facing message, and ensure the stream is closed using try-with-resources.
$lesson$),

    ('java-programming-advanced', 1, 1, 'Executor Services and Task Lifetimes', $lesson$
Goal
Run independent work on managed threads and collect its result.

Explanation
Creating a thread for every task can waste resources. ExecutorService manages a pool and accepts tasks through submit. Futures represent results that may not be ready yet. Shut down the executor when its work is complete, and handle interruption by restoring the interrupt status if the current method cannot complete cancellation itself.

Example
var executor = java.util.concurrent.Executors.newFixedThreadPool(2);
try {
    var future = executor.submit(() -> 21 * 2);
    System.out.println(future.get());
} finally {
    executor.shutdown();
}

Exercise
Submit several independent calculations to a bounded executor, gather the results, and shut it down reliably. Add a timeout and describe what the application should do when a task exceeds it.
$lesson$),
    ('java-programming-advanced', 1, 2, 'Synchronization and Safe Publication', $lesson$
Goal
Prevent data races and define how shared state becomes visible between threads.

Explanation
When threads read and write shared mutable state without a happens-before relationship, results can be inconsistent or invisible. Synchronize compound operations, use concurrent collections for supported patterns, and prefer immutable objects for shared data. A volatile field provides visibility for individual reads and writes but does not make compound updates atomic.

Example
private final Object lock = new Object();
private int completed;

void recordCompletion() {
    synchronized (lock) {
        completed++;
    }
}

Exercise
Implement a shared counter updated by multiple executor tasks. Compare a synchronized implementation with AtomicInteger. Explain why a plain `count++` can lose updates even when each individual read and write is visible.
$lesson$),
    ('java-programming-advanced', 2, 1, 'JVM Memory and Object Lifetime', $lesson$
Goal
Relate references, garbage collection, and memory retention.

Explanation
Java objects are allocated on the heap and reclaimed when they are no longer reachable from live roots. Garbage collection does not prevent memory leaks: a long-lived map or listener can retain objects that an application no longer needs. Close external resources such as files and sockets explicitly; garbage collection is not a resource-management contract.

Example
try (var reader = java.nio.file.Files.newBufferedReader(
        java.nio.file.Path.of("data.txt"))) {
    System.out.println(reader.readLine());
}

Exercise
Inspect a small program that stores every request in a static list. Explain why the objects stay reachable, then replace the collection with a bounded or expiring design and test that old entries are removed.
$lesson$),
    ('java-programming-advanced', 2, 2, 'Measure Before Optimizing', $lesson$
Goal
Use representative measurements instead of guesses to guide performance work.

Explanation
A microbenchmark can be misleading when it ignores warm-up, allocation, or the runtime's optimization. Measure realistic input sizes and include the full operation users care about. Compare algorithmic complexity before tuning syntax. Use a benchmark harness such as JMH for JVM microbenchmarks, and keep correctness tests separate from timing assertions.

Example
If searching n items takes time proportional to n, doubling the input should roughly double the work. Replacing a linear scan with a hash lookup may help repeated searches, but the setup and memory costs also matter.

Exercise
Compare linear search and HashMap lookup over a realistic set of repeated queries. Use JMH or a repeatable application-level measurement, verify both implementations return identical results, and record input size and environment.
$lesson$),
    ('java-programming-advanced', 3, 1, 'Testable Boundaries and Dependency Injection', $lesson$
Goal
Keep business decisions testable without requiring real external services.

Explanation
Code that constructs network clients, reads system time, and performs business calculations in one method is difficult to test. Pass dependencies through constructors or method parameters, and isolate side effects behind interfaces. This lets tests substitute a deterministic implementation while production code supplies the real adapter.

Example
interface Clock {
    java.time.Instant now();
}

final class ExpiryPolicy {
    private final Clock clock;
    ExpiryPolicy(Clock clock) { this.clock = clock; }
    boolean expired(java.time.Instant deadline) {
        return !clock.now().isBefore(deadline);
    }
}

Exercise
Write tests for ExpiryPolicy with a fixed clock before, at, and after the deadline. Keep the tests independent of the machine's current time.
$lesson$),
    ('java-programming-advanced', 3, 2, 'Architecture and Regression Tests', $lesson$
Goal
Make changes safely by expressing behavior in focused tests.

Explanation
Separate domain rules from persistence, user-interface, and network concerns. A unit test checks a small decision quickly; an integration test verifies collaborating components at a boundary. Test observable behavior rather than private implementation details. When fixing a defect, write a regression case that fails before the fix and passes afterward.

Example
For a score calculator, test zero answers, a perfect result, and a partial result. Keep the calculator independent of the database; the repository layer can be tested separately with an integration environment.

Exercise
Choose a service with one external dependency and identify its domain rules. Extract the smallest useful interface, add tests for normal and failure behavior, and explain which checks belong in a unit test versus an integration test.
$lesson$),

    ('python-programming-basic', 1, 1, 'Run Python and Work with Names', $lesson$
Goal
Run a short Python program and understand how names refer to values.

Explanation
Python executes statements in order and uses indentation to group a block. Names are assigned with `=`, while `==` compares values. The built-in print function writes readable output. Choose descriptive names and keep one statement per line so the program's order is easy to follow.

Example
name = "Asha"
goal = "practice Python"
print(f"{name} plans to {goal}.")

Exercise
Create variables for a book title, page count, and reading status. Print a sentence using an f-string. Change the status and print the updated sentence without copying the entire print expression.
$lesson$),
    ('python-programming-basic', 1, 2, 'Built-in Types and Conversions', $lesson$
Goal
Select useful built-in types and convert values intentionally.

Explanation
Use int for whole numbers, float for approximate decimal values, str for text, and bool for true or false. A value read from input is text, even when it contains digits. Convert it before numeric calculations and handle invalid text with a clear message. Use `type(value)` while learning, not as a substitute for a clear design.

Example
text = input("Minutes studied: ")
try:
    minutes = int(text)
except ValueError:
    print("Enter a whole number.")
else:
    print(f"You studied {minutes} minutes.")

Exercise
Read a distance in kilometres, convert it to miles using a documented conversion factor, and print both values to two decimal places. Handle a non-numeric input without crashing.
$lesson$),
    ('python-programming-basic', 2, 1, 'Conditions and Truth Values', $lesson$
Goal
Choose behavior with readable if, elif, and else blocks.

Explanation
Python uses indentation to mark each branch. Comparison operators produce boolean values, and `and`, `or`, and `not` combine conditions. Empty strings, zero, and empty collections are false-like, but explicit comparisons are often clearer for business rules. Validate user input before relying on it.

Example
score = 82
if score >= 90:
    result = "Excellent"
elif score >= 60:
    result = "Pass"
else:
    result = "Retry"
print(result)

Exercise
Ask for a month number and print a season label using if/elif. Define how you group months, reject values outside 1 through 12, and test the boundary values 0, 1, 12, and 13.
$lesson$),
    ('python-programming-basic', 2, 2, 'Loops and Repeated Work', $lesson$
Goal
Repeat a calculation while keeping its termination clear.

Explanation
Use a for loop to visit items in a sequence or range. Use while when repetition depends on a condition that changes during the loop. The range stop is exclusive, so `range(1, 6)` visits 1 through 5. Avoid changing a collection while iterating unless the operation is designed for it.

Example
n = 5
total = 0
for value in range(1, n + 1):
    total += value
print(total)

Exercise
Calculate the sum of even numbers from 1 through n. Test n = 1 and n = 10. State what the running total means after each iteration and ensure an invalid or negative n is handled deliberately.
$lesson$),
    ('python-programming-basic', 3, 1, 'Functions and Return Values', $lesson$
Goal
Give a calculation a name and make its inputs and result explicit.

Explanation
Define a function with `def`, list its parameters, and return a value when a caller needs a result. A function without a return statement returns None. Keep functions focused and avoid relying on variables from unrelated outer scopes. Type hints can document expected inputs, but they do not validate values at runtime by themselves.

Example
def smaller(left: int, right: int) -> int:
    return left if left < right else right

print(smaller(8, 3))

Exercise
Write a `clamp(value, lower, upper)` function and test values below, inside, and above the range. Decide what should happen when lower is greater than upper and make that behavior explicit.
$lesson$),
    ('python-programming-basic', 3, 2, 'Lists and Dictionaries', $lesson$
Goal
Choose a collection that matches how data will be accessed.

Explanation
A list preserves order and supports indexing. A dictionary maps unique keys to values and is useful for looking up a count by name. Lists can contain different types, but a consistent element type makes a program easier to reason about. Use a loop to accumulate a result instead of repeating code for each element.

Example
languages = ["Python", "C", "Python"]
counts = {}
for language in languages:
    counts[language] = counts.get(language, 0) + 1
print(counts["Python"])

Exercise
Count words in a sentence without treating uppercase and lowercase as different words. Normalize each word, ignore empty tokens, and print the result in alphabetical key order.
$lesson$),

    ('python-programming-intermediate', 1, 1, 'Modules and Imports', $lesson$
Goal
Organize related functions into modules with a clear public interface.

Explanation
A Python module is a .py file that can be imported by another module. Keep executable startup behavior behind `if __name__ == "__main__":` so importing the file does not run the application. Use specific imports and avoid naming a project file after a standard-library module such as `json.py`.

Example
# text_tools.py
def normalize(value: str) -> str:
    return " ".join(value.split()).casefold()

# app.py
from text_tools import normalize
print(normalize("  Hello   World "))

Exercise
Move a normalization function into its own module and write a small command-line script that imports it. Verify that importing the module does not print output or start the application.
$lesson$),
    ('python-programming-intermediate', 1, 2, 'Exceptions and Context Managers', $lesson$
Goal
Handle expected errors and release resources reliably.

Explanation
Catch only exceptions you can handle meaningfully. `ValueError` may represent invalid conversion, while `FileNotFoundError` identifies a missing file. A context manager's `with` block ensures cleanup even when an exception occurs. Do not use a bare `except` to hide programming errors.

Example
from pathlib import Path

try:
    with Path("scores.txt").open(encoding="utf-8") as file:
        lines = file.readlines()
except FileNotFoundError:
    print("The scores file was not found.")
else:
    print(f"Loaded {len(lines)} lines.")

Exercise
Read a UTF-8 text file and count non-empty lines. Report a missing file separately from a decoding error, and make sure the file is closed on both success and failure.
$lesson$),
    ('python-programming-intermediate', 2, 1, 'Classes and Invariants', $lesson$
Goal
Represent an object whose state stays valid across its operations.

Explanation
A class defines data and behavior for its instances. `__init__` establishes initial state, and `self` refers to the current instance. Keep attributes private by convention when callers should use methods. Validate values where they enter the object, then make methods preserve the same invariant.

Example
class CourseProgress:
    def __init__(self, lesson_count: int) -> None:
        if lesson_count < 0:
            raise ValueError("lesson_count must not be negative")
        self.lesson_count = lesson_count
        self.completed = 0

Exercise
Add a method to mark one lesson complete without allowing completed to exceed lesson_count. Decide whether repeated completion is allowed, and test zero lessons, one lesson, and an already-complete course.
$lesson$),
    ('python-programming-intermediate', 2, 2, 'Dataclasses and Composition', $lesson$
Goal
Use small value objects and compose them into larger domain models.

Explanation
`dataclasses.dataclass` can generate methods such as initialization and representation for classes that primarily store data. Composition means one object contains or uses another object to do its work. Prefer a simple value object when behavior is minimal, and avoid using inheritance merely to share a few fields.

Example
from dataclasses import dataclass

@dataclass(frozen=True)
class Lesson:
    title: str
    minutes: int

    def __post_init__(self) -> None:
        if self.minutes <= 0:
            raise ValueError("minutes must be positive")

Exercise
Create a frozen `Module` dataclass that contains a tuple of Lesson values. Validate that the module title is not blank and calculate the total estimated minutes without changing any lesson.
$lesson$),
    ('python-programming-intermediate', 3, 1, 'Iterators and Generators', $lesson$
Goal
Produce values lazily when a caller needs them.

Explanation
An iterator supplies one value at a time. A generator function uses `yield` to create an iterator without building the complete result in memory. This is useful for large inputs and pipelines. A generator is usually consumed once; create a new generator when the data needs another pass.

Example
def positive_values(values):
    for value in values:
        if value > 0:
            yield value

print(list(positive_values([-2, 4, 0, 7])))

Exercise
Write a generator that yields non-empty stripped lines from an iterable of strings. Test it with blank lines and leading or trailing whitespace, and explain how it differs from returning a list.
$lesson$),
    ('python-programming-intermediate', 3, 2, 'Focused Tests and Type Hints', $lesson$
Goal
Describe function contracts and check behavior with small repeatable tests.

Explanation
Type hints communicate intended inputs and results to readers and static analysis tools; they do not automatically enforce types when a program runs. A unit test should exercise one behavior with clear input and expected output. Include boundaries and failure cases, and keep tests deterministic by controlling external state such as time or files.

Example
def average(values: list[float]) -> float:
    if not values:
        raise ValueError("values must not be empty")
    return sum(values) / len(values)

Exercise
Write tests for average with one value, positive and negative values, and an empty list. Confirm the empty-list contract explicitly and add a return annotation to each function you create.
$lesson$),

    ('python-programming-advanced', 1, 1, 'Decorators and Function Wrapping', $lesson$
Goal
Add reusable behavior around a function while preserving its identity.

Explanation
A decorator receives a callable and returns a callable, often wrapping the original in another function. Use `functools.wraps` so the wrapped function keeps useful metadata. Decorators are suitable for cross-cutting behavior such as timing or logging, but should not obscure important business logic or silently change return values.

Example
from functools import wraps
from time import perf_counter

def timed(function):
    @wraps(function)
    def wrapper(*args, **kwargs):
        started = perf_counter()
        try:
            return function(*args, **kwargs)
        finally:
            print(f"{function.__name__}: {perf_counter() - started:.6f}s")
    return wrapper

Exercise
Apply the decorator to a function that performs a repeatable calculation. Verify the wrapped function still has the original name and docstring, and ensure timing output occurs even if the function raises.
$lesson$),
    ('python-programming-advanced', 1, 2, 'Context Managers and Type Contracts', $lesson$
Goal
Encapsulate setup and cleanup, and express useful static type relationships.

Explanation
A context manager defines behavior for entering and leaving a `with` block, including cleanup after exceptions. The `contextlib.contextmanager` decorator can express a simple manager with `yield`. Type annotations and Protocols can describe behavior expected from collaborators without requiring a shared base class.

Example
from contextlib import contextmanager

@contextmanager
def managed_message():
    print("begin")
    try:
        yield "ready"
    finally:
        print("end")

Exercise
Create a context manager that temporarily changes a setting and restores the original value in a finally block. Test normal completion and an exception raised inside the with block.
$lesson$),
    ('python-programming-advanced', 2, 1, 'Threads, Processes, and the GIL', $lesson$
Goal
Choose a concurrency model based on whether work waits for I/O or consumes CPU.

Explanation
Threads can overlap I/O waits and share process memory, but shared mutable state needs coordination. For CPU-heavy pure Python work, separate processes can use multiple CPU cores, at the cost of startup and data-transfer overhead. The Global Interpreter Lock affects execution in common CPython builds; do not assume every Python implementation behaves identically.

Example
from concurrent.futures import ThreadPoolExecutor
from urllib.request import urlopen

def read_size(url: str) -> int:
    with urlopen(url, timeout=5) as response:
        return len(response.read())

Exercise
Design a workload with several independent network requests. Use a bounded thread pool, add timeouts, and decide how partial failures should be reported. Do not use this I/O example to claim CPU work becomes parallel in CPython.
$lesson$),
    ('python-programming-advanced', 2, 2, 'Asyncio and Cancellation', $lesson$
Goal
Coordinate asynchronous I/O without blocking the event loop.

Explanation
`async def` defines a coroutine and `await` yields control while an asynchronous operation is waiting. Asyncio is useful when many I/O tasks can make progress concurrently and the libraries they call are asynchronous. Calling blocking I/O directly inside a coroutine stalls the event loop. Cancellation is part of normal task control and should allow cleanup.

Example
import asyncio

async def fetch_label(delay: float, label: str) -> str:
    await asyncio.sleep(delay)
    return label

async def main() -> None:
    labels = await asyncio.gather(
        fetch_label(0.1, "first"),
        fetch_label(0.1, "second"),
    )
    print(labels)

asyncio.run(main())

Exercise
Run two independent asynchronous waits concurrently and compare elapsed time with running them sequentially. Add a timeout and describe how you would clean up a task that is cancelled.
$lesson$),
    ('python-programming-advanced', 3, 1, 'Packaging and Reproducible Environments', $lesson$
Goal
Make a Python project installable and repeatable on another machine.

Explanation
Keep application code in a package with a clear import path. Declare runtime dependencies in the project's chosen packaging configuration and use an isolated virtual environment. Lock or constrain dependencies according to the deployment workflow. A reproducible setup includes the Python version, dependency installation command, and test command.

Example
python -m venv .venv
python -m pip install --upgrade pip
python -m pip install -e .
python -m pytest

Exercise
Take a small script and turn its core functions into an importable package. Add a project configuration, document the supported Python version, and verify a clean environment can install and run its tests.
$lesson$),
    ('python-programming-advanced', 3, 2, 'Profiling and Performance Tests', $lesson$
Goal
Improve measured hot paths while preserving behavior.

Explanation
Profile representative inputs to find where time or memory is actually spent. `cProfile` can identify call-time hot spots, while `tracemalloc` can help inspect Python allocation growth. Avoid optimizing a tiny synthetic case that does not represent actual usage. Keep correctness tests as a gate, and compare measurements under the same environment.

Example
python -m cProfile -s cumulative app.py

Exercise
Choose a workload with realistic input size, profile it, and identify the top cumulative-time function. Make one targeted change, rerun the correctness suite, and compare repeated measurements rather than relying on a single timing.
$lesson$)
)
insert into public.lessons (
  module_id,
  title,
  content,
  sort_order,
  is_published
)
select
  m.id,
  l.title,
  l.content,
  l.sort_order,
  false
from lesson_seed l
join public.courses c on c.slug = l.course_slug
join public.course_modules m
  on m.course_id = c.id
 and m.sort_order = l.module_sort_order
on conflict (module_id, sort_order) do nothing;

commit;
