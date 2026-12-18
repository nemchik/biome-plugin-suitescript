<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's entry in scripts/rule-sources.ts (description, sources,
  opt-in reason) or the fixture and cases in test/cases.ts, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noBlockedHttpsHeader`

No header NetSuite discards from an `https.*` request (`Host`, `Content-Length`, ...; verified for `https.requestSuitelet`, `https.get` and `https.request`, `post`, `put`, `delete` and the other methods unverified; `JSESSIONID`, which Oracle lists, passed through).

- **Severity:** error
- **Presets:** recommended, all

## Example

Flagged when this rule alone is enabled:

```js
https.get({ url: 'https://example.com', headers: { Host: 'x', 'X-Ok': '1' } });
```

Reported as error: NetSuite discards the Host header set in an N/https request. (`r-server.js`, line 24).

## Rule source

- Tier 3: [Oracle help: N/https](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4418229131.html)
- Verified: [https-blocked-headers](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/https-blocked-headers.md)
- Verified: [https-get-headers-harmless](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/https-get-headers-harmless.md)
- Verified: [https-request-headers-harmless](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/https-request-headers-harmless.md)
- Verified: [https-get-headers-host-length](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/https-get-headers-host-length.md)
- Verified: [https-request-headers-host-length](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/https-request-headers-host-length.md)
- Verified: [https-get-headers-chunked](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/https-get-headers-chunked.md)
- Verified: [https-request-headers-chunked](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/https-request-headers-chunked.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noBlockedHttpsHeader"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
