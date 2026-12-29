import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Linked Structures",
  minutes: 30,
  objectives: [
    "Define a singly linked list node and maintain the head/NULL invariants.",
    "Insert at the head with Node ** so the caller's head pointer is updated.",
    "Traverse with a const Node * cursor that never modifies the list.",
    "Free a list without use-after-free by saving next before free(head), and state who owns the nodes."
  ],
  prerequisites: [
    "C Advanced Module 2 Lesson 1: function pointers and callback contracts.",
    "C Intermediate: malloc/free, structs and pointer-to-pointer updates."
  ],
  steps: [
    read("hook", "Nodes, links and one head pointer", `
A singly linked list is a chain of nodes, each holding a value and a pointer to the next node:

\`\`\`c
typedef struct Node {
    int value;
    struct Node *next;
} Node;

Node *head = NULL;             /* empty list: head is NULL */
\`\`\`

Three invariants keep every list operation honest:

- **Empty means \`head == NULL\`.** There is no dummy node and no special case object.
- **The last node's \`next\` is \`NULL\`.** Traversal stops when the cursor becomes \`NULL\`, never by counting.
- **\`head\` names the first node only.** Every other node is reachable by following \`next\` links; nothing else needs to remember it.

The node type must name itself through \`struct Node\` inside its own definition, because \`Node\` (the typedef name) does not exist until the closing brace. Each node is its own allocation, so nodes need not be adjacent in memory - links, not addresses, define the order.
`),
    read("pattern", "Ownership: who allocates, who frees", `
Every node in this lesson is created with \`malloc\` inside a \`push_front\` call. From that moment the **list owns the node**: the caller must not free it directly, edit its \`next\` link behind the list's back, or keep a copy of a node pointer expecting it to stay valid after the list is destroyed.

\`\`\`c
void push_front(Node **head, int value) {
    Node *node = malloc(sizeof *node);
    if (node == NULL) {
        return;              /* allocation failed: list unchanged */
    }
    node->value = value;
    node->next = *head;      /* new node points at the old first node */
    *head = node;            /* caller's head now names the new node  */
}
\`\`\`

\`push_front\` takes \`Node **\` because it must replace the caller's \`head\` variable, not just modify a node. Passing \`Node *\` would let it change the first node's fields but could never update which node is first.

Traversal is the mirror image - a read-only cursor that owns nothing:

\`\`\`c
void print_list(const Node *head) {
    for (const Node *cur = head; cur != NULL; cur = cur->next) {
        printf("%d\\n", cur->value);
    }
}
\`\`\`

The \`const\` in the parameter promises callers that printing cannot modify their list - and lets this function accept lists the caller has marked read-only.
`),
    read("freeing", "Freeing the chain without losing it", `
Freeing a list has one trap, and it catches everyone once:

\`\`\`c
/* WRONG - use-after-free */
free(head);
head = head->next;     /* head points at freed memory; reading it is UB */

/* RIGHT - save the link before releasing the node */
while (head != NULL) {
    Node *next = head->next;
    free(head);
    head = next;
}
\`\`\`

The moment \`free(head)\` runs, that node's memory may be reused by anything. \`head->next\` must be copied into a local **before** the free - that local is the only surviving copy of the rest of the chain.

Ownership closes the loop:

- \`free_list(head)\` releases every node; afterwards the caller's \`head\` is a **dangling pointer** and must be reset to \`NULL\` before any further use, or the next traversal is use-after-free again.
- Freeing the same node twice is undefined behaviour, so a list is freed exactly once, by its owner, through one destroy function.
- A list operation that allocates (like \`push_front\`) can fail: \`malloc\` returning \`NULL\` leaves the list unchanged, and any nodes already inserted remain the list's to free later.
`),
    code("guided-push", "Push onto the head of the list", {
      prompt: "Complete push_front so it allocates a node, stores value, links it in front of the current first node and updates *head. main pushes 1, 2, 3, prints the list, then frees it.",
      instructions: [
        "Allocate with malloc(sizeof *node) and return early if it is NULL.",
        "Set node->next = *head BEFORE updating *head - the old head becomes second.",
        "Finish with *head = node so the caller sees the new first node."
      ],
      starterCode: `#include <stdio.h>
#include <stdlib.h>

typedef struct Node {
    int value;
    struct Node *next;
} Node;

void push_front(Node **head, int value) {
    /* 1) Allocate a Node; return if malloc fails.
       2) Store value, link node->next = *head, then *head = node. */
}

void print_list(const Node *head) {
    for (const Node *cur = head; cur != NULL; cur = cur->next) {
        printf("%d\\n", cur->value);
    }
}

void free_list(Node *head) {
    while (head != NULL) {
        Node *next = head->next;
        free(head);
        head = next;
    }
}

int main(void) {
    Node *head = NULL;
    push_front(&head, 1);
    push_front(&head, 2);
    push_front(&head, 3);
    print_list(head);
    free_list(head);
    head = NULL;
    return 0;
}`,
      expectedOutput: "3\n2\n1",
      expectedBehaviour: "Pushing 1, then 2, then 3 at the head gives the chain 3 -> 2 -> 1 -> NULL, which prints 3, 2, 1.",
      hints: [
        "sizeof *node is the size of one Node - no need to repeat the type name.",
        "Order matters: node->next = *head first, then *head = node.",
        "Each push_front is O(1): one allocation, two assignments, no traversal."
      ],
      solution: {
        code: `#include <stdio.h>
#include <stdlib.h>

typedef struct Node {
    int value;
    struct Node *next;
} Node;

void push_front(Node **head, int value) {
    Node *node = malloc(sizeof *node);
    if (node == NULL) {
        return;
    }
    node->value = value;
    node->next = *head;
    *head = node;
}

void print_list(const Node *head) {
    for (const Node *cur = head; cur != NULL; cur = cur->next) {
        printf("%d\\n", cur->value);
    }
}

void free_list(Node *head) {
    while (head != NULL) {
        Node *next = head->next;
        free(head);
        head = next;
    }
}

int main(void) {
    Node *head = NULL;
    push_front(&head, 1);
    push_front(&head, 2);
    push_front(&head, 3);
    print_list(head);
    free_list(head);
    head = NULL;
    return 0;
}`,
        explanation: "push_front(&head, 1) makes 1 the head with next NULL; pushing 2 links 2 -> 1 and moves head to 2; pushing 3 links 3 -> 2 -> 1. Traversal follows next links and stops at NULL, printing 3, 2, 1. free_list then releases every node the list owns."
      },
      support: {
        simpler: "New node goes in front: point it at the old head, then become the head.",
        example: `Node *node = malloc(sizeof *node);
node->next = *head;
*head = node;`,
        steps: "1. Allocate and check for NULL.\n2. Store value; node->next = *head; *head = node.\n3. Run: 3, 2, 1."
      },
      check: {
        exactOutput: "3\n2\n1",
        sourceRequires: [
          { pattern: /malloc\s*\(\s*sizeof\s*\*\s*node\s*\)/, message: "Allocate one node: malloc(sizeof *node)." },
          { pattern: /node->next\s*=\s*\*head\s*;/, message: "Link the new node to the old head first: node->next = *head;" },
          { pattern: /\*\s*head\s*=\s*node\s*;/, message: "Then become the head: *head = node;" }
        ],
        sourceForbids: [
          { pattern: /node->next\s*=\s*node\s*;/, message: "The new node must link to the old head, not to itself." }
        ],
        failure: "push_front must link each new node in front of *head; the list prints 3, 2, 1."
      },
      explanation: "Head insertion through Node ** is the owning-list constructor: allocate, link in front, replace the head - three steps, each preserving the invariants."
    }),
    code("independent-free", "Destroy the list you own", {
      prompt: "Write free_list so it releases every node in the chain. main builds 10 -> 20 -> 30 (pushing 30, 20, 10), prints it, calls your free_list, and prints done.",
      instructions: [
        "Walk with a local cursor; do not free through the caller's head variable.",
        "Save head->next into a local BEFORE calling free(head).",
        "Advance the cursor to the saved node and repeat until NULL."
      ],
      starterCode: `#include <stdio.h>
#include <stdlib.h>

typedef struct Node {
    int value;
    struct Node *next;
} Node;

void push_front(Node **head, int value) {
    Node *node = malloc(sizeof *node);
    if (node == NULL) {
        return;
    }
    node->value = value;
    node->next = *head;
    *head = node;
}

void print_list(const Node *head) {
    for (const Node *cur = head; cur != NULL; cur = cur->next) {
        printf("%d\\n", cur->value);
    }
}

void free_list(Node *head) {
    /* Walk the chain: save next, free the node, advance. */
}

int main(void) {
    Node *head = NULL;
    push_front(&head, 30);
    push_front(&head, 20);
    push_front(&head, 10);
    print_list(head);
    free_list(head);
    head = NULL;
    printf("done\\n");
    return 0;
}`,
      expectedOutput: "10\n20\n30\ndone",
      expectedBehaviour: "The list prints 10, 20, 30; free_list releases all three nodes without touching freed memory; then done prints.",
      hints: [
        "free(head) destroys the node - head->next must be copied into Node *next first.",
        "The loop condition is head != NULL; the last node's next is NULL, which ends it.",
        "main sets head = NULL after the call, because the parameter is a copy and cannot."
      ],
      solution: {
        code: `#include <stdio.h>
#include <stdlib.h>

typedef struct Node {
    int value;
    struct Node *next;
} Node;

void push_front(Node **head, int value) {
    Node *node = malloc(sizeof *node);
    if (node == NULL) {
        return;
    }
    node->value = value;
    node->next = *head;
    *head = node;
}

void print_list(const Node *head) {
    for (const Node *cur = head; cur != NULL; cur = cur->next) {
        printf("%d\\n", cur->value);
    }
}

void free_list(Node *head) {
    while (head != NULL) {
        Node *next = head->next;
        free(head);
        head = next;
    }
}

int main(void) {
    Node *head = NULL;
    push_front(&head, 30);
    push_front(&head, 20);
    push_front(&head, 10);
    print_list(head);
    free_list(head);
    head = NULL;
    printf("done\\n");
    return 0;
}`,
        explanation: "Each iteration copies head->next into next while the node is still alive, frees the node, then advances. When the last node's saved next (NULL) becomes head, the loop ends with every node freed exactly once and no freed memory ever read."
      },
      support: {
        simpler: "Read the bridge before you demolish it: next = head->next comes first.",
        example: `while (head != NULL) {
    Node *next = head->next;
    free(head);
    head = next;
}`,
        steps: "1. Loop while head != NULL.\n2. Save next, free(head), head = next.\n3. Run: 10, 20, 30, done."
      },
      check: {
        exactOutput: "10\n20\n30\ndone",
        sourceRequires: [
          { pattern: /Node\s*\*\s*next\s*=\s*head->next\s*;/, message: "Save the link before freeing: Node *next = head->next;" },
          { pattern: /free\s*\(\s*head\s*\)\s*;/, message: "Free each node exactly once inside the loop." }
        ],
        sourceForbids: [
          { pattern: /free\s*\(\s*head\s*\)\s*;\s*head\s*=\s*head->next/, message: "Reading head->next after free(head) is use-after-free." }
        ],
        failure: "free_list must save next before each free; the output is 10, 20, 30, done."
      },
      explanation: "The save-next-then-free loop is the only safe destruction order for a singly linked chain - the successor pointer must outlive the node it came from."
    }),
    debug("debug-use-after-free", "Freed memory, read anyway", {
      prompt: "free_list below frees head and then reads head->next from the just-freed node. The output can look correct - that is what makes this bug dangerous. Rewrite the loop so the next pointer is saved before the free.",
      instructions: [
        "Spot the two statements after free(head): the read of head->next happens on freed memory.",
        "Declare Node *next and copy head->next into it before free(head).",
        "Advance head = next after the free; keep everything else unchanged."
      ],
      starterCode: `#include <stdio.h>
#include <stdlib.h>

typedef struct Node {
    int value;
    struct Node *next;
} Node;

void push_front(Node **head, int value) {
    Node *node = malloc(sizeof *node);
    if (node == NULL) {
        return;
    }
    node->value = value;
    node->next = *head;
    *head = node;
}

void print_list(const Node *head) {
    for (const Node *cur = head; cur != NULL; cur = cur->next) {
        printf("%d\\n", cur->value);
    }
}

void free_list(Node *head) {
    while (head != NULL) {
        free(head);
        head = head->next;
    }
}

int main(void) {
    Node *head = NULL;
    push_front(&head, 30);
    push_front(&head, 20);
    push_front(&head, 10);
    print_list(head);
    free_list(head);
    head = NULL;
    printf("done\\n");
    return 0;
}`,
      expectedOutput: "10\n20\n30\ndone",
      expectedBehaviour: "The fixed free_list saves each next pointer before freeing, so no freed memory is read; the program prints 10, 20, 30, done with no undefined behaviour.",
      hints: [
        "After free(head), the node's bytes belong to the allocator - head->next may already be overwritten.",
        "The fix is statement order, not a new algorithm: copy next, then free, then advance.",
        "A sanitizer run (AddressSanitizer) reports this exact pattern as heap-use-after-free even when output looks fine."
      ],
      solution: {
        code: `#include <stdio.h>
#include <stdlib.h>

typedef struct Node {
    int value;
    struct Node *next;
} Node;

void push_front(Node **head, int value) {
    Node *node = malloc(sizeof *node);
    if (node == NULL) {
        return;
    }
    node->value = value;
    node->next = *head;
    *head = node;
}

void print_list(const Node *head) {
    for (const Node *cur = head; cur != NULL; cur = cur->next) {
        printf("%d\\n", cur->value);
    }
}

void free_list(Node *head) {
    while (head != NULL) {
        Node *next = head->next;
        free(head);
        head = next;
    }
}

int main(void) {
    Node *head = NULL;
    push_front(&head, 30);
    push_front(&head, 20);
    push_front(&head, 10);
    print_list(head);
    free_list(head);
    head = NULL;
    printf("done\\n");
    return 0;
}`,
        explanation: "The buggy loop reads head->next after free(head) - undefined behaviour that often appears to work because freed heap bytes are not immediately overwritten. Copying head->next into a local next before the free keeps the only reference to the rest of the chain alive across each free(head)."
      },
      support: {
        simpler: "Anything you need from a node must be copied out before free(node) runs.",
        example: `Node *next = head->next;
free(head);
head = next;`,
        steps: "1. Add Node *next = head->next; before free(head).\n2. Replace head = head->next with head = next.\n3. Run: 10, 20, 30, done - now without UB."
      },
      check: {
        exactOutput: "10\n20\n30\ndone",
        sourceRequires: [
          { pattern: /Node\s*\*\s*next\s*=\s*head->next\s*;[\s\S]*free\s*\(\s*head\s*\)[\s\S]*head\s*=\s*next\s*;/, message: "Save next before free, then advance from the saved copy, in that order." }
        ],
        sourceForbids: [
          { pattern: /free\s*\(\s*head\s*\)\s*;\s*head\s*=\s*head->next/, message: "head->next must not be read after free(head)." }
        ],
        failure: "The loop must save head->next before free(head); the output is 10, 20, 30, done."
      },
      explanation: "Use-after-free is the defining linked-list bug: free destroys the evidence (the next pointer) the loop still needs, so the copy must happen first."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Reading \`head->next\` after \`free(head)\` - use-after-free. Save \`next\` first, always.
- Forgetting \`head = NULL\` after \`free_list(head)\` in the caller. The parameter is a copy; the caller's pointer dangles until reset.
- Passing \`Node *\` to an insert function that must replace the first node. Head updates need \`Node **\`.
- Linking a new node to itself (\`node->next = node\`) or forgetting \`node->next = *head\`, which silently drops the rest of the chain - a leak plus wrong traversal.

**Summary**

- Invariants: empty list is \`head == NULL\`; the last node's \`next\` is \`NULL\`; traversal stops at \`NULL\`.
- \`push_front(Node **head, ...)\` allocates, links in front of the old head, then replaces the head.
- The list owns its nodes: destroy walks save-next -> free -> advance, exactly once per node.
`),
    choice("review", "Lesson review", {
      prompt: "In free_list, what must happen immediately before free(head) on every iteration?",
      options: [
        { value: "save-next", label: "Copy head->next into a local Node *next", feedback: "Correct - after free(head) the node's bytes are gone; the saved local is the only link to the rest of the chain." },
        { value: "print-value", label: "Print head->value one more time", feedback: "Printing is harmless but irrelevant - it does not preserve the link the loop needs." },
        { value: "null-head", label: "Set head = NULL", feedback: "Nulling head first would orphan every remaining node - a leak - and lose the chain entirely." },
        { value: "nothing", label: "Nothing - head->next can be read after the free", feedback: "Reading freed memory is undefined behaviour, even when the output happens to look right." }
      ],
      correct: "save-next",
      explanation: "Node *next = head->next; free(head); head = next; - the successor must be copied out while the node is still alive."
    })
  ],
  commonMistakes: [
    { mistake: "Use-after-free: head = head->next after free(head).", fix: "Node *next = head->next; free(head); head = next;" },
    { mistake: "Dangling caller head after free_list(head).", fix: "head = NULL; in the caller immediately after destroying the list." },
    { mistake: "push_front taking Node * instead of Node **.", fix: "Node **head so *head = node can replace the caller's first node." },
    { mistake: "New node's next never set to the old head (leaks the chain).", fix: "node->next = *head; before *head = node;" }
  ],
  summary: [
    "A singly linked list is head plus next links; NULL marks both the empty list and the end.",
    "push_front(Node **) allocates, links in front, and replaces the head - the caller keeps ownership of the chain.",
    "Destruction is save-next, free, advance - and the caller's head is reset to NULL afterwards."
  ]
};