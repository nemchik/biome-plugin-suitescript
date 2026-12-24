// A local that reuses the name of the parameter of a `require` callback is not the module.
require(["N/record", "./store"], (record, store) => {
  for (const id of store.ids) record.load({ id }); // reported by noLookupInLoop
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
});
