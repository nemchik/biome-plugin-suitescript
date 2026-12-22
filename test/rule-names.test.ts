import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { RULES } from "../scripts/rule-sources.ts";

/** Every lint rule in the installed Biome, nursery included, from its configuration schema. */
function nativeRules(): string[] {
  const { $defs } = JSON.parse(
    readFileSync(
      new URL(
        "../node_modules/@biomejs/biome/configuration_schema.json",
        import.meta.url,
      ),
      "utf8",
    ),
  ) as { $defs: Record<string, { properties?: object } | undefined> };
  // Each rule group is a property of `Rules` (`nursery`) and a definition (`Nursery`).
  // `Rules` and the groups also hold settings, which are not rules.
  const settings = ["preset", "recommended"];
  const keys = (definition: string) =>
    Object.keys($defs[definition]?.properties ?? {}).filter(
      (key) => !settings.includes(key),
    );
  return keys("Rules").flatMap((group) => {
    const rules = keys(group.charAt(0).toUpperCase() + group.slice(1));
    assert.ok(rules.length > 0, `Biome's schema lists no rule in ${group}`);
    return rules;
  });
}

test("no rule has the name of a native Biome rule, in any letter case (docs/rule-priority.md)", () => {
  const native = nativeRules();
  // A stable rule and a nursery one, so a schema that changed shape fails here.
  assert.ok(native.includes("noUndeclaredVariables"));
  assert.ok(native.includes("noImpliedEval"));
  const taken = new Set(native.map((name) => name.toLowerCase()));
  assert.deepEqual(
    Object.keys(RULES).filter((name) => taken.has(name.toLowerCase())),
    [],
  );
});
