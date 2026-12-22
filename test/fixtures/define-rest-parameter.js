// A rest parameter receives every module from its position on, so none is left over.
define(["N/record", "N/search", "N/log"], (...modules) => ({ modules }));
define(["N/record", "N/search", "N/log"], function (record, ...others) {
  return { record, others };
});
define(["N/record", "N/search"], (...[record, search]) => ({ record, search }));
// A destructured parameter still takes one place: N/search is left over here.
define(["N/record", "N/search"], ({ load }) => ({ load }));
// The second parameter has no dependency; the rest parameter after it is an empty array.
define(["N/record"], ({ load }, search, ...others) => ({ load, search, others }));
// The name after a destructured parameter belongs to the second dependency.
define(["N/record", "N/search"], ({ load }, srch) => ({ load, srch }));
