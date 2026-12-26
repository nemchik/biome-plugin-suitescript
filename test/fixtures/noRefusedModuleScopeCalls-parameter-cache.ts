/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// The same two calls in an ES module source, whose build puts them in the define callback.
import { getCache } from "N/cache";
import * as runtime from "N/runtime";
import { getCurrentScript as current } from "N/runtime";
import { settings } from "./lib";

export const store = getCache({ name: "a" }); // always runs
export const flag = current().getParameter({ name: "custscript_a" }) as string; // always runs
export const script: runtime.Script = runtime.getCurrentScript();
const limit = script.getParameter({ name: "custscript_b" }); // always runs
const lazy = current();

namespace Own {
  export const lazy = settings;
}
namespace Own {
  // The namespace's own lazy, from its other block.
  export const read = lazy.getParameter({ name: "custscript_a" });
}

export const onRequest = (): unknown[] => [
  limit,
  Own.read,
  lazy.getParameter({ name: "custscript_a" }),
  getCache({ name: "b" }),
];
