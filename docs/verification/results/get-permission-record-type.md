# `getPermission` with a record type's name in place of a permission key

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-25
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/get-permission-record-type.js](../../../verification/probes/get-permission-record-type.js)
- **Contradictions settled:** C-059
- **Issue:** none

## Test

```js
/**
 * What does `runtime.getCurrentUser().getPermission` return for a record type's
 * name, such as `customer`, in place of a permission key? The OWASP skill's
 * access control sample (references/04-access-control.md, Example 8) passes a
 * record type from the request. A custom record's script id gave NONE without
 * an error, even to a role that held it at FULL (package guide, The scratch
 * area); a standard record type was never passed.
 *
 * It runs under an execution role that holds Customers (LIST_CUSTJOB) at VIEW.
 * The controls: that key, which must read VIEW, a key the role does not hold,
 * which must read NONE, a made-up name, and a customer search, which shows
 * that the role can read customers whatever the name returns. It reports
 * levels by name and no customer.
 *
 * No rule or contradiction yet, so it is marked as tooling, as suiteql-syntax is.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @tooling
 * @permission LIST_CUSTJOB VIEW
 */
define(["N/record", "N/runtime", "N/search"], (record, runtime, search) => ({
    run() {
        const levels = Object.entries(runtime.Permission);
        const user = runtime.getCurrentUser();
        const level = (name) => {
            try {
                const got = user.getPermission({ name });
                const known = levels.find(([, value]) => value === got);
                return known ? known[0] : `not a level: ${typeof got}`;
            } catch (e) {
                return `THROWS: ${e.name}: ${e.message}`;
            }
        };
        const result = {
            "CUSTOMER, upper case": level("CUSTOMER"),
            "control: a made-up name": level("ssv_no_such_permission"),
            "control: LIST_CUSTJOB, held at VIEW": level("LIST_CUSTJOB"),
            "control: TRAN_SALESORD, not held": level("TRAN_SALESORD"),
            "custjob, the key without its prefix": level("custjob"),
            "customer (record.Type.CUSTOMER)": level(record.Type.CUSTOMER),
            "list_custjob, the key in lower case": level("list_custjob"),
            "salesorder, a type not held": level(record.Type.SALES_ORDER),
        };
        try {
            result["control: the role can search customers"] =
                search
                    .create({
                        columns: ["internalid"],
                        type: search.Type.CUSTOMER,
                    })
                    .run()
                    .getRange({ end: 1, start: 0 }).length === 1;
        } catch (e) {
            result["control: the role can search customers"] =
                `THROWS: ${e.name}: ${e.message}`;
        }
        return result;
    },
}));
```

## Results

```json
{
    "CUSTOMER, upper case": "NONE",
    "control: LIST_CUSTJOB, held at VIEW": "VIEW",
    "control: TRAN_SALESORD, not held": "NONE",
    "control: a made-up name": "NONE",
    "control: the role can search customers": true,
    "custjob, the key without its prefix": "NONE",
    "customer (record.Type.CUSTOMER)": "NONE",
    "list_custjob, the key in lower case": "VIEW",
    "salesorder, a type not held": "NONE"
}
```

Permissions (the level the probe's execution role held of each key it declared, read in the host):

```json
{
    "LIST_CUSTJOB": "VIEW"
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
        "after": 4990,
        "before": 5000
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

The role held Customers (`LIST_CUSTJOB`) at `VIEW` and could search customers, yet `getPermission({ name: "customer" })` returned `NONE`, without an error. So did `CUSTOMER`, `custjob` (the key without its prefix) and a made-up name: a name that is not a permission key looks the same as a permission the role lacks. The key itself read `VIEW`, in upper and in lower case (`list_custjob`).

The OWASP skill's access control sample (Example 8) passes the request's record type as `name`. For `customer` that check always reads "no permission", so it refuses a user who has access. It fails closed: no access is given by mistake, but the check is useless.

`salesorder` also gave `NONE`, but the role does not hold Sales Order, so that case shows nothing by itself. No other record type of a permission the role holds was tested. A custom record's script id gave `NONE` in the `suitescript-verify` package's own check (its guide, "The level check"). This ran in a RESTlet under one execution role.

## Decision

C-059 is added and verified. No rule changes, since none reads `getPermission`'s `name`; this page is recorded as evidence. A check by record type needs a map from each allowed type to its permission key, and should refuse a type that is not in the map.
