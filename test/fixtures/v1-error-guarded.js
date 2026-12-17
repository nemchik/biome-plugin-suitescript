/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
// A 1.0 error method called only after checking that it exists never runs on a
// 2.1 error, so it cannot throw. An unguarded call can.
define(["N/log"], (log) => {
	const afterSubmit = () => {
		try {
			log.audit({ title: "start", details: "" });
		} catch (e) {
			const text = e.getCode != null ? `${e.getCode()} ${e.getDetails()}` : e.toString();
			if (typeof e.getCode === "function") log.error({ title: e.getCode(), details: text });
			const code = e.getCode && e.getCode();
			log.error({ title: "details", details: e.getDetails() + code });
		}
	};
	return { afterSubmit };
});
