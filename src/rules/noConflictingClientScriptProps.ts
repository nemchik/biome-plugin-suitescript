import type {
  AnyJsAstNode,
  JsFunctionBody,
  SemanticModel,
} from "@biomejs/runtime/plugin";
import { ast, nodeKinds, registerDiagnostic } from "@biomejs/runtime/plugin";
import { assignedProperty, isAnyFunction, oneLine } from "../lib/ast.ts";
import { bindingOf } from "../lib/bindings.ts";
import { classify } from "../lib/classify.ts";
import { bodyCompletion } from "../lib/completion.ts";
import { defineRule } from "../lib/file.ts";
import { FILE_ROOTS } from "../lib/tags.ts";
import { isOwnObject } from "../lib/traced-object.ts";

const SETS_PROPERTY = nodeKinds("JS_ASSIGNMENT_EXPRESSION");
const PROPERTIES = ["clientScriptFileId", "clientScriptModulePath"];

/** How the code after a place, in the blocks around it, leaves them. */
type Leaves = "break" | "return" | "throw" | undefined;

/** A node and where it stands: Biome's nodes do not say, and two can have the same text. */
interface Place {
  depth: number;
  /** Its place among its parent's children. */
  index: number;
  node: AnyJsAstNode;
  parent: Place | undefined;
}

/** An assignment to one of PROPERTIES, with what each pair it is in asks. */
interface Assignment {
  around: Place[];
  /** `leavesUpTo`, once asked. */
  leaves?: Map<Place, Leaves>;
  object: AnyJsAstNode;
  /** Its place among the file's. */
  order: number;
  property: string;
  /** The scope that declares the variable the object is read from (`page` in `page.form`). */
  scope: Place | undefined;
}

/** Every assignment to one of PROPERTIES below `root`, in source order. */
function assignmentsIn(root: AnyJsAstNode, model: SemanticModel): Assignment[] {
  const found: Assignment[] = [];
  const left: Place[] = [{ depth: 0, index: 0, node: root, parent: undefined }];
  for (let place = left.pop(); place; place = left.pop()) {
    const property = assignedProperty(place.node) ?? "";
    const object = place.node.children()[0]?.children()[0];
    if (object && PROPERTIES.includes(property)) {
      const around = [...outward(place)];
      found.push({
        around,
        object,
        order: found.length,
        property,
        scope: scopeOf(object, around, model),
      });
    }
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

function scopeOf(
  object: AnyJsAstNode,
  around: Place[],
  model: SemanticModel,
): Place | undefined {
  let base: AnyJsAstNode | undefined = object;
  while (base?.kind === "JS_STATIC_MEMBER_EXPRESSION") base = base.object;
  const depth = bindingOf(base, model)?.scope().syntax().ancestors().length;
  return around.find((p) => p.depth === depth);
}

const IF_KINDS = ["JS_CONDITIONAL_EXPRESSION", "JS_IF_STATEMENT"];
/** What a `break` in it leaves. */
const BREAKABLE = /^JS_(DO_WHILE|FOR|FOR_IN|FOR_OF|SWITCH|WHILE)_STATEMENT$/;

/** How the statements of the list around `place`, from the next one to `end`, leave it. */
function leavesList(place: Place, model: SemanticModel, end?: number): Leaves {
  if (place.parent?.node.kind !== "JS_STATEMENT_LIST") return undefined;
  const statements = place.parent.node.children().slice(place.index + 1, end);
  if (statements.length === 0) return undefined;
  // All it reads of a body is its statements.
  const completion = bodyCompletion(
    { statements } as unknown as JsFunctionBody,
    model,
  );
  const { bareReturn, jumps, valueReturn } = completion;
  if (completion.end) return undefined;
  if (jumps.size === 0) return bareReturn || valueReturn ? "return" : "throw";
  return [...jumps].every((jump) => jump === "break") ? "break" : undefined;
}

/** For each place around an assignment, how the code after the assignment and in it leaves it. */
function leavesUpTo(around: Place[], model: SemanticModel) {
  const upTo = new Map<Place, Leaves>();
  let leaves: Leaves;
  for (const place of around) {
    const { kind } = place.node;
    // A `return` in a nested function leaves only that one, and a `try` may catch a `throw`.
    if (
      isAnyFunction(place.node) ||
      (leaves === "throw" && kind.startsWith("JS_TRY")) ||
      (leaves === "break" && BREAKABLE.test(kind))
    )
      leaves = undefined;
    upTo.set(place, leaves);
    leaves ??= leavesList(place, model);
  }
  return upTo;
}

/**
 * Whether one run of the code can go on from `first` to `second`, which stands later. Not from one
 * branch of an `if` or a `?:` to the other, nor past a `return`, a `throw` or the `break` of a
 * `case`. A loop's next pass and what a `catch` does after a `return` in its `try` are not followed.
 * It says yes too often: conditions are not compared (`if (a)` and then `if (!a)`), and a `throw`
 * in a `catch` and `break label` keep nothing apart.
 */
function mayReach(
  first: Assignment,
  second: Assignment,
  model: SemanticModel,
): boolean {
  // Counted from the file, both go through the same places until they part.
  let shared = 1;
  while (first.around.at(-shared - 1) === second.around.at(-shared - 1))
    shared++;
  const place = first.around.at(-shared - 1);
  const other = second.around.at(-shared - 1);
  const parent = place?.parent;
  if (!parent || !other) return true;
  const { kind } = parent.node;
  // A function declaration can be called from above it, past a `return` too.
  if (other.node.kind === "JS_FUNCTION_DECLARATION") return true;
  // What a `try` throws, or returns past a `finally`, is not followed.
  if (kind.startsWith("JS_TRY")) return true;
  // The first child is the condition, which runs before either branch.
  if (IF_KINDS.includes(kind) && place.index > 0) return false;
  first.leaves ??= leavesUpTo(first.around, model);
  const leaves =
    first.leaves.get(place) ?? leavesList(place, model, other.index);
  return !(
    leaves === "return" ||
    leaves === "throw" ||
    (leaves === "break" && kind === "JS_SWITCH_CASE_LIST")
  );
}

// Tier 3, Oracle help, Form.clientScriptModulePath (section_4625445350): PROPERTY_VALUE_CONFLICT,
// "You attempted to set this value when the Form.clientScriptFileId property value has already
// been specified." Form.clientScriptFileId (section_4340375753) says the same the other way
// round. That setting both throws, in either order, is unverified: the probe that tried could not
// set either one (docs/verification/results/serverwidget-client-script-conflict.md).
// Reported only when one run of the code may set both on the same variable (mayReach, #386), and
// not on one of the project's own objects (#390). A helper function's parameter is taken for a
// form: only SuiteScript has these two properties (ADR 0005).
export const noConflictingClientScriptProps = defineRule({
  query: ast(...FILE_ROOTS, { semantic: true }),
  run(root, { model }) {
    // Most files set neither, and few set both.
    const set = root.descendants(SETS_PROPERTY).map(assignedProperty);
    if (!PROPERTIES.every((property) => set.includes(property))) return;
    // The ones that set clientScriptFileId, by the functions around them and their object's text.
    const ids = new Map<Place, Map<string, Assignment[]>>();
    const all = assignmentsIn(root, model);
    for (const id of all) {
      if (id.property !== "clientScriptFileId") continue;
      const { text } = id.object;
      for (const fn of id.around.filter((p) => isAnyFunction(p.node))) {
        const inFunction = ids.get(fn) ?? new Map<string, Assignment[]>();
        ids.set(fn, inFunction);
        const same = inFunction.get(text) ?? [];
        inFunction.set(text, same);
        same.push(id);
      }
    }
    for (const path of all) {
      if (path.property !== "clientScriptModulePath") continue;
      const { object } = path;
      const fn = path.around.find((p) => isAnyFunction(p.node));
      const conflict = (fn && ids.get(fn)?.get(object.text))?.some(
        (id) =>
          id.scope === path.scope &&
          (id.order < path.order
            ? mayReach(id, path, model)
            : mayReach(path, id, model)),
      );
      const node = path.around[0]?.node;
      if (!conflict || !node || !classify(node).isSuiteScript) continue;
      if (isOwnObject(object, model)) continue;
      registerDiagnostic(
        node,
        "error",
        `Set either clientScriptFileId or clientScriptModulePath on ${oneLine(object)}, not both.`,
      );
    }
  },
});
