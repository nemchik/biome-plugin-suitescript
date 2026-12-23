/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
import * as record from "N/record";

// Reported: a caught error is `unknown` in TypeScript, so its text is read through a cast.
export async function get(params: { id: string }) {
  try {
    return record.load({ type: "customer", id: params.id }).toJSON();
  } catch (e) {
    if (params.id) return (e as Error).toString();
    return { error: `Failed: ${e}` };
  }
}

// Not reported: the message through a cast.
export const post = (body: { id: string }) => {
  try {
    return record.load({ type: "customer", id: body.id }).toJSON();
  } catch (e) {
    return "Failed: " + (e as Error).message;
  }
};
