// Not reported: an ES module with no SuiteScript in it, whose objects have the same methods.
export function show(job, list) {
  job.run().each((row) => {
    list.push(row);
  });
}
export const send = (response) => response.setHeader({ name: "Server", value: "a" });
export const add = (grid, own) => grid.addColumn({ type: own.FieldType.SELECT });
export const page = (o) => o.form.addField({ id: "a" });
