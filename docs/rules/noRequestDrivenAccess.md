<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noRequestDrivenAccess`

No record, search, query or file picked straight from a Suitelet or RESTlet request, and no `file.create` folder or name taken from it.

- **Severity:** error
- **Presets:** none (opt-in)
- **Opt-in:** it cannot see a check made elsewhere (an ownership test, the caller's role, the deployment's audience)

## Example

Flagged when this rule alone is enabled:

```js
record.load({ type: params.type, id: context.request.parameters.id });
```

Reported as error: The type comes straight from the request, so any caller can act on any record or file the deployment's role can reach; validate it and check the caller may use it first. (`noRequestDrivenAccess.js`, line 16).

## Details

Reported when the `type` or `id` comes straight from the request, or is a string built around it, in `record.load`, `submitFields`, `delete`, `search.load`, `file.load`, `file.delete` and others. Searches are saved searches, and `file.create` is checked for its `folder` and `name`.

## Rule source

- Tier 1: [OWASP skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/SKILL.md)
- Tier 1: [OWASP skill: access control](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/references/04-access-control.md)
- Tier 1: [OWASP skill: file handling](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/references/07-file-upload-download.md)
- Tier 1: [OWASP skill: API security](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/references/08-api-restlet-security.md)
- Tier 1: [OWASP skill: quick reference](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/quick-reference.md)
- Verified: [file-create-name-traversal](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/file-create-name-traversal.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noRequestDrivenAccess"]`. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
