// What an expression holds, traced to where a script gets it: an N/ module, an object one of
// its functions returns (`query.create()`), or one NetSuite passes to an entry point
// (`context.form`).
import type {
  AnyJsAstNode,
  Binding,
  SemanticModel,
} from "@biomejs/runtime/plugin";
import { calledMember } from "./ast.ts";
import {
  bareValue,
  bindingOf,
  declarationKind,
  initializerOf,
  isDeclaredOnce,
  redeclarations,
  sameNameAround,
} from "./bindings.ts";
import { entryPointsOf } from "./entry-point-lookup.ts";
import { moduleOfDeclaration, moduleOfReceiver } from "./module-calls.ts";
import { isAtModuleLevel } from "./module-functions.ts";
import { callArguments, objectMembers, stringValue } from "./options.ts";
import { type KeyPath, type PathRead, pathRead } from "./parameter-read.ts";
import { isModuleRequire, requiredModule } from "./require-calls.ts";

type Members = Readonly<Record<string, string>>;

const SUBLISTS: Members = {
  addSublist: "N/ui/serverWidget.Sublist",
  getSublist: "N/ui/serverWidget.Sublist",
};

/** What the methods of a module or an object return, from the type definitions. */
const RETURNS: Readonly<Record<string, Members>> = {
  "N/query": { create: "N/query.Query", load: "N/query.Query" },
  // A join gives a Component, which has the same methods.
  "N/query.Query": {
    autoJoin: "N/query.Query",
    join: "N/query.Query",
    joinFrom: "N/query.Query",
    joinTo: "N/query.Query",
  },
  "N/ui/serverWidget": {
    createAssistant: "N/ui/serverWidget.Assistant",
    createForm: "N/ui/serverWidget.Form",
    createList: "N/ui/serverWidget.List",
  },
  "N/ui/serverWidget.Assistant": SUBLISTS,
  "N/ui/serverWidget.Form": {
    ...SUBLISTS,
    insertSublist: "N/ui/serverWidget.Sublist",
  },
};

/** What the properties of an object hold. An entry point's name stands for its context. */
const HOLDS: Readonly<Record<string, Members>> = {
  beforeLoad: { form: "N/ui/serverWidget.Form" },
  "N/query.Query": { root: "N/query.Query" },
  onAction: { form: "N/ui/serverWidget.Form" },
  onRequest: { response: "N/http.ServerResponse" },
};

/** The script type of each entry point whose context is in `HOLDS`. */
const CONTEXT_TYPES: Members = {
  beforeLoad: "UserEventScript",
  onAction: "WorkflowActionScript",
  onRequest: "Suitelet",
};

/** What an expression says about a variable it is given to when it holds no object: `null`, `{}`. */
const NOTHING = Symbol("nothing");

/** A type, NOTHING, or undefined for what is not traced. */
type Traced = string | typeof NOTHING | undefined;

/** What one question remembers. */
interface Trace {
  model: SemanticModel;
  /** The type of each variable met, as far as it is known, so that `a = b; b = a` ends. */
  variables: Map<string, Traced>;
  /** How many calls and variables the trace is inside. */
  depth: number;
}

const MAX_DEPTH = 10;

function lookUp(
  table: Readonly<Record<string, Members>>,
  type: Traced,
  member: string | undefined,
): string | undefined {
  const members =
    typeof type === "string" && Object.hasOwn(table, type)
      ? table[type]
      : undefined;
  return members && member && Object.hasOwn(members, member)
    ? members[member]
    : undefined;
}

/** The one type of several values, each traced when it is asked for; undefined when they differ. */
function commonType(first: Traced, others: Iterable<Traced>): Traced {
  let common = first;
  for (const type of others) {
    if (common === undefined) return undefined;
    if (type === NOTHING) continue;
    if (common !== NOTHING && type !== common) return undefined;
    common = type;
  }
  return common;
}

/** The entry point in `HOLDS` that NetSuite calls `fn` as. */
const contextOf = (
  fn: AnyJsAstNode,
  model: SemanticModel,
): string | undefined =>
  entryPointsOf(
    fn,
    model,
    (name) => Object.hasOwn(CONTEXT_TYPES, name),
    // Its own name says it only for an export, or when the returned names cannot be read.
    (name, file) =>
      isAtModuleLevel(fn) &&
      (file.esScript || !file.returnedNames) &&
      file.mayBeEntryPoint(name),
  ).find(({ file, name }) =>
    file.scriptTypes?.some((type) => type.name === CONTEXT_TYPES[name]),
  )?.name;

/**
 * The module of the parameter that `var s = s || {}` keeps: Biome's model binds the second
 * `s` to the variable, which has no value yet.
 */
function moduleOfKeptParameter(
  { start, through }: PathRead,
  model: SemanticModel,
): string | undefined {
  const variable = through.at(-1)?.binding;
  if (
    !variable ||
    start.kind !== "JS_LOGICAL_EXPRESSION" ||
    start.operatorToken === "&&" ||
    bareValue(start.left)?.text !== variable.syntax().text
  )
    return undefined;
  const parameter = sameNameAround(variable, model);
  return parameter && moduleOfDeclaration(parameter.syntax());
}

/** Whether a declaration without an initializer gives no value: `let form;`, not a loop's. */
const isEmptyDeclaration = (declaration: AnyJsAstNode | undefined): boolean =>
  !!declarationKind(declaration) &&
  declaration?.parent?.parent?.kind === "JS_VARIABLE_DECLARATOR_LIST";

/** What the expression that a path starts from holds. */
function typeAtStart({ fn, start }: PathRead, trace: Trace): Traced {
  const { model } = trace;
  switch (start.kind) {
    case "JS_IDENTIFIER_EXPRESSION": {
      const module =
        moduleOfReceiver(start, model) ?? requiredModule(start, model);
      if (module) return module;
      if (fn) return contextOf(fn, model);
      const declaration = bindingOf(start, model)?.syntax();
      return isEmptyDeclaration(declaration) ||
        (!declaration && start.text === "undefined")
        ? NOTHING
        : undefined;
    }
    case "JS_NULL_LITERAL_EXPRESSION":
      return NOTHING;
    case "JS_OBJECT_EXPRESSION":
      return objectMembers(start).length === 0 ? NOTHING : undefined;
    case "JS_CALL_EXPRESSION": {
      if (isModuleRequire(start, model))
        return stringValue(callArguments(start)[0]);
      const { callee } = start;
      return callee?.kind === "JS_STATIC_MEMBER_EXPRESSION"
        ? lookUp(RETURNS, typeOf(callee.object, trace), calledMember(start))
        : undefined;
    }
    case "JS_CONDITIONAL_EXPRESSION":
      return commonType(typeOf(start.consequent, trace), [
        typeOf(start.alternate, trace),
      ]);
    case "JS_LOGICAL_EXPRESSION": {
      if (start.operatorToken === "&&") return undefined;
      // An object is never falsy, so `form || other` is `form`.
      const left = typeOf(start.left, trace);
      return left === NOTHING ? typeOf(start.right, trace) : left;
    }
    default:
      return undefined;
  }
}

/** The operators that give a variable their right side, or leave the object it holds. */
const ASSIGNS = ["=", "||=", "??="];

/** What each assignment, and each declaration after the first, gives a variable. */
function* givenTypes(
  declarations: readonly Binding[],
  trace: Trace,
): Generator<Traced> {
  for (const declaration of declarations) {
    if (declarations.length > 1) {
      const value = initializerOf(declaration.syntax());
      if (value) yield typeOf(value, trace);
      else if (!isEmptyDeclaration(declaration.syntax())) yield undefined;
    }
    for (const write of declaration.allWrites()) {
      const assignment = write.syntax().parent;
      yield assignment?.kind === "JS_ASSIGNMENT_EXPRESSION" &&
      ASSIGNS.includes(assignment.operatorToken ?? "")
        ? typeOf(assignment.right, trace)
        : undefined;
    }
  }
}

/** The one type a variable that starts as `first` holds, whatever else gives it a value. */
function typeOfVariable(
  variable: Binding,
  first: Traced,
  isKept: boolean,
  trace: Trace,
): Traced {
  const { model, variables } = trace;
  const once = isKept || isDeclaredOnce(variable, model);
  if (once && variable.allWrites().length === 0) return first;
  // Neither a binding nor a node is one object, and neither has a position.
  const declaration = variable.syntax();
  const key = [
    declaration.parent?.text,
    declaration.ancestors().length,
    variable.allReads().length,
    variable.allWrites().length,
  ].join("\0");
  if (variables.has(key)) return variables.get(key);
  variables.set(key, first);
  let type = first;
  for (const given of givenTypes(
    once ? [variable] : redeclarations(variable, model),
    trace,
  )) {
    type = commonType(type, [given]);
    variables.set(key, type);
    if (type === undefined) break;
  }
  return type;
}

function typeOf(node: AnyJsAstNode | undefined, trace: Trace): Traced {
  const { depth, model } = trace;
  const read = depth > MAX_DEPTH ? undefined : pathRead(node, model, bareValue);
  if (!read) return undefined;
  const inside = { ...trace, depth: depth + 1 };
  const kept = moduleOfKeptParameter(read, model);
  let type = kept ?? typeAtStart(read, inside);
  let walked = 0; // how many keys of the path `type` is at
  const walkTo = (path: KeyPath): void => {
    for (const key of path.slice(walked)) type = lookUp(HOLDS, type, key);
    walked = path.length;
  };
  const atStart = read.fn ? undefined : bindingOf(read.start, model);
  const variables = [
    ...read.through,
    ...(atStart ? [{ binding: atStart, path: [] }] : []),
  ].reverse(); // from the start of the path
  for (const [i, { binding, path }] of variables.entries()) {
    walkTo(path);
    if (type === undefined) return undefined;
    type = typeOfVariable(binding, type, !!kept && i === 0, inside);
  }
  walkTo(read.path);
  return type;
}

/**
 * What `node` holds: a module, by its name (`N/query`), or an object, by its module and the
 * name its type has there (`N/query.Query`). Undefined for anything not traced to its module:
 * a helper function's parameter, a member of `this`, what a function of the file returns, or a
 * variable that may hold something else too.
 */
export function tracedObject(
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
): string | undefined {
  const type = typeOf(node, { depth: 0, model, variables: new Map() });
  return type === NOTHING ? undefined : type;
}
