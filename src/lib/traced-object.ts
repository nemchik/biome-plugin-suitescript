// What an expression holds, traced to where a script gets it: an N/ module, an object one of
// its functions returns (`query.create()`), or one NetSuite passes to an entry point
// (`context.form`).
import {
  type AnyJsAstNode,
  type Binding,
  type JsCallExpression,
  nodeKinds,
  type SemanticModel,
} from "@biomejs/runtime/plugin";
import { calledMember, withoutPromise } from "./ast.ts";
import {
  bareValue,
  bindingOf,
  declarationKind,
  initializerOf,
  isGivenOnce,
  redeclarations,
} from "./bindings.ts";
import { entryPointsOf } from "./entry-point-lookup.ts";
import { perFile } from "./file.ts";
import { moduleOfReceiver } from "./module-calls.ts";
import { isAtModuleLevel } from "./module-functions.ts";
import { callArguments, stringValue } from "./options.ts";
import { type PathRead, pathRead } from "./parameter-read.ts";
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
  "N/render": { create: "N/render.TemplateRenderer" },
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

/**
 * What the properties of an object or a module hold. An entry point's name stands for its context.
 */
const HOLDS: Readonly<Record<string, Members>> = {
  beforeLoad: { form: "N/ui/serverWidget.Form" },
  "N/query": { runSuiteQLPaged: "N/query.runSuiteQLPaged" },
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

/** How many calls and reassigned variables an object is traced through. */
const MAX_DEPTH = 5;

/**
 * How many assignments to a name in a file, or declarations of one variable, are read. Each
 * call on the variable reads them all again, so one with more is not traced.
 */
const MAX_VALUES = 10;

const ASSIGNED_NAMES = nodeKinds("JS_IDENTIFIER_ASSIGNMENT");

/** The names the file around a node assigns more than `MAX_VALUES` times, in whatever scopes. */
const oftenAssigned = perFile((root) => {
  const times = new Map<string, number>();
  for (const { text } of root.descendants(ASSIGNED_NAMES))
    times.set(text, (times.get(text) ?? 0) + 1);
  return new Set(
    [...times].filter(([, n]) => n > MAX_VALUES).map(([name]) => name),
  );
});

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
    // Its own name says it only for an export, or when the returned names cannot be read.
    (name, file) =>
      isAtModuleLevel(fn) &&
      (file.esScript || !file.returnedNames) &&
      file.mayBeEntryPoint(name),
  ).find(({ file, name }) =>
    file.scriptTypes?.some((type) => type.name === CONTEXT_TYPES[name]),
  )?.name;

/** Whether a declaration without an initializer gives no value: `let form;`, not a loop's. */
const isEmptyDeclaration = (declaration: AnyJsAstNode | undefined): boolean =>
  !!declarationKind(declaration) &&
  declaration?.parent?.parent?.kind === "JS_VARIABLE_DECLARATOR_LIST";

/** What the expression that a path starts from holds. */
function typeAtStart(
  { fn, start }: PathRead,
  model: SemanticModel,
  depth: number,
): string | undefined {
  if (start.kind === "JS_IDENTIFIER_EXPRESSION")
    return (
      moduleOfReceiver(start, model) ??
      requiredModule(start, model) ??
      (fn && contextOf(fn, model))
    );
  if (start.kind !== "JS_CALL_EXPRESSION") return undefined;
  if (isModuleRequire(start, model))
    return stringValue(callArguments(start)[0]);
  const { callee } = start;
  return callee?.kind === "JS_STATIC_MEMBER_EXPRESSION"
    ? lookUp(RETURNS, typeOf(callee.object, model, depth), calledMember(start))
    : undefined;
}

/** The operators that give a variable their right side, or leave the object it holds. */
const ASSIGNS = ["=", "||=", "??="];

/**
 * Each value but `null` that a variable gets from its declarations and assignments; undefined
 * for one that is not read.
 */
function valuesOf(declarations: Binding[]): (AnyJsAstNode | undefined)[] {
  return declarations
    .flatMap((declaration) => {
      const name = declaration.syntax();
      const assigned = declaration.allWrites().map((write) => {
        const assignment = write.syntax().parent;
        return assignment?.kind === "JS_ASSIGNMENT_EXPRESSION" &&
          ASSIGNS.includes(assignment.operatorToken ?? "")
          ? assignment.right
          : undefined;
      });
      const value = initializerOf(name);
      return value || !isEmptyDeclaration(name)
        ? [value, ...assigned]
        : assigned;
    })
    .filter((value) => value?.kind !== "JS_NULL_LITERAL_EXPRESSION");
}

/** The type that every value of a variable has. */
function typeOfVariable(
  variable: Binding,
  model: SemanticModel,
  depth: number,
): string | undefined {
  const declarations = redeclarations(variable, model);
  if (declarations.length > MAX_VALUES) return undefined;
  const [first, ...others] = valuesOf(declarations);
  const type = typeOf(first, model, depth);
  return type && others.every((value) => typeOf(value, model, depth) === type)
    ? type
    : undefined;
}

function typeOf(
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
  depth: number,
): string | undefined {
  const read = depth > MAX_DEPTH ? undefined : pathRead(node, model, bareValue);
  if (!read) return undefined;
  const start = read.fn ? undefined : bindingOf(read.start, model);
  const variables = [
    ...read.through,
    ...(start ? [{ binding: start, path: [] }] : []),
  ];
  // Asked first: `allWrites` takes as long as there are writes.
  if (
    variables.some(({ binding }) =>
      oftenAssigned(read.start).has(binding.syntax().text),
    )
  )
    return undefined;
  // The variable nearest to `node` that is given more than one value, or one later.
  const variable = variables.find(
    ({ binding }) => !isGivenOnce(binding, model),
  );
  const type = variable
    ? typeOfVariable(variable.binding, model, depth + 1)
    : typeAtStart(read, model, depth + 1);
  return read.path
    .slice(variable?.path.length ?? 0)
    .reduce<string | undefined>((held, key) => lookUp(HOLDS, held, key), type);
}

/** What `call` calls a method of, with or without `.promise`, as `tracedObject` names it. */
export function tracedReceiver(
  call: JsCallExpression,
  model: SemanticModel,
): string | undefined {
  const callee = withoutPromise(call.callee);
  return callee?.kind === "JS_STATIC_MEMBER_EXPRESSION"
    ? tracedObject(callee.object, model)
    : undefined;
}

/**
 * What `node` holds: a module, by its name (`N/query`), or an object, by its module and the
 * name its type has there (`N/query.Query`). Undefined for anything not traced to its module:
 * a helper function's parameter, a member of `this`, what a function of the file returns, or a
 * variable that may hold something else too.
 */
export const tracedObject = (
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
): string | undefined => typeOf(node, model, 0);
