# `N/dataStore` refuses the operators tried that Oracle does not list (`$nin`, `$not`, `$nor`, `$regex`, `$size`, `$all`, `$type`, `$push`), when the call runs

- **NetSuite version:** 2026.2
- **Account type:** sandbox (the "Execute SuiteScript 2.x Server Scripts as" preferences were not read in this check)
- **Date:** 2026-12-27
- **Method:** hand check by an agent with the maintainer's authorization in that session ([ADR 0015](../../adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md)), not a runner probe: one Suitelet deployed with SDF, run once by a request from a logged-in browser. It wrote five documents to a collection of its own and deleted them again
- **Script type:** Suitelet
- **Contradictions settled:** none
- **Issue:** [#204](https://github.com/nemchik/biome-plugin-suitescript/issues/204)

Oracle lists the [query operators](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_75193133077.html) of `find` and `findOne`: `$and`, `$or`, `$eq`, `$ne`, `$gt`, `$gte`, `$lt`, `$lte`, `$in`, `$exists` and `$elemMatch`. Updates take [`$set`, `$unset` and `$inc`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_2201859376.html). The question of #204 is what a call with another operator does.

## Test

```js
/**
 * Hand check: N/dataStore queries and updates on a collection of its own.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/dataStore"], (dataStore) => {
    const DOCS = [
        {
            label: "a",
            score: 10,
            name: "alpha",
            tags: ["x", "y"],
            lines: [{ sku: "s1", qty: 1, parts: [{ n: 1 }] }],
        },
        {
            label: "b",
            score: 20,
            name: "beta",
            tags: ["y"],
            lines: [{ sku: "s2", qty: 5, parts: [{ n: 9 }] }],
        },
        { label: "c", score: 30, name: "gamma", tags: [], lines: [] },
        { label: "d", score: null, name: "delta" },
        { label: "e", name: "epsilon" },
    ];
    const QUERIES = {
        "control {}": {},
        "control direct value": { score: 20 },
        "control $eq": { score: { $eq: 20 } },
        "control $ne: 20": { score: { $ne: 20 } },
        "control $gt": { score: { $gt: 10 } },
        "control $gte $lt": { score: { $gte: 10, $lt: 30 } },
        "control $lte": { score: { $lte: 10 } },
        "control $in": { score: { $in: [10, 30] } },
        "control $exists true": { score: { $exists: true } },
        "control $exists false": { score: { $exists: false } },
        "control null": { score: null },
        "control $elemMatch": {
            lines: { $elemMatch: { sku: "s2", qty: { $gte: 3 } } },
        },
        "control $and": { $and: [{ score: { $gt: 5 } }, { name: "beta" }] },
        "control $or": { $or: [{ score: 10 }, { name: "beta" }] },
        "$ne: null": { score: { $ne: null } },
        $nin: { score: { $nin: [20] } },
        "$nin beside $gte": { score: { $gte: 0, $nin: [20] } },
        "$not on a field": { score: { $not: { $gt: 15 } } },
        "$not at the top": { $not: { score: 20 } },
        "$nor at the top": { $nor: [{ score: 20 }] },
        "$nor on a field": { score: { $nor: [{ $gt: 15 }] } },
        $regex: { name: { $regex: "^a" } },
        "$regex with $options": { name: { $regex: "^A", $options: "i" } },
        "a RegExp value": { name: /^a/ },
        $size: { tags: { $size: 2 } },
        $all: { tags: { $all: ["x", "y"] } },
        $type: { score: { $type: "number" } },
        "$elemMatch in $elemMatch": {
            lines: { $elemMatch: { parts: { $elemMatch: { n: 1 } } } },
        },
        "$in empty": { score: { $in: [] } },
        "$and empty": { $and: [] },
        "empty operator object": { score: {} },
        "object compared whole": { lines: { sku: "s1" } },
        "array compared whole": { tags: ["y"] },
        "unknown top-level $key": { $foo: 1 },
        "$comment beside a field": { score: 20, $comment: "x" },
        "unknown field": { nosuchfield: 1 },
        "undefined value": { score: undefined },
        "array index path": { "tags.0": "x" },
    };
    const UPDATES = {
        "control $set": { $set: { touched: 1 } },
        "control $inc": { $inc: { score: 1 } },
        "control $unset": { $unset: { touched: true } },
        $push: { $push: { tags: "z" } },
        "$push beside $set": { $set: { beside: 1 }, $push: { tags: "z" } },
        "no operator": { score: 99 },
        "plain key beside $set": { $set: { beside: 2 }, score: 99 },
        empty: {},
    };
    const failure = (e) => "THROWS " + (e && e.name) + ": " + (e && e.message);
    const count = async (col) => {
        let n = 0;
        for await (const found of await col.find({})) n += found ? 1 : 0;
        return n;
    };
    const query = async (col, q) => {
        const got = {};
        let cursor;
        try {
            cursor = await col.find(q);
        } catch (e) {
            got.find = failure(e);
        }
        if (cursor) {
            try {
                const labels = [];
                for await (const found of cursor)
                    labels.push(found.document.label);
                got.find = labels.sort().join(",") || "(none)";
            } catch (e) {
                got.find = "while iterating: " + failure(e);
            }
        }
        try {
            const one = await col.findOne(q);
            got.findOne = one.document === null ? "(none)" : one.document.label;
        } catch (e) {
            got.findOne = failure(e);
        }
        return got;
    };
    const run = async (col) => {
        const out = { before: await count(col) };
        if (out.before !== 0)
            return { refused: "the collection is not empty", ...out };
        try {
            out["on an empty collection"] = {
                $nin: await query(col, QUERIES["$nin"]),
                $foo: await query(col, QUERIES["unknown top-level $key"]),
            };
            out.inserted = (await col.insertMany(DOCS)).insertedCount;
            out.queries = {};
            for (const name of Object.keys(QUERIES))
                out.queries[name] = await query(col, QUERIES[name]);
            out.updates = {};
            for (const name of Object.keys(UPDATES)) {
                const got = {};
                try {
                    const r = await col.updateOne(
                        { label: "a" },
                        UPDATES[name],
                    );
                    got.updated = r.updatedCount;
                } catch (e) {
                    got.updated = failure(e);
                }
                const after = (await col.findOne({ label: "a" })).document;
                got.after = {
                    score: after.score,
                    tags: after.tags,
                    touched: after.touched,
                    beside: after.beside,
                };
                out.updates[name] = got;
            }
        } catch (e) {
            out.stopped = failure(e);
        } finally {
            try {
                out.deleted = (await col.deleteMany({})).deletedCount;
                out.left = await count(col);
            } catch (e) {
                out.cleanup = failure(e);
            }
        }
        return out;
    };
    return {
        // ?do=run runs it once, ?do=clean empties the collection, anything else only counts.
        async onRequest(context) {
            const what = context.request.parameters.do;
            let out;
            try {
                const col = dataStore.getCollection("bpsev5_test");
                if (what === "run") out = await run(col);
                else if (what === "clean")
                    out = {
                        deleted: (await col.deleteMany({})).deletedCount,
                        left: await count(col),
                    };
                else out = { count: await count(col) };
            } catch (e) {
                out = { failed: failure(e) };
            }
            context.response.write(JSON.stringify(out));
        },
    };
});
```

## Results

The collection was empty before the run (0 documents). Five documents were inserted, and after the run five were deleted and none was left. For every query `find` and `findOne` agreed: the same documents, or the same error.

**Refused**, each with `DATA_STORE_INVALID_QUERY`:

| Query                         | In the query object                                          | Message                                                                                                                           |
| ----------------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| `$nin`                        | `score: { $nin: [20] }`                                      | The field operator or direct object comparison isn't supported. Use a supported operator or compare individual object properties. |
| `$nin` beside `$gte`          | `score: { $gte: 0, $nin: [20] }`                             | The field operator or direct object comparison isn't supported. Use a supported operator or compare individual object properties. |
| `$not` on a field             | `score: { $not: { $gt: 15 } }`                               | The field operator or direct object comparison isn't supported. Use a supported operator or compare individual object properties. |
| `$nor` on a field             | `score: { $nor: [{ $gt: 15 }] }`                             | The field operator or direct object comparison isn't supported. Use a supported operator or compare individual object properties. |
| `$regex`                      | `name: { $regex: "^a" }`                                     | The field operator or direct object comparison isn't supported. Use a supported operator or compare individual object properties. |
| `$regex` with `$options`      | `name: { $regex: "^A", $options: "i" }`                      | The field operator or direct object comparison isn't supported. Use a supported operator or compare individual object properties. |
| `$size`                       | `tags: { $size: 2 }`                                         | The field operator or direct object comparison isn't supported. Use a supported operator or compare individual object properties. |
| `$all`                        | `tags: { $all: ["x", "y"] }`                                 | The field operator or direct object comparison isn't supported. Use a supported operator or compare individual object properties. |
| `$type`                       | `score: { $type: "number" }`                                 | The field operator or direct object comparison isn't supported. Use a supported operator or compare individual object properties. |
| an object compared whole      | `lines: { sku: "s1" }`                                       | The field operator or direct object comparison isn't supported. Use a supported operator or compare individual object properties. |
| `$not` at the top             | `$not: { score: 20 }`                                        | Use `$and` or `$or` for logical query operations.                                                                                 |
| `$nor` at the top             | `$nor: [{ score: 20 }]`                                      | Use `$and` or `$or` for logical query operations.                                                                                 |
| an unknown `$` key at the top | `$foo: 1`                                                    | Use `$and` or `$or` for logical query operations.                                                                                 |
| `$comment` beside a field     | `score: 20, $comment: "x"`                                   | Use `$and` or `$or` for logical query operations.                                                                                 |
| a `RegExp` value              | `name: /^a/`                                                 | Field operator objects must contain at least one operator.                                                                        |
| an empty operator object      | `score: {}`                                                  | Field operator objects must contain at least one operator.                                                                        |
| `$in` with an empty array     | `score: { $in: [] }`                                         | Logical and membership operators require nonempty arrays.                                                                         |
| `$and` with an empty array    | `$and: []`                                                   | Logical and membership operators require nonempty arrays.                                                                         |
| `$elemMatch` in `$elemMatch`  | `lines: { $elemMatch: { parts: { $elemMatch: { n: 1 } } } }` | Nested `$elemMatch` isn't supported.                                                                                              |
| an array compared whole       | `tags: ["y"]`                                                | Use JSON scalar values for comparisons. Objects and arrays can't be compared directly.                                            |
| an array index in a path      | `"tags.0": "x"`                                              | Use nonempty object property names in field paths. Array indexes and JSONPath syntax aren't supported.                            |

`$nin` and `$foo` were refused with the same messages while the collection was still empty.

**Accepted:**

| Query                                                        | Documents found |
| ------------------------------------------------------------ | --------------- |
| `{}`                                                         | a, b, c, d, e   |
| `{ score: 20 }`                                              | b               |
| `{ score: { $eq: 20 } }`                                     | b               |
| `{ score: { $ne: 20 } }`                                     | a, c            |
| `{ score: { $gt: 10 } }`                                     | b, c            |
| `{ score: { $gte: 10, $lt: 30 } }`                           | a, b            |
| `{ score: { $lte: 10 } }`                                    | a               |
| `{ score: { $in: [10, 30] } }`                               | a, c            |
| `{ score: { $exists: true } }`                               | a, b, c, d      |
| `{ score: { $exists: false } }`                              | e               |
| `{ score: null }`                                            | d               |
| `{ lines: { $elemMatch: { sku: "s2", qty: { $gte: 3 } } } }` | b               |
| `{ $and: [{ score: { $gt: 5 } }, { name: "beta" }] }`        | b               |
| `{ $or: [{ score: 10 }, { name: "beta" }] }`                 | a, b            |
| `{ score: { $ne: null } }`                                   | none            |
| `{ nosuchfield: 1 }`                                         | none            |
| `{ score: undefined }`                                       | d               |

**Updates** (`updateOne` on the document `a`):

| Update                                                                                | Result                                                                                                             |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `{ $set: { touched: 1 } }`, `{ $inc: { score: 1 } }`, `{ $unset: { touched: true } }` | 1 document updated, as asked                                                                                       |
| `{ $push: { tags: "z" } }`                                                            | `DATA_STORE_INVALID_UPDATE`: Only `$set`, `$unset`, and `$inc` are supported for updates.                          |
| `{ $set: { beside: 1 }, $push: { tags: "z" } }`                                       | the same error; the `$set` beside it was not applied                                                               |
| `{ score: 99 }` (no operator)                                                         | the same error                                                                                                     |
| `{ $set: { beside: 2 }, score: 99 }`                                                  | the same error; the `$set` beside it was not applied                                                               |
| `{}`                                                                                  | `DATA_STORE_INVALID_UPDATE`: The update and each operator operand must be JSON objects with at least one property. |

## Explanation

`$nin` and `$foo` were refused on an empty collection too. So NetSuite seems to check the query before it looks at the documents, and an operator outside Oracle's list would fail on every run; for the other operators that is inferred. The errors are thrown by the call (or its Promise), not when the script is loaded.

Two accepted queries are easy to get wrong. `{ $ne: null }` matches nothing, as the type definitions say. `{ score: undefined }` matched only the document whose `score` is `null`, not the one without a `score`.

Not tested: other operators, any operator in `deleteOne`, `deleteMany` and `updateMany`, a query built at run time, and other script types.

## Decision

A rule that reports a query or update literal with one of these operators (#204) would report calls that threw each time they ran here. That is a failure at run time, not a file that cannot run, so it does not meet the criterion of [ADR 0016](../../adr/0016-minimal-reports-only-verified-unrunnable-files.md) for `minimal`. Whether the rule is added is the maintainer's decision.

## Cleanup

The Suitelet, its deployment and its file were deleted, and a SuiteQL query found none of them. The collection was emptied; Oracle documents no way to delete a collection itself.
