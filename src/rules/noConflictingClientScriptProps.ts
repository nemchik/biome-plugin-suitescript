import type {
  AnyJsAstNode,
  JsFunctionBody,
  SemanticModel,
} from "@biomejs/runtime/plugin";
import { ast, nodeKinds, registerDiagnostic } from "@biomejs/runtime/plugin";
import { assignedProperty, isAnyFunction, oneLine } from "../lib/ast.ts";
import { bindingOf } from "../lib/bindings.ts";
import { bodyCompletion } from "../lib/completion.ts";
import { defineRule } from "../lib/file.ts";
import { FILE_ROOTS } from "../lib/tags.ts";
import { isOwnObject, isSuiteScriptSource } from "../lib/traced-object.ts";

const SETS_PROPERTY = nodeKinds("JS_ASSIGNMENT_EXPRESSION");
const PROPERTIES = ["clientScriptFileId", "clientScriptModulePath"];

/** A node and where it stands: Biome's nodes do not say, and two can have the same text. */
interface Place {
  depth: number;
  /** Its place among its parent's children. */
  index: number;
  node: AnyJsAstNode;
  parent: Place | undefined;
}

/** Every assignment to one of PROPERTIES below `root`, in source order. */
function assignmentsIn(root: AnyJsAstNode): Place[] {
  const found: Place[] = [];
  const left: Place[] = [{ depth: 0, index: 0, node: root, parent: undefined }];
  for (let place = left.pop(); place; place = left.pop()) {
    if (PROPERTIES.includes(assignedProperty(place.node) ?? ""))
      found.push(place);
    // Most statements set neither, and a file can be long.
    if (
      place.parent?.node.kind === "JS_STATEMENT_LIST" &&
      !place.node.text.includes("clientScript")
    )
      continue;
    const parent = place;
    left.push(
      ...parent.node
        .children()
        .map((node, index) => ({
          depth: parent.depth + 1,
          index,
          node,
          parent,
        }))
        .toReversed(),
    );
  }
  return found;
}

/** `place` and those around it, the nearest first. */
function* outward(place: Place): Generator<Place> {
  for (let p: Place | undefined = place; p; p = p.parent) yield p;
}

const setObject = ({ node }: Place): AnyJsAstNode | undefined =>
  node.children()[0]?.children()[0];

/** The scope that declares the variable an object is read from (`form`, `page` in `page.form`). */
function scopeOf(place: Place, model: SemanticModel): Place | undefined {
  let base = setObject(place);
  while (base?.kind === "JS_STATIC_MEMBER_EXPRESSION") base = base.object;
  const scope = bindingOf(base, model)?.scope().syntax();
  if (!scope) return undefined;
  const depth = scope.ancestors().length;
  return [...outward(place)].find((p) => p.depth === depth);
}

const IF_KINDS = ["JS_CONDITIONAL_EXPRESSION", "JS_IF_STATEMENT"];
/** What a `break` in it leaves. */
const BREAKABLE = /^JS_(DO_WHILE|FOR|FOR_IN|FOR_OF|SWITCH|WHILE)_STATEMENT$/;

/**
 * Whether one run of the code can go on from `first` to `second`, which stands later. Not from one
 * branch of an `if` or a `?:` to the other, nor past a `return`, a `throw` or the `break` of a
 * `case`. A loop's next pass and what a `catch` does after a `return` in its `try` are not followed.
 * Conditions are not compared, so `if (a)` and then `if (!a)` are taken as able to run both.
 */
function mayReach(first: Place, second: Place, model: SemanticModel): boolean {
  const around = new Map([...outward(second)].map((p) => [p.parent, p]));
  // How the code after `first`, in the blocks around it, leaves them.
  let leaves: "break" | "return" | "throw" | undefined;
  for (const place of outward(first)) {
    const { index, parent } = place;
    if (!parent) return true;
    const other = around.get(parent);
    if (parent.node.kind === "JS_STATEMENT_LIST") {
      const statements = parent.node.children().slice(index + 1, other?.index);
      // All it reads of a body is its statements.
      const { bareReturn, end, jumps, valueReturn } = bodyCompletion(
        { statements } as unknown as JsFunctionBody,
        model,
      );
      if (!end && jumps.size === 0)
        leaves ??= bareReturn || valueReturn ? "return" : "throw";
      else if (!end && [...jumps].every((jump) => jump === "break"))
        leaves ??= "break";
    }
    if (other) {
      // What a `try` throws, or returns past a `finally`, is not followed.
      if (parent.node.kind.startsWith("JS_TRY")) return true;
      // The first child is the condition, which runs before either branch.
      if (
        IF_KINDS.includes(parent.node.kind) &&
        index > 0 &&
        index !== other.index
      )
        return false;
      return !(
        leaves === "return" ||
        leaves === "throw" ||
        (leaves === "break" && parent.node.kind === "JS_SWITCH_CASE_LIST")
      );
    }
    // A `return` in a nested function leaves only that one, and a `try` may catch a `throw`.
    if (
      isAnyFunction(parent.node) ||
      (leaves === "throw" && parent.node.kind.startsWith("JS_TRY")) ||
      (leaves === "break" && BREAKABLE.test(parent.node.kind))
    )
      leaves = undefined;
  }
  return true;
}

// Tier 3, Oracle help, Form.clientScriptModulePath (section_4625445350): PROPERTY_VALUE_CONFLICT,
// "You attempted to set this value when the Form.clientScriptFileId property value has already
// been specified." Form.clientScriptFileId (section_4340375753) says the same the other way
// round. That setting both throws, in either order, is unverified: the probe that tried could not
// set either one (docs/verification/results/serverwidget-client-script-conflict.md).
// Reported only when one run of the code can set both on the same variable (mayReach, #386), and
// not on one of the project's own objects (#390). A helper function's parameter is taken for a
// form: only SuiteScript has these two properties (ADR 0005).
export const noConflictingClientScriptProps = defineRule({
  query: ast(...FILE_ROOTS, { semantic: true }),
  run(root, { model }) {
    // Most files set neither, and few set both.
    const set = root.descendants(SETS_PROPERTY).map(assignedProperty);
    if (!PROPERTIES.every((property) => set.includes(property))) return;
    const places = assignmentsIn(root);
    for (const [i, path] of places.entries()) {
      if (assignedProperty(path.node) !== "clientScriptModulePath") continue;
      const object = setObject(path);
      const fn = [...outward(path)].find((p) => isAnyFunction(p.node));
      if (!object || !fn) continue;
      const conflict = places.some(
        (id, j) =>
          assignedProperty(id.node) === "clientScriptFileId" &&
          setObject(id)?.text === object.text &&
          [...outward(id)].includes(fn) &&
          scopeOf(id, model) === scopeOf(path, model) &&
          (j < i ? mayReach(id, path, model) : mayReach(path, id, model)),
      );
      if (!conflict || !isSuiteScriptSource(path.node)) continue;
      if (isOwnObject(object, model)) continue;
      registerDiagnostic(
        path.node,
        "error",
        `Set either clientScriptFileId or clientScriptModulePath on ${oneLine(object)}, not both.`,
      );
    }
  },
});
