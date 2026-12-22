import assert from "node:assert/strict";
import { test } from "node:test";
import { RULES } from "../scripts/rule-sources.ts";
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
