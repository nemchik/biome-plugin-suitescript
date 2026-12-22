define(["N/log"], (logger) => {
  const execute = (options, title, key) => {
    // Reported: no title, so the options object becomes it.
    logger.debug({ details: "x" });
    logger.audit({});
    logger.error({ id: 1 }, "x");
    // Reported: a blank title is stored as "Untitled".
    logger.debug({ title: "", details: "x" });
    logger.audit({ "title": '', details: "x" });
    logger.error({ title: null, details: "x" });
    logger.emergency({ title: undefined, details: "x" });
    logger.debug({ title: ``, details: "x" });
    logger.debug({ ...options, title: "", details: "x" });
    // Reported: the same, positional.
    logger.debug("", "x");
    logger.audit(null, "x");
    logger.error((undefined), "x");
    // Not reported: a title, or one that the source does not show.
    logger.debug({ title: "Loaded", details: "" });
    logger.debug({ title, details: null });
    logger.debug({ title: title || "", details: "x" });
    logger.debug({ title() {}, details: "x" });
    logger.debug({ ...options, details: "x" });
    logger.debug({ title: "", ...options });
    logger.debug({ [key]: "x" });
    logger.debug("Loaded", undefined);
    logger.debug("Loaded");
    logger.debug(title);
    logger.debug(options);
    logger.debug(" ");
    options.log.debug("", "x");
  };
  return { execute };
});
