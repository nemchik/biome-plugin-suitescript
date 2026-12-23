// N/log as a default import beside named or namespace ones.
import log, { debug } from "N/log";

export const onRequest = () => {
  log.audit("title"); // reported
  log.audit({ title: "title", details: debug });
};
