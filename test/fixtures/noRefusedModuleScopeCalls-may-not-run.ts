/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import * as record from "N/record";
import * as lib from "./lib";

// A non-null assertion leaves an optional chain one chain.
lib.hook?.on!.then(record.load({ type: "customer", id: 1 })); // may not run
lib.hook!.on(record.load({ type: "customer", id: 1 })); // always runs

export const onRequest = (): void => {};
