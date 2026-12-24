/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// "may not run": noModuleScopeApiCalls reports the governed call, or noModuleScopeInit the
// other one. "always runs": noRefusedModuleScopeCalls reports it.
define(["N/record", "N/search", "./lib"], (record, search, lib) => {
  let cached = null;
  const kept = { value: null };

  // What stands after an optional chain's ?. runs only when the value before it is there.
  lib.hook?.on(search.create({ type: "customer" })); // may not run
  lib.hook?.(search.create({ type: "customer" })); // may not run
  lib.hook?.[record.load({ type: "customer", id: 1 })]; // may not run
  lib.hook?.on[record.load({ type: "customer", id: 1 })]; // may not run
  lib.hook?.on.then(search.create({ type: "customer" })); // may not run
  lib.hook?.on().then().then(record.load({ type: "customer", id: 1 })); // may not run
  lib.hook?.on(lib.name(search.create({ type: "customer" }))); // may not run
  delete lib.hook?.[search.create({ type: "customer" })]; // may not run

  // What stands before it always runs, and so does what is outside the chain.
  search.create({ type: "customer" })?.run(); // always runs
  lib.on(search.create({ type: "customer" }))?.run(); // always runs
  lib[search.create({ type: "customer" })]?.run(); // always runs
  search?.create({ type: "customer" }); // always runs
  lib.on(lib.hook?.name, search.create({ type: "customer" })); // always runs
  (lib.hook?.on)(search.create({ type: "customer" })); // always runs

  // A logical assignment gives its value only when the name has none, or has one.
  cached ??= search.create({ type: "customer" }); // may not run
  cached ||= record.load({ type: "customer", id: 1 }); // may not run
  cached &&= search.create({ type: "customer" }); // may not run
  kept.value ??= lib.name(search.create({ type: "customer" })); // may not run
  kept[search.create({ type: "customer" })] ??= 1; // always runs
  kept.value = search.create({ type: "customer" }); // always runs
  kept.value += search.create({ type: "customer" }); // always runs

  // A break leaves the labelled block, and the code after that block still runs.
  setup: {
    search.create({ type: "customer" }); // always runs
    if (lib.ready) break setup;
    search.create({ type: "customer" }); // may not run
  }
  search.create({ type: "customer" }); // always runs
  outer: {
    inner: {
      if (lib.ready) break outer;
      if (lib.name) break inner;
      record.load({ type: "customer", id: 1 }); // may not run
    }
    search.create({ type: "customer" }); // may not run
  }
  same: {
    same2: {
      if (lib.ready) break same2;
    }
    for (const name of lib.names) {
      if (!name) continue;
      if (name === "x") break;
    }
    lib.each(() => {
      own: {
        break own;
      }
    });
    search.create({ type: "customer" }); // always runs
  }

  const onRequest = () => [cached, kept];
  return { onRequest };
});
