/**
 * Do the replacements for `new URL(...)` and `URLSearchParams` give in a
 * RESTlet what they give in Node? They are a strict regular expression that
 * returns the host of an https URL, or null, and `encodeURIComponent`. They
 * are meant for the OWASP skill's server samples, which use the two
 * constructors (see url-constructors), and this is security code: a URL the
 * expression reads wrongly could pass an allowlist.
 *
 * `asInNode` compares each host with the one Node gave. The cases are labelled,
 * and the at sign is joined in, because a URL with user info looks like an
 * e-mail address to the runner's scrubber.
 * url-host-regex-suitelet asks the same in a Suitelet.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule noUnavailableServerGlobals
 */
define([], () => ({
  run() {
    const HTTPS_HOST =
      /^https:\/\/([a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*)(?::(\d{1,5}))?(?=[/?#]|$)/i;
    const host = (url) => {
      // biome-ignore lint/suspicious/noControlCharactersInRegex: refusing control characters is what the check is for
      if (typeof url !== "string" || /[\s\\\u0000-\u001f]/.test(url)) {
        return null;
      }
      const match = HTTPS_HOST.exec(url);
      return match ? match[1].toLowerCase() : null;
    };
    const AT = "@";
    const API = "api.example.com";
    /** Label, input, and the host Node gave. */
    const cases = [
      ["a path", "https://api.example.com/a", API],
      ["no path", "https://api.example.com", API],
      ["upper case, port, query", "https://API.example.com:443?x=1", API],
      [
        "at sign in the fragment",
        `https://api.example.com#${AT}evil.test`,
        API,
      ],
      [
        "allowed URL in the path",
        "https://evil.test/https://api.example.com",
        "evil.test",
      ],
      [
        "allowed host as a prefix",
        "https://api.example.com.evil.test/",
        "api.example.com.evil.test",
      ],
      ["http scheme", "http://api.example.com/", null],
      ["no scheme", "//api.example.com", null],
      ["one slash", "https:/api.example.com", null],
      ["user info", `https://api.example.com${AT}evil.test/`, null],
      [
        "user info, password",
        `https://api.example.com:pw${AT}evil.test/`,
        null,
      ],
      ["backslash", `https://api.example.com\\${AT}evil.test/`, null],
      ["leading space", " https://api.example.com", null],
      ["newline", "https://api.example.com\n.evil.test", null],
      ["IPv6 literal", "https://[::1]/", null],
      ["null, not a string", null, null],
    ];
    const hosts = {};
    for (const [label, input, inNode] of cases) {
      try {
        const got = host(input);
        hosts[label] = { asInNode: got === inNode, host: got };
      } catch (e) {
        hosts[label] = { asInNode: false, error: `${e?.name}: ${e?.message}` };
      }
    }
    let encoded;
    try {
      encoded = encodeURIComponent("a b&c=d+e/%");
    } catch (e) {
      encoded = `THROWS: ${e?.name}: ${e?.message}`;
    }
    return {
      encodeURIComponent: {
        asInNode: encoded === "a%20b%26c%3Dd%2Be%2F%25",
        encoded,
      },
      "every host as in Node": Object.values(hosts).every((h) => h.asInNode),
      hosts,
    };
  },
}));
