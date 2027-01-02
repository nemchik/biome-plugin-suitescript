# SuiteScript Biome Plugins

Biome lint rules for NetSuite SuiteScript, distributed as one npm package so consumers choose what to enforce.

## Language

**Rule**:
A single lint check that a consumer enables by name.
_Avoid_: Check, plugin (a plugin is the package or one `plugins` entry, not one check)

**Fact**:
An answer about the whole file a rule checks, such as its calls or its comments, worked out the first time a rule reads it and then shared by all the rules of a **Config** (`src/facts/`). For a file that holds several scripts (`.vue`), it is about one of them. A **Rule** becomes a function over facts when it moves to them, and a new one starts as one.
_Avoid_: Analysis, helper (a helper answers about one node)

**Preset**:
A named group of rules a consumer enables together (`minimal`, `recommended`, `strict`). Presets nest: every `minimal` rule is in `recommended`, and every `recommended` rule is in `strict`. `strict` adds the **Preference rules** and the warnings that depend on the type definitions, which can lag a NetSuite release (`noUnknownOptions`, `noInvalidEnumMember`). `noUnknownModuleMember` depends on them too, but it is in `recommended`, because code that reads a misspelled member breaks. `strict` is not every rule: an **Opt-in rule** is in no preset.
_Avoid_: Config, ruleset

**Unrunnable** (file):
A file NetSuite cannot run at all, at one of three stages: NetSuite rejects it on upload or SDF deploy; NetSuite refuses to create a script record from it; or it throws while loading (evaluating the file and running its `define()` factory or top-level code), before any entry point is called. It fails every time, whatever the input, user, record or deployment. A file NetSuite refuses to create a script record from is unrunnable even when it runs once uploaded over the file of an existing record. A refusal only where an account feature is off does not make a file unrunnable. A library counts as unrunnable when it makes NetSuite refuse the script record of a 2.1 script that lists it as a dependency, although a script that loads it lazily runs it.
_Avoid_: Loud failure, broken (a broken file may fail only on some paths)

**Opt-in rule**:
A rule in no preset, which a consumer enables by name. It carries a recorded reason it is opt-in, usually that it guesses.
_Avoid_: Optional rule, extra rule

**Preference rule**:
A **Rule** for a style or practice that is the consumer's choice: no Oracle source requires it, and the code works without it. Its name starts with `prefer`.
_Avoid_: Style rule, house style, opinionated rule

**Split pair**:
Two **Rules** made from one: the original, which keeps its name, and the rule split off for the `minimal` **Preset**, which reports only the findings that make a file **Unrunnable**. Each finding the original reported is reported by exactly one of the two.
_Avoid_: Rule split, sibling rules, minimal twin

**SuiteScript** (file):
What a file is, as a whole, when any of these is true: a JSDoc block has an `@NApiVersion` or `@NScriptType` tag, whatever its value; it calls NetSuite's `define` as a top-level statement, in any shape; it calls NetSuite's `define` anywhere with a dependency list that names an `N/` module; it imports or re-exports an `N/` module, types included; or it loads an `N/` module with `require`, in a list or by one name. Not enough alone: a `define` behind a check (UMD) that names no `N/` module, a `define` or `require` of the file's own, a tag outside JSDoc, or an `N/` name in a string that loads nothing. A module named by a template literal, or loaded by `import()`, is not read. Every rule that checks SuiteScript only uses this one answer. Such a file is not always a **Module**: one that only calls `require` defines none, so it is no **Library** either.
_Avoid_: SuiteScript source, SuiteScript code (for the file)

**Module** (SuiteScript):
A SuiteScript file declaring its dependencies and returning its public functions, as AMD `define()` or as ES `import`/`export` syntax. A file that calls `define()` is read by its first `define`, whatever ES syntax it also has (the 2.0 syntax rules skip it then, since its build decides the syntax); a file that declares or imports a `define` of its own is read by neither its `define` calls nor its exports, since nothing says whose `define` it calls; an ES module that calls no `define()` and is **SuiteScript** is read as the `define` its build makes: its top-level statements are the `define` callback, the imports and re-exports the build keeps are its dependencies, and its runtime exports are its returned names.
_Avoid_: Script (a script is a module whose returned functions are entry points)

**Library**:
A module that is not a script: it declares no `@NScriptType` and returns no entry points. When a file calls `define()` more than once, what it returns is what the first call returns, the one NetSuite uses. NetSuite runs it when a script lists it as a dependency, directly or through another library, or when a script loads it with `require` while running (lazy loading, which is rare).
_Avoid_: Custom module (Oracle's term, which also covers scripts), utility

**Entry point**:
A function NetSuite calls by name on a module's returned object, or on its `exports` or `module.exports` (for example `beforeLoad`, `onRequest`).
_Avoid_: Handler, hook

**Script type**:
The kind of NetSuite script a module implements, which fixes its valid and required entry points.
_Avoid_: Script kind

**Declared script type**:
The script type a file names in a valid `@NScriptType` tag. Rules that depend on the script type use it when there is one.
_Avoid_: Tagged type

**Inferred script type**:
The script type deduced from which entry points a module returns, used only when a file declares no valid `@NScriptType`. Rules that must not guess, such as those in `minimal`, never take a script type from it.
_Avoid_: Detected type

**Tag check**:
The validation of the `@NApiVersion` and `@NScriptType` comment tags, done by rules (`requireApiVersion`, `requireValidApiVersion`, `noOldApiVersion`, `requireScriptType`, `noUnsupportedScriptType`) since the CLI was retired.
_Avoid_: Tag checker (the retired CLI)

**Script source**:
A file a consumer authors that ends up in the NetSuite file cabinet, either as-is or after transpiling. Build outputs are not script sources.
_Avoid_: Deployed file (that is the transpiled output)

**Source tier**:
The priority level of where a rule's requirement comes from (Oracle agent skills, type definitions, Oracle documentation, SuiteScript-specific rules, which may be opinionated, generic JavaScript rules). When sources conflict, the lower tier number wins. Tier 0 is not a source: it is a repository decision, recorded as an ADR, that overrides every source.
_Avoid_: Rule level, rule weight

**Verification**:
A test run in a NetSuite account to confirm what the platform really does, documented with the script, the NetSuite version, the results and the decision it led to. It is evidence, not a source tier: it overrides a source's claim about platform behavior, but not a recommendation.
_Avoid_: Check (a check is what a rule does), validation

**Evidence index**:
The generated list of every results page, by module and topic, with what cites each (`docs/verification/results/README.md`).

**Probe**:
A version-controlled script module that exercises one platform behavior and returns what happened as data. It cites the contradictions or rules it verifies, and each has a results page. It belongs to this repository or to a downstream project.
_Avoid_: Test (a test is what `npm test` runs), snippet (a snippet is pasted by hand and not recorded)

**Runner**:
The RESTlet deployed to a sandbox that runs a probe on request, identified by name from a fixed list of probes. A probe may receive declared, pattern-checked data parameters; it never runs code supplied in the request. A probe that runs under an execution role (every Suitelet probe, and a RESTlet probe that declares a permission or writes) runs in a slot of the Suitelet host deployed beside it, which the runner calls; a RESTlet one is forwarded from that slot to the RESTlet host.
_Avoid_: Harness

**Execution role**:
The role a probe runs under when it does not run in the runner itself. It holds exactly the permissions the probe declares (plus the scratch area's, for a writing probe), and every deploy writes it; probes that declare the same set share one. The runner's own role holds only what logging in needs.
_Avoid_: Runner role (the role the runner's token logs in with)

**Writing probe**:
A probe that declares `@writes` or a permission level above `VIEW`. It may import a writing module such as `N/https`, runs under its execution role with the scratch area, and needs the stronger approval at deploy.
_Avoid_: Write probe, mutating probe

**Scratch area**:
The custom record type and File Cabinet folder the verification package gives writing probes to write into. The host deletes what a run created there when the probe ends, and `cleanup` empties it. Every writing probe's execution role holds FULL on both.
_Avoid_: Sandbox (the sandbox is the whole NetSuite account)

**Hand check**:
A verification an agent runs by hand in the sandbox, not through the runner, for a claim a probe cannot settle: an SDF deploy of a disposable project, creating and deleting records and script records, or toggling an account preference and restoring it. It needs the maintainer's authorization in that session, never touches production, and its results page records what it created or changed and how that was removed or restored (ADR 0015).
_Avoid_: Manual test, snippet (a snippet is pasted by the user and run by hand)

**Verification package**:
The separate npm package, `suitescript-verify`, that holds the runner, its CLI and its guardrails so any project can run probes in a sandbox.
_Avoid_: Harness, verification tool

**Downstream project**:
A project that depends on the verification package and keeps its own probes and results in directories it configures.
_Avoid_: Consumer (a consumer enables this package's rules), client

**Contradiction**:
Two sources (Oracle agent skills, type definitions, Oracle documentation) that disagree, or one that disagrees with itself. Each is tracked until a verification settles it.
_Avoid_: Conflict (the source tiers resolve a conflict between sources; a contradiction is what needs verifying)

**Typings gap**:
Something Oracle documents that the type definitions omit, patched locally until the type definitions catch up. An **option gap** is a missing function option; a **member gap** is a missing module member; an **enum-member gap** is a missing member of a module enum. Each cites Oracle's page, or for a member that only a verification shows exists, its results page, and is removed once the type definitions have it.
_Avoid_: Workaround, override

**Requirement gap**:
A function option that the type definitions require and NetSuite does not, which a results page shows. It is made optional locally, and removed once the type definitions do the same. It is not a **Typings gap**, because nothing is missing from the type definitions.
_Avoid_: Optional gap (too close to option gap)

**Generic JavaScript rule**:
A rule that applies to JavaScript in general rather than to SuiteScript. It is added only when it explicitly benefits SuiteScript and Biome does not already cover it.
_Avoid_: General rule

**Config**:
A published `extends` entry (`configs/minimal`, `recommended`, `strict`) that bundles a preset with the SuiteScript globals and, in `recommended` and `strict`, Biome's own recommended rules plus the other native rules this project chose. `configs/suitescript2` is published too and has no preset: it only declares the globals.
_Avoid_: Preset (a preset lists only this package's rules)
