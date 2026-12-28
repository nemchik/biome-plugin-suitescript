# Facts

What is known about the file a rule checks. A fact is worked out the first time a rule reads it, and once for all the rules of a config ([ADR 0021](../../docs/adr/0021-rules-read-shared-facts-about-the-file.md)). This is the whole list: find your question before you work anything out in a rule. When you add, rename or delete a module, change its line here: `test/lib-readme.test.ts` checks the list.

## The facts

- `nodes.ts`: every syntax node of one kind (`nodes(file, "JS_CALL_EXPRESSION")`).
- `calls.ts`: every call, with the member it calls (`calls(file)`).
- `comments.ts`: every comment (`comments(file)`), or those below one node (`commentsIn`).

## What runs them

- `rule.ts`: `rule`, which defines a rule over facts. The only module here that knows how Biome calls a plugin.
- `fact.ts`: `fact`, which defines a fact, and `File`, what a rule and a fact are given.

## Write a rule

```ts
export const noToSource = rule((file, report) => {
    for (const { member, node } of calls(file)) {
        if (member === "toSource") report(node, "error", "...");
    }
});
```

- `file` has the `path`, the `root` and Biome's semantic `model`, for a question no fact answers.
- `report` takes a node, token or comment, a severity, a message and a code fix, as Biome's `registerDiagnostic` does.
- For the syntax of one node, use the helpers of [`src/lib/`](../lib/README.md), but none that reads `src/lib/file.ts`, which belongs to the old rules. `test/facts.test.ts` checks that.

## Write a fact

```ts
/** Every call, in source order. */
export const calls = fact((file): readonly Call[] =>
    nodes(file, "JS_CALL_EXPRESSION").map((node) => ({
        member: calledMember(node),
        node,
    })),
);
```

- Add one when a second rule asks the same question, or when the answer needs the whole file.
- Every rule gets the same answer object, so give it a `readonly` type.
- A fact may read other facts. For a question with an argument, keep the answers in a `Map` that is a fact, as `nodes.ts` does.
- It takes no more than linear time. Do not read the `text` of each call or `+` of a chain, which holds all before it, and use a loop rather than a function that calls itself for each level.
