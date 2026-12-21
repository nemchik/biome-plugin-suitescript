// Reports every finding of a split pair's shared module, both sides, with its verdict
// as the message, for test/split-pairs.test.ts: what the pair should report together.
import { registerDiagnostic } from "@biomejs/runtime/plugin";
import type { SplitFinding } from "../../src/lib/split.ts";

export function report(findings: readonly SplitFinding[] | undefined): void {
  for (const { node, unrunnable } of findings ?? []) {
    registerDiagnostic(node, "information", unrunnable ? "unrunnable" : "kept");
  }
}
