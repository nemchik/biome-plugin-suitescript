# In a Suitelet with `runasrole`, `getCurrentUser().role` names the caller and `getPermission` reads the execution role, Administrator included

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-25
- **Method:** two hand checks by an agent, each with the maintainer's authorization in that session ([ADR 0015](../../adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md)), not a runner probe: `project:deploy` of a disposable SDF project with SuiteCloud CLI 4.1.1, status Testing. The first check opened each Suitelet with a same-origin GET from the logged-in browser session, the second as an ordinary page
- **Contradictions settled:** none
- **Issue:** none

The second check ran the corrected role guard. It blocked a deployment that runs as Administrator when the caller was not an Administrator (G1 below), the case the guard is for. The old guard's condition would have let that run through.

## Test

### First check: `role` and `getPermission`

One Suitelet with two deployments, one with `runasrole` and one without (the control), both opened by a user in the Administrator role.

```js
/**
 * Hand check for suitescript-verify, delete me.
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/runtime"], (runtime) => {
    return {
        onRequest(context) {
            let out;
            try {
                const user = runtime.getCurrentUser();
                const level = (name) => String(user.getPermission({ name }));
                out = {
                    role: user.role,
                    roleId: user.roleId,
                    LIST_CUSTJOB: level("LIST_CUSTJOB"),
                    ADMI_CUSTOMSCRIPT: level("ADMI_CUSTOMSCRIPT"),
                    levels: runtime.Permission,
                };
            } catch (e) {
                out = { error: e.name + ": " + e.message };
            }
            context.response.write(JSON.stringify(out));
        },
    };
});
```

The script record. `customrole_example` stands for a custom role that already existed in the sandbox: it holds Customers (`LIST_CUSTJOB`) at VIEW and not SuiteScript (`ADMI_CUSTOMSCRIPT`).

```xml
<suitelet scriptid="customscript_ssv_d56_role">
  <isinactive>F</isinactive>
  <name>ssv hand check role, delete me</name>
  <notifyowner>F</notifyowner>
  <scriptfile>[/SuiteScripts/ssv_d56/ssv_d56_role.js]</scriptfile>
  <scriptdeployments>
    <scriptdeployment scriptid="customdeploy_ssv_d56_asrole">
      <allroles>F</allroles>
      <isdeployed>T</isdeployed>
      <loglevel>DEBUG</loglevel>
      <runasrole>[customrole_example]</runasrole>
      <status>TESTING</status>
      <title>suitescript-verify hand check, delete me</title>
    </scriptdeployment>
    <scriptdeployment scriptid="customdeploy_ssv_d56_caller">
      <allroles>F</allroles>
      <isdeployed>T</isdeployed>
      <loglevel>DEBUG</loglevel>
      <status>TESTING</status>
      <title>suitescript-verify hand check, delete me</title>
    </scriptdeployment>
  </scriptdeployments>
</suitelet>
```

### Second check: the role guard

The OWASP skill's "Programmatic Role Elevation Guard" ([`references/04-access-control.md`, Example 5](../../../.agents/skills/netsuite-owasp-secure-coding/references/04-access-control.md#L373)) stops when `currentUser.role` is Administrator. This is a corrected version, which asks `getPermission` for a permission the execution role should not hold. For the test it also writes the level, and what the old condition (`currentUser.role === 3`) gives in the same run. The skill's old sample itself was not run.

```js
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/runtime", "N/log"], (runtime, log) => {
    // Use a permission that the execution role should not have
    const FORBIDDEN_PERMISSION = "ADMI_CUSTOMSCRIPT"; // SuiteScript

    const onRequest = (context) => {
        const currentUser = runtime.getCurrentUser();

        // Safety check: refuse to run with more permissions than intended
        // This guards against misconfigured deployments
        // currentUser.role is the caller's role, even when the deployment sets runasrole.
        // getPermission() returns the level of the role the script runs as.
        const level = currentUser.getPermission({ name: FORBIDDEN_PERMISSION });
        if (level !== runtime.Permission.NONE) {
            log.error(
                "Security Configuration Error",
                `This script should not run with ${FORBIDDEN_PERMISSION}. Check deployment runasrole.`,
            );

            context.response.setHeader({
                name: "Content-Type",
                value: "application/json; charset=utf-8",
            });
            context.response.write(
                JSON.stringify({
                    error: "Script configuration error. Contact your administrator.",
                    newGuard: "blocked",
                    oldGuard:
                        currentUser.role === 3 ? "would block" : "would pass",
                    level: String(level),
                }),
            );
            return;
        }

        // Test only: which way each guard went
        context.response.write(
            JSON.stringify({
                newGuard: "passed",
                oldGuard: currentUser.role === 3 ? "would block" : "would pass",
                level: String(level),
            }),
        );
    };

    return { onRequest };
});
```

The script record has three deployments: `asadmin` runs as Administrator, `aslimited` as `customrole_example` (the role of the first check), and `ascaller` has no `runasrole`. `customrole_example_caller` stands for another custom role, which the user already had; it lists neither `ADMI_CUSTOMSCRIPT` nor `LIST_CUSTJOB`.

```xml
<suitelet scriptid="customscript_ssv_g_guard">
  <isinactive>F</isinactive>
  <name>ssv hand check guard, delete me</name>
  <notifyowner>F</notifyowner>
  <scriptfile>[/SuiteScripts/ssv_g/ssv_g_guard.js]</scriptfile>
  <scriptdeployments>
    <scriptdeployment scriptid="customdeploy_ssv_g_asadmin">
      <allroles>F</allroles>
      <audslctrole>[customrole_example_caller]</audslctrole>
      <isdeployed>T</isdeployed>
      <isonline>F</isonline>
      <loglevel>DEBUG</loglevel>
      <runasrole>ADMINISTRATOR</runasrole>
      <status>TESTING</status>
      <title>suitescript-verify hand check, delete me</title>
    </scriptdeployment>
    <scriptdeployment scriptid="customdeploy_ssv_g_aslimited">
      <allroles>F</allroles>
      <audslctrole>[customrole_example_caller]</audslctrole>
      <isdeployed>T</isdeployed>
      <isonline>F</isonline>
      <loglevel>DEBUG</loglevel>
      <runasrole>[customrole_example]</runasrole>
      <status>TESTING</status>
      <title>suitescript-verify hand check, delete me</title>
    </scriptdeployment>
    <scriptdeployment scriptid="customdeploy_ssv_g_ascaller">
      <allroles>F</allroles>
      <audslctrole>[customrole_example_caller]</audslctrole>
      <isdeployed>T</isdeployed>
      <isonline>F</isonline>
      <loglevel>DEBUG</loglevel>
      <status>TESTING</status>
      <title>suitescript-verify hand check, delete me</title>
    </scriptdeployment>
  </scriptdeployments>
</suitelet>
```

The same user opened each deployment in the Administrator role and in `customrole_example_caller` ("limited" below). That user also owns the script. The six outcomes were predicted before the run.

## Results

### First check

The values each deployment returned, as the agent recorded them (the raw responses were not kept):

| Value                                | With `runasrole`         | Without (control)        |
| ------------------------------------ | ------------------------ | ------------------------ |
| `role`                               | the caller's role        | the caller's role        |
| `roleId`                             | `administrator` (caller) | `administrator` (caller) |
| `getPermission`, `LIST_CUSTJOB`      | 1 (VIEW)                 | 4 (FULL)                 |
| `getPermission`, `ADMI_CUSTOMSCRIPT` | 0 (NONE)                 | 4 (FULL)                 |

`runtime.Permission` was `NONE` 0, `VIEW` 1, `CREATE` 2, `EDIT` 3 and `FULL` 4.

### Second check

SDF accepted `<runasrole>ADMINISTRATOR</runasrole>`, without brackets, and created all three deployments.

| Case   | Deployment  | Runs as              | Caller        | New guard   | Level | Old condition |
| ------ | ----------- | -------------------- | ------------- | ----------- | ----- | ------------- |
| **G1** | `asadmin`   | Administrator        | limited       | **blocked** | 4     | would pass    |
| G2     | `asadmin`   | Administrator        | Administrator | blocked     | 4     | would block   |
| G3     | `aslimited` | `customrole_example` | Administrator | passed      | 0     | would block   |
| G4     | `aslimited` | `customrole_example` | limited       | passed      | 0     | would pass    |
| G5     | `ascaller`  | the caller's role    | Administrator | blocked     | 4     | would block   |
| G6     | `ascaller`  | the caller's role    | limited       | passed      | 0     | would pass    |

All six match the predictions. The responses of G1 and G3:

```json
{"error":"Script configuration error. Contact your administrator.","newGuard":"blocked","oldGuard":"would pass","level":"4"}
{"newGuard":"passed","oldGuard":"would block","level":"0"}
```

The blocked runs by the Administrator (G2 and G5) wrote this error to the script's log. The log was read before G1 ran, so G1's entry was not checked.

```text
Security Configuration Error
This script should not run with ADMI_CUSTOMSCRIPT. Check deployment runasrole.
```

## Explanation

In the first check the two deployments ran with different permissions, so `runasrole` took effect. `getPermission` gave the levels of the role the deployment runs as. `role` and `roleId` named the caller's role in both, so they do not show which role the script runs as.

The second check shows the same with Administrator as the execution role. The limited caller had `ADMI_CUSTOMSCRIPT` at 0 without `runasrole` (G6) and at 4 through `asadmin` (G1), so the level came from the deployment.

The skill's old guard logs "Check deployment runasrole", but its condition reads the caller and not the deployment. It is wrong in both directions:

- **It misses the case it is for (G1).** The script ran as Administrator, and the condition was false because the caller was not one.
- **It refuses a correct deployment (G3).** The script ran as a limited role, and the condition was true because the caller was an Administrator.

The corrected guard gave the right answer in both. Without `runasrole` the script runs with the caller's permissions, so it blocks an Administrator there (G5) and lets the limited caller through (G6).

The corrected guard checks one permission, not the role. From its code, not tested: it also blocks a custom role that holds `ADMI_CUSTOMSCRIPT`, and lets through a role that has other permissions it should not have.

A check that is meant to be about the caller, such as a list of roles allowed to use the page, reads the right value.

Not tested: the log entry of G1, a caller who does not own the script (the limited caller could open the Testing deployments, but the same user owns the script, so this does not show what another user could open), a deployment that is released, a forbidden permission other than `ADMI_CUSTOMSCRIPT`, and any script type but a Suitelet.

## Decision

No rule changes: none reads `role`, `roleId` or `runasrole`. This page is recorded as evidence. A guard on the execution role should use `getPermission` with a permission that role should not hold, not `role`.

## Cleanup

**First check.** The two deployments, the script record and its file were deleted, with the folder both hand checks of that day used ([module-scope-parameter-and-cache](module-scope-parameter-and-cache.md)). SuiteQL queries afterwards found none left. The role was not changed.

**Second check.** It was run together with the hand checks in [get-permission-record-type](get-permission-record-type.md) and [module-scope-parameter-and-cache](module-scope-parameter-and-cache.md): four disposable projects, deployed one at a time. Every deployment had status Testing, `allroles` F and `isonline` F. The Administrator deployment was deleted first, then the other five deployments, the four script records (with one parameter), the four files and the folder. SuiteQL queries afterwards found none left. No role was changed.
