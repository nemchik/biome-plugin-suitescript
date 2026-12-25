/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
// Reported: `post`. The script gives `get` a second argument.
const get = (params: unknown, options: unknown) => options;
const post = (body: unknown, options: unknown) => options;
const handlers = { get, post, put: (body: unknown) => handlers.get(body, 1) };
export = handlers;
