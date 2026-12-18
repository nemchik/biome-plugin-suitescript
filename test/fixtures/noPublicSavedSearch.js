/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/search"], (search) => {
  const onRequest = () => {
    // Reported: a new saved search made public.
    const created = search.create({
      type: search.Type.TRANSACTION,
      title: "Open orders",
      id: "customsearch_open_orders",
      isPublic: true,
    });
    created.save();

    // Reported: an existing search made public.
    const loaded = search.load({ id: "customsearch_open_orders" });
    loaded.isPublic = true;
    loaded.save();

    // Not reported: private, or an option of another call.
    search.create({ type: search.Type.CUSTOMER, isPublic: false });
    loaded.isPublic = false;
    const settings = { isPublic: true };
    return settings;
  };
  return { onRequest };
});
