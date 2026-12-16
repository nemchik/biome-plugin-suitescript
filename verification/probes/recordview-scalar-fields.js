/**
 * Does `recordView.viewItems` reject a scalar `fields`? The type definitions
 * require an array; the type definitions repository's `commerce-recordview`
 * verification saw `fields` as a single string throw. A rule for a scalar
 * where an array is required is `error` (spec #192, user story 75); this
 * confirms it with no setup.
 *
 * With no website or item ids passed, the array form is the control: if it
 * fails with the same error as the scalar form, the account lacks the feature
 * or the ids and nothing here is evidence; if only the scalar form fails on
 * the type of `fields`, the check comes before any lookup. Item id 1 is a
 * placeholder, not a known record. Output is shapes only.
 *
 * `N/commerce/recordView` is loaded with `require` inside `run()`, never as a
 * `define` dependency: in an account without SuiteCommerce a dependency that
 * fails to load would stop the whole runner from loading.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule requireArrayOption
 */
define([], () => ({
  run() {
    const result = {};
    const t = (key, fn) => {
      try {
        result[key] = fn();
      } catch (e) {
        result[key] = `THROWS: ${e.name}: ${e.message}`;
      }
    };
    t("engine", () => ({
      graal: typeof Graal,
      guess:
        typeof Object.prototype.toSource === "function"
          ? "2.0"
          : typeof Promise === "function"
            ? "2.1"
            : "unknown",
      promise: typeof Promise,
      toSource: typeof Object.prototype.toSource,
    }));
    let recordView;
    t("require(['N/commerce/recordView'])", () => {
      let called = "neither, before require returned";
      require(["N/commerce/recordView"], (module) => {
        recordView = module;
        called = "success";
      }, (e) => {
        called = `error: ${e?.name}: ${e?.message}`;
      });
      return called;
    });
    if (!recordView) return result;
    const shape = (r) => ({
      isArray: Array.isArray(r),
      keyCount: r && typeof r === "object" ? Object.keys(r).length : 0,
      typeof: typeof r,
    });
    t("viewItems, fields an array (control)", () =>
      shape(recordView.viewItems({ fields: ["itemid"], ids: [1] })),
    );
    t("viewItems, fields a string", () =>
      shape(recordView.viewItems({ fields: "itemid", ids: [1] })),
    );
    t("viewItems, ids a number", () =>
      shape(recordView.viewItems({ fields: ["itemid"], ids: 1 })),
    );
    return result;
  },
}));
