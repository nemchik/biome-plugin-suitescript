// Every way to write the parameter that holds the module.
define(["N/record"], record => {
  const read = () => record.load("a", "b"); // reported by noPositionalOptions
  return { read };
});
define(["N/record"], (record) => {
  const read = () => record.load("a", "b"); // reported by noPositionalOptions
  return { read };
});
define(["N/record", "N/search"], (record: any, search?: any) => {
  const read = () => record.load("a", "b"); // reported by noPositionalOptions
  const find = () => search.load("a", "b"); // reported by noPositionalOptions
  return { find, read };
});
define(["N/record"], (record = {}) => {
  const read = () => record.load("a", "b"); // reported by noPositionalOptions
  return { read };
});
define(["N/record", "N/search"], function (record, ...others) {
  const read = () => record.load("a", "b"); // reported by noPositionalOptions
  return { others, read };
});
define("named", ["N/record"], async function record(record) {
  const read = () => record.load("a", "b"); // reported by noPositionalOptions
  return { read };
});
define(["N/record"], (record) => {
  record = record || {};
  const read = () => record.load("a", "b"); // reported by noPositionalOptions
  return { read };
});
// A class named in another parameter's default hides it there.
define(["N/record", "./store"], (record, store = class record {
  static first = record.load("a", "b");
}) => {
  const read = () => [store, record.load("a", "b")]; // reported by noPositionalOptions
  return { read };
});
