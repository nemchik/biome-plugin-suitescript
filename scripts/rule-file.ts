// A rule in one file (src/rules/<name>.ts) holds its data as its default export, by custom last: what
// scripts/rules/<name>.ts holds for a rule that is still in two files. The data is for the docs and
// the tests, so the build cuts it from the rule's compiled file, before it makes the bundles.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseSync } from "oxc-parser";

/** The module a rule's data gets its types and helpers from. The check may not use it. */
const SOURCES = /\/scripts\/sources\.[jt]s$/;

/**
 * A rule file's text, source or compiled, in two parts: `data` is the default export and the
 * import of scripts/sources.ts, each with the comments above it, and `check` is the rest. `data`
 * is undefined when the file has no default export.
 */
export function splitRule(
  file: string,
  text: string,
): { check: string; data: string | undefined } {
  const { body } = parseSync(file, text).program;
  if (!body.some(({ type }) => type === "ExportDefaultDeclaration")) {
    return { check: text, data: undefined };
  }
  let check = "";
  let data = "";
  let end = 0;
  const cut: string[] = [];
  const used = new Set<string>();
  for (const node of body) {
    const statement = text.slice(end, node.end);
    if (node.type === "ExportDefaultDeclaration") data += statement;
    else if (
      node.type === "ImportDeclaration" &&
      SOURCES.test(node.source.value)
    ) {
      data += statement;
      cut.push(...node.specifiers.map(({ local }) => local.name));
    } else {
      check += statement;
      // Visits every node of the statement. `this` is the node that holds the value.
      JSON.stringify(node, function (key, value) {
        // `o.name` and `{ name: 1 }` use no variable. `{ name }` has it as its value too.
        const isLabel = (key === "property" || key === "key") && !this.computed;
        if (value?.type === "Identifier" && !isLabel) used.add(value.name);
        // JSON has no BigInt.
        return typeof value === "bigint" ? String(value) : value;
      });
    }
    end = node.end;
  }
  // Without the import, only the line that uses the name would fail, and only in Biome.
  const lost = cut.filter((name) => used.has(name));
  if (lost.length > 0) {
    throw new Error(
      `${file}'s check uses ${lost.join(", ")} from scripts/sources.ts, which is not published. If it is a variable of the check's own, rename it.`,
    );
  }
  return { check: check + text.slice(end), data };
}

const splitFile = (path: string) => splitRule(path, readFileSync(path, "utf8"));

/** Whether a rule's file holds its data. */
export const holdsData = (path: string) => splitFile(path).data !== undefined;

// Node cannot load Biome's runtime, which the check imports, so the data is a module of its own.
const DATA = "?data";
registerHooks({
  load(url, context, nextLoad) {
    if (!url.endsWith(DATA)) return nextLoad(url, context);
    return {
      format: "module-typescript",
      shortCircuit: true,
      source: splitFile(fileURLToPath(url)).data ?? "",
    };
  },
});

/** What to import for the data in a rule's file. The data can use nothing else of that file. */
export const dataUrl = (path: string) => pathToFileURL(path).href + DATA;

/** Cuts the data from every compiled rule in a folder that has any. */
export function cutData(dir: string): void {
  for (const file of readdirSync(dir)) {
    const path = join(dir, file);
    const { check, data } = splitFile(path);
    if (data !== undefined) writeFileSync(path, check);
  }
}
