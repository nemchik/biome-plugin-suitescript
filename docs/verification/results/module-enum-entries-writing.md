# Values of `action.ALL_QUALIFIED_INSTANCES`, `sftp.Sort` and the `N/sftp` constants

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-25
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/module-enum-entries-writing.js](../../../verification/probes/module-enum-entries-writing.js)
- **Contradictions settled:** C-032 (extends [module-member-gaps](module-member-gaps.md) with the values)
- **Issue:** none

## Test

```js
/**
 * Which values do `action.ALL_QUALIFIED_INSTANCES`, `sftp.Sort` and the five
 * `N/sftp` port and timeout constants hold? Oracle's unit testing stubs lack
 * them or leave them empty; module-member-gaps read only the constants' type.
 * The other half of module-enum-entries.
 *
 * A writing probe only because the package counts both modules as writing
 * (package guide, Modules). It reads properties, calls nothing and writes
 * nothing.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @contradiction C-032
 */
define([], () => ({
    run() {
        const result = {};
        const plain = (value) => {
            if (value === undefined) return "undefined";
            if (typeof value === "function") return "a function";
            if (value === null || typeof value !== "object") return value;
            return Object.fromEntries(
                Object.keys(value).map((key) => {
                    const entry = value[key];
                    const nested = entry !== null && typeof entry === "object";
                    return [key, nested ? "an object" : entry];
                }),
            );
        };
        const check = (label, names, load) => {
            const out = { loaded: "neither, before require returned" };
            result[label] = out;
            try {
                load(
                    (module) => {
                        out.loaded = "success";
                        for (const name of names) {
                            try {
                                out[name] = plain(module[name]);
                            } catch (e) {
                                out[name] = `THROWS: ${e.name}: ${e.message}`;
                            }
                        }
                    },
                    (e) => {
                        out.loaded = `error: ${e?.name}: ${e?.message}`;
                    },
                );
            } catch (e) {
                out.loaded = `THROWS: ${e.name}: ${e.message}`;
            }
        };
        check("N/action", ["ALL_QUALIFIED_INSTANCES"], (ok, fail) =>
            require(["N/action"], ok, fail),
        );
        check(
            "N/sftp",
            [
                "DEFAULT_PORT_NUMBER",
                "MAX_CONNECT_TIMEOUT",
                "MAX_PORT_NUMBER",
                "MIN_CONNECT_TIMEOUT",
                "MIN_PORT_NUMBER",
                "Sort",
            ],
            (ok, fail) => require(["N/sftp"], ok, fail),
        );
        return result;
    },
}));
```

## Results

```json
{
    "N/action": {
        "ALL_QUALIFIED_INSTANCES": {},
        "loaded": "success"
    },
    "N/sftp": {
        "DEFAULT_PORT_NUMBER": 22,
        "MAX_CONNECT_TIMEOUT": 20,
        "MAX_PORT_NUMBER": 65535,
        "MIN_CONNECT_TIMEOUT": 1,
        "MIN_PORT_NUMBER": 0,
        "Sort": {
            "DATE": "DATE",
            "DATE_DESC": "DATE_DESC",
            "NAME": "NAME",
            "NAME_DESC": "NAME_DESC",
            "SIZE": "SIZE",
            "SIZE_DESC": "SIZE_DESC"
        },
        "loaded": "success"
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
        "after": 4960,
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

The five `N/sftp` constants are numbers: port 22 by default, ports 0 to 65535, and a connect timeout from 1 to 20. `sftp.Sort` has six entries whose values are their names. `action.ALL_QUALIFIED_INSTANCES` is an object with no keys of its own, so it is a marker to pass and not a value to read.

The probe is tagged `@writes` only because the package counts both modules as writing; it reads properties and calls nothing. It ran in a RESTlet. [module-enum-entries](module-enum-entries.md) has the other modules.

## Decision

C-032 cites this page for the values. No rule changes; this page is recorded as evidence.
