// A call written over several lines: the message names it on one line.
define(["N/search", "N/record"], (search, record) => {
  const emails = (ids) =>
    ids.map((id) =>
      search
        .lookupFields({ columns: ["email"], id, type: "customer" }),
    );
  const load = async (ids) => {
    for (const id of ids) {
      await record
        .load // the promise version
        .promise({ id, type: "customer" });
    }
  };
  return { emails, load };
});
