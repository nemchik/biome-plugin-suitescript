# Shared helpers

What each module in this folder answers. A question about the whole file, such as every call in it, is a fact: see [`src/facts/`](../facts/README.md), which the rules move to one group at a time ([#451](https://github.com/nemchik/biome-plugin-suitescript/issues/451)). Find your question, then reuse the helper before writing your own (`test/rule-helper-duplicates.test.ts` fails when a rule redeclares a name of `src/lib` or `src/facts` or another rule's top-level name, or two of their modules declare the same name). When you add, rename or delete a module, change its line here: `test/lib-readme.test.ts` checks the list.

## What is this file?

- `classify.ts`: what a file is, asked once through `classify(node)`: script or library, its declared and inferred script types, its side, whether it is SuiteScript at all (`isSuiteScript`, the one answer for every rule that checks SuiteScript only), whether it is an ES module NetSuite reads through the `define` its build makes (`esScript`), whether a node is its first `define`, the function that `define` is given by name (`namedFactory`), and the names the module around a node returns (or the file's module, wherever a node is: `fileReturnedNames`). Use it rather than reading `@NScriptType` or returned names yourself.
- `tags.ts`: read `@NApiVersion`, `@NScriptType` and other JSDoc tags from a file (`fileComments`), its top-level items (`rootItems`), and the line of the first node that matches (`firstLine`); escape text for a regular expression (`escapeRegExp`).
- `script-types.ts`: script types, valid `@NScriptType` values and their entry points.
- `api-version-tag.ts`: what is wrong with a file's `@NApiVersion` tag (empty, invalid, missing or repeated), and which is unrunnable (a split pair's shared module).
- `script-type-tag.ts`: what is wrong with a file's `@NScriptType` tag (a bad value, missing or repeated), and which is unrunnable (a split pair's shared module).
- `inference.ts`: infer a script type from returned entry-point names, and report mismatches.
- `typescript-source.ts`: whether the linted file is a TypeScript source.
- `untagged-suitescript1.ts`: whether a file is an untagged SuiteScript 1.0 script, which `noUntaggedSuiteScript1` reports once and `noSuiteScript1Api` leaves alone.

## How does it define its module, and what does it load?

- `define.ts`: whether a call is NetSuite's `define` (`isDefineCall`), which it never is in a file that declares or imports one of its own (`hasOwnDefine`), every such call in a file (`defineCalls`), and parse a `define([...], fn)` or `require([...], fn)` call into its dependencies and function, or a `define([...], factory)` whose factory is a function given by its name (`parseNamedDefine`), or only the modules its list names (`listedModules`), or the dependencies of a `define` whatever its factory is (`defineDependencies`, which `dependencies` in `biome-modules.ts` asks); and every module the file loads with `require` (`requiredModules`, from the syntax alone).
- `extra-defines.ts`: the `define()` calls after a file's first, and whether one nested in a server script's factory makes the file unrunnable (a split pair's shared module).
- `amd-name.ts`: the module id a `define('id', ...)` call names, and whether it makes the file unrunnable (a split pair's shared module).
- `require-calls.ts`: whether a call calls RequireJS's `require` (the global, or the one `define` provides under any name) rather than a project's own function, and the module it binds a name to.
- `require-instead-of-define.ts`: top-level `require(...)` calls a script makes in place of `define` (a split pair's shared module).
- `biome-modules.ts`: read AMD `define()` and ES `import`/`export` in the Biome AST, including whether a file is an ES module source (`hasModuleSyntax`), which imports a build keeps as `define` dependencies (`moduleSource`, `isCompiledDependency`), the module a top-level item names (`namedModule`) and the names an ES module exports at run time (`esRuntimeExports`, or `readableExportNames` when `export *` may hide some).
- `modules.ts`: valid module names and identifiers (generated; `npm run sync-modules`).
- `unknown-modules.ts`: the `N/` modules a `define`, `require`, `import` or `export ... from` names that NetSuite cannot load (type-only or unknown), and which are unrunnable (a split pair's shared module).
- `module-script-types.ts`: which script sides each `N/` module works on.
- `wrong-script-type-modules.ts`: the modules a `define` or an import loads that the file's script type does not support, and which make a custom tool unrunnable (a split pair's shared module).
- `suitescript-21-only.ts`: the `define` dependencies, imports and re-exports a 2.0 or 2.x file lists that exist only in SuiteScript 2.1 (a split pair's shared module).

## Is this function an entry point, and what does it receive?

- `entry-points.ts`: the names a module returns from its `define()`.
- `entry-point-lookup.ts`: which entry points a function is, whatever its own name (`entryPointsOf`, `isEntryPoint`), and whether the script itself may give one a second argument (`mayGetSecondArgument`).
- `entry-point-findings.ts`: the entry points a module returns checked against its declared or inferred script type, and whether a first `define` returning, or an ES module exporting, none of its declared type's entry points makes the file unrunnable (a split pair's shared module).
- `parameters.ts`: a function's parameters by position (`parametersOf`), whether a declared name is one, not destructured from one (`isParameter`), its first one, and the function whose first parameter a binding is.
- `parameter-read.ts`: what an expression reads from a function's first parameter, through destructuring and variables (`pathRead`, `readsFromParameter`).

## When does this code run?

- `module-scope.ts`: find API calls made at module scope, whether they are governed, whether a `define`'s module scope is checked (a script with `@NScriptType`, or a library), and the uses NetSuite refuses while a `define` callback runs; an ES module's top level counts as that callback (a split pair's shared module).
- `module-functions.ts`: a file's functions, without those in a later `define` that is a copy of the first, and whether a function is the factory of the `define` NetSuite runs (`isFactory`).
- `global-checks.ts`: whether code runs only after a check that a global exists (`typeof X`, `X && ...`, an early return, a UMD wrapper).
- `completion.ts`: how a function's body can end (its end, a `return` with or without a value), read from its control flow.

## What does this name or expression refer to?

- `bindings.ts`: follow an identifier to its declaration, initializer or constant value, and whether the operator around a value only tests it (`isTestedBy`).
- `module-calls.ts`: resolve `module.method(...)` and `module.Enum.X` to an `N/` module and its typings (`moduleOfReceiver`: not a `define` parameter that may hold another value by then, which only `boundModule` still names).
- `traced-object.ts`: what an expression holds, traced to its `N/` module: the module, an object its functions return (`query.create()`), or one an entry point's context holds (`context.form`). Ask it before a rule matches a method by its name. `isOwnObject` says when an object is surely the project's own, for a rule that checks SuiteScript code only, on an object that scripts pass to helpers.
- `module-globals.ts`: which module a member read from an unbound `crypto`, `log` or `util` is meant to come from (never the browser's own `crypto` members).
- `loaded-record.ts`: what a script calls on a record it loaded.
- `record-mode.ts`: the standard or dynamic mode of a record a call returns.
- `server-promise-members.ts`: which module functions carry `.promise` on the server.
- `typings.ts`, `typings-data.ts`: the shape of the type-definition data, and the data itself (generated; `npm run sync-typings`).
- `enum-data.ts`: which closed enum an option takes (`OPTION_ENUMS`), and the run-time value the type definitions give each enum member, or null when they give none (`ENUM_VALUES`). An option that also takes any string, or that takes an array, is not in it. Large, so import it only in a rule that needs it (generated; `npm run sync-typings`).

## What does this call pass?

- `options.ts`: read a call's arguments and options object, unquote keys, ask whether an object has a key (`hasProperty`), list its keys and whether a spread or a computed key hides some (`objectNames`), and the node kinds a literal argument can have.
- `required-options.ts`: the options a call's options object defines (`definedOptions`) or an object literal in them does (`definedNames`), or undefined when there is no such object, or a spread or a computed key that is not one plain string (`["type"]`) hides some.
- `headers.ts`: recognise a header-setting call on a request or response, and read the headers of an `N/https` request (`requestHeaders`).
- `log.ts`: recognise `log.*` calls and read their arguments.
- `suiteql.ts`: recognise `runSuiteQL` calls and read their query: the SQL of one built only from literals (`staticSuiteql`), the known text of any (`suiteqlText`), or that text without its quotes and comments (`suiteqlCode`), and whether the call is of the project's own object, function or class (`callsOwnSuiteql`).
- `transaction-types.ts`: which record types are transactions.

## How do I read the syntax tree?

- `ast.ts`: the file root, every node below one, whether an element is a token (`isToken`), a function's name, the name a value is stored under (`storedName`, `assignedProperty`), and an expression on one line (`oneLine`), a call's callee as text to match, however the call is split over lines (`calleeText`), a callee without `.promise`, the name a call calls, which rules most calls out quicker than `calleeText` (`calledMember`, `calledFunction`, `calledObject`, `calledOn`, `calledName`), whether a name is read as a value, and whether a node is a function (`isFunction`) or one of any kind, class members and accessors included (`isAnyFunction`).
- `strings.ts`: what makes a string at run time (literals, templates, `+`), and a literal's text with its escapes resolved (`decodeEscapes`).
- `suitescript.ts`: static strings, SuiteScript 1.0 names and the equality operators.
- `modern-syntax.ts`: recognise ECMAScript 2015+ syntax, and whether NetSuite was seen refusing it under 2.0 (a split pair's shared module).

## How does a rule run and report?

- `file.ts`: the `defineRule` of every rule that is not yet over facts, and `perFile`, which works an answer about the whole file out once instead of for every node a rule visits, for old rules and rules over facts alike. `perNode` remembers the answer for the last node asked about, which the rules of a bundle share. Biome's plugin runtime is slow, so a rule must not read the whole file for each node (`test/file-memory.test.ts` counts it).
- `split.ts`: `SplitFinding`, the finding with an `unrunnable` verdict that each split pair's shared module returns ([docs/rule-priority.md](../../docs/rule-priority.md#splitting-a-rule)).
- `walk.ts`: runs the rules of a config's bundle that are not yet over facts in one walk of the file, and reports for each what it found. `scripts/bundle.ts` puts it in the bundles: a rule never imports it.
