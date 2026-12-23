/* A vendored library whose only version tag sits inside the module body (#294): one
   report, on the tag, however many ES2015+ constructs the file has (here 7). */
define(['N/search'], function (search) {
	/** @NApiVersion 2.x */
	var note = 'a string over \
two lines';
	let limit = 10;
	let total = 0;
	const label = (id) => `customer ${id}
of ${limit}`;
	const add = (n) => {
		total += n ?? 0;
	};
	return { add, label: label, note: note, search: search };
});
