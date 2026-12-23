import {
  type AnyJsAstNode,
  ast,
  type Binding,
  defineRule,
  type JsCallExpression,
  registerDiagnostic,
  type SemanticModel,
} from "@biomejs/runtime/plugin";
import { calleeText, descendants, isFunction } from "../lib/ast.ts";
import { sameKindAndText } from "../lib/bindings.ts";
import { entryPointsOf } from "../lib/entry-point-lookup.ts";
import { moduleCall } from "../lib/module-calls.ts";
import {
  callArguments,
  objectMembers,
  optionsObject,
  propertyKeyName,
  unquote,
} from "../lib/options.ts";
import { parametersOf } from "../lib/parameters.ts";
import { carriesValue, isPlus, isUntaggedTemplate } from "../lib/strings.ts";

// The options that pick which record, saved search, query or file a call acts on.
const TARGETS: Record<string, Record<string, string[]>> = {
  "N/file": { create: ["folder", "name"], delete: ["id"], load: ["id"] },
  "N/query": { load: ["id"] },
  "N/record": {
    copy: ["type", "id"],
    delete: ["type", "id"],
    load: ["type", "id"],
    submitFields: ["type", "id"],
    transform: ["fromType", "fromId"],
  },
  "N/search": {
    delete: ["id"],
    load: ["id", "type"],
    lookupFields: ["type", "id"],
  },
};

// An entry point's first parameter, by script type: a Suitelet's context, or the
// parameters or body a RESTlet receives.
const ENTRY_POINTS: Record<string, { type: string; level: Level }> = {
  delete: { level: "params", type: "Restlet" },
  get: { level: "params", type: "Restlet" },
  onRequest: { level: "context", type: "Suitelet" },
  post: { level: "params", type: "Restlet" },
  put: { level: "params", type: "Restlet" },
};

/** How far into the request an expression reaches; `value` is something the caller sent. */
type Level = "context" | "request" | "params" | "value";

function step(level: Level | undefined, key: string): Level | undefined {
  if (level === "context") return key === "request" ? "request" : undefined;
  if (level === "request") return key === "parameters" ? "params" : undefined;
  return level && "value";
}

/** The options of a call that select what it acts on, if it is one. */
function targetOptions(
  call: JsCallExpression,
  model: SemanticModel,
): string[] | undefined {
  const target = moduleCall(call, model);
  return target && TARGETS[target.module]?.[target.fn];
}

/**
 * What `fn`'s first parameter holds when `fn` is an entry point of the file's script types:
 * the declared `@NScriptType` when it is valid, else the types its entry points imply
 * (RESTlet entry points are generic, so an untagged RESTlet is not recognised).
 */
function parameterLevel(
  fn: AnyJsAstNode,
  model: SemanticModel,
): Level | undefined {
  const isWanted = (name: string) => Object.hasOwn(ENTRY_POINTS, name);
  for (const { file, name } of entryPointsOf(fn, model, isWanted)) {
    const entry = ENTRY_POINTS[name];
    if (entry && file.scriptTypes?.some((t) => t.name === entry.type))
      return entry.level;
  }
  return undefined;
}

// Casts that change a value's type but not who chose it: `Number(p.folder)` is still
// the caller's folder.
const CASTS = new Set([
  "Number",
  "String",
  "parseInt",
  "parseFloat",
  "Number.parseInt",
  "Number.parseFloat",
]);

/** The value a cast call (`Number(x)`, `parseInt(x, 10)`) converts, if it is one. */
function castValue(node: AnyJsAstNode | undefined): AnyJsAstNode | undefined {
  if (node?.kind !== "JS_CALL_EXPRESSION") return undefined;
  if (!CASTS.has(calleeText(node))) return undefined;
  return callArguments(node)[0];
}

/**
 * Whether a read is the value of an option {@link targetOptions} checks: directly,
 * inside a `+` or template literal there, or in such an expression that initialises
 * a variable whose every read is one too (`const path = dir + name; file.load({ id: path })`).
 */
function isTargetOption(
  reference: AnyJsAstNode,
  model: SemanticModel,
  depth = 0,
): boolean {
  let node = reference;
  let climbed = false; // whether the walk left the bare reference
  for (const ancestor of reference.ancestors()) {
    if (
      ancestor.kind === "JS_IDENTIFIER_EXPRESSION" ||
      carriesValue(ancestor) ||
      isPlus(ancestor) ||
      sameKindAndText(castValue(ancestor), node)
    ) {
      node = ancestor;
      climbed = true;
      continue;
    }
    if (
      ancestor.kind === "JS_CALL_ARGUMENT_LIST" &&
      sameKindAndText(castValue(ancestor.parent), node)
    )
      continue;
    if (ancestor.kind === "JS_INITIALIZER_CLAUSE" && depth < 3) {
      const declarator = ancestor.parent;
      const id = declarator?.children()[0];
      if (declarator?.kind !== "JS_VARIABLE_DECLARATOR") return false;
      if (id?.kind !== "JS_IDENTIFIER_BINDING" || !climbed) return false;
      const binding = model.asBinding(id);
      const reads = binding?.allReads() ?? [];
      return (
        reads.length > 0 &&
        reads.every((r) => isTargetOption(r.syntax(), model, depth + 1))
      );
    }
    break;
  }
  const call = node.ancestors().find((a) => a.kind === "JS_CALL_EXPRESSION");
  return !!call && !!targetOptions(call, model);
}

/** The level a parameter or variable holds, following destructuring. */
function bindingLevel(
  binding: Binding,
  model: SemanticModel,
): Level | undefined {
  const keys: string[] = [];
  let node: AnyJsAstNode = binding.syntax();
  for (;;) {
    const parent: AnyJsAstNode | undefined = node.parent;
    if (parent?.kind === "JS_OBJECT_BINDING_PATTERN_SHORTHAND_PROPERTY") {
      keys.unshift(node.text);
    } else if (parent?.kind === "JS_OBJECT_BINDING_PATTERN_PROPERTY") {
      keys.unshift(unquote(parent.member?.text ?? ""));
    } else {
      break;
    }
    const pattern: AnyJsAstNode | undefined = parent.parent?.parent;
    if (pattern?.kind !== "JS_OBJECT_BINDING_PATTERN") return undefined;
    node = pattern;
  }
  const holder = node.parent;
  let level: Level | undefined;
  if (holder?.kind === "JS_VARIABLE_DECLARATOR") {
    const init = holder.initializer?.children()[0];
    level = init && expressionLevel(init, model);
  } else {
    const fn: AnyJsAstNode | undefined = !holder
      ? undefined
      : isFunction(holder)
        ? holder
        : holder?.kind === "JS_FORMAL_PARAMETER"
          ? holder.ancestors().find(isFunction)
          : undefined;
    const first =
      holder?.kind !== "JS_FORMAL_PARAMETER" ||
      (!!fn && sameKindAndText(parametersOf(fn)[0], holder));
    if (fn && first) level = parameterLevel(fn, model);
  }
  for (const key of keys) level = step(level, key);
  return level;
}

/**
 * How far into the request an expression reaches. A variable holding a value is
 * assumed checked when it is read anywhere but in the options of a call this rule
 * checks (an `if`, a `parseInt`, a validator), since the order of reads can't be seen.
 */
function expressionLevel(
  expression: AnyJsAstNode,
  model: SemanticModel,
): Level | undefined {
  let node = expression;
  for (;;) {
    const inner =
      node.kind === "JS_PARENTHESIZED_EXPRESSION"
        ? node.children()[0]
        : castValue(node);
    if (!inner) break;
    node = inner;
  }
  if (node.kind === "JS_STATIC_MEMBER_EXPRESSION") {
    const [object, member] = node.children();
    return object && member
      ? step(expressionLevel(object, model), member.text)
      : undefined;
  }
  if (isPlus(node) || isUntaggedTemplate(node)) {
    // A string built around a request value still carries it (OSCP-029's path).
    const parts =
      node.kind === "JS_TEMPLATE_EXPRESSION"
        ? [...descendants(node)].filter(
            (d) =>
              d.parent?.kind === "JS_TEMPLATE_ELEMENT" &&
              d.kind !== "JS_TEMPLATE_CHUNK_ELEMENT",
          )
        : node.children();
    return parts.some((part) => expressionLevel(part, model) === "value")
      ? "value"
      : undefined;
  }
  if (node.kind === "JS_COMPUTED_MEMBER_EXPRESSION") {
    const object = node.children()[0];
    return object ? step(expressionLevel(object, model), "*") : undefined;
  }
  const reference =
    node.kind === "JS_IDENTIFIER_EXPRESSION" ? node.children()[0] : node;
  if (reference?.kind !== "JS_REFERENCE_IDENTIFIER") return undefined;
  const binding = model.binding(reference);
  if (!binding) return undefined;
  const level = bindingLevel(binding, model);
  if (
    level === "value" &&
    binding.allReads().some((r) => !isTargetOption(r.syntax(), model))
  ) {
    return undefined;
  }
  return level;
}

// Tier 1: Oracle's OWASP skill. OSCP-016 (SKILL.md, Critical): "When a RESTlet or
// Suitelet accepts a record ID from the request and loads that record without
// verifying the caller is authorized for it, any authenticated user can access any
// record by guessing or enumerating IDs"; its bad example is
// `record.load({ type: 'salesorder', id: requestParams.orderId })`. OSCP-029
// (Critical): "If a file path or name accepted from the request contains `../`
// sequences, an attacker can escape the intended directory and access arbitrary
// files." Its BAD sample builds `'/SuiteScripts/uploads/' + fileName` from the
// request and loads it, so a `+` or template literal around a request value still
// carries it; its GOOD sample sanitises the name through a call first. The quick
// reference rates the same pitfalls High (P02 "Unvalidated input passed to record
// operations", P15 path traversal, P36 IDOR; C-035), and references/04, 07
// (`file.load({ id: fileId }) // No access check`) and 08 repeat them. Critical and
// High are `error` (ADR 0013). (OSCP-020, a search with no entity filter, is not what
// this rule detects.) references/07-file-upload-download.md carries the same pitfall
// to where a file is written: its BAD "Allowing arbitrary folder selection" passes
// `folder: folderId // User-controlled folder ID` to `file.create`, and "BAD: Using
// user-supplied filename directly" passes `name: userFilename, // Could be:
// "../../malicious.html" or "file\x00.txt.exe"`; its GOOD sample takes the folder
// from a script parameter and sanitises the name. So `file.create`'s `folder` and
// `name` are reported like a load's `id`, and so is `file.delete`'s `id`, the
// destructive form of OSCP-016's IDOR (references/07's own `file.delete` deletes ids
// from a search, which this rule never reports). A file loaded and then deleted is
// already reported at the `file.load`. A request-driven `name` gets its own message,
// which quotes the skill and claims nothing about where such a name puts the file.
// Verified (C-047, docs/verification/results/file-create-name-traversal.md): on
// 2026.2 `file.create` keeps `../`, `..\` and `/` in a name literally and saves the
// file in `folder`, so a name cannot leave its folder; the skill's advice to
// sanitise it still stands, since the caller picks the name. The skill's own OSCP-021 example, references/04's Example 8
// and references/05's GOOD example load `id: context.request.parameters.id` without
// a check: code samples, not advice (C-039). Tier 0: docs/adr/0005-guessing-rules-are-in-no-preset.md. It
// can't see a check made elsewhere (a role, an ownership test after the load, the
// deployment's audience), so no preset includes it. It reports the `type` or `id`
// of `record.load`, `copy`, `transform`, `submitFields` and `delete`, of
// `search.load`, `lookupFields` and `delete`, of `query.load`, of `file.load` and
// `file.delete`, and the `folder` or `name` of `file.create`, when it is read straight from a Suitelet's `context.request.parameters` or a
// RESTlet entry point's argument, directly, through destructuring, inside a `+` or
// template literal (untagged: a tagged one is a call), through a cast (`Number`,
// `String`, `parseInt`, `parseFloat`), or through a variable that is not read anywhere else. Any other
// read of that variable (an `if`, a validator, even a `log` call) counts as a check,
// since the order of reads can't be seen: references/04's GOOD samples escape only
// that way. The script type is the declared
// `@NScriptType`, or inferred from the returned entry points when there is no tag
// (RESTlet entry points are generic, so an untagged RESTlet is skipped), and an entry point
// is a function with its name or one the module returns under it (`entryPointsOf`). Reporting
// it is a recommendation; the one platform question, whether a `name` can leave its
// folder, is C-047 above (it cannot) and no message depends on it.
const MESSAGES: Record<string, string> = {
  folder:
    "The file's folder comes straight from the request, so any caller picks the folder the file is saved in; use a folder set by the script, such as a script parameter.",
  name: "The file's name comes straight from the request, so any caller picks it, and Oracle's OWASP skill warns it could be ../../malicious.html or file\\x00.txt.exe; sanitise it (strip any path, null bytes and extra extensions) and make it unique to prevent collisions.",
};

export const noRequestDrivenAccess = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const keys = targetOptions(node, model);
    const options = keys && optionsObject(node);
    if (!options) return;
    for (const member of objectMembers(options)) {
      let key: string | undefined;
      let value: AnyJsAstNode | undefined;
      if (member.kind === "JS_PROPERTY_OBJECT_MEMBER") {
        key = propertyKeyName(member);
        value = member.children()[1];
      } else if (member.kind === "JS_SHORTHAND_PROPERTY_OBJECT_MEMBER") {
        key = member.text;
        value = member.children()[0];
      }
      if (
        key &&
        value &&
        keys.includes(key) &&
        expressionLevel(value, model) === "value"
      ) {
        registerDiagnostic(
          value,
          "error",
          MESSAGES[key] ??
            `The ${key} comes straight from the request, so any caller can act on any record or file the deployment's role can reach; validate it and check the caller may use it first.`,
        );
      }
    }
  },
});
