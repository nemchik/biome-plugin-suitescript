// ES imports and re-exports of a built-in module named with `.js`: reported, except those
// that load nothing by default (`verbatimModuleSyntax` keeps `N/search.js`). An own module keeps its extension, which the build reads.
import type { File } from "N/file.js";
import * as record from "N/record.js";
import { type Column } from "N/search.js";
import "N/log.js";
import { helper } from "./helper.js";
import * as bogus from "N/bogus.js";
export { load } from "N/config.js";

declare module "ambient" {
  export * from "N/url.js";
}

export const run = (file: File, column: Column) =>
  helper(bogus, record, file, column);
