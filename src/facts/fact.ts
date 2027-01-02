// What a fact is: an answer about a file, worked out the first time a rule reads it and then kept
// for every rule (ADR 0021).
import type { AnyJsAstNode, SemanticModel } from "@biomejs/runtime/plugin";

/**
 * The file a rule checks, or one script of a file that holds several (`.vue`). There is one
 * object for each, so a fact can keep its answer by it. Only src/facts/rule.ts makes one.
 *
 * It may hold only what follows from the path and the text: two scripts of one file with the same
 * text can share it. So it has no source language, which can differ between those two.
 */
export interface File {
  readonly path: string;
  readonly root: AnyJsAstNode;
  /**
   * Whether the root is a whole module or script. A rule also runs on a `.d.ts` file and on each
   * expression of a `.vue` template, where this is false. So a rule that reports what a file
   * lacks, such as a tag, starts with `if (!file.isProgram) return;`.
   */
  readonly isProgram: boolean;
  /** Biome's semantic model of this root: which declaration a name refers to. */
  readonly model: SemanticModel;
}

/**
 * A fact: `workOut`, called once for each file, when a rule or another fact first reads it.
 * Every rule gets the same answer object, so nothing may change it: give it a `readonly` type.
 *
 * `workOut` may read other facts, but not one that reads this one. It must take no more than
 * linear time, and must not call itself for each level of the code: Biome's plugin runtime
 * refuses about 512 nested calls.
 */
export function fact<T>(workOut: (file: File) => T): (file: File) => T {
  const answers = new WeakMap<File, { readonly answer: T }>();
  return (file) => {
    let known = answers.get(file);
    if (!known) {
      known = { answer: workOut(file) };
      answers.set(file, known);
    }
    return known.answer;
  };
}
