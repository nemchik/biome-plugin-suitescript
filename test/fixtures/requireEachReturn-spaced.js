/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/search"], (search) => {
  const onRequest = () => {
    const ids = [];
    const results = search.create({ type: "customer" });
    // biome-ignore format: the space and the comment before the parentheses are the test
    results.run ().each((r) => { ids.push(r.id); }); // reported by requireEachReturn
    // biome-ignore format: as above
    results.run /* all */ ().each((r) => { ids.push(r.id); }); // reported by requireEachReturn
    // biome-ignore format: as above
    results.run ().each((r) => { ids.push(r.id); return true; });
  };
  return { onRequest };
});
