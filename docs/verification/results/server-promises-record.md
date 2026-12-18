# `N/record` promise APIs in a SuiteScript 2.1 server script

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-17
- **Method:** deployed RESTlet (the suitescript-verify runner; a writing probe, so it runs in the runner's RESTlet host)
- **Script type:** RESTlet
- **Probe:** [verification/probes/server-promises-record.js](../../../verification/probes/server-promises-record.js)
- **Contradictions settled:** C-043 for `N/record`
- **Issue:** [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)

The account preference "Execute SuiteScript 2.x Server Scripts as" was 2.0, with "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked; the probe is tagged 2.1 and reported the 2.1 engine.

## Test

```js
/**
 * Does an `N/record` promise API resolve in a 2.1 server script? Oracle's
 * 2.0/2.1 differences page says server-side promises work only in `N/dataStore`,
 * `N/http`, `N/https`, `N/llm`, `N/query`, `N/search` and `N/transaction`, and
 * that other modules' promise APIs result in an error. server-promises showed
 * `record.create.promise` and `record.load.promise` rejecting with
 * `INSUFFICIENT_PERMISSION` under the runner's role, so it could not show
 * whether one resolves. This runs the whole life of a scratch record through
 * the promise APIs: `record.create.promise`, then `save.promise` on the record
 * it resolves to, `record.load.promise` of the saved id and
 * `record.delete.promise`. Each step reports whether the call threw
 * synchronously, or whether its Promise resolved or rejected; a step that fails
 * ends the chain (a saved record is still deleted). The record is named with the
 * run's prefix, so the host's cleanup removes it if the delete fails.
 *
 * A writing probe because it saves a record; the scratch record type's
 * permission comes with `@writes`, so it declares no other. It returns plain
 * values only: never a record, an id or a field value beyond whether the name
 * read back matched.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @rule noServerPromiseUnsupported
 */
define(["N/record"], (record) => ({
    async run(_params, context) {
        const type = context.scratch.recordType;
        const result = {};
        try {
            result.engine = {
                graal: typeof Graal,
                guess:
                    typeof Object.prototype.toSource === "function"
                        ? "2.0"
                        : typeof Promise === "function"
                          ? "2.1"
                          : "unknown",
                promise: typeof Promise,
                toSource: typeof Object.prototype.toSource,
            };
        } catch (e) {
            result.engine = `THROWS: ${e.name}: ${e.message}`;
        }
        // Runs one promise call and records how it ended. Gives `{ ok, value }`;
        // `value` is used by the next step and never returned.
        const step = async (key, start, describe) => {
            let promise;
            try {
                promise = start();
            } catch (e) {
                result[key] = `THROWS: ${e.name}: ${e.message}`;
                return { ok: false };
            }
            if (!promise || typeof promise.then !== "function") {
                result[key] = `returned ${typeof promise}, not a Promise`;
                return { ok: false };
            }
            try {
                const value = await promise;
                result[key] = { resolved: describe(value) };
                return { ok: true, value };
            } catch (e) {
                result[key] = `REJECTS: ${e?.name}: ${e?.message}`;
                return { ok: false };
            }
        };

        const name = `${context.scratch.prefix}promise`;
        const created = await step(
            "record.create.promise",
            () => record.create.promise({ type }),
            (rec) => `getValue is ${typeof rec?.getValue}`,
        );
        if (!created.ok) return result;
        const rec = created.value;
        try {
            rec.setValue({ fieldId: "name", value: name });
            result["setValue name"] = "ok";
        } catch (e) {
            result["setValue name"] = `THROWS: ${e.name}: ${e.message}`;
            return result;
        }
        const saved = await step(
            "rec.save.promise",
            () => rec.save.promise(),
            (id) => `an id of type ${typeof id}`,
        );
        if (!saved.ok) return result;
        const id = saved.value;
        await step(
            "record.load.promise",
            () => record.load.promise({ id, type }),
            (loaded) =>
                `name read back matches: ${loaded?.getValue({ fieldId: "name" }) === name}`,
        );
        await step(
            "record.delete.promise",
            () => record.delete.promise({ id, type }),
            (deleted) =>
                `deleted id matches: ${String(deleted) === String(id)}`,
        );
        return result;
    },
}));
```

## Results

```json
{
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "rec.save.promise": {
        "resolved": "an id of type number"
    },
    "record.create.promise": {
        "resolved": "getValue is function"
    },
    "record.delete.promise": {
        "resolved": "deleted id matches: true"
    },
    "record.load.promise": {
        "resolved": "name read back matches: true"
    },
    "setValue name": "ok"
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 4990,
        "before": 5000
    },
    "RESTlet host": {
        "after": 4948,
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

Every step resolved: `record.create.promise` resolved to a record (with `getValue`), `save.promise` on it resolved to a numeric id, `record.load.promise` of that id resolved to a record whose name matched, and `record.delete.promise` resolved to the same id. Nothing threw synchronously, and the host's cleanup had nothing left to delete.

Oracle's [Promises in SuiteScript 2.1 Server Scripts](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_24165317531.html) says server-side promises work only in `N/dataStore`, `N/http`, `N/https`, `N/llm`, `N/query`, `N/search` and `N/transaction`, and that "Using Promises with unsupported module APIs results in an error". For `N/record` that is wrong: its promise APIs work in a 2.1 server script. [server-promises](server-promises.md) had shown them rejecting only with the runner's permission error; with a record type the role may write, they resolve.

The probe has no expected output yet; copy one from this run's `result` if it is wanted.

## Decision

- C-043 is verified for `N/record`: Oracle's list of modules is incomplete. `noServerPromiseUnsupported` exempts `N/record` (#192, maintainer decision 5) and stays `error` for the other unlisted modules, whose failure is still unverified.
- The `server-promises-modules` probe later tested `N/file`, `N/email` and `N/render`: `N/email` promises resolve, and `N/file` and `N/render` have no server promise members ([server-promises-modules](server-promises-modules.md)).
