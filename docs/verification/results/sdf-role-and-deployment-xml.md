# What SDF validation accepts in role, record type and script deployment XML

- **NetSuite version:** 2026.2, as this repository's other pages record it for the same sandbox; not read in this run, since the CLI does not print it
- **Account type:** sandbox
- **Date:** 2026-12-25
- **Method:** hand check, not a runner probe: SuiteCloud CLI 4.1.1 `project:validate` of one disposable project per case. Nothing was deployed.
- **Script type:** Suitelet and RESTlet (script objects only; no script ran)
- **Contradictions settled:** C-060
- **Issue:** none

## Test

Each case is its own account customization project, made from a control that passes with one thing changed. The script ids were invented for the check. `project:validate` always validates on the server: with `--server`, CLI 4.1.1 prints `The "--server" option has no effect. Project validation is always performed on the server.` The control below gave the same result with and without it, so there is no local-only run to compare.

`deploy.xml` lists `~/Objects/*`, and `~/FileCabinet/SuiteScripts/bpsb_check/*` in the script cases. `manifest.xml` requires `CUSTOMRECORDS` in the record cases and `SERVERSIDESCRIPTING` in the script cases:

```xml
<manifest projecttype="ACCOUNTCUSTOMIZATION">
  <projectname>bpsb-check</projectname>
  <frameworkversion>1.0</frameworkversion>
  <dependencies>
    <features>
      <feature required="true">SERVERSIDESCRIPTING</feature>
    </features>
  </dependencies>
</manifest>
```

### Role and record type (B1 to B5, B10)

The control, B3. `customrole_bpsb_a.xml`:

```xml
<role scriptid="customrole_bpsb_a">
  <centertype>ACCOUNTCENTER</centertype>
  <issalesrole>F</issalesrole>
  <issupportrole>F</issupportrole>
  <name>bpsb check a</name>
  <restricttimeandexpenses>F</restricttimeandexpenses>
  <permissions>
    <permission>
      <permkey>[customrecord_bpsb_x]</permkey>
      <permlevel>FULL</permlevel>
    </permission>
  </permissions>
</role>
```

`customrecord_bpsb_x.xml`:

```xml
<customrecordtype scriptid="customrecord_bpsb_x">
  <accesstype>USEPERMISSIONLIST</accesstype>
  <includename>T</includename>
  <isinactive>F</isinactive>
  <recordname>bpsb check</recordname>
  <permissions>
    <permission>
      <permittedlevel>FULL</permittedlevel>
      <permittedrole>[customrole_bpsb_a]</permittedrole>
    </permission>
  </permissions>
</customrecordtype>
```

The changes from B3:

- **B1**: `<permkey>customrecord_bpsb_x</permkey>`, without brackets. **B1b**: the same, and the record type has no `<permissions>`.
- **B2**: the record type has no `<permissions>`. **B2b**: the record type keeps it, and the role holds only `LIST_CUSTJOB` at `VIEW`.
- **B4a**: `<accesstype>NONENEEDED</accesstype>`, and the record type has no `<permissions>`. **B4b**: `NONENEEDED` with `<permissions>`. **B4c** and **B4d**: the same pair with `CUSTRECORDENTRYPERM`.

B5 and B10 have only the role. The B5 control holds `LIST_CUSTJOB` at `VIEW`; **B5** is the same file with another root element:

```xml
<customrole scriptid="customrole_bpsb_a">
  <centertype>ACCOUNTCENTER</centertype>
  <issalesrole>F</issalesrole>
  <issupportrole>F</issupportrole>
  <name>bpsb check a</name>
  <restricttimeandexpenses>F</restricttimeandexpenses>
  <permissions>
    <permission>
      <permkey>LIST_CUSTJOB</permkey>
      <permlevel>VIEW</permlevel>
    </permission>
  </permissions>
</customrole>
```

**B10** gives the role one permission, `REPO_ANALYTICS`, at each level, and at `BOGUS` to show that the level is checked. Its control is `TRAN_FIND` at `VIEW`.

### Suitelet deployment (B6 to B8)

The project holds two roles, `customrole_bpsb_a` and `customrole_bpsb_b`, each the B5 control. The script object of the control:

```xml
<suitelet scriptid="customscript_bpsb_x">
  <isinactive>F</isinactive>
  <name>bpsb check</name>
  <notifyowner>F</notifyowner>
  <scriptfile>[/SuiteScripts/bpsb_check/suitelet.js]</scriptfile>
  <scriptdeployments>
    <scriptdeployment scriptid="customdeploy_bpsb_x">
      <allroles>F</allroles>
      <audslctrole>[customrole_bpsb_a]|[customrole_bpsb_b]</audslctrole>
      <runasrole>[customrole_bpsb_a]</runasrole>
      <isdeployed>F</isdeployed>
      <isonline>F</isonline>
      <loglevel>DEBUG</loglevel>
      <status>TESTING</status>
      <title>bpsb check</title>
    </scriptdeployment>
  </scriptdeployments>
</suitelet>
```

`suitelet.js`:

```js
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => ({
    onRequest: ({ response }) => response.write("check"),
}));
```

The changed elements of each case, in place of the control's `allroles`, `audslctrole` and `runasrole`:

B6a, the shape of the OWASP skill's sample:

```xml
      <allroles>F</allroles>
      <roles>
        <role>customrole_bpsb_a</role>
        <role>customrole_bpsb_b</role>
      </roles>
      <runasrole>[customrole_bpsb_a]</runasrole>
```

B6b:

```xml
      <allroles>F</allroles>
      <roles>
        <role>[customrole_bpsb_a]</role>
        <role>[customrole_bpsb_b]</role>
      </roles>
      <runasrole>[customrole_bpsb_a]</runasrole>
```

B6c, no audience at all:

```xml
      <allroles>F</allroles>
      <runasrole>[customrole_bpsb_a]</runasrole>
```

B6d, an invented element, for comparison:

```xml
      <allroles>F</allroles>
      <audslctrole>[customrole_bpsb_a]|[customrole_bpsb_b]</audslctrole>
      <bpsbbogus>T</bpsbbogus>
      <runasrole>[customrole_bpsb_a]</runasrole>
```

B7:

```xml
      <allroles>F</allroles>
      <audslctrole>[customrole_bpsb_a]|[customrole_bpsb_b]</audslctrole>
      <runasrole>customrole_bpsb_a</runasrole>
```

B8a:

```xml
      <allroles>F</allroles>
      <audslctrole>[customrole_bpsb_a]</audslctrole>
      <audslctrole>[customrole_bpsb_b]</audslctrole>
      <runasrole>[customrole_bpsb_a]</runasrole>
```

B8b, the shape of the SAFE guide's sample:

```xml
      <allroles>F</allroles>
      <audslctrole>customrole_bpsb_a</audslctrole>
      <audslctrole>customrole_bpsb_b</audslctrole>
      <runasrole>[customrole_bpsb_a]</runasrole>
```

B8c:

```xml
      <allroles>F</allroles>
      <audslctrole>customrole_bpsb_a</audslctrole>
      <runasrole>[customrole_bpsb_a]</runasrole>
```

**B8d** and **B8e** are B8a with `[customrole_bpsb_missing]`, a role that is not in the project, as the second or the first element, to see which one is read.

### RESTlet deployment (B9)

The same project with a RESTlet. The control has no audience element:

```xml
<restlet scriptid="customscript_bpsb_x">
  <isinactive>F</isinactive>
  <name>bpsb check</name>
  <notifyowner>F</notifyowner>
  <scriptfile>[/SuiteScripts/bpsb_check/restlet.js]</scriptfile>
  <scriptdeployments>
    <scriptdeployment scriptid="customdeploy_bpsb_x">
      <isdeployed>F</isdeployed>
      <loglevel>DEBUG</loglevel>
      <status>TESTING</status>
      <title>bpsb check</title>
    </scriptdeployment>
  </scriptdeployments>
</restlet>
```

`restlet.js`:

```js
/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define([], () => ({ get: () => "check" }));
```

Each case adds, as the first lines of the deployment:

- **B9a**: `<allroles>F</allroles>`
- **B9b**: `<allroles>T</allroles>`
- **B9c**: `<runasrole>[customrole_bpsb_a]</runasrole>`
- **B9d**: `<allroles>F</allroles>` and `<audslctrole>[customrole_bpsb_a]</audslctrole>`

## Results

An SDF check mark is transcribed as `[ok]` and a cross as `[x]`. The account, account id, role and time lines are left out. One passing run (B3) in full:

```text
VALIDATE SUMMARY
Status: SUCCESS
Steps: 19/19 successful
Validation Results: 0 error(s), 0 warning(s)
SDF Errors: none
Project Name: bpsb-check
------------------------------------------------------------
[ok] Step 1: PROJECT_VALIDATION
[ok] Step 2: MANIFEST_VALIDATION
[ok] Step 3: DEPLOY_FILE_VALIDATION
[ok] Step 4: CONFIGURATION_VALIDATION
[ok] Step 5: CUSTOM_OBJECT_VALIDATION
[ok] Step 6: CUSTOM_OBJECT_VALIDATION --- customrecord_bpsb_x (customrecordtype)
[ok] Step 7: CUSTOM_OBJECT_VALIDATION --- customrole_bpsb_a (role)
[ok] Step 8: FILE_VALIDATION
[ok] Step 9: FOLDER_VALIDATION
[ok] Step 10: TRANSLATION_IMPORT_VALIDATION
[ok] Step 11: TRANSLATION_REFERENCE_VALIDATION
[ok] Step 12: PREFERENCE_VALIDATION
[ok] Step 13: FLAG_VALIDATION
[ok] Step 14: ACP_SPECIFIC_VALIDATION
[ok] Step 15: PROJECT_ACCOUNT_VALIDATION
[ok] Step 16: ACCOUNT_SETTINGS_VALIDATION
[ok] Step 17: CUSTOM_OBJECT_ACCOUNT_VALIDATION
[ok] Step 18: CUSTOM_OBJECT_ACCOUNT_VALIDATION --- customrecord_bpsb_x (customrecordtype)
[ok] Step 19: CUSTOM_OBJECT_ACCOUNT_VALIDATION --- customrole_bpsb_a (role)
exit 0
```

The other runs, without the passing steps, the step count, the headings and the project name:

```text
=== B1 (plain permkey)
Status: FAILED
Validation Results: 1 error(s), 0 warning(s)
[x] Step 1: PROJECT_VALIDATION
[x] Step 5: CUSTOM_OBJECT_VALIDATION
[x] Step 7: CUSTOM_OBJECT_VALIDATION --- customrole_bpsb_a (role)
Issues by file:
1. ~/Objects/customrole_bpsb_a.xml (1 error(s), 0 warning(s))
  - ERROR: The permkey field for the (permission) subrecord must not be customrecord_bpsb_x.
exit 1

=== B1b (plain permkey no backref)
Status: FAILED
Validation Results: 2 error(s), 0 warning(s)
[x] Step 1: PROJECT_VALIDATION
[x] Step 5: CUSTOM_OBJECT_VALIDATION
[x] Step 7: CUSTOM_OBJECT_VALIDATION --- customrole_bpsb_a (role)
Issues by file:
1. ~/Objects/customrole_bpsb_a.xml (2 error(s), 0 warning(s))
  - ERROR: The customrole_bpsb_a role contains a reference on the customrecord_bpsb_x customrecordtype in the permkey field but the customrecordtype does not reference the role. You must either reference the role from the customrecord_bpsb_x customrecordtype object or remove the permission from the customrole_bpsb_a role.
  - ERROR: The permkey field for the (permission) subrecord must not be customrecord_bpsb_x.
exit 1

=== B2 (no backref)
Status: FAILED
Validation Results: 1 error(s), 0 warning(s)
[x] Step 1: PROJECT_VALIDATION
[x] Step 5: CUSTOM_OBJECT_VALIDATION
[x] Step 7: CUSTOM_OBJECT_VALIDATION --- customrole_bpsb_a (role)
Issues by file:
1. ~/Objects/customrole_bpsb_a.xml (1 error(s), 0 warning(s))
  - ERROR: The customrole_bpsb_a role contains a reference on the customrecord_bpsb_x customrecordtype in the permkey field but the customrecordtype does not reference the role. You must either reference the role from the customrecord_bpsb_x customrecordtype object or remove the permission from the customrole_bpsb_a role.
exit 1

=== B2b (backref only)
Status: FAILED
Validation Results: 1 error(s), 0 warning(s)
[x] Step 1: PROJECT_VALIDATION
[x] Step 5: CUSTOM_OBJECT_VALIDATION
[x] Step 7: CUSTOM_OBJECT_VALIDATION --- customrole_bpsb_a (role)
Issues by file:
1. ~/Objects/customrole_bpsb_a.xml (1 error(s), 0 warning(s))
  - ERROR: The customrecord_bpsb_x customrecordtype contains a reference on the customrole_bpsb_a role in the permittedrole field but the role does not reference the customrecordtype. You must either reference the customrecordtype from the customrole_bpsb_a role object or remove the permission from the customrecord_bpsb_x customrecordtype.
exit 1

=== B4a (noneneeded no backref)
Status: FAILED
Validation Results: 1 error(s), 0 warning(s)
[x] Step 1: PROJECT_VALIDATION
[x] Step 5: CUSTOM_OBJECT_VALIDATION
[x] Step 7: CUSTOM_OBJECT_VALIDATION --- customrole_bpsb_a (role)
Issues by file:
1. ~/Objects/customrole_bpsb_a.xml (1 error(s), 0 warning(s))
  - ERROR: The customrole_bpsb_a role contains a reference on the customrecord_bpsb_x customrecordtype in the permkey field but the customrecordtype does not reference the role. You must either reference the role from the customrecord_bpsb_x customrecordtype object or remove the permission from the customrole_bpsb_a role.
exit 1

=== B4b (noneneeded backref)
Status: SUCCESS
Validation Results: 0 error(s), 0 warning(s)
exit 0

=== B4c (entryperm no backref)
Status: FAILED
Validation Results: 1 error(s), 0 warning(s)
[x] Step 1: PROJECT_VALIDATION
[x] Step 5: CUSTOM_OBJECT_VALIDATION
[x] Step 7: CUSTOM_OBJECT_VALIDATION --- customrole_bpsb_a (role)
Issues by file:
1. ~/Objects/customrole_bpsb_a.xml (1 error(s), 0 warning(s))
  - ERROR: The customrole_bpsb_a role contains a reference on the customrecord_bpsb_x customrecordtype in the permkey field but the customrecordtype does not reference the role. You must either reference the role from the customrecord_bpsb_x customrecordtype object or remove the permission from the customrole_bpsb_a role.
exit 1

=== B4d (entryperm backref)
Status: SUCCESS
Validation Results: 0 error(s), 0 warning(s)
exit 0

=== B5 (control role root)
Status: SUCCESS
Validation Results: 0 error(s), 0 warning(s)
exit 0

=== B5 (customrole root)
Status: SUCCESS
Validation Results: 0 error(s), 1 warning(s)
Issues by file:
1. ~/Objects/customrole_bpsb_a.xml (0 error(s), 1 warning(s))
  - WARNING: The customrole object is invalid or not supported and will be ignored.
exit 0

=== B6 (control)
Status: SUCCESS
Validation Results: 0 error(s), 0 warning(s)
exit 0

=== B6a (roles unbracketed)
Status: FAILED
Validation Results: 1 error(s), 0 warning(s)
[x] Step 1: PROJECT_VALIDATION
[x] Step 5: CUSTOM_OBJECT_VALIDATION
[x] Step 8: CUSTOM_OBJECT_VALIDATION --- customscript_bpsb_x (suitelet)
Issues by file:
1. ~/Objects/customscript_bpsb_x.xml (1 error(s), 0 warning(s))
  - ERROR: The element roles is invalid.
exit 1

=== B6b (roles bracketed)
Status: FAILED
Validation Results: 1 error(s), 0 warning(s)
[x] Step 1: PROJECT_VALIDATION
[x] Step 5: CUSTOM_OBJECT_VALIDATION
[x] Step 8: CUSTOM_OBJECT_VALIDATION --- customscript_bpsb_x (suitelet)
Issues by file:
1. ~/Objects/customscript_bpsb_x.xml (1 error(s), 0 warning(s))
  - ERROR: The element roles is invalid.
exit 1

=== B6c (no audience)
Status: SUCCESS
Validation Results: 0 error(s), 0 warning(s)
exit 0

=== B6d (bogus element)
Status: SUCCESS
Validation Results: 0 error(s), 1 warning(s)
Issues by file:
1. ~/Objects/customscript_bpsb_x.xml (0 error(s), 1 warning(s))
  - WARNING: The bpsbbogus field is not supported for the customdeploy_bpsb_x (scriptdeployment) subrecord and will be ignored.
exit 0

=== B7 (runasrole plain)
Status: FAILED
Validation Results: 1 error(s), 0 warning(s)
[x] Step 1: PROJECT_VALIDATION
[x] Step 5: CUSTOM_OBJECT_VALIDATION
[x] Step 8: CUSTOM_OBJECT_VALIDATION --- customscript_bpsb_x (suitelet)
Issues by file:
1. ~/Objects/customscript_bpsb_x.xml (1 error(s), 0 warning(s))
  - ERROR: The runasrole field for the customdeploy_bpsb_x (scriptdeployment) subrecord must not be customrole_bpsb_a.
exit 1

=== B8a (two audslctrole)
Status: FAILED
Validation Results: 1 error(s), 0 warning(s)
[x] Step 1: PROJECT_VALIDATION
[x] Step 5: CUSTOM_OBJECT_VALIDATION
[x] Step 8: CUSTOM_OBJECT_VALIDATION --- customscript_bpsb_x (suitelet)
Issues by file:
1. ~/Objects/customscript_bpsb_x.xml (1 error(s), 0 warning(s))
  - ERROR: The audslctrole field for the customdeploy_bpsb_x (scriptdeployment) subrecord is a duplicate.
exit 1

=== B8b (two audslctrole plain)
Status: FAILED
Validation Results: 2 error(s), 0 warning(s)
[x] Step 1: PROJECT_VALIDATION
[x] Step 5: CUSTOM_OBJECT_VALIDATION
[x] Step 8: CUSTOM_OBJECT_VALIDATION --- customscript_bpsb_x (suitelet)
Issues by file:
1. ~/Objects/customscript_bpsb_x.xml (2 error(s), 0 warning(s))
  - ERROR: The audslctrole field for the customdeploy_bpsb_x (scriptdeployment) subrecord is a duplicate.
  - ERROR: The audslctrole field for the customdeploy_bpsb_x (scriptdeployment) subrecord must not be customrole_bpsb_b.
exit 1

=== B8c (one audslctrole plain)
Status: FAILED
Validation Results: 1 error(s), 0 warning(s)
[x] Step 1: PROJECT_VALIDATION
[x] Step 5: CUSTOM_OBJECT_VALIDATION
[x] Step 8: CUSTOM_OBJECT_VALIDATION --- customscript_bpsb_x (suitelet)
Issues by file:
1. ~/Objects/customscript_bpsb_x.xml (1 error(s), 0 warning(s))
  - ERROR: The audslctrole field for the customdeploy_bpsb_x (scriptdeployment) subrecord must not be customrole_bpsb_a.
exit 1

=== B8d (two second bad)
Status: FAILED
Validation Results: 2 error(s), 0 warning(s)
[x] Step 1: PROJECT_VALIDATION
[x] Step 5: CUSTOM_OBJECT_VALIDATION
[x] Step 8: CUSTOM_OBJECT_VALIDATION --- customscript_bpsb_x (suitelet)
Issues by file:
1. ~/Objects/customscript_bpsb_x.xml (2 error(s), 0 warning(s))
  - ERROR: The audslctrole field for the customdeploy_bpsb_x (scriptdeployment) subrecord is a duplicate.
  - ERROR: The object reference [customrole_bpsb_missing] is missing in the project and also not included in the dependencies list.
exit 1

=== B8e (two first bad)
Status: FAILED
Validation Results: 1 error(s), 0 warning(s)
[x] Step 1: PROJECT_VALIDATION
[x] Step 5: CUSTOM_OBJECT_VALIDATION
[x] Step 8: CUSTOM_OBJECT_VALIDATION --- customscript_bpsb_x (suitelet)
Issues by file:
1. ~/Objects/customscript_bpsb_x.xml (1 error(s), 0 warning(s))
  - ERROR: The audslctrole field for the customdeploy_bpsb_x (scriptdeployment) subrecord is a duplicate.
exit 1

=== B9 (control none)
Status: SUCCESS
Validation Results: 0 error(s), 0 warning(s)
exit 0

=== B9a (allroles f)
Status: SUCCESS
Validation Results: 0 error(s), 0 warning(s)
exit 0

=== B9b (allroles t)
Status: SUCCESS
Validation Results: 0 error(s), 1 warning(s)
Issues by file:
1. ~/Objects/customscript_bpsb_x.xml (0 error(s), 1 warning(s))
  - WARNING: Setting the <allroles> field to 'T' only selects all internal roles. Use the <audslctrole> field to include external roles in the audience.
exit 0

=== B9c (runasrole)
Status: SUCCESS
Validation Results: 0 error(s), 1 warning(s)
Issues by file:
1. ~/Objects/customscript_bpsb_x.xml (0 error(s), 1 warning(s))
  - WARNING: The runasrole field is not supported for the customdeploy_bpsb_x (scriptdeployment) subrecord and will be ignored.
exit 0

=== B9d (allroles f aud)
Status: SUCCESS
Validation Results: 0 error(s), 0 warning(s)
exit 0

=== B10 (control tran find)
Status: SUCCESS
Validation Results: 0 error(s), 0 warning(s)
exit 0

=== B10 (analytics view)
Status: FAILED
Validation Results: 1 error(s), 0 warning(s)
[x] Step 1: PROJECT_VALIDATION
[x] Step 5: CUSTOM_OBJECT_VALIDATION
[x] Step 6: CUSTOM_OBJECT_VALIDATION --- customrole_bpsb_a (role)
Issues by file:
1. ~/Objects/customrole_bpsb_a.xml (1 error(s), 0 warning(s))
  - ERROR: Invalid permlevel reference key VIEW for permkey REPO_ANALYTICS.
exit 1

=== B10 (analytics create)
Status: FAILED
Validation Results: 1 error(s), 0 warning(s)
[x] Step 1: PROJECT_VALIDATION
[x] Step 5: CUSTOM_OBJECT_VALIDATION
[x] Step 6: CUSTOM_OBJECT_VALIDATION --- customrole_bpsb_a (role)
Issues by file:
1. ~/Objects/customrole_bpsb_a.xml (1 error(s), 0 warning(s))
  - ERROR: Invalid permlevel reference key CREATE for permkey REPO_ANALYTICS.
exit 1

=== B10 (analytics edit)
Status: SUCCESS
Validation Results: 0 error(s), 0 warning(s)
exit 0

=== B10 (analytics full)
Status: FAILED
Validation Results: 1 error(s), 0 warning(s)
[x] Step 1: PROJECT_VALIDATION
[x] Step 5: CUSTOM_OBJECT_VALIDATION
[x] Step 6: CUSTOM_OBJECT_VALIDATION --- customrole_bpsb_a (role)
Issues by file:
1. ~/Objects/customrole_bpsb_a.xml (1 error(s), 0 warning(s))
  - ERROR: Invalid permlevel reference key FULL for permkey REPO_ANALYTICS.
exit 1

=== B10 (analytics bogus)
Status: FAILED
Validation Results: 0 error(s), 0 warning(s)
[x] Step 1: PROJECT_VALIDATION
[x] Step 5: CUSTOM_OBJECT_VALIDATION
[x] Step 6: CUSTOM_OBJECT_VALIDATION --- customrole_bpsb_a (role)
ERROR: java.lang.IllegalArgumentException: No enum constant com.netledger.core.platform.metadata.PermissionLevel.BOGUS
exit 1
```

The first run of B6b failed before it reached NetSuite: the CLI could not read its credentials file, most likely because two runs overlapped. The result above is from the rerun.

A first run of B3 had object files not named after their script ids. It failed with `The script ID must match the file name (excluding the file extension).` and also gave a warning that the correct B3 did not:

```text
  - WARNING: Circular dependencies detected. The following custom objects reference each other in a way that creates direct dependencies: customrecord_bpsb_x -> customrole_bpsb_a -> customrecord_bpsb_x
If deployment fails, ensure that each custom object does not reference any custom object that references it.
```

## Explanation

**A custom record permission in a role (B1 to B4).** SDF refuses the plain script id and accepts the bracketed reference. The role and the record type must name each other: either side alone is an error, with a message for each direction. This holds for all three access types, so the back-reference is needed even when the record type does not use a permission list. The `netsuite-sdf-roles-and-permissions` skill and the SAFE guide show the plain form and no back-reference. Both objects were in the project; a role naming a record type that exists only in the account was not tested.

**`<customrole>` as the root element (B5) is not refused.** Validation succeeds with a warning that the object "is invalid or not supported and will be ignored". By that message the role would not be created, and the run still exits 0. The SAFE guide's role sample has this root.

**`<roles>` in a deployment (B6) is an error,** `The element roles is invalid.`, with or without brackets. It is not ignored like B6d's unknown field, which gives only a warning. So the OWASP skill's samples fail validation; they do not leave an empty audience silently. B6c shows that validation says nothing about a deployment with `allroles` F and no audience.

**`runasrole` and `audslctrole` need brackets (B7, B8b, B8c).** The plain id of a custom role is refused with "must not be". Administrator is written without them: a later hand check deployed `<runasrole>ADMINISTRATOR</runasrole>` ([suitelet-runasrole-current-user](suitelet-runasrole-current-user.md)).

**Two `<audslctrole>` elements (B8) are an error,** "is a duplicate". B8d and B8e suggest that only the last element is read, but the project fails either way, so neither role is silently dropped. One element with the references joined by `|` passes. The SAFE guide's sample for external roles fails twice over: two elements, and no brackets.

**RESTlet deployments (B9) accept `allroles`,** F or T, with or without `audslctrole`. The T warning is about external roles, not about RESTlets. `runasrole` is not supported: a warning, the field "will be ignored", and validation passes. `netsuite-suitescript-learning` says a RESTlet with either fails with a validation error, and the SAFE guide says a RESTlet supports neither; neither field failed validation, and `allroles` is supported.

**`REPO_ANALYTICS` (B10) accepts only `EDIT`.** `VIEW`, `CREATE` and `FULL` are refused. The skill gives the four levels with no caveat.

**What this does not show.** Validation does not show what NetSuite stores. B6 and B8 are refused, so they leave no such question. For the accepted cases (B4b, B4d, B9a, B9b, B9d) and the ignored ones (B5, B9c), the stored result was not read back: "will be ignored" is SDF's own message.

## Decision

- No rule changes, since this repository has no rule that reads SDF XML; this page is recorded as evidence.
- C-060, on how a deployment names its audience, is added and verified. The other findings are places where Oracle's skills agree with each other and SDF does not, so they have no entry.
- Lesson 29 in [automation.md](../automation.md#lessons-specific-to-this-repository) now names the level `REPO_ANALYTICS` takes.
- The findings go to the corrections proposed for Oracle's skills.
- `suitescript-verify`'s `guide/probes.md` says `runasrole` and `allroles` "are not accepted" for a RESTlet deployment. That is wrong for `allroles`, and its templates, which send `allroles` F with an audience, are right. [suitescript-verify#152](https://github.com/nemchik/suitescript-verify/pull/152) corrects the guide; it is merged.

## Cleanup

None needed. Only `project:validate` ran; nothing was deployed, so the check created nothing in the account.
