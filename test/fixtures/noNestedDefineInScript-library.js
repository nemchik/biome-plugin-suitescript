// A library with a define in its factory: never tested, so noMultipleDefine reports it.
define(['N/format'], (format) => {
	define([], () => ({ other: 1 }));
	const toDate = (value) => format.parse({ type: format.Type.DATE, value });
	return { toDate };
});
