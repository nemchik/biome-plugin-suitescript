import * as log from "N/log";

export const beforeLoad = (context: { type: string }): void => {
  log.debug({ title: "", details: context.type }); // reported
  log.debug({ title: `Type ${context.type}`, details: "x" });
};
