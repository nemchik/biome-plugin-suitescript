/**
 * Do `https.post`, `https.put` and `https.delete` discard the headers Oracle
 * lists as blocked, as `https.get`, `https.request` and `https.requestSuitelet`
 * do (https-get-headers-harmless and the pages beside it)?
 * `noBlockedHttpsHeader` reports the seven headers for every method, and these
 * three were untested. One method per run (`--param method=post`). Each run sends
 * four requests with dummy values to a public echo service: Connection, Trailer,
 * Upgrade and Via together, then Host, Content-Length and Transfer-Encoding each
 * on its own, since those can change where a request goes or how it is framed.
 * Every request also carries `X-Ssv-Control`, whose arrival shows that headers
 * get through and that the echo answered this request.
 *
 * For each request: whether it threw, the status code, and what the echo got for
 * each header sent: `ours`, `another value` (with its length only) or `absent`.
 * A proxy between NetSuite and the echo may strip hop-by-hop headers, so an
 * absent header shows the value had no effect, not which layer removed it.
 * The echo rate-limits: leave a minute between runs.
 *
 * `@writes` because the package classes `N/https` as a writing module; the
 * requests leave nothing behind.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @param method ^(post|put|delete)$
 * @rule noBlockedHttpsHeader
 */
define(["N/https"], (https) => ({
  run({ method }) {
    const CONTROL = ["X-Ssv-Control", "ssv-control"];
    const CASES = {
      "Connection, Trailer, Upgrade, Via": {
        Connection: "ssv-connection",
        Trailer: "X-Ssv-Trailer",
        Upgrade: "ssv-upgrade",
        Via: "1.0 ssv-via",
      },
      "Content-Length": { "Content-Length": "3" },
      Host: { Host: "ssv-host.invalid" },
      "Transfer-Encoding": { "Transfer-Encoding": "chunked" },
    };
    const clean = (text) =>
      String(text)
        .replace(/<[^>]*>/g, " ")
        .replace(/https?:\/\/\S+/g, "<URL>")
        .replace(/\d{5,}/g, "<N>")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 200);
    const send = (headers) => {
      const request = { headers, url: `https://postman-echo.com/${method}` };
      // https.delete takes no body.
      if (method !== "delete") request.body = "ssv probe body";
      return https[method](request);
    };
    const result = { method };
    for (const [label, sent] of Object.entries(CASES)) {
      const headers = { [CONTROL[0]]: CONTROL[1], ...sent };
      const out = {};
      result[label] = out;
      let response;
      try {
        response = send(headers);
      } catch (e) {
        out.threw = `${e?.name}: ${clean(e?.message)}`;
        continue;
      }
      out.code = response.code;
      let seen;
      try {
        seen = JSON.parse(response.body)?.headers;
      } catch (_e) {
        seen = undefined;
      }
      if (!seen || typeof seen !== "object") {
        out.body = `no headers in the body (${String(response.body).length} characters): ${clean(response.body)}`;
        continue;
      }
      const arrived = new Map(
        Object.entries(seen).map(([name, value]) => [
          name.toLowerCase(),
          String(value),
        ]),
      );
      out.received = {};
      for (const [name, value] of Object.entries(headers)) {
        const got = arrived.get(name.toLowerCase());
        out.received[name] =
          got === undefined
            ? "absent"
            : got
                  .split(",")
                  .map((part) => part.trim())
                  .includes(value)
              ? "ours"
              : `another value, ${got.length} characters`;
      }
    }
    return result;
  },
}));
