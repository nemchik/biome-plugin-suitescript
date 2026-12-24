// The walk every rule that reads a whole tree shares (descendants, src/lib/ast.ts), and what
// they ask of every call (calleeText), on trees built here: Biome's nodes exist only inside its plugin runtime.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { AnyJsAstNode, JsCallExpression } from "@biomejs/runtime/plugin";
import { calleeText, descendants } from "../src/lib/ast.ts";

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

/** `object.member` and `callee(args)`, whose own text throws when it is read. */
const unread = (kind: string, fields: object) =>
  ({
    kind,
    ...fields,
    get text(): string {
      throw new Error(`the text of a ${kind} was read`);
    },
  }) as unknown as AnyJsAstNode;
const member = (object: AnyJsAstNode, name: string) =>
  unread("JS_STATIC_MEMBER_EXPRESSION", {
    member: node(name),
    object,
    operatorToken: ".",
  });
const call = (callee: AnyJsAstNode, args = "()") =>
  unread("JS_CALL_EXPRESSION", { arguments: node(args), callee });

test("calleeText reads the last call before a call, and none of a chain before that", () => {
  let chain = node("search");
  for (const name of ["create", "add", "run"])
    chain = call(member(chain, name));
  assert.equal(
    calleeText(call(member(chain, "each")) as JsCallExpression),
    "().run().each",
  );
  const one = call(member(node("search"), "create"), "({\n  type: 1 })");
  assert.equal(
    calleeText(call(member(one, "run")) as JsCallExpression),
    "search.create({ type: 1 }).run",
  );
});
