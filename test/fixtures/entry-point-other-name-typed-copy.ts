/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
import * as record from "N/record";
import { withLogging } from "./logging";

// Not reported: `post` has this function's type, but holds what `withLogging` returns.
const postImpl = (body: { id: number }, log: object) => {
	return record.load({ type: "customer", id: body.id });
};
const post: typeof postImpl = withLogging(postImpl);
// Reported: the type names the function, and the module exports it.
const doGet = (params: { id: number }, log: object) => {
	return record.load({ type: "customer", id: params.id });
};
export type Handler = typeof doGet;
export { doGet as get, post };
