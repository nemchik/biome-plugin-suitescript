/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// getCache() and getCurrentScript().getParameter() at module scope
// (docs/verification/results/module-scope-parameter-and-cache.md). "always runs":
// noRefusedModuleScopeCalls reports it, and noModuleScopeInit leaves alone both the call and
// the getCurrentScript() it reads. "may not run": only noModuleScopeInit reports the line.
define(["N/cache", "N/runtime", "./lib"], (cache, runtime, lib) => {
  const store = cache.getCache({ name: "a" }); // always runs
  const flag = runtime.getCurrentScript().getParameter({ name: "custscript_a" }); // always runs
  const first = runtime.getCurrentScript()?.getParameter({ name: "custscript_a" }).split(",")[0]; // always runs

  // Through a const, whose getCurrentScript() is not a second report.
  const script = runtime.getCurrentScript();
  const a = script.getParameter({ name: "custscript_a" }); // always runs
  const b = lib.parse(script.getParameter({ name: "custscript_b" })); // always runs
  {
    const inner = script.getParameter({ name: "custscript_c" }); // always runs
    lib.use(inner);
  }

  // The other members of what getCurrentScript() gives are not reported.
  const plain = runtime.getCurrentScript(); // may not run
  const { id } = plain;
  const left = plain.getRemainingUsage();

  // Nor is a getParameter() of anything else reached from N/runtime.
  runtime.getCurrentSession().getParameter({ name: "custscript_a" }); // may not run
  runtime.getCurrentScript().bundleIds.getParameter(1); // may not run
  plain.bundleIds.getParameter(1);

  // Only read in an entry point, or in a function nothing calls here.
  const lazy = runtime.getCurrentScript(); // may not run
  const readLazy = () => lazy.getParameter({ name: "custscript_a" });
  function neverCalled() {
    cache.getCache({ name: "b" });
    return runtime.getCurrentScript().getParameter({ name: "custscript_a" });
  }

  // Where the call may not run, or its error is caught.
  const guarded = runtime.getCurrentScript(); // may not run
  try {
    guarded.getParameter({ name: "custscript_a" });
    cache.getCache({ name: "c" }); // may not run
  } catch (e) {
    lib.use(e);
  }
  if (lib.ready) runtime.getCurrentScript().getParameter({ name: "custscript_a" }); // may not run
  for (const name of lib.names) guarded.getParameter({ name });
  lib.ready && guarded.getParameter({ name: "custscript_a" });
  lib.hook?.(guarded.getParameter({ name: "custscript_a" }));

  // A name that another scope declares is not the const, nor the module.
  const shadowed = runtime.getCurrentScript(); // may not run
  {
    const shadowed = lib.settings;
    shadowed.getParameter({ name: "custscript_a" });
  }
  {
    const cache = lib.store;
    const runtime = lib.runtime;
    cache.getCache({ name: "d" });
    const script = runtime.getCurrentScript();
    script.getParameter({ name: "custscript_a" });
    runtime.getCurrentScript().getParameter({ name: "custscript_a" });
  }
  lib.each((shadowed) => shadowed.getParameter({ name: "custscript_a" }));

  // A variable that can hold another value is not followed.
  let changed = runtime.getCurrentScript(); // may not run
  changed = lib.settings;
  changed.getParameter({ name: "custscript_a" });

  // The project's own objects, with the same method names.
  lib.getCache({ name: "e" });
  lib.getCurrentScript().getParameter({ name: "custscript_a" });
  const own = lib.getCurrentScript();
  own.getParameter({ name: "custscript_a" });

  // A static member runs as the class is defined, the others when they are used.
  class Settings {
    static limit = script.getParameter({ name: "custscript_a" }); // always runs
    static {
      cache.getCache({ name: "f" }); // always runs
    }
    store = cache.getCache({ name: "g" });
    constructor() {
      this.flag = script.getParameter({ name: "custscript_a" });
    }
    get flags() {
      return runtime.getCurrentScript().getParameter({ name: "custscript_a" });
    }
    read() {
      return cache.getCache({ name: "h" });
    }
  }

  // Parameters of the callback that the file gives another value.
  runtime = lib.runtime;
  cache = lib.store;
  runtime.getCurrentScript().getParameter({ name: "custscript_a" });
  cache.getCache({ name: "j" });

  const onRequest = () => {
    const now = script.getParameter({ name: "custscript_a" });
    return [cache.getCache({ name: "i" }), now, readLazy(), neverCalled(), new Settings()];
  };
  lib.use([store, flag, first, a, b, id, left]);
  return { onRequest };
});
