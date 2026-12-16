/**
 * Does `email.send` reject a scalar `cc` or `bcc`? Oracle's method page and
 * the type definitions require an array; the type definitions repository's
 * `email-send-recipients` verification saw a single id or address throw
 * `WRONG_PARAMETER_TYPE` ("options.cc is expected as Array"). A rule for a
 * scalar where an array is required is `error` (spec #192, user story 75);
 * this confirms the result in our batch.
 *
 * Only the scalar cases run, each expected to throw before any mail goes out.
 * If one is accepted, one message is sent to the user the probe runs as (the
 * author and the only recipient, by internal id, so no address is in this
 * file), with the run's scratch prefix in the subject. No array control is
 * sent: the other repository's run already showed arrays accepted.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @rule requireArrayOption
 */
define(["N/email", "N/runtime"], (email, runtime) => ({
  run(_params, context) {
    const result = {};
    const t = (key, fn) => {
      try {
        fn();
        result[key] = "accepted (one message sent to the running user)";
      } catch (e) {
        result[key] = `THROWS: ${e.name}: ${e.message}`;
      }
    };
    try {
      result.engine = {
        graal: typeof Graal,
        guess:
          typeof Object.prototype.toSource === "function"
            ? "2.0"
            : typeof Promise === "function"
              ? "2.1"
              : "unknown",
        promise: typeof Promise,
        toSource: typeof Object.prototype.toSource,
      };
    } catch (e) {
      result.engine = `THROWS: ${e.name}: ${e.message}`;
    }
    const user = runtime.getCurrentUser().id;
    result["running user id is a number"] = typeof user === "number";
    const send = (extra) => () =>
      email.send({
        author: user,
        body: "suitescript-verify probe email-send-scalar-cc: safe to delete",
        recipients: [user],
        subject: `${context.scratch.prefix}email-send-scalar-cc`,
        ...extra,
      });
    t("cc: id (scalar)", send({ cc: user }));
    t("bcc: id (scalar)", send({ bcc: user }));
    return result;
  },
}));
