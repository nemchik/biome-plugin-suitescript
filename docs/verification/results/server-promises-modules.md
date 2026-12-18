# Promise APIs of `N/file`, `N/email` and `N/render` in a SuiteScript 2.1 server script

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-17
- **Method:** deployed RESTlet (the suitescript-verify runner), a writing probe (`@writes`); two runs (the first with an older email step, below)
- **Script type:** RESTlet
- **Probe:** [verification/probes/server-promises-modules.js](../../../verification/probes/server-promises-modules.js)
- **Contradictions settled:** C-043
- **Issue:** [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)
- **Type definitions repo:** [server-promise-apis](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/c7d7e608a6beb37985427317a78d1b6971d8c189/verification/results/server-promise-apis.md): `email.send.promise` worked in a 2.1 scheduled script at 2026.2 (it returns at once and settles later); it did not test `N/file` or `N/render`

Oracle's "Promises in SuiteScript 2.1 Server Scripts" says server-side promises work only in `N/dataStore`, `N/http`, `N/https`, `N/llm`, `N/query`, `N/search` and `N/transaction`, and that other modules' promise APIs "result in an error" (C-043). `N/record`'s promises resolved anyway ([server-promises-record](server-promises-record.md)). The type definitions declare `.promise` members on more modules, and their `email.send.promise` comment says it works on the server. The account preference "Execute SuiteScript 2.x Server Scripts as" was 2.0 with "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked; the probe is tagged 2.1 and reported the 2.1 engine.

## Test

```js
/**
 * Do `N/file`, `N/email` and `N/render` promise APIs work in a 2.1 server
 * script? Oracle's 2.0/2.1 differences page says server-side promises work
 * only in `N/dataStore`, `N/http`, `N/https`, `N/llm`, `N/query`, `N/search`
 * and `N/transaction`, and that other modules' promise APIs result in an
 * error (C-043); `N/record`'s promises resolved anyway (server-promises-record).
 * This lists which functions of the three modules carry a `.promise` member,
 * then calls one promise API of each:
 *
 * - `N/file`: a plain-text file in the scratch folder, named with the run's
 *   prefix, saved with `File.save.promise`, loaded with `file.load.promise` and
 *   deleted with `file.delete.promise` (each step falls back to the synchronous
 *   call when its promise is missing, so the next step still runs).
 * - `N/email`: `email.send.promise` sends one message to the user the probe
 *   runs as (the author and the only recipient, by internal id, so no address
 *   is in this file), with the run's scratch prefix in the subject. The first
 *   run used author -1 and the promise rejected with the same
 *   INSUFFICIENT_PERMISSION ("Vicarious emails") as the synchronous call, so
 *   the member exists but was not seen to resolve; sending as the running user
 *   needs no such permission. No synchronous control is sent.
 * - `N/render`: `render.xmlToPdf.promise` on a one-line document.
 *
 * A writing probe because `N/file` and `N/email` are writing modules; the
 * scratch folder's permission comes with `@writes`. It returns plain values
 * only, never a file id, a file's contents or a record.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @rule noServerPromiseUnsupported
 * @contradiction C-043
 */
define(["N/email", "N/file", "N/render", "N/runtime"], (
    email,
    file,
    render,
    runtime,
) => ({
    async run(_params, context) {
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
        // The functions of a module that carry a `.promise` function, sorted.
        const promised = (module) => {
            try {
                return Object.keys(module)
                    .filter((key) => typeof module[key]?.promise === "function")
                    .sort();
            } catch (e) {
                return `THROWS: ${e.name}: ${e.message}`;
            }
        };
        result["with .promise"] = {
            "N/email": promised(email),
            "N/file": promised(file),
            "N/render": promised(render),
        };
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
        // Runs the promise form when it exists, else the synchronous call, so a
        // later step still gets its input. Gives `{ ok, value }` like `step`.
        const promiseOrSync = async (key, owner, name, options, describe) => {
            if (typeof owner[name]?.promise === "function") {
                return step(key, () => owner[name].promise(options), describe);
            }
            result[key] =
                `no .promise member (typeof ${typeof owner[name]?.promise})`;
            try {
                return { ok: true, value: owner[name](options) };
            } catch (e) {
                result[`${key}: synchronous call`] =
                    `THROWS: ${e.name}: ${e.message}`;
                return { ok: false };
            }
        };

        // N/file
        let created;
        try {
            created = file.create({
                contents: "server-promises-modules",
                fileType: file.Type.PLAINTEXT,
                folder: context.scratch.folderId,
                name: `${context.scratch.prefix}promise.txt`,
            });
            result["file.create"] = "ok";
        } catch (e) {
            result["file.create"] = `THROWS: ${e.name}: ${e.message}`;
        }
        if (created) {
            const saved = await promiseOrSync(
                "File.save.promise",
                created,
                "save",
                undefined,
                (id) => `an id of type ${typeof id}`,
            );
            if (saved.ok) {
                const id = saved.value;
                await promiseOrSync(
                    "file.load.promise",
                    file,
                    "load",
                    { id },
                    (loaded) =>
                        `name matches: ${loaded?.name === created.name}`,
                );
                await promiseOrSync(
                    "file.delete.promise",
                    file,
                    "delete",
                    { id },
                    (value) => `resolved to ${typeof value}`,
                );
            }
        }

        // N/email: one message to the running user, from the running user.
        const user = runtime.getCurrentUser().id;
        result["running user id is a number"] = typeof user === "number";
        const mail = {
            author: user,
            body: "suitescript-verify probe server-promises-modules: safe to delete",
            recipients: [user],
            subject: `${context.scratch.prefix}server-promises-modules`,
        };
        if (typeof email.send?.promise === "function") {
            await step(
                "email.send.promise",
                () => email.send.promise(mail),
                (value) => `resolved to ${typeof value}`,
            );
        } else {
            result["email.send.promise"] =
                `no .promise member (typeof ${typeof email.send?.promise})`;
        }

        // N/render
        const xmlString =
            '<?xml version="1.0"?>\n<!DOCTYPE pdf PUBLIC "-//big.faceless.org//report" "report-1.1.dtd">\n<pdf><body>x</body></pdf>';
        if (typeof render.xmlToPdf?.promise === "function") {
            await step(
                "render.xmlToPdf.promise",
                () => render.xmlToPdf.promise({ xmlString }),
                (pdf) => `fileType ${pdf?.fileType}`,
            );
        } else {
            result["render.xmlToPdf.promise"] =
                `no .promise member (typeof ${typeof render.xmlToPdf?.promise})`;
            try {
                const pdf = render.xmlToPdf({ xmlString });
                result["render.xmlToPdf (synchronous control)"] =
                    `fileType ${pdf?.fileType}`;
            } catch (e) {
                result["render.xmlToPdf (synchronous control)"] =
                    `THROWS: ${e.name}: ${e.message}`;
            }
        }
        return result;
    },
}));
```

## Results

Second run (the probe above):

```json
{
    "File.save.promise": "no .promise member (typeof undefined)",
    "email.send.promise": {
        "resolved": "resolved to object"
    },
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "file.create": "ok",
    "file.delete.promise": "no .promise member (typeof undefined)",
    "file.load.promise": "no .promise member (typeof undefined)",
    "render.xmlToPdf (synchronous control)": "fileType PDF",
    "render.xmlToPdf.promise": "no .promise member (typeof undefined)",
    "running user id is a number": true,
    "with .promise": {
        "N/email": ["send", "sendBulk", "sendCampaignEvent"],
        "N/file": [],
        "N/render": []
    }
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
        "after": 4880,
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

First run, with the earlier version of the probe: its email step sent from author `-1` to the running user, after a synchronous `email.send` control with the same options. Everything else was the same as the second run:

```json
{
    "email.send (synchronous control)": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Vicarious emails' permission to access this page. Please contact your account administrator.",
    "email.send.promise": "REJECTS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Vicarious emails' permission to access this page. Please contact your account administrator.",
    "with .promise": {
        "N/email": ["send", "sendBulk", "sendCampaignEvent"],
        "N/file": [],
        "N/render": []
    }
}
```

## Explanation

Oracle's list of modules with server-side promises is incomplete, and its "results in an error" is true only for modules that have no promise members on the server:

- **`N/email` promises work.** `send`, `sendBulk` and `sendCampaignEvent` each carry a `.promise` function, and `email.send.promise` from the running user to the running user resolved (to an object). In the first run, with author `-1`, the promise rejected with the same `INSUFFICIENT_PERMISSION` ("Vicarious emails") as the synchronous `email.send`: a permission failure of the send itself, not of the promise. The installed type definitions' comment on `email.send.promise` agrees, as does their repository's own verification in a scheduled script (linked above). They type the promise as `Promise<void>`; here it resolved to a value whose `typeof` is `object` (the probe did not tell `null` from an object). `sendBulk.promise` and `sendCampaignEvent.promise` exist but were not called.
- **`N/file` and `N/render` have no server promises.** `file.load`, `file.delete`, `File.save` and `render.xmlToPdf` have no `.promise` member at all (`typeof undefined`), so `file.load.promise(...)` throws a `TypeError` (not a function). The synchronous calls work: the probe created, saved, loaded and deleted its scratch file and rendered a PDF without them.

With [server-promises-record](server-promises-record.md), Oracle's list misses `N/record` and `N/email`, which work, and is right about `N/file` and `N/render`. Modules not probed here still rest on Oracle's page.

The probe has no expected output: the email step depends on the running user, and the first run's result differs from the second.

## Decision

- C-043 is verified: Oracle's list is incomplete (`N/record` and `N/email` promises resolve in a 2.1 server script), and `N/file` and `N/render` have no server promise members.
- `noServerPromiseUnsupported` exempts `N/email` as it does `N/record` (test-first: `email.send.promise` in a server script is no longer reported) and still reports `N/file` and `N/render`, now verified. Its message lists `N/email` among the modules that work, and its source comment cites this page.
