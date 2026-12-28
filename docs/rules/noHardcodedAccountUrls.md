<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noHardcodedAccountUrls`

No hard-coded account URL (an account domain, `scriptlet.nl`, `restlet.nl`, `media.nl` or a record page): build it with `N/url`.

- **Severity:** warn
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
const portal = "https://ACCOUNT_ID.app.netsuite.com/app/center/card.nl";
```

Reported as warning: Hard-coded NetSuite account domain; it differs between accounts and sandboxes, so build the URL with N/url (resolveScript, resolveRecord or resolveDomain). (`noHardcodedAccountUrls.js`, line 9).

## Details

For a script's page (`script.nl`) pass `url.resolveRecord()` the record type `script`, or the script's own type such as `suitelet`; for a deployment's page (`scriptrecord.nl`) pass `scriptdeployment`. It refuses `role`, `savedsearch` and `file`, so it cannot build those pages; a file's own URL is its `url` in `N/file` (verified).

A `media.nl` or external `scriptlet.nl` URL can carry an access hash (`h=`), and an external `scriptlet.nl` URL an anti-tampering value (`ns-at=`). Either is the more important problem, so the message names it, also when the URL is built from parts. Read the URL at run time: `file.load({ id }).url` for a file, `url.resolveScript({ scriptId, deploymentId, returnExternalUrl: true })` for a Suitelet. Oracle says a client script can only get the internal URL that way, so read an external one in a server script and pass it on.

Oracle shows the hash in the URL of a file with "Available Without Login" checked, but does not say what it does. That a request without a login needs it is unverified.

Oracle shows `ns-at=` in the external URL of a Suitelet and calls it anti-tampering, no more. What NetSuite does when it is missing or changed is unverified.

## Rule source

- Tier 1: [SAFE guide, pitfall 102](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/SKILL.md)
- Tier 1: [OWASP skill, environment-specific values](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/references/05-security-misconfiguration.md)
- Tier 3: [Oracle help: Including Images in Online Forms](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_162316202006.html)
- Tier 3: [Oracle help: url.resolveScript](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4358672433.html)
- Tier 1: [upgrade skill, `nlapiResolveURL`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/references/breaking-changes.md)
- Verified: [url-resolve-internal-pages](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/url-resolve-internal-pages.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noHardcodedAccountUrls"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
