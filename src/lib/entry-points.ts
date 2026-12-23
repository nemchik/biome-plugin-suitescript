import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { isFunction } from "./ast.ts";
import { bareValue, unwrap } from "./bindings.ts";
import { objectNames } from "./biome-modules.ts";
import type { ParsedDefine } from "./define.ts";
import { stringValue } from "./options.ts";
import { escapeRegExp } from "./tags.ts";

/**
 * True when a define() module lists the `exports` or `module` dependency, so it can set
 * its entry points there instead of returning them: swc and TypeScript compile `export`
 * to `exports`, and NetSuite reads entry points from `exports` and `module.exports`
 * (verified 2026.2, docs/verification/results/unrunnable-entry-scripts.md, fourth and
 * sixth rounds). The rules that check returned entry points skip such a module.
 */
export function mayExportEntryPoints(
  def: Pick<ParsedDefine, "elements">,
): boolean {
  return def.elements.some((e) => {
    const name = stringValue(e);
    return name === "exports" || name === "module";
  });
}

/**
 * Kinds that never hold a `return` of the function around them: a nested function's
 * body, and two statements that hold only expressions, left out to save the walk.
 */
const HOLDS_NO_RETURN: ReadonlySet<string> = new Set([
  "JS_EXPRESSION_STATEMENT",
  "JS_FUNCTION_BODY",
  "JS_VARIABLE_STATEMENT",
]);

/** The `return` statements in `node`, itself included, but not a nested function's. */
function returnsIn(node: AnyJsAstNode): AnyJsAstNode[] {
  if (node.kind === "JS_RETURN_STATEMENT") return [node];
  if (HOLDS_NO_RETURN.has(node.kind)) return [];
  return node.children().flatMap(returnsIn);
}

/**
 * The names a define() callback returns, with an undefined for each assignment to the
 * returned object that may set more names than can be read. Undefined instead when nothing
 * can be told (spreads, computed keys, calls, conditionals, or a returned variable that
 * any other statement could change). A callback with several returns, such as one inside
 * an `if`, returns the names of them all, and one return that cannot be read hides the
 * rest. A return after the first top-level one never runs.
 */
function returnedNames(
  def: Pick<ParsedDefine, "body">,
): (string | undefined)[] | undefined {
  if (!def.body) return undefined;
  if (def.body.kind !== "JS_FUNCTION_BODY") return namesOf(def.body, []);
  const statements =
    def.body
      .children()
      .find((c) => c.kind === "JS_STATEMENT_LIST")
      ?.children() ?? [];
  const firstReturn = statements.findIndex(
    (s) => s.kind === "JS_RETURN_STATEMENT",
  );
  const reached =
    firstReturn < 0 ? statements : statements.slice(0, firstReturn + 1);
  const names: (string | undefined)[] = [];
  for (const statement of reached.flatMap(returnsIn)) {
    const found = namesOf(statement.children()[0], statements);
    if (!found) return undefined;
    names.push(...found);
  }
  return names;
}

/** The names a define() callback returns. Undefined when one of them cannot be read. */
export function amdReturnedNames(
  def: Pick<ParsedDefine, "body">,
): string[] | undefined {
  const names = returnedNames(def);
  const readable = names?.filter((name) => name !== undefined);
  return readable?.length === names?.length ? readable : undefined;
}

/**
 * The names in `amdReturnedNames` that can be read, also when an assignment may set
 * others: enough to tell what a file is, since a name that cannot be read takes none away.
 */
export const readableReturnedNames = (
  def: Pick<ParsedDefine, "body">,
): string[] | undefined =>
  returnedNames(def)?.filter((name) => name !== undefined);

/**
 * The names of the object that a callback with these top-level `statements` returns as
 * `value`, as in `returnedNames`: none for a `return` with no value.
 */
function namesOf(
  value: AnyJsAstNode | undefined,
  statements: readonly AnyJsAstNode[],
): (string | undefined)[] | undefined {
  const returned = unwrap(value);
  if (returned?.kind === "JS_OBJECT_EXPRESSION") {
    const { names, opaque } = objectNames(returned);
    return opaque ? undefined : names;
  }
  if (returned?.kind !== "JS_IDENTIFIER_EXPRESSION")
    return returned ? undefined : [];

  // `const o = {...}; o.pageInit = ...; return o;`. Anything else that names `o`
  // (`o[name] = ...`, `Object.assign(o, ...)`, a function that sets it) may add
  // entry points the rule cannot see, and so may `o` itself when it is not declared
  // here as an object (a parameter: a library returned whole), so it gives up. A
  // `return o` inside a nested statement is such a statement too.
  const variable = returned.text;
  const mentions = new RegExp(
    `(^|[^\\w$.])${escapeRegExp(variable)}(?![\\w$])`,
  );
  const names: (string | undefined)[] = [];
  let declared = false;
  for (const s of statements) {
    if (s.kind === "JS_RETURN_STATEMENT") continue;
    if (s.kind === "JS_VARIABLE_STATEMENT") {
      const declarators = s.children()[0]?.children()[0]?.children() ?? [];
      for (const d of declarators) {
        const id = d.children().find((c) => c.kind === "JS_IDENTIFIER_BINDING");
        const initializer = d
          .children()
          .find((c) => c.kind === "JS_INITIALIZER_CLAUSE");
        const init = unwrap(initializer?.children()[0]);
        if (id?.text === variable) {
          if (init?.kind !== "JS_OBJECT_EXPRESSION") return undefined;
          declared = true;
          const { names: found, opaque } = objectNames(init);
          if (opaque) return undefined;
          names.push(...found);
        } else if (initializer && mentions.test(initializer.text)) {
          return undefined;
        }
      }
      continue;
    }
    // `o.a = o.b = value` sets both names, and `value` must not name `o` (#359), except
    // in a function that only `o` holds: it sets no name before something calls it, and
    // a statement that calls it here names `o` itself. A `value` that names `o` may set
    // more names, but takes none of those read away.
    const before = names.length;
    let onlyOnObject = true;
    let rest = s.kind === "JS_EXPRESSION_STATEMENT" ? s.children()[0] : s;
    while (rest?.kind === "JS_ASSIGNMENT_EXPRESSION") {
      const [target, right] = rest.children();
      const [object, property] =
        target?.kind === "JS_STATIC_MEMBER_ASSIGNMENT" ? target.children() : [];
      if (object?.text === variable && property) names.push(property.text);
      else if (target && mentions.test(target.text)) break;
      else onlyOnObject = false;
      rest = bareValue(right);
      if (rest && isFunction(rest) && onlyOnObject) rest = undefined;
    }
    if (rest && mentions.test(rest.text)) {
      if (names.length === before) return undefined;
      names.push(undefined);
    }
  }
  // A parameter (a library returned whole) or anything not declared here.
  return declared ? names : undefined;
}
