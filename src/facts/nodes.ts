// The syntax nodes of a file, by kind.
import {
  type AnyJsAstNode,
  type JsNodeByKind,
  nodeKinds,
} from "@biomejs/runtime/plugin";
import { type File, fact } from "./fact.ts";

const byKind = fact(() => new Map<string, readonly AnyJsAstNode[]>());

/** Every node of a kind, in source order. The file's root is `file.root`, and never in it. */
export function nodes<K extends keyof JsNodeByKind>(
  file: File,
  kind: K,
): readonly JsNodeByKind[K][] {
  const known = byKind(file);
  let found = known.get(kind);
  if (!found) {
    found = file.root.descendants(nodeKinds(kind));
    known.set(kind, found);
  }
  return found as readonly JsNodeByKind[K][];
}
