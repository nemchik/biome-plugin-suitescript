# Which role a Suitelet with `runasrole` sees in `getCurrentUser` and `getPermission`

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-25
- **Method:** hand check by an agent with the maintainer's authorization in that session ([ADR 0015](../../adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md)), not a runner probe: `project:deploy` of a disposable SDF project with SuiteCloud CLI 4.1.1, status Testing, each Suitelet opened with a same-origin GET from the logged-in browser session
- **Contradictions settled:** none
- **Issue:** none

## Test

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

## Results

The values each deployment returned, as the agent recorded them (the raw responses were not kept):

| Value                                | With `runasrole`         | Without (control)        |
| ------------------------------------ | ------------------------ | ------------------------ |
| `role`                               | the caller's role        | the caller's role        |
| `roleId`                             | `administrator` (caller) | `administrator` (caller) |
| `getPermission`, `LIST_CUSTJOB`      | 1 (VIEW)                 | 4 (FULL)                 |
| `getPermission`, `ADMI_CUSTOMSCRIPT` | 0 (NONE)                 | 4 (FULL)                 |

`runtime.Permission` was `NONE` 0, `VIEW` 1, `CREATE` 2, `EDIT` 3 and `FULL` 4.

## Explanation

The two deployments ran with different permissions, so `runasrole` took effect. `getPermission` gave the levels of the role the deployment runs as. `role` and `roleId` named the caller's role in both, so they do not show which role the script runs as.

The OWASP skill's "Programmatic Role Elevation Guard" ([`references/04-access-control.md`, Example 5](../../../.agents/skills/netsuite-owasp-secure-coding/references/04-access-control.md#L373)) stops when `currentUser.role` is Administrator, and logs "Check deployment runasrole". It reads the caller and not the deployment. So, by inference, it refuses an administrator who opens a correct deployment, as in this test, and lets an ordinary caller through when `runasrole` is Administrator, the case it is meant to stop. The guard itself was not run. A check with `getPermission`, on a permission the execution role should not hold, does see the execution role.

A check that is meant to be about the caller, such as a list of roles allowed to use the page, reads the right value.

Not tested: a caller who is not an administrator, Administrator as the execution role, and any script type but a Suitelet.

## Decision

No rule changes: none reads `role`, `roleId` or `runasrole`. This page is recorded as evidence.

## Cleanup

The two deployments, the script record and its file were deleted, with the folder both hand checks of that day used ([module-scope-parameter-and-cache](module-scope-parameter-and-cache.md)). SuiteQL queries afterwards found none left. The role was not changed.
