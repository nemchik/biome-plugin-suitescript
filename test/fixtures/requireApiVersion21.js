// An untagged custom module: requireApiVersion leaves it alone, requireApiVersion21 reports it.
define(["N/record"], (record) => {
  function load(id) {
    return record.load({ type: "customer", id });
  }
  return { load };
});
