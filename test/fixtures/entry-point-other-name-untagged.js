// An untagged user event script: the type is inferred from what the first define returns.
const onLoad = (context) => context.type === "view"; // reported: declared outside the define
define([], () => {
	const onSave = (context) => context.type === "create"; // reported
	return { beforeLoad: onLoad, beforeSubmit: onSave };
});
define([], () => {
	// Not reported: NetSuite runs the first define.
	const later = (context) => context.type === "create";
	return { afterSubmit: later };
});
