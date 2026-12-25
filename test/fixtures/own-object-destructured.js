/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["./own", "./tables"], ({ jobs, response }, { table, rows: { grid } }) => {
  const onRequest = (context) => {
    // Not reported: taken out of the project's own modules.
    jobs.run().each((row) => context.response.writeLine({ output: row.name }));
    response.setHeader({ name: "Server", value: "a" });
    if (table.findSublistLineWithValue("a") > 0) return;
    for (let i = 1; i <= grid.getLineCount(); i++) grid.show({ line: i });
    // Reported: the parameter of a helper, whatever its name.
    const show = (jobs) => jobs.run().each((row) => context.response.writeLine({ output: row.name }));
    show(context.jobs);
  };
  return { onRequest };
});
