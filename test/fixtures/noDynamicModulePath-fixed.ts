// TypeScript forms of a module name fixed in the source. Nothing is reported.
import * as log from "N/log";

declare const require: (names: readonly string[], ready: () => void) => void;

const NAMES = ["N/record", "N/search"] as const;
const CHECKED = ["N/record"] satisfies string[];
const TYPED: string[] = ["N/record"];
const NAME = "N/file" as const;
const ASSERTED = <const>["N/email"];

export const load = () => {
  const ready = () => log.debug("ready", "");
  require(NAMES, ready);
  require(CHECKED, ready);
  require(TYPED, ready);
  require([NAME], ready);
  require(ASSERTED, ready);
  require(["N/record"] as const, ready);
};
