# A regular expression and `encodeURIComponent` in place of `URL` and `URLSearchParams`, in a RESTlet

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-25
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/url-host-regex.js](../../../verification/probes/url-host-regex.js)
- **Contradictions settled:** none
- **Issue:** none

## Test

```js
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
                hosts[label] = {
                    asInNode: false,
                    error: `${e?.name}: ${e?.message}`,
                };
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
            "every host as in Node": Object.values(hosts).every(
                (h) => h.asInNode,
            ),
            hosts,
        };
    },
}));
```

## Results

```json
{
    "encodeURIComponent": {
        "asInNode": true,
        "encoded": "a%20b%26c%3Dd%2Be%2F%25"
    },
    "every host as in Node": true,
    "hosts": {
        "IPv6 literal": {
            "asInNode": true,
            "host": null
        },
        "a path": {
            "asInNode": true,
            "host": "api.example.com"
        },
        "allowed URL in the path": {
            "asInNode": true,
            "host": "evil.test"
        },
        "allowed host as a prefix": {
            "asInNode": true,
            "host": "api.example.com.evil.test"
        },
        "at sign in the fragment": {
            "asInNode": true,
            "host": "api.example.com"
        },
        "backslash": {
            "asInNode": true,
            "host": null
        },
        "http scheme": {
            "asInNode": true,
            "host": null
        },
        "leading space": {
            "asInNode": true,
            "host": null
        },
        "newline": {
            "asInNode": true,
            "host": null
        },
        "no path": {
            "asInNode": true,
            "host": "api.example.com"
        },
        "no scheme": {
            "asInNode": true,
            "host": null
        },
        "null, not a string": {
            "asInNode": true,
            "host": null
        },
        "one slash": {
            "asInNode": true,
            "host": null
        },
        "upper case, port, query": {
            "asInNode": true,
            "host": "api.example.com"
        },
        "user info": {
            "asInNode": true,
            "host": null
        },
        "user info, password": {
            "asInNode": true,
            "host": null
        }
    }
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 5000,
        "before": 5000
    }
}
```

## Explanation

In a 2.1 RESTlet the expression gave the same host as in Node for all 16 inputs, and `encodeURIComponent` the same text. "As in Node" means the same `host()` function run in Node, not `new URL`.

- **A host is returned, in lower case,** for a plain `https` URL, with or without a path, port, query or fragment. An at sign in the fragment and an allowed URL in the path do not change it, and `api.example.com.evil.test` comes back whole, so an exact comparison with an allowlist refuses it.
- **`null` is returned** for `http`, no scheme, one slash, user info (with and without a password), a backslash, a leading space, a newline, an IPv6 literal and a value that is not a string.

The function only reads the host. It is stricter than a URL parser on purpose: a valid URL with user info or an IPv6 host is refused. These 16 inputs are samples, not a proof that no URL is read wrongly. The port's value is not checked, and a caller still has to compare the whole host with its list.

[url-host-regex-suitelet](url-host-regex-suitelet.md) gives the same result in a Suitelet. Other script types were not tested.

## Decision

The function is fit to propose as the replacement for `new URL` in the OWASP skill's server samples ([url-constructors](url-constructors.md) shows why they need one), and `encodeURIComponent` for `URLSearchParams`, as the SAFE guide's pitfall 52 advises. No rule changes; this page is recorded as evidence.
