import type { AnyJsAstNode, TriviaPiece } from "@biomejs/runtime/plugin";

/**
 * One thing a split rule pair reports (docs/rule-priority.md, "Splitting a rule"). The
 * pair's shared module decides the split once, in `unrunnable`, and each rule of the
 * pair reports one side: the rule split off for `minimal` the findings that are
 * `true` (the file is verified unrunnable, ADR 0016), the original rule those that are
 * `false`. So no finding is reported twice or dropped, and test/split-pairs.test.ts
 * checks that each rule reports exactly its side. A new split registers the pair with
 * `splitFrom` in the new rule's data file and a reporter in test/split-pairs/.
 */
export interface SplitFinding {
  /** Where both rules of the pair report it. */
  node: AnyJsAstNode | TriviaPiece;
  /** True when the `minimal` rule of the pair reports it, false when the original does. */
  unrunnable: boolean;
}
