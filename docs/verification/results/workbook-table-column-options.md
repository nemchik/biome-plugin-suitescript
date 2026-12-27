# `workbook.createTableColumn` takes `conditionalFormats` (an array of formats, not required) and `condition` (a `TableColumnCondition`, not a `ConditionalFilter`)

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-27
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/workbook-table-column-options.js](../../../verification/probes/workbook-table-column-options.js)
- **Contradictions settled:** C-070 (with [require-options-missing-workbook](require-options-missing-workbook.md)), C-071, C-073; part of C-067
- **Issue:** [#347](https://github.com/nemchik/biome-plugin-suitescript/issues/347)

## Test

```js
/**
 * Does `createTableColumn` of `N/workbook` take `conditionalFormats` and `condition`
 * (C-071), and does it need `conditionalFormats` (C-070)? Oracle's page lists both, the
 * first as required; the type definitions have neither.
 *
 * A function that ignores an option it does not know accepts it silently, so a call
 * that is accepted does not show that the option is taken. The same calls are therefore
 * made with an invented option, and with `sort` and `width`, which every source has. Three
 * signs are looked for that the invented option does not give:
 *
 * - a wrong value is refused, where the invented option may have the same value;
 * - the option is a property of the column that comes back, with something other than
 *   what a column made without the option has there (a default is no sign);
 * - the function reads the option from the object it is given (a getter tells).
 *
 * `reading` lists the signs of each option, and whether a valid value was accepted. An
 * option with no sign that is never read, whatever its value, is ignored, if `sort` and
 * `width` are read; a valid value that could not be made is named. It is INCONCLUSIVE
 * when a column with neither option (the control) is not made, when `sort` and `width`
 * do not both give a sign, since the lack of one then shows nothing, or when nothing
 * shows what is read, there is no sign and a valid value could not be made. A permission
 * error is no sign.
 *
 * Each call gives `datasetColumnAlias` and `datasetColumnId`, which
 * require-options-missing-workbook showed to be accepted together.
 *
 * The formats and conditions are real ones, made without a dataset: the measure of the
 * filter comes from a constant. Oracle's page says `condition` is a
 * `workbook.ConditionalFilter`, but the module also makes a `TableColumnCondition`, so
 * both are tried. With its documented options `createConditionalFilter` asks for
 * `rowSelector` (C-067), so it is given `rowSelector` and `columnSelector`, then those
 * and the documented ones; `ConditionalFilter` says what each attempt gave. Whether a
 * format is applied when a table runs is not tested, since that needs a dataset the role
 * may read.
 *
 * Nothing is read or saved, and no permission is declared, so it runs in the runner.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @contradiction C-070
 * @contradiction C-071
 * @rule noUnknownOptions
 * @rule requireOptions
 */
define(["N/workbook"], (workbook) => ({
    run() {
        const clean = (text) =>
            String(text)
                .replace(/[\w.-]+\.netsuite\.com/gi, "<host>")
                .replace(/\d{5,}/g, "<N>")
                .replace(/[^ -~]/g, "?")
                .slice(0, 300);
        const failure = (e) => `THROWS: ${e?.name}: ${clean(e?.message)}`;
        const kind = (value) => {
            if (Array.isArray(value)) return `an array of ${value.length}`;
            if (typeof value === "number") return `number ${value}`;
            return value === null ? "null" : typeof value;
        };

        const filter = () =>
            workbook.createTableColumnFilter({
                operator: "ANY_OF",
                values: ["1"],
            });
        const format = () =>
            workbook.createConditionalFormat({
                rules: [
                    workbook.createConditionalFormatRule({
                        filter: filter(),
                        style: workbook.createStyle({ fontWeight: "BOLD" }),
                    }),
                ],
            });
        const filterAttempts = {};
        const conditionalFilter = () => {
            const expression = workbook.createConstant({ constant: 1 });
            const selector = workbook.createDimensionSelector({
                dimension: workbook.createDataDimension({
                    items: [workbook.createDataDimensionItem({ expression })],
                }),
            });
            const base = {
                columnSelector: selector,
                measure: workbook.createDataMeasure({
                    aggregation: "COUNT",
                    expression,
                    label: "probe",
                }),
                predicate: workbook.createConstant({ constant: true }),
                row: true,
                rowSelector: selector,
            };
            const attempts = {
                "rowSelector and columnSelector": base,
                "those and the documented options": {
                    ...base,
                    filteredNodesSelector: selector,
                    otherAxisSelector: selector,
                },
            };
            let last;
            for (const [label, options] of Object.entries(attempts)) {
                try {
                    const made = workbook.createConditionalFilter({
                        ...options,
                    });
                    filterAttempts[label] = "made";
                    return made;
                } catch (e) {
                    filterAttempts[label] = failure(e);
                    last = e;
                }
            }
            throw last;
        };
        const columnCondition = () =>
            workbook.createTableColumnCondition({
                filters: [filter()],
                operator: "AND",
            });

        const INVENTED = "ssvNoSuchOption";
        const KNOWN = ["sort", "width"];
        const VALID = {
            condition: {
                "a ConditionalFilter": conditionalFilter,
                "a TableColumnCondition": columnCondition,
            },
            conditionalFormats: {
                "an array of one format": () => [format()],
            },
            sort: { "a Sort": () => workbook.createSort({ ascending: true }) },
            [INVENTED]: {
                "a ConditionalFilter": conditionalFilter,
                "an array of one format": () => [format()],
            },
            width: { "a number": () => 50 },
        };
        const WRONG = {
            "a number": () => 7,
            "a plain object": () => ({}),
            "a string": () => "wrong",
            "an array of a plain object": () => [{}],
        };
        // Neither clearly right nor clearly wrong.
        const OTHER = {
            conditionalFormats: {
                "a format, not in an array": format,
                "an empty array": () => [],
            },
        };

        const BASE = { datasetColumnAlias: "probe", datasetColumnId: 1 };
        /** Makes a column with these options, each given as a function that builds it, and reads `names` on it. */
        const make = (builders, names = Object.keys(builders)) => {
            const options = { ...BASE };
            try {
                for (const [name, build] of Object.entries(builders)) {
                    options[name] = build();
                }
            } catch (e) {
                return { notMade: failure(e) };
            }
            try {
                const column = workbook.createTableColumn(options);
                const onColumn = {};
                for (const name of names) {
                    try {
                        onColumn[name] = kind(column[name]);
                    } catch (e) {
                        onColumn[name] = failure(e);
                    }
                }
                return { accepted: kind(column), onColumn };
            } catch (e) {
                return { refused: failure(e) };
            }
        };

        /** Whether the function reads this option. The object is not copied: a copy reads it. */
        const isRead = (name, build) => {
            let read = false;
            const options = { ...BASE };
            try {
                const value = build();
                Object.defineProperty(options, name, {
                    enumerable: true,
                    get: () => {
                        read = true;
                        return value;
                    },
                });
            } catch (e) {
                return `value not made: ${failure(e)}`;
            }
            try {
                workbook.createTableColumn(options);
            } catch (e) {
                // It may have failed before it came to the option.
                if (!read)
                    return `not read, but the call failed: ${failure(e)}`;
            }
            return read;
        };

        // What a column has under each name when the option is not given.
        const control = make({}, Object.keys(VALID));
        const cases = {};
        for (const [name, valid] of Object.entries(VALID)) {
            const out = { other: {}, read: {}, valid: {}, wrong: {} };
            cases[name] = out;
            // A value that can always be made, whatever becomes of the valid ones.
            out.read["a string"] = isRead(name, WRONG["a string"]);
            for (const [label, build] of Object.entries(valid)) {
                out.valid[label] = make({ [name]: build });
                out.read[label] = isRead(name, build);
            }
            for (const [label, build] of Object.entries(WRONG)) {
                // A number is a right value for `width`.
                if (label in valid) continue;
                out.wrong[label] = make({ [name]: build });
            }
            for (const [label, build] of Object.entries(OTHER[name] ?? {})) {
                out.other[label] = make({ [name]: build });
            }
        }
        const formats = () => [format()];
        const together = {
            "both valid, a ConditionalFilter": make({
                condition: conditionalFilter,
                conditionalFormats: formats,
            }),
            "both valid, a TableColumnCondition": make({
                condition: columnCondition,
                conditionalFormats: formats,
            }),
            "both wrong": make({
                condition: WRONG["a string"],
                conditionalFormats: WRONG["a string"],
            }),
        };

        const invented = cases[INVENTED];
        const isRefusal = (outcome) =>
            outcome?.refused !== undefined &&
            !/permission/i.test(outcome.refused);
        const isOnColumn = (name) =>
            Object.values(cases[name].valid).some(
                (outcome) =>
                    outcome.onColumn &&
                    !/^(undefined|THROWS)/.test(outcome.onColumn[name]) &&
                    outcome.onColumn[name] !== control.onColumn?.[name],
            );
        const wasRead = (name) =>
            Object.values(cases[name].read).includes(true);
        // No getter call read it, and none failed before it could.
        const neverRead = (name) =>
            Object.values(cases[name].read).every(
                (seen) =>
                    seen === false || String(seen).startsWith("value not made"),
            );
        const signsOf = (name) => {
            const signs = [];
            const refused = Object.keys(cases[name].wrong).filter(
                (label) =>
                    isRefusal(cases[name].wrong[label]) &&
                    invented.wrong[label].accepted !== undefined,
            );
            if (refused.length > 0) {
                signs.push(`refuses a wrong value (${refused.join(", ")})`);
            }
            if (isOnColumn(name) && !isOnColumn(INVENTED)) {
                signs.push("is on the column");
            }
            if (wasRead(name) && !wasRead(INVENTED)) {
                signs.push("is read");
            }
            return signs;
        };
        const canTell = KNOWN.every((name) => signsOf(name).length > 0);
        const read = (name) => {
            if (control.accepted !== "object") {
                return "INCONCLUSIVE, the control is not accepted";
            }
            const valid = Object.values(cases[name].valid);
            const notMade = Object.keys(cases[name].valid).filter(
                (label) => cases[name].valid[label].notMade,
            );
            const signs = signsOf(name);
            if (signs.length > 0) {
                const accepted = valid.some((outcome) => outcome.accepted);
                return `taken: ${signs.join("; ")}; a valid value is ${accepted ? "accepted" : "not accepted"}`;
            }
            if (KNOWN.every(wasRead) && neverRead(name)) {
                const missing =
                    notMade.length > 0
                        ? `; not tried, since it could not be made: ${notMade.join(", ")}`
                        : "";
                return `ignored: never read, while ${KNOWN.join(" and ")} are${missing}`;
            }
            if (!canTell) {
                return "INCONCLUSIVE, an option it does take gives no sign either";
            }
            return notMade.length > 0
                ? "INCONCLUSIVE, no sign, but a valid value could not be made"
                : "no sign that it is taken: treated as the invented option is";
        };
        const reading = {};
        for (const name of Object.keys(VALID)) {
            if (name !== INVENTED) reading[name] = read(name);
        }
        return {
            ConditionalFilter: filterAttempts,
            cases,
            // Engine report: docs/verification/automation.md, "Engine report".
            engine: {
                graal: typeof Graal,
                guess:
                    typeof Object.prototype.toSource === "function"
                        ? "2.0"
                        : typeof Promise === "function"
                          ? "2.1"
                          : "unknown",
                promise: typeof Promise,
                toSource: typeof Object.prototype.toSource,
            },
            "neither option (control)": control,
            reading,
            together,
        };
    },
}));
```

## Results

```json
{
    "ConditionalFilter": {
        "rowSelector and columnSelector": "made"
    },
    "cases": {
        "condition": {
            "other": {},
            "read": {
                "a ConditionalFilter": true,
                "a TableColumnCondition": true,
                "a string": true
            },
            "valid": {
                "a ConditionalFilter": {
                    "refused": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: condition"
                },
                "a TableColumnCondition": {
                    "accepted": "object",
                    "onColumn": {
                        "condition": "object"
                    }
                }
            },
            "wrong": {
                "a number": {
                    "refused": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: condition"
                },
                "a plain object": {
                    "refused": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: condition"
                },
                "a string": {
                    "refused": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: condition"
                },
                "an array of a plain object": {
                    "refused": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: condition"
                }
            }
        },
        "conditionalFormats": {
            "other": {
                "a format, not in an array": {
                    "refused": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.conditionalFormats"
                },
                "an empty array": {
                    "accepted": "object",
                    "onColumn": {
                        "conditionalFormats": "an array of 0"
                    }
                }
            },
            "read": {
                "a string": true,
                "an array of one format": true
            },
            "valid": {
                "an array of one format": {
                    "accepted": "object",
                    "onColumn": {
                        "conditionalFormats": "an array of 1"
                    }
                }
            },
            "wrong": {
                "a number": {
                    "refused": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.conditionalFormats"
                },
                "a plain object": {
                    "refused": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.conditionalFormats"
                },
                "a string": {
                    "refused": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.conditionalFormats"
                },
                "an array of a plain object": {
                    "refused": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.conditionalFormats"
                }
            }
        },
        "sort": {
            "other": {},
            "read": {
                "a Sort": true,
                "a string": true
            },
            "valid": {
                "a Sort": {
                    "accepted": "object",
                    "onColumn": {
                        "sort": "undefined"
                    }
                }
            },
            "wrong": {
                "a number": {
                    "refused": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.sort"
                },
                "a plain object": {
                    "refused": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.sort"
                },
                "a string": {
                    "refused": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.sort"
                },
                "an array of a plain object": {
                    "refused": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.sort"
                }
            }
        },
        "ssvNoSuchOption": {
            "other": {},
            "read": {
                "a ConditionalFilter": false,
                "a string": false,
                "an array of one format": false
            },
            "valid": {
                "a ConditionalFilter": {
                    "accepted": "object",
                    "onColumn": {
                        "ssvNoSuchOption": "undefined"
                    }
                },
                "an array of one format": {
                    "accepted": "object",
                    "onColumn": {
                        "ssvNoSuchOption": "undefined"
                    }
                }
            },
            "wrong": {
                "a number": {
                    "accepted": "object",
                    "onColumn": {
                        "ssvNoSuchOption": "undefined"
                    }
                },
                "a plain object": {
                    "accepted": "object",
                    "onColumn": {
                        "ssvNoSuchOption": "undefined"
                    }
                },
                "a string": {
                    "accepted": "object",
                    "onColumn": {
                        "ssvNoSuchOption": "undefined"
                    }
                },
                "an array of a plain object": {
                    "accepted": "object",
                    "onColumn": {
                        "ssvNoSuchOption": "undefined"
                    }
                }
            }
        },
        "width": {
            "other": {},
            "read": {
                "a number": true,
                "a string": true
            },
            "valid": {
                "a number": {
                    "accepted": "object",
                    "onColumn": {
                        "width": "number 50"
                    }
                }
            },
            "wrong": {
                "a plain object": {
                    "refused": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.width"
                },
                "a string": {
                    "refused": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.width"
                },
                "an array of a plain object": {
                    "refused": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.width"
                }
            }
        }
    },
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "neither option (control)": {
        "accepted": "object",
        "onColumn": {
            "condition": "null",
            "conditionalFormats": "an array of 0",
            "sort": "undefined",
            "ssvNoSuchOption": "undefined",
            "width": "null"
        }
    },
    "reading": {
        "condition": "taken: refuses a wrong value (a number, a plain object, a string, an array of a plain object); is on the column; is read; a valid value is accepted",
        "conditionalFormats": "taken: refuses a wrong value (a number, a plain object, a string, an array of a plain object); is on the column; is read; a valid value is accepted",
        "sort": "taken: refuses a wrong value (a number, a plain object, a string, an array of a plain object); is read; a valid value is accepted",
        "width": "taken: refuses a wrong value (a plain object, a string, an array of a plain object); is on the column; is read; a valid value is accepted"
    },
    "together": {
        "both valid, a ConditionalFilter": {
            "refused": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: condition"
        },
        "both valid, a TableColumnCondition": {
            "accepted": "object",
            "onColumn": {
                "condition": "object",
                "conditionalFormats": "an array of 1"
            }
        },
        "both wrong": {
            "refused": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: condition"
        }
    }
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 5000,
        "before": 5000
    }
}
```

## Explanation

Every call to `createTableColumn` gave `datasetColumnAlias` and `datasetColumnId`. The control gave nothing else, the other calls one or two of these options:

| Option                       | Read | Refused with `SSS_INVALID_TYPE_ARG`                                                              | Accepted                               | On the column   |
| ---------------------------- | ---- | ------------------------------------------------------------------------------------------------ | -------------------------------------- | --------------- |
| `conditionalFormats`         | yes  | a number, a string, a plain object, an array of a plain object, a format that is not in an array | an array of one format, an empty array | yes             |
| `condition`                  | yes  | a number, a string, a plain object, an array of a plain object, a `ConditionalFilter`            | a `TableColumnCondition`               | yes             |
| `sort` (known)               | yes  | a number, a string, a plain object, an array of a plain object                                   | a `Sort`                               | no, `undefined` |
| `width` (known)              | yes  | a string, a plain object, an array of a plain object                                             | a number                               | yes             |
| `ssvNoSuchOption` (invented) | no   | nothing                                                                                          | every value given                      | no              |

So `createTableColumn` takes both options, as [Oracle's page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_159051899414.html) says, and the type definitions lack them (C-071). The invented option was never read, and gave no error.

**`conditionalFormats` is not required (C-070).** Oracle's page marks it "required". A column made without it, and without `sort`, was accepted and has an empty array there.

**`condition` is not what Oracle's page says (C-073).** The page gives its type as `workbook.ConditionalFilter`. A real one, made in the same run, was refused, and an object made with [`createTableColumnCondition`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_0519035345.html) was accepted, alone and together with `conditionalFormats`. The run shows only that this object is accepted, not its type: the name `TableColumnCondition` comes from [Oracle's module page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_159006350818.html) and the type definitions, while Oracle's page for the method gives its return type as `workbook.TableColumnFilter`.

**`createConditionalFilter` can be called (C-067).** It was made with `rowSelector`, `columnSelector`, `measure`, `predicate` and `row: true`, without `filteredNodesSelector` and `otherAxisSelector`, which the type definitions and [Oracle's page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_159050988221.html) require. [require-options-missing-workbook](require-options-missing-workbook.md) showed that it asks for `rowSelector` when all the documented options are given. Neither source lists `rowSelector` or `columnSelector` as an option, but [Oracle's module page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_159006350818.html) lists both as properties of a `ConditionalFilter`. Not tested: whether `columnSelector` is needed, whether the two documented selectors are read, and `row: false`.

Not tested:

- whether a conditional format or a condition is applied when a table runs, and whether an option left out matters then: no table was made from a column;
- `createDuration` (the other half of C-067);
- other script types.

`workbook-table-column-options.expect.json` holds this output, so a later run shows a change.

## Decision

C-070 and C-071 are verified, C-073 is new and verified, and C-067 now names a set of options that works for `createConditionalFilter`. No rule was changed with this page. Linting the shapes with the built rules shows what they report today, on calls that NetSuite accepted:

| Call                                             | [`requireOptions`](../../rules/requireOptions.md) (error) | [`noUnknownOptions`](../../rules/noUnknownOptions.md) (warning) |
| ------------------------------------------------ | --------------------------------------------------------- | --------------------------------------------------------------- |
| `createTableColumn` with `conditionalFormats`    | nothing about it                                          | does not take `conditionalFormats`                              |
| `createTableColumn` with `condition`             | nothing about it                                          | does not take `condition`                                       |
| `createTableColumn` without `sort`               | needs `sort` (C-066)                                      | nothing                                                         |
| `createConditionalFilter` with the options above | needs `filteredNodesSelector` and `otherAxisSelector`     | does not take `columnSelector` and `rowSelector`                |

These are false reports, as far as the call goes. `noUnknownOptions` also reports the invented option, and is right: it is ignored.

The maintainer decided on 2026-12-27 to fix the reports of `conditionalFormats` and `condition` (C-071) in 3.0. Whether and how the rules change for `sort` (C-066) and `createConditionalFilter` (C-067) is still the maintainer's decision. The comment and the page of `requireOptions` still call these functions unverified, and the comment of `noUnknownOptions` says that an option the type definitions do not list is ignored, which does not hold for `conditionalFormats` and `condition`. They are to be updated with a change to the rules.
