const TYPESCRIPT = /\.[cm]?tsx?$/;

/**
 * Whether the linted file is a TypeScript source. NetSuite never parses one: it runs the
 * JavaScript the compiler writes from it, where `import`, `export` and (for an ES5
 * target) the newer syntax are gone, so rules about what NetSuite can parse skip it.
 */
export function isTypeScriptSource(filePath: string): boolean {
  return TYPESCRIPT.test(filePath);
}
