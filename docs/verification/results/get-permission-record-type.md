# `getPermission` with a record type's name in place of a permission key

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-25
- **Method:** deployed RESTlet (the suitescript-verify runner). The parts headed "Hand check" are not a probe: an agent deployed a Suitelet with SuiteCloud CLI 4.1.1, with the maintainer's authorization in that session ([ADR 0015](../../adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md))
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

### Hand check: the corrected sample

A corrected version of the OWASP skill's Example 8, which maps the record type to a permission key and refuses a type that is not in the map. It was deployed as a Suitelet with `runasrole` set to a custom role that holds `LIST_CUSTJOB` at VIEW (status Testing, `allroles` F, `isonline` F), and opened as an ordinary page by an Administrator. Apart from having one deployment and no `audslctrole`, the script record has the same shape as the second one in [suitelet-runasrole-current-user](suitelet-runasrole-current-user.md).

```js
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/record", "N/runtime", "N/log", "N/error"], (
    record,
    runtime,
    log,
    error,
) => {
    // getPermission() takes a permission ID, not a record type
    const RECORD_PERMISSIONS = new Map([
        ["customer", "LIST_CUSTJOB"],
        ["salesorder", "TRAN_SALESORD"],
    ]);

    const onRequest = (context) => {
        const currentUser = runtime.getCurrentUser();
        const action = context.request.parameters.action;
        const recordType = context.request.parameters.recordType;
        const recordId = context.request.parameters.recordId;

        const permissionId = RECORD_PERMISSIONS.get(recordType);
        if (!permissionId) {
            context.response.write(
                JSON.stringify({ error: "Unsupported record type." }),
            );
            return;
        }

        // Check if user has permission for the record type
        const permission = currentUser.getPermission({
            name: permissionId,
        });

        // Permission levels: 0=None, 1=View, 2=Create, 3=Edit, 4=Full
        const requiredPermission = {
            view: 1,
            create: 2,
            edit: 3,
            delete: 4,
        };

        const required = requiredPermission[action];

        if (!required) {
            context.response.write(
                JSON.stringify({ error: "Unknown action." }),
            );
            return;
        }

        if (permission < required) {
            log.audit("Permission Denied", {
                user: currentUser.id,
                action: action,
                recordType: recordType,
                userPermission: permission,
                requiredPermission: required,
            });

            context.response.setHeader({
                name: "Content-Type",
                value: "application/json; charset=utf-8",
            });
            context.response.write(
                JSON.stringify({
                    error: `Insufficient permissions. You have level ${permission}, need level ${required}.`,
                }),
            );
            return;
        }

        // Proceed with the authorized action
        try {
            if (action === "view") {
                const rec = record.load({ type: recordType, id: recordId });
                context.response.write(JSON.stringify({ id: rec.id }));
            }
            // ... other actions
        } catch (e) {
            log.error("Operation Failed", e.message);
            context.response.write(
                JSON.stringify({ error: "Operation failed." }),
            );
        }
    };

    return { onRequest };
});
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

### Hand check: the corrected sample

| `action` | `recordType` | `recordId`      | Response                                                                |
| -------- | ------------ | --------------- | ----------------------------------------------------------------------- |
| `view`   | `customer`   | a real customer | an `id`, the one asked for                                              |
| `edit`   | `customer`   | a real customer | `{"error":"Insufficient permissions. You have level 1, need level 3."}` |
| `view`   | `vendor`     | not used        | `{"error":"Unsupported record type."}`                                  |

The refused `edit` also wrote a `Permission Denied` audit entry to the script's log.

## Explanation

The role held Customers (`LIST_CUSTJOB`) at `VIEW` and could search customers, yet `getPermission({ name: "customer" })` returned `NONE`, without an error. So did `CUSTOMER`, `custjob` (the key without its prefix) and a made-up name: a name that is not a permission key looks the same as a permission the role lacks. The key itself read `VIEW`, in upper and in lower case (`list_custjob`).

The OWASP skill's access control sample (Example 8) passes the request's record type as `name`. For `customer` that check always reads "no permission", so it refuses a user who has access. It fails closed: no access is given by mistake, but the check is useless.

`salesorder` also gave `NONE`, but the role does not hold Sales Order, so that case shows nothing by itself. No other record type of a permission the role holds was tested. A custom record's script id gave `NONE` in the `suitescript-verify` package's own check (its guide, "The level check"). This ran in a RESTlet under one execution role.

The hand check shows that the corrected sample works for `customer`: the role's View access lets `view` through and refuses `edit`. The level it read was the execution role's (1), although the caller was an Administrator, as in [suitelet-runasrole-current-user](suitelet-runasrole-current-user.md). So with `runasrole` set, this check is about the role the script runs as, not about the person who opened the page.

Not tested in the hand check: `salesorder` (the map's other type), the actions `create` and `delete`, an unknown action, and a deployment without `runasrole`.

## Decision

C-059 is added and verified. No rule changes, since none reads `getPermission`'s `name`; this page is recorded as evidence. A check by record type needs a map from each allowed type to its permission key, and should refuse a type that is not in the map; the hand check ran such a sample.

## Cleanup

The hand check's deployment, script record and file were deleted, with everything else made for the second check in [suitelet-runasrole-current-user](suitelet-runasrole-current-user.md). SuiteQL queries afterwards found none left. The role was not changed.
