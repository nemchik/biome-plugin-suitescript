// The walk every rule that reads a whole tree shares (descendants, src/lib/ast.ts), on
// trees built here: Biome's nodes exist only inside its plugin runtime.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { descendants } from "../src/lib/ast.ts";

/** A node named `text` that adds its name to `read` when its children are read. */
const node = (
  text: string,
  children: AnyJsAstNode[] = [],
  read: string[] = [],
) =>
  ({
    children: () => {
      read.push(text);
      return children;
    },
    text,
  }) as unknown as AnyJsAstNode;

test("descendants visits a node before those below it, and siblings in source order", () => {
  const tree = node("root", [
    node("a", [node("a1"), node("a2", [node("a21")])]),
    node("b", [node("b1")]),
  ]);
  assert.deepEqual(
    [...descendants(tree)].map((n) => n.text),
    ["a", "a1", "a2", "a21", "b", "b1"],
  );
});

test("descendants reads no node's children before the caller asks for more", () => {
  const read: string[] = [];
  const tree = node(
    "root",
    [node("a", [node("a1", [], read)], read), node("b", [], read)],
    read,
  );
  const walk = descendants(tree);
  assert.deepEqual(read, []);
  assert.equal(walk.next().value?.text, "a");
  assert.deepEqual(read, ["root"]);
  assert.equal(walk.next().value?.text, "a1");
  assert.deepEqual(read, ["root", "a"]);
});

test("descendants has no depth limit", () => {
  let tree = node("leaf");
  for (let i = 0; i < 100_000; i++) tree = node("n", [tree]);
  let count = 0;
  for (const _ of descendants(tree)) count++;
  assert.equal(count, 100_000);
});
