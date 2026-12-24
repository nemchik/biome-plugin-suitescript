// A local that reuses the name of the parameter of a factory that a UMD wrapper passes to `define` is not the module.
(function (root, factory) {
  if (typeof define === "function" && define.amd)
    define(["N/record", "./store"], factory);
  else root.lib = factory(root.record, root.store);
})(this, function (record, store) {
  const read = (ids) => {
    for (const id of ids) record.load({ id }); // reported by noLookupInLoop
  };
  {
    const { record } = store;
    for (const id of store.ids) record.load({ id });
  }
  for (const record of store.all) record.load({ id: 1 });
  try {
    store.open();
  } catch (record) {
    for (const id of store.ids) record.load({ id });
  }
  return { read };
});
