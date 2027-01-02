# Facts

What is known about the file a rule checks. A fact is worked out the first time a rule reads it, and once for all the rules of a config ([ADR 0021](../../docs/adr/0021-rules-read-shared-facts-about-the-file.md)). This is the whole list: find your question before you work anything out in a rule. When you add, rename or delete a module, change its line here: `test/lib-readme.test.ts` checks the list.

## The facts

- `nodes.ts`: every syntax node of one kind (`nodes(file, "JS_CALL_EXPRESSION")`).
- `calls.ts`: every call, with the member it calls, and whether it calls the `.promise` of it (`calls(file)`).
- `comments.ts`: every comment (`comments(file)`), or those below one node (`commentsIn`).

## What runs them

- `rule.ts`: `rule`, which defines a rule over facts. The only module here that knows how Biome calls a plugin.
- `fact.ts`: `fact`, which defines a fact, and `File`, what a rule and a fact are given.

## Write a rule

```ts
export const noToSource = rule((file, report) => {
    for (const { isPromise, member, node } of calls(file)) {
        if (member === "toSource" && !isPromise) report(node, "error", "...");
    }
});
```

- **A rule also runs on `.d.ts` files and on each expression of a `.vue` template.** One that reports what a file lacks, such as a tag, starts with `if (!file.isProgram) return;`. So does a moved rule that queried only `JS_MODULE` and `JS_SCRIPT` (`FILE_ROOTS`).
- `file` also has the `path`, the `root` and Biome's semantic `model`, for a question no fact answers.
- `record.load.promise()` calls the member `load`, with `isPromise` true. Decide whether the rule means that form too.
- `report` takes a node, token or comment, a severity, a message and a code fix, as Biome's `registerDiagnostic` does.
- The helpers of [`src/lib/`](../lib/README.md) work in a rule over facts, also those that remember something about the file: both kinds of rules are on the same file. Give one only nodes of `file`. A rule uses no `defineRule`, `registerDiagnostic` or query (`test/facts.test.ts`).
- Add a long shape of what the rule reads to the time-limit test in `test/facts.test.ts`. The rule joins that test by itself, but passes without a sign when no shape there has anything it reads.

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
