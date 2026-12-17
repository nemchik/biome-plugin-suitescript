/**
 * What reaches a Suitelet's response body when it writes a caught
 * SuiteScriptError (#234)? noStackInResponse reports a `.stack` read inside
 * `response.write`; this shows whether writing the bare error leaks the stack
 * as well. It catches a real platform error (`search.create` with a record
 * type that does not exist throws `INVALID_RCRD_TYPE`, as the package guide
 * records) and writes it one way per run, chosen by `kind`:
 *
 * - `bare`: `response.write(e)`, the error as the options argument;
 * - `string`: `response.write(String(e))`, the control;
 * - `output`: `response.write({ output: e })`.
 *
 * One way per run because the host replays each recorded call on the real
 * response with the same argument, and a refused call ends the replay. It
 * writes its own response, so `run` reports the body (or `THROWS` when the
 * real response refuses the call). The error is the platform's own, so the
 * body names no record and holds no id.
 *
 * @NApiVersion 2.1
 * @scriptType Suitelet
 * @param kind ^(bare|string|output)$
 * @rule noStackInResponse
 */
define(["N/search"], (search) => ({
  run({ kind }, { response }) {
    let caught;
    try {
      search.create({ type: "customrecord_bps_probe_missing_type" });
    } catch (e) {
      caught = e;
    }
    if (!caught) {
      response.write({ output: "search.create did not throw" });
      return;
    }
    if (kind === "bare") response.write(caught);
    else if (kind === "string") response.write(String(caught));
    else response.write({ output: caught });
  },
}));
