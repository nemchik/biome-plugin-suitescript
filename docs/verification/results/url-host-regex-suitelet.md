# A regular expression and `encodeURIComponent` in place of `URL` and `URLSearchParams`, in a Suitelet

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-25
- **Method:** deployed Suitelet (the suitescript-verify Suitelet host, called by the runner)
- **Script type:** Suitelet
- **Probe:** [verification/probes/url-host-regex-suitelet.js](../../../verification/probes/url-host-regex-suitelet.js)
- **Contradictions settled:** none
- **Issue:** none

## Test

```js
/**
 * Do the replacements for `new URL(...)` and `URLSearchParams` give in a
 * Suitelet what they give in Node? They are a strict regular expression that
 * returns the host of an https URL, or null, and `encodeURIComponent`. They
 * are meant for the OWASP skill's server samples, which use the two
 * constructors (see url-constructors), and this is security code: a URL the
 * expression reads wrongly could pass an allowlist.
 *
 * `asInNode` compares each host with the one Node gave. The cases are labelled,
 * and the at sign is joined in, because a URL with user info looks like an
 * e-mail address to the runner's scrubber.
 * url-host-regex asks the same in a RESTlet.
 *
 * @NApiVersion 2.1
 * @scriptType Suitelet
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
        "after": 4990,
        "before": 5000
    },
    "Suitelet": {
        "after": 1000,
        "before": 1000
    }
}
```

## Explanation

A 2.1 Suitelet gives the same result as a 2.1 RESTlet ([url-host-regex](url-host-regex.md), which explains it and its limits): all 16 hosts and the encoded text are as in Node.

## Decision

As on [url-host-regex](url-host-regex.md): the replacement holds in both script types tested. No rule changes; this page is recorded as evidence.
