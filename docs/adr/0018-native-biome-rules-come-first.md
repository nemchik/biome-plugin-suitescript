# Native Biome rules come first, and our configs follow Biome's recommendations

Biome keeps adding rules, and some do what ours did. Running both gives one line two findings, sometimes with opposite advice: `x instanceof Array` got Biome's `useIsArray`, which asks for `Array.isArray`, and our `preferUtilTypeChecks`, which asked for `util.isArray`. A native rule is also the better tool for a consumer, who can set its level and options, turn it off, and suppress it by name. None of that works for a plugin rule ([ADR 0013](0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md)). So from release 2.0 this plugin covers only what Biome can't.

## Decision

- **Native first.** Where a stable Biome rule does the job, we use it and delete ours. Where it does part of the job, ours reports only the rest.
- **Biome's recommendations stand.** `configs/recommended` and `configs/strict` include every rule Biome recommends and never turn one off. When one conflicts with a rule of ours, ours gives way. `configs/minimal` is the exception: it turns Biome's own rules off ([ADR 0016](0016-minimal-reports-only-verified-unrunnable-files.md)).
- **No nursery rule in a config.** Biome may rename a nursery rule or move it to another group in any release, and a config that names a rule where Biome no longer has it is a configuration error: Biome exits without linting anything (tested on Biome 2.6.11 with `noShadow`, which left nursery). A useful nursery rule is documented as an opt-in, marked as nursery, and joins the configs when it graduates.

How to apply this to a rule is in [rule-priority.md](../rule-priority.md#native-biome-rules).

## Considered Options

- **Turn off a Biome rule that conflicts with ours.** Until 2.0 the configs turned off the recommended `noUnusedFunctionParameters`, so that a `define` callback could name every dependency. Dropped: an unused callback parameter is usually an unused dependency, and Biome accepts one kept on purpose when its name starts with an underscore.
- **Enable a nursery rule when an Oracle source asks for what it checks.** Until 2.0 the configs enabled `noImpliedEval` and `useIncludes`. Dropped: a consumer's Biome upgrade could stop their lint run, and only a release of this plugin could fix it.

## Consequences

- Deleting a rule is a major release, even when a native rule replaces it ([ADR 0012](0012-1-0-means-a-stable-surface-adoptable-by-a-legacy-project.md)). The CHANGELOG names the replacement.
- A Biome upgrade can bring a consumer new findings, because Biome decides what it recommends.
- [ADR 0005](0005-guessing-rules-are-in-no-preset.md) covers this plugin's rules only. A config may enable a native rule that can misfire, such as `noSecrets`, because a consumer can turn a native rule off.
