// A project's own `require`, and calls that load nothing. Nothing is reported.
import helper from "./helper.js";
export { other } from "./other.js";

const load = (require) => {
  require("main.js");
  require(["main.js"]);
  return import("./lazy.js");
};
function files(names) {
  const require = (name) => names.includes(name);
  return require("main.js");
}
helper.require("main.js");
load(files(["main.js"]));
