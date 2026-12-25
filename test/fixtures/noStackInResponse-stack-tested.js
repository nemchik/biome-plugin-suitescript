/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(["N/log", "N/record", "./own"], (logger, record, own) => {
  // Not reported: the stack, or the error as JSON, is only tested or logged.
  const get = (params) => {
    try {
      return record.load({ type: params.type, id: params.id }).toJSON();
    } catch (e) {
      if (params.a) return { ok: e.stack ? 1 : 0, j: JSON.stringify(e) ? 1 : 2 };
      if (params.b) return { lines: e.stack.length, own: e.stack.includes("own.js") };
      if (params.c) return { logged: logger.error({ title: "get", details: e.stack }) };
      if (params.d) return { logged: logger.error("get", JSON.stringify(e)), same: JSON.stringify(e) === "{}" };
      return { error: !!e.stack && e.message };
    }
  };

  const post = (body, response) => {
    try {
      return record.create({ type: body.type }).save();
    } catch (e) {
      response.write({ output: e.stack ? "failed" : "gone" }); // not reported
      own.response.write(e.stack); // not reported: the project's own module
      // Reported: all or part of it is still sent.
      response.write({ output: e.stack.join("\n") });
      response.writeLine({ output: e.stack[0] });
      if (body.a) return { error: e.stack || e.message };
      if (body.b) return { error: body.c && e.stack };
      return { error: JSON.stringify(e).slice(0, 300) };
    }
  };
  return { get, post };
});
