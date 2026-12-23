import { help, owasp, type RuleData, safe, upgrade } from "../sources.ts";

export default {
  cases: [
    ["noHardcodedAccountUrls.js", 6],
    ["noHardcodedAccountUrls-hash.js", 10],
    ["noHardcodedAccountUrls-other-hash.js", 0],
    ["noHardcodedAccountUrls-ns-at.js", 7],
    ["noHardcodedAccountUrls-other-ns-at.js", 0],
  ],
  description:
    "No hard-coded account URL (an account domain, `scriptlet.nl`, `restlet.nl`, `media.nl` or a record page): build it with `N/url`",
  details: [
    "For a script's page (`script.nl`) pass `url.resolveRecord()` the record type `script`, or the script's own type such as `suitelet`; for a deployment's page (`scriptrecord.nl`) pass `scriptdeployment`. It refuses `role`, `savedsearch` and `file`, so it cannot build those pages; a file's own URL is its `url` in `N/file` (verified).",
    "A `media.nl` or external `scriptlet.nl` URL can carry an access hash (`h=`), and an external `scriptlet.nl` URL an anti-tampering value (`ns-at=`). Either is the more important problem, so the message names it, also when the URL is built from parts. Read the URL at run time: `file.load({ id }).url` for a file, `url.resolveScript({ scriptId, deploymentId, returnExternalUrl: true })` for a Suitelet. Oracle says a client script can only get the internal URL that way, so read an external one in a server script and pass it on.",
    'Oracle shows the hash in the URL of a file with "Available Without Login" checked, but does not say what it does. That a request without a login needs it is unverified.',
    "Oracle shows `ns-at=` in the external URL of a Suitelet and calls it anti-tampering, no more. What NetSuite does when it is missing or changed is unverified.",
  ].join("\n\n"),
  preset: "recommended",
  sources: [
    safe("SAFE guide, pitfall 102"),
    owasp(
      "OWASP skill, environment-specific values",
      "references/05-security-misconfiguration.md",
    ),
    help("Including Images in Online Forms", "article_162316202006"),
    help("url.resolveScript", "section_4358672433"),
    upgrade(
      "upgrade skill, `nlapiResolveURL`",
      "references/breaking-changes.md",
    ),
  ],
  verifications: ["url-resolve-internal-pages"],
} satisfies RuleData;
