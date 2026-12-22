import * as record from "N/record";

export const load = (id: number) => record.load({ type: "customer", id });
