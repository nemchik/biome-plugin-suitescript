<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noBlockedHttpsHeader`

No header that NetSuite discards from an `https.*` request (`Host`, `Content-Length`, ...).

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
https.get({ url: 'https://example.com', headers: { Host: 'x', 'X-Ok': '1' } });
```

Reported as error: NetSuite discards the Host header set in an N/https request. (`r-server.js`, line 24).

## Details

Verified for `https.requestSuitelet`, `get`, `request`, `post`, `put` and `delete`; the other methods and the `.promise` forms are unverified. `JSESSIONID`, which Oracle lists, passed through and is not reported. Only an `https` that the file traces to `N/https` is checked, not Node's own or a helper function's parameter of that name.

## Rule source

- Tier 3: [Oracle help: N/https](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4418229131.html)
- Verified: [https-blocked-headers](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/https-blocked-headers.md)
- Verified: [https-get-headers-harmless](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/https-get-headers-harmless.md)
- Verified: [https-request-headers-harmless](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/https-request-headers-harmless.md)
- Verified: [https-get-headers-host-length](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/https-get-headers-host-length.md)
- Verified: [https-request-headers-host-length](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/https-request-headers-host-length.md)
- Verified: [https-get-headers-chunked](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/https-get-headers-chunked.md)
- Verified: [https-request-headers-chunked](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/https-request-headers-chunked.md)
- Verified: [https-post-put-delete-headers](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/https-post-put-delete-headers.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noBlockedHttpsHeader"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
