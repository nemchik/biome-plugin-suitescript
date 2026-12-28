// Reports each root a rule over facts runs on and each call in it, for test/facts.test.ts.
import { calls } from "../../src/facts/calls.ts";
import { rule } from "../../src/facts/rule.ts";

export const shapes = rule((file, report) => {
  const { isProgram, root } = file;
  report(root, "information", `${root.kind}, program: ${isProgram}`);
  for (const { isPromise, member, node } of calls(file))
    report(node, "information", `calls ${member}, promise: ${isPromise}`);
});
