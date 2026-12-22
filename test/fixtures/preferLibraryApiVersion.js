// An untagged custom module: requireApiVersion leaves it alone, preferLibraryApiVersion reports it.
define(["N/record"], (record) => {
  function load(id) {
    return record.load({ type: "customer", id });
  }
  return { load };
});
