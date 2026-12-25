import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { descendants, isFunction } from "./ast.ts";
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
  const returns: AnyJsAstNode[] = [];
  const left = [node];
  for (let next = left.pop(); next; next = left.pop()) {
    if (next.kind === "JS_RETURN_STATEMENT") returns.push(next);
    else if (!HOLDS_NO_RETURN.has(next.kind))
      for (const child of next.children().toReversed()) left.push(child);
  }
  return returns;
}

/** Kinds that declare a name in the block, loop or `catch` that they are children of. */
const DECLARATION =
  /^JS_((CATCH|CLASS|FOR_VARIABLE|FUNCTION|VARIABLE)_DECLARATION|VARIABLE_STATEMENT)$/;

/**
 * Whether a nested `return o` may give an `o` declared between it and the callback's body,
 * not the callback's own. An `o` anywhere in such a declaration counts.
 */
function returnsInnerVariable(statement: AnyJsAstNode): boolean {
  const returned = unwrap(statement.children()[0]);
  if (returned?.kind !== "JS_IDENTIFIER_EXPRESSION") return false;
  const up = statement.ancestors();
  const body = up.findIndex((a) => a.kind === "JS_FUNCTION_BODY");
  // The last one before the body is the list of its own statements.
  return up
    .slice(0, body - 1)
    .flatMap((a) => a.children())
    .filter((c) => DECLARATION.test(c.kind))
    .flatMap((c) => [...descendants(c)])
    .some(
      (d) => d.kind === "JS_IDENTIFIER_BINDING" && d.text === returned.text,
    );
}

/** Whether `node` is a function or a class, also in parentheses or a type assertion. */
function isFunctionOrClass(node: AnyJsAstNode | undefined): boolean {
  const value = bareValue(node);
  return !!value && (isFunction(value) || /^JS_CLASS_/.test(value.kind));
}

/**
 * Stands for names that cannot be read: a spread, a computed key, a call, a conditional, or
 * a returned variable that any other statement could change.
 */
const UNREADABLE = Symbol("unreadable");

/** A returned name, or undefined for an assignment that may set more names than can be read. */
type ReturnedName = string | undefined | typeof UNREADABLE;

const isName = (name: ReturnedName): name is string => typeof name === "string";

/**
 * The names a define() callback returns. A callback with several returns, such as one inside
 * an `if`, returns the names of them all. A return after the first top-level one never runs.
 */
function returnedNames(def: Pick<ParsedDefine, "body">): ReturnedName[] {
  if (!def.body) return [UNREADABLE];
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
  // Each `return o` gives the same names, and finding them reads every statement.
  const ofVariables = new Map<string, ReturnedName[]>();
  const namesIn = (statement: AnyJsAstNode): ReturnedName[] => {
    const value = unwrap(statement.children()[0]);
    if (value?.kind !== "JS_IDENTIFIER_EXPRESSION")
      return namesOf(value, statements);
    if (returnsInnerVariable(statement)) return [UNREADABLE];
    const names = ofVariables.get(value.text) ?? namesOf(value, statements);
    ofVariables.set(value.text, names);
    return names;
  };
  return reached.flatMap(returnsIn).flatMap(namesIn);
}

/** The names a define() callback returns. Undefined when one of them cannot be read. */
export function amdReturnedNames(
  def: Pick<ParsedDefine, "body">,
): string[] | undefined {
  const names = returnedNames(def);
  return names.every(isName) ? names : undefined;
}

/**
 * The names in `amdReturnedNames` that can be read, also when an assignment may set
 * others. Undefined when anything else hides a name.
 */
export function readableReturnedNames(
  def: Pick<ParsedDefine, "body">,
): string[] | undefined {
  const names = returnedNames(def);
  return names.includes(UNREADABLE) ? undefined : names.filter(isName);
}

/**
 * Every returned name that can be read, whatever hides others: enough to tell a script from
 * a library, since a name that cannot be read takes none away. The list does not say that
 * others may be missing, so a rule must not conclude that the module leaves a name out.
 */
export const knownReturnedNames = (def: Pick<ParsedDefine, "body">): string[] =>
  returnedNames(def).filter(isName);

/**
 * The names of the object that a callback with these top-level `statements` returns as
 * `value`, as in `returnedNames`: none for a `return` with no value.
 */
function namesOf(
  value: AnyJsAstNode | undefined,
  statements: readonly AnyJsAstNode[],
): ReturnedName[] {
  const returned = unwrap(value);
  if (returned?.kind === "JS_OBJECT_EXPRESSION") {
    const { names, opaque } = objectNames(returned);
    return opaque ? [...names, UNREADABLE] : names;
  }
  if (returned?.kind !== "JS_IDENTIFIER_EXPRESSION")
    return returned ? [UNREADABLE] : [];

  // `const o = {...}; o.pageInit = ...; return o;`. Anything else that names `o`
  // (`o[name] = ...`, `Object.assign(o, ...)`, a function that sets it) may add
  // entry points the rule cannot see, and so may `o` itself when it is not declared
  // here as an object (a parameter: a library returned whole), so names are hidden. A
  // `return o` inside a nested statement is such a statement too. When `o` is a function or
  // a class, no name is known: a library's own member can be named like an entry point
  // (`_.each = ...`).
  const variable = returned.text;
  const mentions = new RegExp(
    `(^|[^\\w$.])${escapeRegExp(variable)}(?![\\w$])`,
  );
  const names: ReturnedName[] = [];
  let declared = false;
  for (const s of statements) {
    if (s.kind === "JS_RETURN_STATEMENT") continue;
    if (
      isFunctionOrClass(s) &&
      s.children().find((c) => c.kind === "JS_IDENTIFIER_BINDING")?.text ===
        variable
    )
      return [UNREADABLE];
    if (s.kind === "JS_VARIABLE_STATEMENT") {
      const declarators = s.children()[0]?.children()[0]?.children() ?? [];
      for (const d of declarators) {
        const id = d.children().find((c) => c.kind === "JS_IDENTIFIER_BINDING");
        const initializer = d
          .children()
          .find((c) => c.kind === "JS_INITIALIZER_CLAUSE");
        const init = unwrap(initializer?.children()[0]);
        if (id?.text === variable) {
          if (isFunctionOrClass(init)) return [UNREADABLE];
          if (init?.kind !== "JS_OBJECT_EXPRESSION") {
            // It may replace an object declared before it (`var` twice), names and all.
            names.splice(0, names.length, UNREADABLE);
            continue;
          }
          declared = true;
          const { names: found, opaque } = objectNames(init);
          names.push(...found);
          if (opaque) names.push(UNREADABLE);
        } else if (initializer && mentions.test(initializer.text)) {
          names.push(UNREADABLE);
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
      else if (target && mentions.test(target.text)) {
        // `o = make()` may replace the object, names and all.
        if (target.text === variable) {
          if (isFunctionOrClass(right)) return [UNREADABLE];
          names.splice(0, names.length, UNREADABLE);
        }
        break;
      } else onlyOnObject = false;
      rest = bareValue(right);
      if (rest && isFunction(rest) && onlyOnObject) rest = undefined;
    }
    if (rest && mentions.test(rest.text))
      names.push(names.length === before ? UNREADABLE : undefined);
  }
  // A parameter (a library returned whole) or anything not declared here as an object.
  return declared ? names : [...names, UNREADABLE];
}
