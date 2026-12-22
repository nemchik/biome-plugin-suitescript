import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PRESETS, RULES } from "../scripts/rule-sources.ts";
import { nativeRules } from "./helpers.ts";

test("no rule has the name of a native Biome rule, in any letter case (docs/rule-priority.md)", () => {
  const native = Object.values(nativeRules()).flat();
  // A stable rule and a nursery one, so a schema that changed shape fails here.
  assert.ok(native.includes("noUndeclaredVariables"));
  assert.ok(native.includes("noImpliedEval"));
  const taken = new Set(native.map((name) => name.toLowerCase()));
  assert.deepEqual(
    Object.keys(RULES).filter((name) => taken.has(name.toLowerCase())),
    [],
  );
});

const ADR_0019 = "0019-preference-rules-say-why-they-exist.md";

test("every prefer* rule says why it exists in ADR 0019, and its page links to that section", () => {
  const adr = readFileSync(
    new URL(`../docs/adr/${ADR_0019}`, import.meta.url),
    "utf8",
  ).replace(/\r\n/g, "\n");
  const [, preferences = ""] = adr.split("\n## Preference rules\n");
  const sections = new Map(
    preferences
      .split(/^### /m)
      .slice(1)
      .map((section) => {
        const [name = "", ...body] = section.split("\n");
        return [name, body.join("\n")] as const;
      }),
  );
  const preferred = Object.keys(RULES).filter((n) => n.startsWith("prefer"));
  assert.ok(preferred.length > 0);
  // Also fails for a section whose rule was renamed or deleted.
  assert.deepEqual([...sections.keys()].sort(), preferred.sort());
  for (const name of preferred) {
    for (const part of ["Asks for", "Why", "Leave it off when"]) {
      assert.match(
        sections.get(name) ?? "",
        new RegExp(`^- \\*\\*${part}:\\*\\* \\S`, "m"),
        `${name}'s section has no "${part}"`,
      );
    }
    const page = readFileSync(
      new URL(`../docs/rules/${name}.md`, import.meta.url),
      "utf8",
    );
    assert.ok(
      page.includes(`/docs/adr/${ADR_0019}#${name.toLowerCase()})`),
      `${name}'s page does not link to its section`,
    );
  }
});

test("only preference rules and checks the typings can lag are in strict but not in recommended (docs/rule-priority.md)", () => {
  assert.deepEqual(
    PRESETS.strict.filter((name) => !PRESETS.recommended.includes(name)),
    [
      "noInvalidEnumMember",
      "noUnknownOptions",
      "preferLibraryApiVersion",
      "preferLogDetails",
      "preferMatchingModuleNames",
    ],
  );
});
