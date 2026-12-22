/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(['N/file', 'N/record'], (file, record) => {
	const getInputData = async () => {
		await record.load.promise({ type: 'customer', id: 1 });
		await file.load.promise({ id: 1 });
		return [];
	};
	const map = () => {};
	return { getInputData, map };
});
