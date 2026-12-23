// `params` of url.format is not reported: NetSuite accepts the call without it, although
// the type definitions and Oracle's page require it (C-056). `domain` is.
define(["N/url"], (url) => {
  const plain = url.format({ domain: "https://example.com" });
  const query = url.format({ params: { a: 1 } }); // reported
  const both = url.format({ domain: "https://example.com", params: { a: 1 } });
  const none = url.format({}); // reported once, for `domain`
  return { both, none, plain, query };
});
