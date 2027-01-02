# Rules read shared facts about the file

Each rule used to find out for itself what a name holds, which function is an entry point and what runs at module scope. The answers differed between rules, and most of the time of a run went on working out the same things again. So a rule is now a function over **facts**: answers about the file, each worked out once, the first time a rule reads it (maintainer decision, 2026-12-26, [#451](https://github.com/nemchik/biome-plugin-suitescript/issues/451)). This replaces the shared walk of [ADR 0020](0020-each-config-loads-one-bundled-file.md). One bundle per config stays.

```ts
export const noToSource = rule((file, report) => {
    for (const { isPromise, member, node } of calls(file)) {
        if (member === "toSource" && !isPromise) report(node, "error", "...");
    }
});
```

- **A fact is a function of the file** (`fact` in `src/facts/fact.ts`): `calls(file)`. A rule imports the facts it reads. `src/facts/README.md` lists them all.
- **A rule declares nothing in advance**, such as the names it reads. A name left out of such a list would lose reports without a sign.
- **One module of `src/facts/` knows how Biome calls a plugin**, `rule.ts`, and with the old engine gone it is the only one. Each rule is its own export and reports for itself, so ignore comments and code fixes need nothing special.
- **A fact takes no more than linear time**, and neither it nor a rule calls itself for each level of the code. One slow fact slows every rule that reads it.

## Which file an answer is about

A fact keeps its answer by the `File` object, so an answer is wrong only when `rule.ts` gives a rule the wrong `File`. It gives the last one again only when both the path is the same and Biome's semantic model for the root it is called with accepts the last root. Otherwise it makes a new one.

What Biome does, read in its source at 2.6.12 (`crates/`):

- Each plugin file has a realm of its own on each thread (`ThreadLocalCell` in `biome_plugin_loader/src/analyzer_js_plugin.rs`), so two files are never checked at once with one copy of the facts. The rules of a bundle share a copy. A rule loaded by name has its own, so a fact is worked out again for each such rule that reads it.
- For one root, it calls each of the plugin's exports before it goes on (`evaluate`, same file), so in a bundle the last root is the right one for every rule but the first.
- The model refuses a node whose root is not its own (`model_node` in `biome_js_runtime/src/semantic.rs`). Two roots are the same when they are the same syntax tree in memory (`key` in `biome_rowan/src/cursor.rs`). The `File` holds its tree, so that memory is not used for another one. An edited text and the other script of a `.vue` file are other trees. Biome can share one tree between two scripts of the same text, for which every answer is the same. So a `File` may hold only what the path and the text decide, and not the source language, which can differ between those two.

Biome documents none of this, so tests check it, also on the latest Biome in CI: `test/file-memory.test.ts` counts how often a fact is worked out, over many files and over the scripts of a `.vue` file, and has Biome fix one file again and again, which gives one path a new text each time in one process (an editor was not tried), and `test/shared-walk.test.ts` calls the exports of a bundle in orders Biome does not use, for two roots of one path. If Biome changed the order of its calls, facts would only be worked out more often. A wrong answer would need the model to accept another root.

## While both kinds of rules exist

The rules move in groups. Until the last one has, a bundle holds both kinds: the shared walk runs the old rules, and the others are exported as they are.

Both kinds are on one current `File`: `rule`, the old `defineRule` and the shared walk all get it from `fileOf` in `src/facts/rule.ts`. What an old helper remembers about a file (`perFile`) is a fact read for that file (`currentFile`). So a rule over facts can use every old helper as it is, and an old helper can read a fact. Each helper moves to facts at its own pace, and a rule need not wait for it. To know the file, an old rule loaded by name now asks Biome for the semantic model too, which 40 of them did not.

**A moved rule uses nothing of the old engine** means that it has no `defineRule`, `registerDiagnostic` or query, nor has any module it imports but `src/lib/file.ts` (`test/facts.test.ts`). Old helpers are allowed until they are moved. At the end (#486), these are gone: `src/lib/walk.ts`, `src/lib/file.ts` with `defineRule`, `perFile` and `perNode`, `currentFile` and the export of `fileOf`, and the redirect of the runtime in `scripts/bundle.ts`. So every helper that uses `perFile` or `perNode` is by then a fact, or takes a `File`.

## Considered Options

- **The shared walk of ADR 0020.** We did this, and drop it, because it saved only the walk: each rule still worked out its own answers, and code fixes had to be kept back and handed out later.
- **Facts as properties of the file** (`file.calls`), as in the prototype. A rule would import nothing, and an editor would list every fact. Not done, because a rule loaded by name would then load every fact with the type definitions' data, in a realm of its own: a rule that needs that data took 35 to 90 ms longer to start than one that does not (Windows, a busy computer). Each new fact would also edit one shared file.
- **Copy the whole tree into plain objects first.** Slower in the prototype than all the work it was to save.

## Consequences

- A fact that is wrong is wrong for every rule that reads it, and a fix reaches them all.
- A fact about the whole file can be wrong for a part of it, such as a later `define` of a file without tags. A question about one side of a script is asked of the code, not only of the file.
- A rule over facts that throws reports nothing more in that file, where a rule of the shared walk went on with the next node. Its earlier reports stay, and other rules are not touched.
- A rule over facts asks Biome for the semantic model, also when it does not read it.
