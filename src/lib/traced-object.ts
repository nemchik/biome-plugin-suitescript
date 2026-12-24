// What an expression holds, traced to where a script gets it: an N/ module, an object one of
// its functions returns (`query.create()`), or one NetSuite passes to an entry point
// (`context.form`).
import type {
  AnyJsAstNode,
  Binding,
  JsLogicalExpression,
  SemanticModel,
} from "@biomejs/runtime/plugin";
import { calledMember } from "./ast.ts";
import {
  bareValue,
  declarationKind,
  isDeclaredOnce,
  sameNameAround,
} from "./bindings.ts";
import { entryPointsOf } from "./entry-point-lookup.ts";
import { moduleOfDeclaration, moduleOfReceiver } from "./module-calls.ts";
import { callArguments, stringValue } from "./options.ts";
import { type KeyPath, type PathRead, pathRead } from "./parameter-read.ts";
import { isModuleRequire, requiredModule } from "./require-calls.ts";

type Members = Readonly<Record<string, string>>;

const JOINS: Members = {
  autoJoin: "N/query.Component",
  join: "N/query.Component",
  joinFrom: "N/query.Component",
  joinTo: "N/query.Component",
};
const SUBLISTS: Members = {
  addSublist: "N/ui/serverWidget.Sublist",
  getSublist: "N/ui/serverWidget.Sublist",
};

/** What the methods of a module or an object return, from the type definitions. */
const RETURNS: Readonly<Record<string, Members>> = {
  "N/query": { create: "N/query.Query", load: "N/query.Query" },
  "N/query.Component": JOINS,
  "N/query.Query": JOINS,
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
  "N/query.Query": { root: "N/query.Component" },
  onAction: { form: "N/ui/serverWidget.Form" },
  onRequest: { response: "N/http.ServerResponse" },
};

/** The script type of each entry point whose context is in `HOLDS`. */
const CONTEXT_TYPES: Members = {
  beforeLoad: "UserEventScript",
  onAction: "WorkflowActionScript",
  onRequest: "Suitelet",
};

/** How many calls and assignments an object is traced through. */
const MAX_STEPS = 5;

function lookUp(
  table: Readonly<Record<string, Members>>,
  type: string | undefined,
  member: string | undefined,
): string | undefined {
  const members = type && Object.hasOwn(table, type) ? table[type] : undefined;
  return members && member && Object.hasOwn(members, member)
    ? members[member]
    : undefined;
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
    (name, file) => file.mayBeEntryPoint(name),
  ).find(({ file, name }) =>
    file.scriptTypes?.some((type) => type.name === CONTEXT_TYPES[name]),
  )?.name;

/** Whether `node` is `value || other` or `value ?? other`: `value`, when that is an object. */
const isDefault = (node: AnyJsAstNode): node is JsLogicalExpression =>
  node.kind === "JS_LOGICAL_EXPRESSION" &&
  (node.operatorToken === "||" || node.operatorToken === "??");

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
    !isDefault(start) ||
    bareValue(start.left)?.text !== variable.syntax().text
  )
    return undefined;
  const parameter = sameNameAround(variable, model);
  return parameter && moduleOfDeclaration(parameter.syntax());
}

/** What each assignment gives a variable; undefined for one not traced, or not a plain `=`. */
const assignedTypes = (
  variable: Binding,
  model: SemanticModel,
  steps: number,
): (string | undefined)[] =>
  variable.allWrites().map((write) => {
    const assignment = write.syntax().parent;
    return assignment?.kind === "JS_ASSIGNMENT_EXPRESSION" &&
      assignment.operatorToken === "="
      ? tracedObject(assignment.right, model, steps + 1)
      : undefined;
  });

/** What a variable holds that only assignments give a value (`let form;`). */
function assignedType(
  variable: Binding | undefined,
  model: SemanticModel,
  steps: number,
): string | undefined {
  if (
    !variable ||
    !declarationKind(variable.syntax()) ||
    !isDeclaredOnce(variable, model)
  )
    return undefined;
  const [first, ...others] = assignedTypes(variable, model, steps);
  return others.every((type) => type === first) ? first : undefined;
}

/** What the expression that a path starts from holds. */
function typeAtStart(
  { fn, start, through }: PathRead,
  model: SemanticModel,
  steps: number,
): string | undefined {
  switch (start.kind) {
    case "JS_IDENTIFIER_EXPRESSION": {
      const module =
        moduleOfReceiver(start, model) ?? requiredModule(start, model);
      if (module) return module;
      if (fn) return contextOf(fn, model);
      const name = start.name;
      return assignedType(name && model.binding(name), model, steps);
    }
    case "JS_NULL_LITERAL_EXPRESSION": // `let form = null;`
      return assignedType(through.at(-1)?.binding, model, steps);
    case "JS_CALL_EXPRESSION": {
      if (isModuleRequire(start, model))
        return stringValue(callArguments(start)[0]);
      const { callee } = start;
      return callee?.kind === "JS_STATIC_MEMBER_EXPRESSION"
        ? lookUp(
            RETURNS,
            tracedObject(callee.object, model, steps + 1),
            calledMember(start),
          )
        : undefined;
    }
    default:
      return isDefault(start)
        ? tracedObject(start.left, model, steps + 1)
        : undefined;
  }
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
  steps = 0,
): string | undefined {
  const read = steps > MAX_STEPS ? undefined : pathRead(node, model, bareValue);
  if (!read) return undefined;
  const kept = moduleOfKeptParameter(read, model);
  const type = kept ?? typeAtStart(read, model, steps);
  if (!type) return undefined;
  const typeAt = (path: KeyPath): string | undefined =>
    path.reduce(
      (from: string | undefined, key) => lookUp(HOLDS, from, key),
      type,
    );
  // The last one is the parameter that a module is bound to, which moduleOfReceiver reads.
  const isBoundModule =
    kept || (read.fn && !Object.hasOwn(CONTEXT_TYPES, type));
  const variables = isBoundModule ? read.through.slice(0, -1) : read.through;
  const holdNothingElse = variables.every(
    ({ binding, path }) =>
      isDeclaredOnce(binding, model) &&
      assignedTypes(binding, model, steps).every((t) => t === typeAt(path)),
  );
  return holdNothingElse ? typeAt(read.path) : undefined;
}
